"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ChevronDown, Mail, MessageCircle, RefreshCw } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { api } from "@/lib/api";
import type { ContactMessage } from "@/lib/contact-message";
import styles from "./messages.module.css";

const date = new Intl.DateTimeFormat("tr-TR", {
  dateStyle: "medium",
  timeStyle: "short",
  timeZone: "Europe/Istanbul",
});

export default function MessagesPage() {
  const [page, setPage] = useState(1);
  const messages = useQuery({
    queryKey: ["contact-messages", page],
    queryFn: () => api<{ items: ContactMessage[]; has_more: boolean }>(`/admin/messages?page=${page}`),
    retry: false,
    refetchOnWindowFocus: true,
  });

  return (
    <AdminShell>
      <div className="admin-heading">
        <h1>Mesajlar</h1>
        <button type="button" className="admin-button" disabled={messages.isFetching}
          onClick={() => void messages.refetch()}>
          <RefreshCw size={16} aria-hidden="true" /> Yenile
        </button>
      </div>
      <section className={styles.list} aria-label="İletişim formu mesajları">
        {messages.isPending && <p role="status">Mesajlar yükleniyor…</p>}
        {messages.isError && <p role="alert">{messages.error.message}</p>}
        {messages.data?.items.length === 0 && <p>Henüz bir mesaj gelmedi.</p>}
        {messages.data?.items.map((item) => (
          <details className="admin-panel" key={item.id}>
            <summary className={styles.summary}>
              <strong>{item.name}</strong>
              <span>{item.subject}</span>
              <time dateTime={item.created_at}>{date.format(new Date(item.created_at))}</time>
              <ChevronDown aria-hidden="true" size={18} />
            </summary>
            <div className={styles.body}>
              <p>{item.message}</p>
              <div className="admin-actions">
                <a className="admin-button primary" href={`https://wa.me/${item.phone}`}
                  target="_blank" rel="noopener noreferrer">
                  <MessageCircle size={17} aria-hidden="true" /> WhatsApp · +{item.phone}
                </a>
                <a className="admin-button" href={`mailto:${encodeURIComponent(item.email)}`}>
                  <Mail size={17} aria-hidden="true" /> {item.email}
                </a>
              </div>
            </div>
          </details>
        ))}
      </section>
      {(page > 1 || messages.data?.has_more) && (
        <nav className="admin-pagination" aria-label="Mesaj sayfaları">
          <button className="admin-button" disabled={page === 1} onClick={() => setPage(page - 1)}>Önceki</button>
          <span>{page}</span>
          <button className="admin-button" disabled={!messages.data?.has_more} onClick={() => setPage(page + 1)}>Sonraki</button>
        </nav>
      )}
    </AdminShell>
  );
}
