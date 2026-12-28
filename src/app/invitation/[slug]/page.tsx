"use client";

import { useParams } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { PublishedInvitation } from "./PublishedInvitation";
import { api } from "@/lib/api";
import type { Wedding } from "@/lib/models";
import styles from "./page.module.css";

export default function PublishedInvitationPage() {
  const { slug } = useParams<{ slug: string }>();
  const wedding = useQuery({
    queryKey: ["public-digital-invitation", slug],
    queryFn: () => api<Wedding>(`/weddings/slug/${slug}`, { credentials: "omit" }),
    retry: false,
  });

  if (wedding.isLoading) return <main className={styles.state}><p>Davetiye hazırlanıyor…</p></main>;
  if (wedding.error || !wedding.data?.digital_invitation) return <main className={styles.state}><div><h1>Davetiye henüz yayında değil</h1><p>Bağlantıyı kontrol edin veya davetiye sahibiyle iletişime geçin.</p></div></main>;
  return <PublishedInvitation wedding={wedding.data} />;
}
