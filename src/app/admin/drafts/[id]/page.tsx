"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useParams } from "next/navigation";
import { DigitalInvitationEditor } from "@/app/admin/[id]/invitation/DigitalInvitationEditor";
import { resolveInvitationTheme } from "@/components/invitation/engine/themes";
import { api } from "@/lib/api";
import type { CustomerInvitationDraft } from "@/lib/digital-invitation";

export default function EditDraftPage() {
  const { id } = useParams<{ id: string }>();
  const draft = useQuery({
    queryKey: ["customer-invitation-draft", id],
    queryFn: async () => {
      const { items } = await api<{ items: CustomerInvitationDraft[] }>(
        `/admin/invitation-drafts?id=${encodeURIComponent(id)}`,
      );
      return items.find((item) => item.id === id) ?? null;
    },
    refetchOnWindowFocus: false,
    retry: false,
  });

  if (draft.isPending) return <p role="status">Taslak yükleniyor…</p>;
  if (draft.data && !draft.data.order) {
    return (
      <DigitalInvitationEditor
        key={id}
        demo
        customerDraft={draft.data}
        demoTheme={resolveInvitationTheme(draft.data.content.theme_id)}
      />
    );
  }

  return (
    <div className="admin-panel">
      <p role="alert">
        {draft.isError ? "Taslak yüklenemedi." : draft.data
          ? "Bu taslak bir siparişe bağlı."
          : "Taslak bulunamadı."}
      </p>
      <Link className="admin-button" href="/admin/drafts">Taslaklarım’a dön</Link>
    </div>
  );
}
