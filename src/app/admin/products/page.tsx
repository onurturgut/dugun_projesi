"use client";

import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Check, Plus, QrCode, X } from "lucide-react";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { api } from "@/lib/api";
import type { QrCopyOption } from "@/lib/models";

export default function ProductsAdminPage() {
  const qc = useQueryClient();
  const [text, setText] = useState("");
  const options = useQuery({
    queryKey: ["admin-qr-copy-options"],
    queryFn: () => api<QrCopyOption[]>("/admin/qr-copy-options"),
  });
  const create = useMutation({
    mutationFn: () =>
      api<QrCopyOption>("/admin/qr-copy-options", {
        method: "POST",
        body: JSON.stringify({ text, sort_order: options.data?.length || 0 }),
      }),
    onSuccess: async () => {
      setText("");
      await qc.invalidateQueries({ queryKey: ["admin-qr-copy-options"] });
      toast.success("QR metni eklendi.");
    },
    onError: (reason) =>
      toast.error(
        reason instanceof Error ? reason.message : "QR metni eklenemedi.",
      ),
  });
  async function toggle(option: QrCopyOption) {
    await api(`/admin/qr-copy-options/${option.id}`, {
      method: "PATCH",
      body: JSON.stringify({ active: !option.active }),
    });
    await qc.invalidateQueries({ queryKey: ["admin-qr-copy-options"] });
  }
  return (
    <AdminShell>
      <div className="admin-heading">
        <div>
          <p className="admin-kicker">ÜRÜNLER</p>
          <h1>Ürün yönetimi</h1>
          <p className="admin-subtitle">
            Ürün formlarında müşteriye sunulan seçenekleri yönetin.
          </p>
        </div>
      </div>
      <section className="admin-card" style={{ maxWidth: 900 }}>
        <div className="admin-section-heading">
          <div>
            <span className="admin-icon">
              <QrCode size={20} />
            </span>
            <div>
              <h2>QR Kodlar</h2>
              <p>
                QR kart ve karşılama tabelasında seçilebilecek hazır metinler.
              </p>
            </div>
          </div>
        </div>
        <form
          onSubmit={(event) => {
            event.preventDefault();
            if (text.trim()) create.mutate();
          }}
          style={{
            display: "grid",
            gridTemplateColumns: "1fr auto",
            gap: 12,
            margin: "24px 0",
          }}
        >
          <label className="admin-field">
            <span>Yeni QR metni</span>
            <textarea
              value={text}
              onChange={(event) => setText(event.target.value)}
              maxLength={500}
              rows={3}
              required
            />
          </label>
          <button
            className="admin-button primary"
            style={{ alignSelf: "end" }}
            disabled={create.isPending}
          >
            <Plus size={16} /> Ekle
          </button>
        </form>
        {options.isLoading ? (
          <p>Metinler yükleniyor…</p>
        ) : (
          <div style={{ display: "grid", gap: 10 }}>
            {options.data?.length ? (
              options.data.map((option) => (
                <article
                  key={option.id}
                  style={{
                    display: "grid",
                    gridTemplateColumns: "1fr auto",
                    gap: 16,
                    alignItems: "center",
                    padding: 16,
                    border: "1px solid var(--admin-border)",
                    borderRadius: 14,
                    opacity: option.active ? 1 : 0.55,
                  }}
                >
                  <p style={{ margin: 0 }}>{option.text}</p>
                  <button
                    className="admin-button"
                    type="button"
                    onClick={() => toggle(option)}
                  >
                    {option.active ? (
                      <>
                        <Check size={15} /> Aktif
                      </>
                    ) : (
                      <>
                        <X size={15} /> Pasif
                      </>
                    )}
                  </button>
                </article>
              ))
            ) : (
              <p className="admin-notice">
                Henüz manuel QR metni eklenmedi. Ürün formunda güvenli
                varsayılan metinler gösterilir.
              </p>
            )}
          </div>
        )}
      </section>
    </AdminShell>
  );
}
