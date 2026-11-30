import { z } from "zod";
import type { BusinessLeadStatus, CrmTaskStatus } from "./models";

export const publicLeadInput = z
  .object({
    idempotency_key: z.string().uuid(),
    catalog_item_id: z.string().uuid().nullable().default(null),
    customer_name: z.string().trim().min(2).max(120),
    customer_email: z.string().trim().email().max(254),
    customer_phone: z.string().regex(/^0[0-9]{10}$/),
    event_type: z.string().trim().min(2).max(80),
    event_date: z.string().date().or(z.literal("")).default(""),
    city: z.string().trim().min(2).max(100),
    message: z.string().trim().max(2000).default(""),
    contact_preference: z.enum(["phone", "email", "whatsapp"]),
    privacy_notice_accepted: z.literal(true),
    marketing_consent: z.boolean().default(false),
  })
  .strict();

export const leadStatusInput = z
  .object({
    status: z.enum([
      "new",
      "contacted",
      "meeting",
      "quote_preparing",
      "quote_sent",
      "won",
      "lost",
    ]),
    lost_reason: z
      .enum([
        "price_high",
        "date_unavailable",
        "competitor",
        "customer_cancelled",
        "unreachable",
        "other",
      ])
      .nullable()
      .optional(),
    lost_reason_note: z.string().trim().max(500).default(""),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.status === "lost" && !value.lost_reason)
      context.addIssue({ code: "custom", path: ["lost_reason"], message: "Kaybedilen talep için neden seçimi zorunludur." });
    if (value.lost_reason === "other" && value.lost_reason_note.length < 2)
      context.addIssue({ code: "custom", path: ["lost_reason_note"], message: "Diğer kayıp nedeni açıklanmalıdır." });
  });

export const manualLeadInput = z
  .object({
    customer_name: z.string().trim().min(2).max(120),
    customer_phone: z.string().trim().min(10).max(24),
    customer_email: z.string().trim().email().max(254).or(z.literal("")),
    source: z.enum(["manual_phone", "manual_whatsapp", "manual_instagram", "manual_other"]),
    event_type: z.string().trim().min(2).max(80),
    event_date: z.string().date().or(z.literal("")),
    city: z.string().trim().max(100).default(""),
    message: z.string().trim().max(2000).default(""),
  })
  .strict();

export function normalizeCustomerPhone(value: string) {
  const digits = value.replace(/\D/g, "");
  if (digits.startsWith("0090") && digits.length === 14) return `0${digits.slice(4)}`;
  if (digits.startsWith("90") && digits.length === 12) return `0${digits.slice(2)}`;
  if (digits.length === 10) return `0${digits}`;
  return digits;
}

export const leadAssignmentInput = z
  .object({ assigned_to: z.string().uuid().nullable() })
  .strict();

export const crmActivityInput = z
  .object({
    type: z.enum(["note", "call", "email", "meeting"]),
    content: z.string().trim().min(2).max(4000),
    occurred_at: z.string().datetime().optional(),
  })
  .strict();

export const crmTaskInput = z
  .object({
    lead_id: z.string().uuid(),
    title: z.string().trim().min(2).max(180),
    description: z.string().trim().max(2000).default(""),
    priority: z.enum(["low", "normal", "high"]).default("normal"),
    due_at: z.string().datetime().nullable().default(null),
    assigned_to: z.string().uuid().nullable().default(null),
  })
  .strict();

export const crmTaskUpdateInput = z
  .object({
    title: z.string().trim().min(2).max(180).optional(),
    description: z.string().trim().max(2000).optional(),
    priority: z.enum(["low", "normal", "high"]).optional(),
    due_at: z.string().datetime().nullable().optional(),
    assigned_to: z.string().uuid().nullable().optional(),
    status: z.enum(["todo", "in_progress", "done", "cancelled"]).optional(),
  })
  .strict()
  .refine((value) => Object.keys(value).length > 0, {
    message: "En az bir görev alanı güncellenmelidir.",
  });

const transitions: Record<BusinessLeadStatus, readonly BusinessLeadStatus[]> = {
  new: ["contacted", "lost"],
  contacted: ["meeting", "lost"],
  meeting: ["quote_preparing", "lost"],
  quote_preparing: ["quote_sent", "lost"],
  quote_sent: ["contacted", "won", "lost"],
  won: [],
  lost: ["contacted"],
};

export function canTransitionLead(
  from: BusinessLeadStatus,
  to: BusinessLeadStatus,
) {
  return from === to || transitions[from].includes(to);
}

const taskTransitions: Record<CrmTaskStatus, readonly CrmTaskStatus[]> = {
  todo: ["in_progress", "done", "cancelled"],
  in_progress: ["todo", "done", "cancelled"],
  done: ["todo"],
  cancelled: ["todo"],
};

export function canTransitionCrmTask(from: CrmTaskStatus, to: CrmTaskStatus) {
  return from === to || taskTransitions[from].includes(to);
}

export const CRM_TASK_STATUS_LABELS: Record<CrmTaskStatus, string> = {
  todo: "Yapılacak",
  in_progress: "Devam ediyor",
  done: "Tamamlandı",
  cancelled: "İptal edildi",
};

export const CRM_STAGE_LABELS: Record<BusinessLeadStatus, string> = {
  new: "Yeni talep",
  contacted: "İletişime geçildi",
  meeting: "Görüşme",
  quote_preparing: "Teklif hazırlandı",
  quote_sent: "Teklif gönderildi",
  won: "Kazanıldı",
  lost: "Kaybedildi",
};
