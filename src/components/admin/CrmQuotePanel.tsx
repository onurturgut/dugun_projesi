"use client";

import { useState, type FormEvent } from "react";
import {
  Download,
  FileText,
  Mail,
  MessageCircle,
  Plus,
  Send,
  Trash2,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import {
  canTransitionCrmQuote,
  CRM_QUOTE_STATUS_LABELS,
} from "@/lib/crm-quotes";
import type { CrmQuote, CrmQuoteStatus } from "@/lib/models";

type CatalogOption = {
  id: string;
  name: string;
  description: string;
  price_display: "fixed" | "from" | "quote_only";
  gross_price_cents: number | null;
  updated_at: string;
};
type DraftLine = {
  key: string;
  catalog_item_id: string | null;
  name: string;
  description: string;
  quantity: number;
  unit_gross_cents: number;
  vat_rate_bps: number;
};
const nextStatuses: CrmQuoteStatus[] = [
  "sent",
  "viewed",
  "accepted",
  "rejected",
  "expired",
];
const money = (cents: number) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(
    cents / 100,
  );

export function CrmQuotePanel({ leadId }: { leadId: string }) {
  const qc = useQueryClient();
  const [lines, setLines] = useState<DraftLine[]>([]);
  const [catalogId, setCatalogId] = useState("");
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [grossLira, setGrossLira] = useState("");
  const [vatRate, setVatRate] = useState("");
  const [validUntil, setValidUntil] = useState("");
  const [note, setNote] = useState("");
  const [decisionEvidence, setDecisionEvidence] = useState("");
  const [saving, setSaving] = useState(false);

  const quotes = useQuery({
    queryKey: ["crm-quotes", leadId],
    queryFn: () => api<CrmQuote[]>(`/admin/crm/quotes?lead_id=${leadId}`),
  });
  const catalog = useQuery({
    queryKey: ["crm-quote-catalog"],
    queryFn: () => api<CatalogOption[]>("/admin/crm/catalog"),
  });

  function selectCatalog(id: string) {
    setCatalogId(id);
    const item = catalog.data?.find((entry) => entry.id === id);
    if (!item) return;
    setName(item.name);
    setGrossLira(
      item.gross_price_cents ? String(item.gross_price_cents / 100) : "",
    );
  }

  function addLine() {
    const unitGrossCents = Math.round(
      Number(grossLira.replace(",", ".")) * 100,
    );
    const vatRateBps = Math.round(Number(vatRate.replace(",", ".")) * 100);
    if (
      !name.trim() ||
      !Number.isInteger(unitGrossCents) ||
      unitGrossCents < 1
    ) {
      toast.error("Satır adı ve KDV dâhil birim fiyatı gerekli.");
      return;
    }
    if (
      !Number.isInteger(vatRateBps) ||
      vatRateBps < 0 ||
      vatRateBps > 10_000
    ) {
      toast.error("KDV oranı 0 ile 100 arasında olmalı.");
      return;
    }
    setLines((current) => [
      ...current,
      {
        key: crypto.randomUUID(),
        catalog_item_id: catalogId || null,
        name: name.trim(),
        description: "",
        quantity,
        unit_gross_cents: unitGrossCents,
        vat_rate_bps: vatRateBps,
      },
    ]);
    setCatalogId("");
    setName("");
    setQuantity(1);
    setGrossLira("");
  }

  async function createQuote(event: FormEvent) {
    event.preventDefault();
    if (!lines.length) {
      toast.error("Teklife en az bir satır ekleyin.");
      return;
    }
    setSaving(true);
    try {
      await api("/admin/crm/quotes", {
        method: "POST",
        body: JSON.stringify({
          lead_id: leadId,
          lines: lines.map(({ key: _key, ...line }) => line),
          valid_until: validUntil || null,
          note,
        }),
      });
      setLines([]);
      setValidUntil("");
      setNote("");
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["crm-quotes", leadId] }),
        qc.invalidateQueries({ queryKey: ["crm-activities", leadId] }),
      ]);
      toast.success("Yeni teklif sürümü oluşturuldu.");
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : "Teklif oluşturulamadı.",
      );
    } finally {
      setSaving(false);
    }
  }

  async function updateStatus(quote: CrmQuote, status: CrmQuoteStatus) {
    try {
      await api(`/admin/crm/quotes/${quote.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          evidence_note:
            status === "accepted" || status === "rejected"
              ? decisionEvidence
              : "",
        }),
      });
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["crm-quotes", leadId] }),
        qc.invalidateQueries({ queryKey: ["crm-activities", leadId] }),
      ]);
      toast.success("Teklif durumu güncellendi.");
      if (status === "accepted" || status === "rejected")
        setDecisionEvidence("");
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : "Teklif güncellenemedi.",
      );
    }
  }

  async function shareQuote(
    quote: CrmQuote,
    channel: "email" | "whatsapp" | "print",
  ) {
    const title = `ShineQR Teklif sürüm ${quote.version}`;
    const details = quote.lines
      .map(
        (line) =>
          `${line.quantity} × ${line.name}: ${money(line.line_gross_cents)}`,
      )
      .join("\n");
    const text = `${title}\n${details}\nToplam: ${money(quote.gross_cents)} (KDV dâhil)`;
    if (channel === "print") {
      window.print();
    } else if (channel === "email") {
      window.location.href = `mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(text)}`;
    } else {
      window.open(
        `https://wa.me/?text=${encodeURIComponent(text)}`,
        "_blank",
        "noopener,noreferrer",
      );
    }
    if (quote.status === "draft") await updateStatus(quote, "sent");
  }

  const accepted = quotes.data?.some((quote) => quote.status === "accepted");

  return (
    <section className="crm-quote-panel">
      <h4>
        <FileText size={15} /> Sürümlü teklifler
      </h4>
      {!accepted ? (
        <form className="crm-compact-form" onSubmit={createQuote}>
          <select
            aria-label="Katalog ürünü"
            value={catalogId}
            onChange={(event) => selectCatalog(event.target.value)}
          >
            <option value="">Özel teklif satırı</option>
            {catalog.data?.map((item) => (
              <option value={item.id} key={item.id}>
                {item.name}
              </option>
            ))}
          </select>
          <input
            aria-label="Teklif satırı adı"
            placeholder="Ürün veya hizmet adı"
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <div className="crm-form-row">
            <input
              aria-label="Adet"
              type="number"
              min={1}
              max={1000}
              value={quantity}
              onChange={(event) => setQuantity(Number(event.target.value))}
            />
            <input
              aria-label="KDV dahil birim fiyat"
              inputMode="decimal"
              placeholder="KDV dâhil fiyat (₺)"
              value={grossLira}
              onChange={(event) => setGrossLira(event.target.value)}
            />
          </div>
          <div className="crm-form-row">
            <input
              aria-label="KDV oranı"
              inputMode="decimal"
              placeholder="KDV %"
              value={vatRate}
              onChange={(event) => setVatRate(event.target.value)}
            />
            <button type="button" onClick={addLine}>
              <Plus size={15} /> Satır ekle
            </button>
          </div>
          <div className="crm-quote-draft-lines">
            {lines.map((line) => (
              <div key={line.key}>
                <span>
                  {line.quantity} × {line.name}
                </span>
                <strong>{money(line.unit_gross_cents * line.quantity)}</strong>
                <button
                  type="button"
                  aria-label={`${line.name} satırını kaldır`}
                  onClick={() =>
                    setLines((current) =>
                      current.filter((item) => item.key !== line.key),
                    )
                  }
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
          <input
            aria-label="Teklif geçerlilik tarihi"
            type="date"
            value={validUntil}
            onChange={(event) => setValidUntil(event.target.value)}
          />
          <textarea
            aria-label="Teklif notu"
            placeholder="Müşteriye iletilecek teklif notu"
            maxLength={4000}
            value={note}
            onChange={(event) => setNote(event.target.value)}
          />
          <button type="submit" disabled={saving || !lines.length}>
            <FileText size={15} />{" "}
            {quotes.data?.length
              ? "Yeni sürüm oluştur"
              : "Teklif taslağı oluştur"}
          </button>
        </form>
      ) : (
        <p className="crm-inline-state">
          Kabul edilmiş teklif tarihsel kayıt olarak kilitlendi.
        </p>
      )}
      {quotes.isLoading ? (
        <p className="crm-inline-state">Teklifler yükleniyor…</p>
      ) : null}
      {quotes.error ? (
        <p className="crm-inline-error">{quotes.error.message}</p>
      ) : null}
      <div className="crm-quote-history">
        {quotes.data?.map((quote) => (
          <article key={quote.id}>
            <div>
              <strong>Teklif sürüm {quote.version}</strong>
              <span>{CRM_QUOTE_STATUS_LABELS[quote.status]}</span>
            </div>
            <b>
              {money(quote.gross_cents)} <small>KDV dâhil</small>
            </b>
            <ul>
              {quote.lines.map((line) => (
                <li key={line.id}>
                  {line.quantity} × {line.name} — {money(line.line_gross_cents)}
                </li>
              ))}
            </ul>
            <div
              className="crm-quote-share"
              aria-label={`Teklif sürüm ${quote.version} paylaşım seçenekleri`}
            >
              <button type="button" onClick={() => shareQuote(quote, "print")}>
                <Download size={14} /> Yazdır / PDF
              </button>
              <button type="button" onClick={() => shareQuote(quote, "email")}>
                <Mail size={14} /> E-posta
              </button>
              <button
                type="button"
                onClick={() => shareQuote(quote, "whatsapp")}
              >
                <MessageCircle size={14} /> WhatsApp
              </button>
            </div>
            {["sent", "viewed"].includes(quote.status) ? (
              <textarea
                aria-label={`Teklif sürüm ${quote.version} müşteri karar kanıtı`}
                placeholder="Kabul/red için görüşme, e-posta veya mesaj kanıtı notu"
                maxLength={1000}
                value={decisionEvidence}
                onChange={(event) => setDecisionEvidence(event.target.value)}
              />
            ) : null}
            {nextStatuses.some((status) =>
              canTransitionCrmQuote(quote.status, status),
            ) ? (
              <select
                aria-label={`Teklif sürüm ${quote.version} durumu`}
                value={quote.status}
                onChange={(event) =>
                  updateStatus(quote, event.target.value as CrmQuoteStatus)
                }
              >
                <option value={quote.status}>
                  {CRM_QUOTE_STATUS_LABELS[quote.status]}
                </option>
                {nextStatuses
                  .filter(
                    (status) =>
                      canTransitionCrmQuote(quote.status, status) &&
                      status !== quote.status,
                  )
                  .map((status) => (
                    <option value={status} key={status}>
                      {status === "sent"
                        ? "Gönderildi olarak işaretle"
                        : CRM_QUOTE_STATUS_LABELS[status]}
                    </option>
                  ))}
              </select>
            ) : null}
            {quote.status === "draft" ? (
              <small className="crm-quote-hint">
                <Send size={13} /> Paylaşım başlatıldığında teklif gönderildi
                olarak işaretlenir.
              </small>
            ) : null}
            {quote.status === "accepted" ? (
              <small className="crm-quote-hint">Müşterinizi işletmenizin davet koduyla ShineQR’a yönlendirin.</small>
            ) : null}
          </article>
        ))}
      </div>
    </section>
  );
}
