import { z } from "zod";
import type { BusinessCrmJobStatus } from "./models";

export const BUSINESS_CRM_JOB_STATUSES = [
  "draft", "proposal", "confirmed", "scheduled", "in_progress",
  "delivery_pending", "completed", "postponed", "cancelled",
] as const;

export const BUSINESS_CRM_STATUS_LABELS: Record<BusinessCrmJobStatus, string> = {
  draft: "Taslak",
  proposal: "Teklif aşamasında",
  confirmed: "Onaylandı",
  scheduled: "Planlandı",
  in_progress: "Devam ediyor",
  delivery_pending: "Teslimat bekliyor",
  completed: "Tamamlandı",
  postponed: "Ertelendi",
  cancelled: "İptal edildi",
};

const details = z.record(z.string(), z.union([z.string().max(1000), z.number(), z.boolean(), z.null()])).default({});
export const businessCrmJobInput = z.object({
  business_type: z.enum(["photography", "venue", "planner", "bridal"]),
  status: z.enum(BUSINESS_CRM_JOB_STATUSES).default("draft"),
  title: z.string().trim().min(2).max(180),
  customer_name: z.string().trim().min(2).max(160),
  customer_phone: z.string().trim().max(30),
  customer_email: z.string().trim().email().max(254).or(z.literal("")),
  event_type: z.string().trim().min(2).max(100),
  event_date: z.string().date(),
  start_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).or(z.literal("")),
  end_time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/).or(z.literal("")),
  venue: z.string().trim().max(200).default(""),
  address: z.string().trim().max(500).default(""),
  gross_total_cents: z.number().int().min(0).max(1_000_000_000),
  notes: z.string().trim().max(4000).default(""),
  details,
}).strict();

export const businessCrmPaymentInput = z.object({
  amount_cents: z.number().int().positive().max(1_000_000_000),
  due_at: z.string().date(),
  paid_at: z.string().date().nullable().default(null),
  method: z.enum(["cash", "bank_transfer", "card", "other"]),
  note: z.string().trim().max(1000).default(""),
}).strict();

export const businessCrmExpenseInput = z.object({
  name: z.string().trim().min(2).max(180),
  category: z.enum(["personnel", "supplier", "transportation", "material", "other"]),
  amount_cents: z.number().int().positive().max(1_000_000_000),
  paid_at: z.string().date(),
  vendor: z.string().trim().max(180).default(""),
  note: z.string().trim().max(1000).default(""),
}).strict();

export function businessCrmTotals(job: { gross_total_cents: number; payments: Array<{ amount_cents: number; paid_at: string | null }>; expenses: Array<{ amount_cents: number }> }) {
  const paid_cents = job.payments.filter((item) => item.paid_at).reduce((sum, item) => sum + item.amount_cents, 0);
  const expense_cents = job.expenses.reduce((sum, item) => sum + item.amount_cents, 0);
  return { paid_cents, balance_cents: Math.max(0, job.gross_total_cents - paid_cents), expense_cents, profit_cents: job.gross_total_cents - expense_cents };
}
