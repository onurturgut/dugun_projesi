import { NextResponse, type NextRequest } from "next/server";
import { db } from "@/lib/server/db";
import { guestPageSlug } from "@/lib/invitation-url";
import { digitalInvitationAccessEnabled } from "@/lib/digital-invitation";
import type { Wedding } from "@/lib/models";

export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const event = await (await db()).collection<Wedding>("weddings").findOne(
    { id, purged_at: null, lifecycle_status: { $nin: ["draft", "archived"] } },
    { projection: {
      id: 1, slug: 1, bride_name: 1, groom_name: 1,
      digital_invitation: 1, digital_invitation_access: 1, package_snapshot: 1,
    } },
  );
  if (!event?.slug) return new NextResponse("Organizasyon bulunamadı.", { status: 404 });
  const slug = digitalInvitationAccessEnabled(event) ? guestPageSlug(event) : event.slug;
  return NextResponse.redirect(new URL(`/wedding/${slug}`, request.url), 307);
}
