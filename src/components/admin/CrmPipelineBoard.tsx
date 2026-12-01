"use client";

import { useMemo, useState, type DragEvent, type FormEvent } from "react";
import {
  AlertTriangle,
  CalendarDays,
  CircleDollarSign,
  Clock3,
  Phone,
  Plus,
  UserRound,
  X,
} from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { CRM_STAGE_LABELS, canTransitionLead } from "@/lib/crm";
import type {
  BusinessLead,
  BusinessLeadLostReason,
  BusinessLeadStatus,
} from "@/lib/models";
import { CrmLeadOperations, type CrmTeamMember } from "./CrmLeadOperations";

type LeadView = BusinessLead & {
  catalog_item_name: string | null;
  assigned_to_name: string | null;
  open_task_count: number;
};

const stages = Object.keys(CRM_STAGE_LABELS) as BusinessLeadStatus[];
const sourceLabels = {
  storefront: "Dijital mağaza",
  manual_phone: "Telefon",
  manual_whatsapp: "WhatsApp",
  manual_instagram: "Instagram",
  manual_other: "Diğer",
} as const;
const lossReasons: Array<[BusinessLeadLostReason, string]> = [
  ["price_high", "Fiyat yüksek"],
  ["date_unavailable", "Tarih uygun değil"],
  ["competitor", "Rakip tercih edildi"],
  ["customer_cancelled", "Müşteri vazgeçti"],
  ["unreachable", "Ulaşılamadı"],
  ["other", "Diğer"],
];

