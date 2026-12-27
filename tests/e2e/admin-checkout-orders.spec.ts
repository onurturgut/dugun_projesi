import { expect, test } from "@playwright/test";

test("a Digital Memory order keeps its submitted form visible after payment confirmation", async ({
  page,
}) => {
  const id = "5ceb8c90-6912-4bea-82ba-b05ce9bc668c";
  const order = {
    id,
    order_number: "SHQ-20261222-TEST",
    status: "awaiting_transfer",
    payment_status: "pending",
    payment_method: "bank_transfer",
    gross_cents: 250000,
    net_cents: 208333,
    vat_cents: 41667,
    created_at: "2026-12-22T09:00:00.000Z",
    customer: { full_name: "Test Müşteri", email: "test@example.test" },
    organization: { title: "Test Organizasyonu", event_type: "Düğün" },
    partner_reference: { code: "ornek-studyo", partner_name: "Örnek Stüdyo" },
    cart_snapshot: [
      {
        id: "digital-memory-item",
        product_category: "qr-wedding-paketleri",
        collection_id: "fildisi-muhur-sunum-v1",
        product_slug: "fildisi-muhur-sunum-v1",
        package_snapshot: { name: "Dijital Anı paketi" },
        personalization: {
          qr_orientation: "vertical",
          event_type: "düğün",
          bride_name: "Defne",
          groom_name: "Deniz",
          event_date: "2027-06-18",
          resolved_copy: "Anılarımızı bizimle paylaşın.",
        },
      },
      {
        id: "second-digital-memory-item",
        product_category: "qr-wedding-paketleri",
        collection_id: "gumus-zambak-sunum-v2",
        product_slug: "gumus-zambak-sunum-v2",
        product_name: "Gümüş Zambak",
        package_snapshot: { name: "Dijital Anı paketi" },
        personalization: { qr_orientation: "horizontal" },
      },
    ],
  };
  let reference = "";
  let organizationId: string | undefined;
  const currentOrder = () =>
    reference
      ? {
          ...order,
          status: "paid",
          payment_status: "paid",
          digital_memory_organization_id: organizationId,
          transfer_confirmation: { reference, confirmed_at: order.created_at },
        }
      : order;

  await page.context().setExtraHTTPHeaders({
    "x-shineqr-visual-qa": "role-panel-contract",
  });
  await page.route("**/api/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/api/auth/me")
      return route.fulfill({
        json: {
          id: "test-platform",
          email: "admin@example.test",
          role: "platform",
          staff_role: "platform_admin",
          display_name: "Test Yönetici",
        },
      });
    if (path === "/api/admin/checkout-orders")
      return route.fulfill({ json: { items: [currentOrder()], pages: 1 } });
    if (path === "/api/admin/notifications")
      return route.fulfill({ json: { items: [], total: 0 } });
    if (
      path === `/api/admin/checkout-orders/${id}/organization` &&
      route.request().method() === "POST"
    ) {
      organizationId = id;
      return route.fulfill({ json: { organization_id: id } });
    }
    if (path === `/api/admin/checkout-orders/${id}`) {
      if (route.request().method() === "POST") {
        reference = route.request().postDataJSON().reference;
        return route.fulfill({ json: { ok: true } });
      }
      return route.fulfill({ json: currentOrder() });
    }
    return route.fulfill({ json: {} });
  });

  await page.goto("/admin/checkout-orders");
  await page.getByRole("button", { name: "Yalnızca zorunlu" }).click();
  await expect(
    page.getByRole("heading", { name: "Siparişler", exact: true }),
  ).toBeVisible();
  await expect(page.getByText("test@example.test")).toBeVisible();
  await expect(page.getByText(/Partner · Örnek Stüdyo/)).toBeVisible();
  await expect(
    page.getByText(/Fildişi Mühür · Dijital Anı paketi · QR yönü Dikey/),
  ).toBeVisible();
  await expect(
    page.getByText(/Gümüş Zambak · Dijital Anı paketi · QR yönü Yatay/),
  ).toBeVisible();
  await page.getByRole("link", { name: "Ödemeyi doğrula" }).click();
  await expect(page).toHaveURL(new RegExp(`/admin/checkout-orders/${id}$`), { timeout: 60_000 });
  const formDetails = page.getByRole("region", {
    name: "Dijital Anı form bilgileri",
  });
  await expect(
    formDetails.getByText("Anılarımızı bizimle paylaşın."),
  ).toBeVisible();
  await page.getByLabel("Banka işlem referansı").fill("BANKA-123");
  await page.getByRole("button", { name: "Ödemeyi doğrula" }).click();
  await expect(
    page.getByRole("status").filter({ hasText: "Ödeme doğrulandı." }),
  ).toBeVisible();
  await expect(page.getByText("BANKA-123")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Ödemeyi doğrula" }),
  ).toHaveCount(0);
  await page.getByRole("link", { name: "Siparişlere dön" }).click();
  await page.getByRole("link", { name: "Form bilgilerini gör" }).click();
  await page.getByRole("button", { name: "Organizasyonu oluştur" }).click();
  await expect(
    page.getByRole("link", { name: "Organizasyonu aç" }),
  ).toHaveAttribute("href", `/admin/${id}`);
  await expect(
    page.getByRole("button", { name: "Organizasyonu oluştur" }),
  ).toHaveCount(0);
  await expect(
    formDetails.getByRole("heading", { name: "Fildişi Mühür" }),
  ).toBeVisible();
  await expect(
    formDetails.getByRole("heading", { name: "Gümüş Zambak" }),
  ).toBeVisible();
  await expect(formDetails.getByText("Yatay", { exact: true })).toBeVisible();
  for (const value of [
    "Defne",
    "Deniz",
    "Dikey",
    "2027-06-18",
    "Anılarımızı bizimle paylaşın.",
  ])
    await expect(formDetails.getByText(value, { exact: true })).toBeVisible();
});
