"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { AdminShell } from "@/components/admin/AdminShell";
import { api } from "@/lib/api";
import {
  pendingInvitationDraftKey,
  type CustomerInvitationDraft,
} from "@/lib/digital-invitation";

export default function DraftsPage() {
  const drafts = useQuery({
    queryKey: ["customer-invitation-drafts"],
    queryFn: () =>
      api<{ items: CustomerInvitationDraft[] }>("/admin/invitation-drafts"),
    refetchOnWindowFocus: true,
  });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const resumeStarted = useRef(false);

  async function savePendingDraft() {
    const pending = window.sessionStorage.getItem(pendingInvitationDraftKey);
    if (!pending) return;
    setSaving(true);
    setError("");
    try {
      await api("/admin/invitation-drafts", { method: "PUT", body: pending });
      if (window.sessionStorage.getItem(pendingInvitationDraftKey) === pending)
        window.sessionStorage.removeItem(pendingInvitationDraftKey);
      window.history.replaceState(null, "", "/admin/drafts");
      await drafts.refetch();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Taslak kaydedilemedi.",
      );
    } finally {
      setSaving(false);
    }
  }

  useEffect(() => {
    if (!drafts.isSuccess || resumeStarted.current) return;
    resumeStarted.current = true;
    if (new URLSearchParams(window.location.search).get("resume") === "1")
      void savePendingDraft();
  });

  return (
    <AdminShell>
      <div className="admin-panel">
        <h1>Taslaklarım</h1>
        {saving ? <p role="status">Davetiye taslağınız kaydediliyor…</p> : null}
        {error ? (
          <div role="alert">
            <p>{error}</p>
            <button
              className="admin-button"
              onClick={() => void savePendingDraft()}
            >
              Tekrar kaydet
            </button>
          </div>
        ) : null}
        {drafts.isLoading ? <p>Taslaklar yükleniyor…</p> : null}
        {drafts.isError ? <p role="alert">Taslaklar yüklenemedi.</p> : null}
        {!saving && !error && drafts.data?.items.length === 0 ? (
          <p>Henüz bir davetiye taslağınız yok.</p>
        ) : null}
        {drafts.data?.items.map((draft) => (
          <DraftCard key={draft.id} draft={draft} />
        ))}
        <Link className="admin-button" href="/urunlerimiz/dijital-davetiyeler">
          Dijital davetiyeleri incele
        </Link>
      </div>
    </AdminShell>
  );
}

function DraftCard({ draft }: { draft: CustomerInvitationDraft }) {
  const [creating, setCreating] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const { content, order } = draft;
  const title =
    [content.bride_name, content.groom_name].filter(Boolean).join(" & ") ||
    "Dijital davetiye";

  async function createOrganization(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      const { id } = await api<{ id: string }>(
        "/checkout/invitation-organization",
        {
          method: "POST",
          body: JSON.stringify({
            ...Object.fromEntries(fields),
            draft_id: draft.id,
          }),
        },
      );
      window.location.assign(`/admin/${id}/invitation`);
    } catch (reason) {
      setError(
        reason instanceof Error
          ? reason.message
          : "Organizasyon oluşturulamadı.",
      );
      setBusy(false);
    }
  }

  return (
    <article className="admin-panel">
      <h2>{title}</h2>
      <p>
        {content.event_type}
        {content.event_date ? ` · ${content.event_date}` : ""}
      </p>
      {order?.organization_id ? (
        <Link
          className="admin-button primary"
          href={`/admin/${order.organization_id}/invitation`}
        >
          Davetiye stüdyosunu aç
        </Link>
      ) : order?.status === "paid" ? (
        creating ? (
          <form className="admin-form" onSubmit={createOrganization}>
            <label className="form-field">
              Organizasyon başlığı
              <input
                name="title"
                defaultValue={title}
                minLength={2}
                maxLength={160}
                required
              />
            </label>
            <label className="form-field">
              Gelin adı
              <input
                name="bride_name"
                defaultValue={content.bride_name}
                maxLength={80}
                required
              />
            </label>
            <label className="form-field">
              Damat adı
              <input
                name="groom_name"
                defaultValue={content.groom_name}
                maxLength={80}
                required
              />
            </label>
            <label className="form-field">
              Etkinlik tarihi
              <input
                type="date"
                name="event_date"
                defaultValue={content.event_date}
                required
              />
            </label>
            <label className="form-field">
              Etkinlik saati
              <input
                type="time"
                name="event_time"
                defaultValue={content.event_time}
                required
              />
            </label>
            <label className="form-field">
              Mekân
              <input
                name="venue"
                maxLength={200}
                defaultValue={content.venue}
              />
            </label>
            {error ? <p role="alert">{error}</p> : null}
            <button
              className="admin-button primary"
              disabled={busy}
              type="submit"
            >
              Organizasyonu oluştur
            </button>
          </form>
        ) : (
          <button
            className="admin-button primary"
            onClick={() => setCreating(true)}
          >
            Organizasyon oluştur
          </button>
        )
      ) : order?.status === "cancelled" ? (
        <p>Sipariş iptal edildi.</p>
      ) : (
        <Link
          className="admin-button primary"
          href={`/checkout?invitationDraft=${draft.id}`}
        >
          {order ? "Ödeme bilgilerini görüntüle" : "Ödemeye geç"}
        </Link>
      )}
    </article>
  );
}
