import { invitationImageResponse, invitationShare } from "@/lib/server/invitation-share";
import { findPublicWedding } from "@/lib/server/public-wedding";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Existing shares use this unversioned path.
export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const event = await findPublicWedding((await params).slug);
  const share = event && invitationShare(event);
  if (!share?.preview.published) return new Response(null, { status: 404 });
  const response = await invitationImageResponse(share);
  response.headers.set("Cache-Control", "no-cache");
  return response;
}
