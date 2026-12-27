import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

async function mockFinance(page: Page, partner = false) {
  await page.setExtraHTTPHeaders({ "x-shineqr-visual-qa": "role-panel-contract" });
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    const body = path === "/api/auth/me"
      ? { id: "test", display_name: "ShineQR", role: partner ? "partner" : "platform", staff_role: partner ? "partner_owner" : "platform_admin", disabled: false }
      : path === "/api/admin/finance/dashboard" ? {
        sales: 120000, paid: 10000, planned: 5000, commission: 15000, count: 1,
        accounts: [{ name: "Banka", paid: 10000, planned: 5000 }],
      } : path === "/api/admin/finance/commission-partners" ? [
        { id: "business", name: "Örnek İşletme" },
      ] : path === "/api/admin/finance/sales" ? [
        { id: "sale", wedding_id: "event", title: "Test düğünü", gross_cents: 120000, status: "draft", partner_id: "platform" },
        { id: "legacy", wedding_id: "old", title: "Eski satış", gross_cents: 750000, status: "paid",
          partner_id: "platform", commission_partner_id: "platform", commission_cents: 187500, commission_rate_bps: 3000 },
      ] : path === "/api/admin/finance/orders" ? {
        platform: !partner, code: partner ? "ELAZIG" : null, partners: [{ id: "1", name: "Örnek İşletme" }],
        items: [{ id: "a", order_number: "SHQ-123", created_at: "2026-12-01T12:00:00Z", status: "paid", gross_cents: 120000,
          partner_reference: { partner_id: "1", partner_name: "Örnek İşletme", code: "ELAZIG" },
          referral_commission: { amount_cents: 15000, eligible_net_cents: 100000, rate_bps: 1500 } }],
        totals: [{ status: "paid", count: 1, gross: 120000, commission: 15000 }],
      } : path === "/api/admin/notifications" ? { items: [], total: 0 } : [];
    await route.fulfill({ status: 200, json: body });
  });
}

test("business sees its referral code and commission without expense controls", async ({ page }) => {
  await mockFinance(page, true);
  await page.goto("/admin/finance");
  await expect(page.getByText("Kodu kopyala")).toBeVisible();
  await expect(page.getByRole("link", { name: /ref=ELAZIG/ })).toBeVisible();
  await expect(page.getByText("Giderler")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Ödemeyi doğrula" })).toHaveCount(0);
  await expect(page.getByText("SHQ-123")).toBeVisible();
});

test("finance shows orders, referral commission and manual expenses", async ({ page }, testInfo) => {
  await mockFinance(page);
  await page.goto("/admin/finance-center");
  await expect(page.getByRole("heading", { name: "Finans", exact: true })).toBeVisible();
  await expect(page.getByText("Toplam satış")).toBeVisible();
  await expect(page.getByText("Toplam gider")).toBeVisible();
  await expect(page.getByText("Banka")).toBeVisible();
  await expect(page.getByText(/950,00/)).toBeVisible();
  const cookieChoice = page.getByRole("button", { name: /yalnızca zorunlu/i });
  if (await cookieChoice.isVisible()) await cookieChoice.click();
  await page.screenshot({ path: testInfo.outputPath("finance.png"), fullPage: true });
  await page.getByRole("button", { name: "Organizasyon satışları" }).click();
  const oldSale = page.getByRole("article").filter({ hasText: "Eski satış" });
  await expect(oldSale).toContainText("Komisyonsuz satış");
  await expect(oldSale).not.toContainText("%30");
  await expect(oldSale).not.toContainText("1.875,00");
  await page.getByRole("button", { name: "Ödemeyi doğrula" }).click();
  const business = page.getByLabel("Komisyon alacak işletme");
  await expect(business).toHaveValue("");
  await business.selectOption("business");
  await page.getByLabel("İşlem referansı").fill("TEST-123");
  const confirmation = page.waitForRequest("**/api/admin/sales/sale/confirm-payment");
  await page.getByRole("button", { name: "Tam ödemeyi onayla" }).click();
  expect((await confirmation).postDataJSON().commission_partner_id).toBe("business");
  await page.getByRole("button", { name: "Siparişler", exact: true }).click();
  await expect(page.getByText("SHQ-123")).toBeVisible();
  await page.getByRole("button", { name: "İşletme komisyonları" }).click();
  await expect(page.getByText(/%15 ·/)).toBeVisible();
  await page.getByRole("button", { name: "Giderler" }).click();
  await page.getByRole("button", { name: "Gider ekle" }).click();
  await expect(page.getByLabel("Gider adı")).toBeVisible();
  await page.getByLabel("Gider hesabı").fill("Banka");
  await page.getByLabel("Gider belgesi").setInputFiles({
    name: "test.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n%%EOF"),
  });
  await page.getByLabel("Gider adı").fill("Kargo");
  await page.getByLabel("Kategori").fill("Teslimat");
  await page.getByLabel("Tutar (₺)").fill("100,25");
  const request = page.waitForRequest((req) => req.url().includes("/finance/expenses") && req.method() === "POST");
  await page.getByRole("button", { name: "Kaydet" }).click();
  const submitted = await request;
  expect(submitted.headers()["content-type"]).toContain("multipart/form-data");
  expect(submitted.postData()).toContain("test.pdf");
  expect(submitted.postData()).toContain('"payment_account":"Banka"');
  expect(submitted.postData()).toContain('"amount_cents":10025');
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  const results = await new AxeBuilder({ page }).include("main").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
  expect(results.violations.filter((item) => item.impact === "critical" || item.impact === "serious")).toEqual([]);
});
