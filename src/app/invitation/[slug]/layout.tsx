import type { Metadata } from "next";
import type { ReactNode } from "react";
import { invitationMetadata } from "@/lib/server/invitation-share";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  return invitationMetadata((await params).slug);
}

export default function InvitationLayout({ children }: { children: ReactNode }) {
  return children;
}
