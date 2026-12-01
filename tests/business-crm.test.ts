import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  businessCrmExpenseInput,
  businessCrmJobInput,
  businessCrmPaymentInput,
  businessCrmTotals,
} from "../src/lib/business-crm";

const job = {
  business_type: "photography" as const,
  status: "scheduled" as const,
  title: "Ayşe ve Can düğün çekimi",
  customer_name: "Ayşe Yılmaz",
  customer_phone: "05551234567",
  customer_email: "ayse@example.com",
  event_type: "Düğün",
  event_date: "2027-06-12",
  start_time: "14:00",
  end_time: "20:00",
  venue: "Salon A",
  address: "Elazığ",
  gross_total_cents: 60_000_00,
  notes: "",
  details: { album: "30x60 albüm" },
};

test("business CRM jobs use supported types and integer VAT-inclusive cents", () => {
  assert.equal(businessCrmJobInput.safeParse(job).success, true);
  assert.equal(
    businessCrmJobInput.safeParse({ ...job, business_type: "florist" }).success,
    false,
  );
  assert.equal(
    businessCrmJobInput.safeParse({ ...job, gross_total_cents: 10.5 }).success,
    false,
  );
});

test("business CRM supports unlimited manual payment and job expense entries", () => {
  assert.equal(
    businessCrmPaymentInput.safeParse({
      amount_cents: 15_000_00,
      due_at: "2027-01-10",
      paid_at: "2027-01-10",
      method: "bank_transfer",
      note: "Kapora",
    }).success,
    true,
  );
  assert.equal(
    businessCrmExpenseInput.safeParse({
      name: "Albüm baskısı",
      category: "material",
      amount_cents: 5_000_00,
      paid_at: "2027-06-20",
      vendor: "Baskı A",
      note: "",
    }).success,
    true,
  );
  assert.equal(
    businessCrmExpenseInput.safeParse({
      name: "Geçersiz",
      category: "Baskı",
      amount_cents: 100,
      paid_at: "2027-06-20",
      vendor: "",
      note: "",
    }).success,
    false,
  );
  assert.deepEqual(
    businessCrmTotals({
      gross_total_cents: 60_000_00,
      payments: [
        { amount_cents: 15_000_00, paid_at: "2027-01-10" },
        { amount_cents: 20_000_00, paid_at: null },
      ],
      expenses: [{ amount_cents: 5_000_00 }],
    }),
    {
      paid_cents: 15_000_00,
      balance_cents: 45_000_00,
      expense_cents: 5_000_00,
      profit_cents: 55_000_00,
    },
  );
});

test("business CRM endpoints enforce owner scope and stay separate from wedding sales", () => {
  const handler = readFileSync("src/lib/server/handler.ts", "utf8");
  assert.match(handler, /route === "admin\/business-crm\/jobs"/);
  assert.match(handler, /canManagePartnerSettings\(user\)/);
  assert.match(handler, /collection<BusinessCrmJob>\("business_crm_jobs"\)/);
  assert.doesNotMatch(
    readFileSync("src/lib/business-crm.ts", "utf8"),
    /weddings|sales|BusinessLead/,
  );
});

test("business CRM exposes a dedicated dashboard and seven-column monthly calendar", () => {
  const page = readFileSync("src/app/admin/crm/page.tsx", "utf8");
  const css = readFileSync("src/components/admin/admin.css", "utf8");
  assert.match(page, /\["dashboard", "Genel bakış"\]/);
  assert.match(page, /\["pipeline", "Satış süreci"\]/);
  assert.match(page, /\["customers", "Müşteriler"\]/);
  assert.match(page, /function DashboardView/);
  assert.match(page, /label="Tahmini net kâr"/);
  assert.match(page, /money\(totals\.profit\)/);
  assert.match(page, /function CalendarView/);
  assert.match(page, /"Pzt"[\s\S]*?"Paz"/);
  assert.match(page, /setMonth\(new Date\(year, monthIndex \+ 1, 1\)\)/);
  assert.match(
    css,
    /\.calendar-month-grid\s*\{[\s\S]*?grid-template-columns:\s*repeat\(7,/,
  );
  assert.match(css, /\.business-crm-dashboard-grid/);
});
