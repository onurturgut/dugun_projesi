import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DigitalInvitationEditor } from "@/app/admin/[id]/invitation/DigitalInvitationEditor";
import { resolveInvitationTheme } from "@/components/invitation/engine/themes";

export const metadata: Metadata = {
  title: "Dijital Davetiye Editörü Önizlemesi",
  robots: { index: false, follow: false },
};

export default async function InvitationEditorPreviewPage({ searchParams }: {
  searchParams: Promise<{ tema?: string | string[] }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const { tema } = await searchParams;
  const themeKey = Array.isArray(tema) ? tema[0] : tema;
  const demoTheme = themeKey ? resolveInvitationTheme(themeKey) : null;
  return <DigitalInvitationEditor demo demoTheme={demoTheme} />;
}
