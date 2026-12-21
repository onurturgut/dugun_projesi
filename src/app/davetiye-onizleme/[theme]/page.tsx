import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { InvitationEngine } from "@/components/invitation/engine/InvitationEngine";
import { InvitationStudio } from "@/components/invitation/engine/InvitationStudio";
import { invitationThemePreview, resolveInvitationTheme } from "@/components/invitation/engine/themes";
import styles from "@/components/invitation/engine/invitation-engine.module.css";

export const metadata: Metadata = {
  title: "Dijital Davetiye Önizlemesi",
  robots: { index: false, follow: false },
};

export default async function InvitationPreviewPage({ params, searchParams }: {
  params: Promise<{ theme: string }>;
  searchParams: Promise<{ gorunum?: string | string[] }>;
}) {
  if (process.env.NODE_ENV === "production") notFound();
  const [{ theme: key }, { gorunum }] = await Promise.all([params, searchParams]);
  const theme = resolveInvitationTheme(key);
  if (!theme) notFound();
  return gorunum === "misafir"
    ? <main className={styles.guest}><InvitationEngine theme={theme} content={invitationThemePreview(theme)} demo /></main>
    : <InvitationStudio key={key} theme={theme} />;
}
