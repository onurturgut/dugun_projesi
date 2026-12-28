import "server-only";
import { createHash } from "node:crypto";
import { GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import type { Metadata } from "next";
import { digitalInvitationAccessEnabled, invitationSnapshot } from "../digital-invitation";
import { invitationShareUrl } from "../invitation-url";
import type { Wedding } from "../models";
import { fallbackInvitationArt, renderInvitationArt, shareArtwork, shareSize } from "./invitation-art";
import { findPublicWedding, findPublicWeddingById } from "./public-wedding";
import { storage } from "./r2";

const rendererVersion = 1;
const cacheControl = "public, max-age=86400, s-maxage=604800, immutable";
const memory = new Map<string, Promise<Buffer>>();
let defaultImage: Promise<Buffer> | undefined;

export function invitationShare(event: Wedding) {
  const record = event.digital_invitation;
  if (!record || !digitalInvitationAccessEnabled(event)) return null;
  const published = record.status === "published";
  const content = invitationSnapshot(event, published);
  if (!content) return null;
  const names = [content.bride_name, content.groom_name].map(value => value.trim()).filter(Boolean);
  const couple = names.join(" & ");
  const kind = content.event_type.trim() || event.event_type || "Dijital";
  const title = [couple, `${kind} Davetiyesi`].filter(Boolean).join(" | ");
  const description = content.message.trim() || event.hero_message?.trim() ||
    `${couple} sizi bu özel günü birlikte kutlamaya davet ediyor.`.trim();
  const url = published ? invitationShareUrl(event) : "";
  const art = shareArtwork(content);
  const digest = createHash("sha256").update(JSON.stringify([rendererVersion, art])).digest("hex");
  const key = `invitation-share/${event.id}/${digest}.png`;
  const version = record.share_revision ? `${digest}-${record.share_revision}` : digest;
  const origin = process.env.NEXT_PUBLIC_APP_URL || "https://www.shineqr.com";
  const image = published
    ? new URL(`/api/invitation-share/${encodeURIComponent(event.id)}/${version}.png`, origin).href
    : `/api/admin/weddings/${encodeURIComponent(event.id)}/digital-invitation/share?version=${version}`;
  const preview = {
    title, description, url, image, published,
    alt: [title, art.date].filter(Boolean).join(" · "),
    ...shareSize,
  };
  return { preview, art, key, version };
}

export type InvitationSharePreview = NonNullable<ReturnType<typeof invitationShare>>["preview"];
type Share = NonNullable<ReturnType<typeof invitationShare>>;

export async function invitationMetadata(slug: string): Promise<Metadata> {
  const event = await findPublicWedding(slug);
  if (!event || event.digital_invitation?.status !== "published") return {};
  const share = invitationShare(event);
  if (!share) return {};
  const { title, description, url, image, alt, width, height } = share.preview;
  const images = [{ url: image, alt, width, height, type: "image/png" }];
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: "ShineQR", type: "website", locale: "tr_TR", images },
    twitter: { card: "summary_large_image", title, description, images },
  };
}

async function loadOrRender(share: Share, force: boolean) {
  let store: ReturnType<typeof storage> | undefined;
  if (share.preview.published) {
    try {
      store = storage();
      if (!force) {
        const object = await store.client.send(new GetObjectCommand({ Bucket: store.bucket, Key: share.key }));
        if (object.Body) return Buffer.from(await object.Body.transformToByteArray());
      }
    } catch (error) {
      if ((error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode !== 404)
        console.warn("Invitation share cache read unavailable");
    }
  }
  const image = await renderInvitationArt(share.art);
  if (store) {
    try {
      await store.client.send(new PutObjectCommand({
        Bucket: store.bucket, Key: share.key, Body: image, ContentType: "image/png",
        CacheControl: cacheControl, ...(force ? {} : { IfNoneMatch: "*" }),
      }));
    } catch (error) {
      if ((error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode !== 412)
        console.warn("Invitation share cache write unavailable");
    }
  }
  return image;
}

export function ensureInvitationImage(share: Share, force = false) {
  const key = share.preview.published ? share.key : `draft:${share.key}`;
  const cached = memory.get(key);
  if (cached && !force) return cached;
  const image = loadOrRender(share, force).catch(error => {
    if (memory.get(key) === image) memory.delete(key);
    throw error;
  });
  if (memory.size >= 32) memory.delete(memory.keys().next().value!);
  memory.set(key, image);
  return image;
}

export async function invitationImageResponse(share: Share) {
  let image: Buffer;
  let policy = share.preview.published ? cacheControl : "private, no-store";
  try {
    image = await ensureInvitationImage(share);
  } catch {
    defaultImage ??= fallbackInvitationArt();
    image = await defaultImage;
    policy = "no-store";
  }
  return new Response(new Uint8Array(image), {
    headers: { "Content-Type": "image/png", "Cache-Control": policy, "Content-Length": String(image.length) },
  });
}

export async function publicInvitationImage(id: string, file: string) {
  if (!/^[a-f0-9]{64}(?:-[a-f0-9-]{36})?\.png$/.test(file)) return new Response(null, { status: 404 });
  const event = await findPublicWeddingById(id);
  const share = event && invitationShare(event);
  if (!share?.preview.published) return new Response(null, { status: 404 });
  if (file !== `${share.version}.png`)
    return new Response(null, { status: 307, headers: { Location: share.preview.image, "Cache-Control": "no-store" } });
  return invitationImageResponse(share);
}
