import type { Wedding } from "./models";
import { productSlug } from "./product-collections";

type InvitationEvent = Pick<Wedding, "id" | "slug" | "bride_name" | "groom_name" | "digital_invitation">;

export function publishedInvitationSlug(event: InvitationEvent) {
  const invitation = event.digital_invitation;
  if (invitation?.status !== "published") return event.slug;
  const content = invitation.published_content ?? invitation.content;
  const bride = productSlug(content?.bride_name || event.bride_name || "").slice(0, 24).replace(/-$/, "");
  const groom = productSlug(content?.groom_name || event.groom_name || "").slice(0, 24).replace(/-$/, "");
  const prefix = event.id.match(/^[a-f0-9]{8}-[a-f0-9]{4}(?=-)/i)?.[0];
  if (!bride || !groom || !prefix) return event.slug;
  return `${bride}-${groom}-${prefix.replace("-", "").toLowerCase()}`;
}

export function guestPageSlug(event: InvitationEvent) {
  return event.slug === `davet-${event.id}` ? publishedInvitationSlug(event) : event.slug;
}

export function isInvitationOnly(event: Pick<Wedding, "id" | "slug" | "digital_memory" | "upload_enabled">) {
  return event.slug === `davet-${event.id}` && !event.digital_memory && !event.upload_enabled;
}

export function invitationShareUrl(event: InvitationEvent & Pick<Wedding, "digital_memory" | "upload_enabled">) {
  const slug = publishedInvitationSlug(event);
  if (isInvitationOnly(event))
    return `https://www.shineqr.com/wedding/${slug}`;
  return `https://${slug}.davetiye.shineqr.com`;
}