export function CrmPipelineBoard() {
  const qc = useQueryClient();
  const [createOpen, setCreateOpen] = useState(false);
  const [lossLead, setLossLead] = useState<LeadView | null>(null);
  const [moving, setMoving] = useState<string | null>(null);
  const leads = useQuery({
    queryKey: ["crm-leads"],
    queryFn: () => api<LeadView[]>("/admin/crm/leads"),
  });
  const team = useQuery({
    queryKey: ["crm-team"],
    queryFn: () => api<CrmTeamMember[]>("/admin/crm/team"),
  });
  const grouped = useMemo(
    () =>
      stages.reduce<Record<BusinessLeadStatus, LeadView[]>>(
        (all, stage) => {
          all[stage] = (leads.data || []).filter(
            (lead) => lead.status === stage,
          );
          return all;
        },
        {} as Record<BusinessLeadStatus, LeadView[]>,
      ),
    [leads.data],
  );

  async function move(
    lead: LeadView,
    status: BusinessLeadStatus,
    lostReason?: BusinessLeadLostReason,
    note = "",
  ) {
    if (!canTransitionLead(lead.status, status)) {
      toast.error("Bu aşama geçişine izin verilmiyor.");
      return;
    }
    if (status === "lost" && !lostReason) {
      setLossLead(lead);
      return;
    }
    setMoving(lead.id);
    try {
      await api(`/admin/crm/leads/${lead.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status,
          lost_reason: lostReason || null,
          lost_reason_note: note,
        }),
      });
      await qc.invalidateQueries({ queryKey: ["crm-leads"] });
      toast.success(`Talep “${CRM_STAGE_LABELS[status]}” aşamasına taşındı.`);
      setLossLead(null);
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Talep taşınamadı.");
    } finally {
      setMoving(null);
    }
  }

  function drop(event: DragEvent, status: BusinessLeadStatus) {
    event.preventDefault();
    const lead = leads.data?.find(
      (item) => item.id === event.dataTransfer.getData("text/crm-lead"),
    );
    if (lead && lead.status !== status) void move(lead, status);
  }

  return (
    <section className="crm-pipeline-view">
      <header className="crm-pipeline-header">
        <div>
          <span>SATIŞ SÜRECİ</span>
          <h2>Talep ve satış takibi</h2>
          <p>Kartları izin verilen bir sonraki aşamaya sürükleyin.</p>
        </div>
        <button
          className="admin-button primary"
          type="button"
          onClick={() => setCreateOpen(true)}
        >
          <Plus size={17} /> Manuel talep ekle
        </button>
      </header>
      {leads.isLoading ? (
        <div className="admin-empty">Talepler yükleniyor…</div>
      ) : null}
      {leads.error ? (
        <div className="admin-empty">{leads.error.message}</div>
      ) : null}
      <div className="crm-kanban" aria-label="Satış süreci panosu">
        {stages.map((stage) => (
          <section
            className={`crm-kanban-column stage-${stage}`}
            key={stage}
            onDragOver={(event) => event.preventDefault()}
            onDrop={(event) => drop(event, stage)}
          >
            <header>
              <strong>{CRM_STAGE_LABELS[stage]}</strong>
              <span>{grouped[stage]?.length || 0}</span>
            </header>
            <div className="crm-kanban-stack">
              {grouped[stage]?.map((lead) => (
                <article
                  className={moving === lead.id ? "is-moving" : ""}
                  draggable
                  onDragStart={(event) =>
                    event.dataTransfer.setData("text/crm-lead", lead.id)
                  }
                  key={lead.id}
                >
                  <div className="crm-card-top">
                    <span>{sourceLabels[lead.source]}</span>
                    {lead.open_task_count ? (
                      <b>
                        <Clock3 size={12} /> {lead.open_task_count} görev
                      </b>
                    ) : null}
                  </div>
                  <h3>{lead.customer_name}</h3>
                  <p>
                    {lead.event_type}
                    {lead.catalog_item_name
                      ? ` · ${lead.catalog_item_name}`
                      : ""}
                  </p>
                  <dl>
                    <div>
                      <Phone size={14} />
                      <span>{lead.customer_phone}</span>
                    </div>
                    <div>
                      <CalendarDays size={14} />
                      <span>
                        {lead.event_date
                          ? new Date(
                              `${lead.event_date}T12:00:00`,
                            ).toLocaleDateString("tr-TR")
                          : "Tarih belirlenmedi"}
                      </span>
                    </div>
                    <div>
                      <CircleDollarSign size={14} />
                      <span>Teklif bekleniyor</span>
                    </div>
                    <div>
                      <UserRound size={14} />
                      <span>{lead.assigned_to_name || "İşletme sahibi"}</span>
                    </div>
                  </dl>
                  {lead.status === "lost" && lead.lost_reason ? (
                    <p className="crm-loss-reason">
                      <AlertTriangle size={14} />{" "}
                      {
                        lossReasons.find(
                          ([value]) => value === lead.lost_reason,
                        )?.[1]
                      }
                    </p>
                  ) : null}
                  <CrmLeadOperations leadId={lead.id} team={team.data || []} />
                </article>
              ))}
            </div>
          </section>
        ))}
      </div>
      {createOpen ? (
        <ManualLeadDialog
          onClose={() => setCreateOpen(false)}
          onCreated={async () => {
            setCreateOpen(false);
            await qc.invalidateQueries({ queryKey: ["crm-leads"] });
          }}
        />
      ) : null}
      {lossLead ? (
        <LossDialog
          lead={lossLead}
          onClose={() => setLossLead(null)}
          onSave={(reason, note) => move(lossLead, "lost", reason, note)}
        />
      ) : null}
    </section>
  );
}

function ManualLeadDialog({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: () => Promise<void>;
}) {
  const [busy, setBusy] = useState(false);
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    const form = new FormData(event.currentTarget);
    try {
      await api("/admin/crm/leads", {
        method: "POST",
        body: JSON.stringify(Object.fromEntries(form)),
      });
      toast.success("Talep satış sürecine eklendi.");
      await onCreated();
    } catch (cause) {
      toast.error(cause instanceof Error ? cause.message : "Talep eklenemedi.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div
      className="business-crm-dialog-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="manual-lead-title"
    >
      <form className="business-crm-dialog crm-lead-dialog" onSubmit={submit}>
        <header>
          <div>
            <span>MANUEL TALEP</span>
            <h2 id="manual-lead-title">Müşteri talebi ekle</h2>
            <p>Telefon numarası mevcut müşterilerle eşleşme için kullanılır.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Kapat">
            <X />
          </button>
        </header>
        <div className="business-crm-form-grid">
          <Field name="customer_name" label="Müşteri adı" required />
          <Field name="customer_phone" label="Telefon" required />
          <Field name="customer_email" label="E-posta" type="email" />
          <label>
            <span>Talep kanalı</span>
            <select name="source" defaultValue="manual_phone">
              <option value="manual_phone">Telefon</option>
              <option value="manual_whatsapp">WhatsApp</option>
              <option value="manual_instagram">Instagram</option>
              <option value="manual_other">Diğer</option>
            </select>
          </label>
          <Field name="event_type" label="Organizasyon türü" required />
          <Field name="event_date" label="Organizasyon tarihi" type="date" />
          <Field name="city" label="Şehir" />
          <label className="wide">
            <span>Talep notu</span>
            <textarea name="message" rows={4} />
          </label>
        </div>
        <footer>
          <button className="admin-button" type="button" onClick={onClose}>
            Vazgeç
          </button>
          <button className="admin-button primary" disabled={busy}>
            {busy ? "Ekleniyor…" : "Talebi ekle"}
          </button>
        </footer>
      </form>
    </div>
  );
}

function LossDialog({
  lead,
  onClose,
  onSave,
}: {
  lead: LeadView;
  onClose: () => void;
  onSave: (reason: BusinessLeadLostReason, note: string) => void;
}) {
  const [reason, setReason] = useState<BusinessLeadLostReason>("price_high");
  const [note, setNote] = useState("");
  return (
    <div
      className="business-crm-dialog-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="loss-dialog-title"
    >
      <form
        className="business-crm-dialog crm-loss-dialog"
        onSubmit={(event) => {
          event.preventDefault();
          onSave(reason, note);
        }}
      >
        <header>
          <div>
            <span>KAYIP NEDENİ</span>
            <h2 id="loss-dialog-title">{lead.customer_name}</h2>
            <p>Raporların doğru olması için nedeni kaydedin.</p>
          </div>
          <button type="button" onClick={onClose} aria-label="Kapat">
            <X />
          </button>
        </header>
        <div className="business-crm-form-grid">
          <label className="wide">
            <span>Neden</span>
            <select
              value={reason}
              onChange={(event) =>
                setReason(event.target.value as BusinessLeadLostReason)
              }
            >
              {lossReasons.map(([value, label]) => (
                <option value={value} key={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
          {reason === "other" ? (
            <label className="wide">
              <span>Açıklama</span>
              <textarea
                required
                minLength={2}
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
            </label>
          ) : null}
        </div>
        <footer>
          <button className="admin-button" type="button" onClick={onClose}>
            Vazgeç
          </button>
          <button className="admin-button primary">Kaydet ve kaybet</button>
        </footer>
      </form>
    </div>
  );
}

function Field({
  name,
  label,
  type = "text",
  required,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
}) {
  return (
    <label>
      <span>{label}</span>
      <input name={name} type={type} required={required} />
    </label>
  );
}
