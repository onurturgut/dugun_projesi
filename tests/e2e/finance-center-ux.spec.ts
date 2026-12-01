import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const sales = {
  items: [
    {
      id: "sale-new",
      partner_id: "partner-kerem",
      partner_name: "Botanik Kerem Garden",
      wedding_id: "event-1",
      wedding_title: "Ayşe & Emre Düğünü",
      package_code: "plan-2",
      status: "draft",
      period: "2026-12",
      occurred_at: "2026-12-01T09:00:00.000Z",
      recorded_at: "2026-12-01T09:00:00.000Z",
      gross_cents: 350000,
      net_cents: 291667,
      vat_cents: 58333,
      commission_cents: 29167,
      platform_cents: 262500,
      paid_cents: 70000,
      due_at: "2026-12-08T09:00:00.000Z",
      detail: {
        customer_name: "Ayşe Yılmaz",
        customer_email: "ayse@example.com",
        couple: "Ayşe & Emre",
        wedding_date: "2027-06-14T17:00:00.000Z",
        venue: "Botanik Kerem Garden",
        organizer_name: "Onur Organizasyon",
        organizer_email: null,
        organizer_partner_name: "Botanik Kerem Garden",
        organizer_partner_phone: "0538 868 02 50",
        organizer_partner_address: "Elazığ",
        photographers: [],
        package_name: "Zarif Anılar Paketi",
        add_ons: [{ name: "Karşılama tabelası", quantity: 1, line_gross_cents: 50000, effect_type: null }],
        custom_design_requested: false,
        design: null,
      },
    },
    {
      id: "sale-overdue",
      partner_id: "partner-onur",
      partner_name: "Onur Organizasyon",
      wedding_id: "event-2",
      wedding_title: "Selin & Can Nişanı",
      package_code: "plan-3",
      status: "draft",
      period: "2026-11",
      occurred_at: "2026-11-12T09:00:00.000Z",
      recorded_at: "2026-11-12T09:00:00.000Z",
      gross_cents: 550000,
      net_cents: 458333,
      vat_cents: 91667,
      commission_cents: 45833,
      platform_cents: 412500,
      paid_cents: 150000,
      due_at: "2026-11-24T09:00:00.000Z",
      detail: {
        customer_name: "Selin Kaya",
        customer_email: "selin@example.com",
        couple: "Selin & Can",
        wedding_date: "2027-04-20T17:00:00.000Z",
        venue: "Elazığ",
        organizer_name: "Onur Organizasyon",
        organizer_email: null,
        organizer_partner_name: "Onur Organizasyon",
        organizer_partner_phone: null,
        organizer_partner_address: "Elazığ",
        photographers: [],
        package_name: "Sonsuz Hatıralar Paketi",
        add_ons: [],
        custom_design_requested: false,
        design: null,
      },
    },
  ],
  totals: { paid_sales: 0, draft_sales: 2, draft_gross_cents: 900000, gross_cents: 0, net_cents: 0, commission_cents: 0, platform_cents: 0 },
};

async function mockFinance(page: Page) {
  await page.setExtraHTTPHeaders({ "x-shineqr-visual-qa": "role-panel-contract" });
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    const body = path === "/api/auth/me"
      ? { id: "platform-admin", email: "admin@shineqr.test", display_name: "ShineQR Yönetimi", role: "platform", staff_role: "platform_admin", disabled: false }
      : path === "/api/admin/sales"
        ? sales
        : path === "/api/admin/notifications"
          ? { items: [], total: 0 }
        : path === "/api/admin/sales/partner-summary"
          ? { generated_at: new Date().toISOString(), items: [] }
          : path === "/api/admin/photographer-payout-reconciliation"
            ? { generated_at: new Date().toISOString(), ready_to_pay: { count: 0, gross_cents: 0 }, paid: { count: 0, gross_cents: 0 }, anomalies: [] }
            : [];
    await route.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify(body) });
  });
}

test("finance receivables workspace is readable and accessible", async ({ page }, testInfo) => {
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  page.on("pageerror", (error) => pageErrors.push(error.stack || error.message));
  page.on("console", (message) => { if (message.type() === "error") consoleErrors.push(message.text()); });
  await mockFinance(page);
  await page.goto("/admin/finance?section=receivables");
  await expect(page.getByRole("heading", { name: "Finans Merkezi" })).toBeVisible();
  await page.waitForTimeout(2_000);
  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
  await expect(page.getByText("Organizasyon alacak takibi")).toBeVisible();
  const cookieChoice = page.getByRole("button", { name: /yalnızca zorunlu/i });
  if (await cookieChoice.isVisible()) await cookieChoice.click();
  await page.screenshot({ path: testInfo.outputPath("finance-receivables.png"), fullPage: true });
  await page.getByRole("button", { name: /finans detayını incele/i }).first().click();
  await expect(page.getByRole("dialog", { name: /Ayşe & Emre Düğünü/i })).toBeVisible();
  await page.getByRole("button", { name: "Kapat", exact: true }).click();
  await expect(page.getByRole("dialog", { name: /Ayşe & Emre Düğünü/i })).toHaveCount(0);
  const results = await new AxeBuilder({ page }).include("main").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.filter((item) => item.impact === "critical" || item.impact === "serious")).toEqual([]);
});
