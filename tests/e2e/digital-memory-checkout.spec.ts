import { expect, test } from "@playwright/test";
import { packageSnapshot } from "../../src/lib/qr-wedding-packages";

test("Misafir girişinden sonra Dijital Anı sepette ve taslaklarda bir kez görünür", async ({ page }) => {
  let signedIn = false;
  let saved: unknown;
  const requests: unknown[] = [];
  const account = { role: "customer", display_name: "Test", must_change_password: false };
  await page.route("**/api/auth/login", async (route) => {
    signedIn = true;
    await route.fulfill({ json: account });
  });
  await page.route("**/api/auth/me", (route) =>
    route.fulfill({ status: signedIn ? 200 : 401, json: signedIn ? account : {} }),
  );
  await page.route("**/api/admin/invitation-drafts", (route) =>
    route.fulfill({ json: { items: [] } }),
  );
  await page.route("**/api/cart", async (route) => {
    if (route.request().method() !== "POST")
      return route.fulfill({ json: saved ? [saved] : [] });
    const form = route.request().postDataJSON();
    requests.push(form);
    if (!signedIn) return route.fulfill({ status: 401, json: {} });
    saved = {
      id: "memory",
      product_name: "Fildişi Mühür",
      product_category: "qr-wedding-paketleri",
      package_snapshot: packageSnapshot(form.package_code),
      personalization: form,
    };
    await route.fulfill({ status: 201, json: saved });
  });
  await page.goto("/urunlerimiz/qr-wedding-paketleri/fildisi-muhur");
  const cookies = page.getByRole("button", { name: "Yalnızca zorunlu", exact: true });
  if (await cookies.isVisible()) await cookies.click();
  await page.locator('[name="bride_name"]').fill("Seher");
  await page.locator('[name="groom_name"]').fill("Muhammed");
  await page.locator('[name="event_date"]').fill("2030-06-12");
  await page.getByRole("button", { name: "Kaydet ve sepete ekle" }).click();
  await page.waitForURL("**/auth?*");
  await page.locator('input[type="email"]').fill("test@example.test");
  await page.locator("#auth-password").fill("TestPassword123!");
  await page.locator('button[type="submit"]').click();
  const title = page.getByText("Seher&Muhammed", { exact: true });
  await expect(title).toHaveCount(1);
  await expect(page).toHaveURL(/\/sepet$/);
  await page.reload();
  await expect(title).toHaveCount(1);
  await page.setExtraHTTPHeaders({ "x-shineqr-visual-qa": "role-panel-contract" });
  await page.goto("/admin/drafts");
  await expect(title).toHaveCount(1);
  expect(requests).toHaveLength(2);
  expect(requests[1]).toEqual(requests[0]);
});

test("Dijital Anı formu sepet ve ödeme ekranına taşınır", async ({ page }) => {
  let items: unknown[] = [];
  await page.route("**/api/cart", async (route) => {
    if (route.request().method() === "POST") {
      const form = route.request().postDataJSON();
      const item = {
        id: "memory",
        product_category: "qr-wedding-paketleri",
        collection_id: form.collection_id,
        package_snapshot: packageSnapshot(form.package_code),
        personalization: { ...form, resolved_copy: "Anılarımızı paylaşın." },
      };
      items = [item];
      await route.fulfill({ json: item });
    } else {
      await route.fulfill({ json: items });
    }
  });
  await page.route("**/api/checkout/summary", (route) =>
    route.fulfill({
      json: {
        items,
        pricing: { gross_cents: 0, net_cents: 0, vat_cents: 0 },
        customer: {
          full_name: "Test Kullanıcı",
          email: "test@example.test",
          phone: "",
        },
        blockers: { empty_cart: false, quote_only_items: false },
        payment_methods: {
          bank_transfer: { enabled: true },
          credit_card_3ds: { enabled: false },
        },
      },
    }),
  );
  await page.goto("/urunlerimiz/qr-wedding-paketleri/fildisi-muhur");
  const cookies = page.getByRole("button", {
    name: "Yalnızca zorunlu",
    exact: true,
  });
  if (await cookies.isVisible()) await cookies.click();
  await page.locator('[name="bride_name"]').fill("Seher");
  await page.locator('[name="groom_name"]').fill("Muhammed");
  await page.locator('[name="event_date"]').fill("2027-06-12");
  await page.getByRole("button", { name: "Kaydet ve sepete ekle" }).click();
  await expect(page.getByText("Seher&Muhammed", { exact: true })).toBeVisible();
  await expect(page.getByText(/Anılarımızı paylaşın/)).toBeVisible();
  await page.getByRole("link", { name: "Siparişi tamamla" }).click();
  const title = page.getByLabel("Organizasyon adı");
  await expect(title).toHaveValue("Seher&Muhammed");
  await expect(page.getByLabel("Etkinlik türü")).toHaveValue("Düğün");
  await expect(page.getByLabel("Etkinlik tarihi")).toHaveValue("2027-06-12");
  await title.fill("Seher ve Muhammed");
  await page.getByLabel("Şehir").fill("İstanbul");
  await expect(title).toHaveValue("Seher ve Muhammed");
});

test("physical invitation quote shows payment instructions only after acceptance", async ({ page }) => {
  const item = {
    id: "physical-item",
    product_category: "fiziksel-davetiyeler",
    product_snapshot: { name: "Altın Damask", image: "/logo.png" },
    personalization: {
      bride_name: "Deniz", groom_name: "Eren", event_type: "Düğün",
      event_date: "2030-06-15", invitation_quantity: 100, venue: "Test Salonu",
    },
  };
  const order = {
    id: "quote-order", order_number: "SHQ-TEST", payment_method: "bank_transfer",
    payment_status: "pending", cart_snapshot: [item], organization: { title: "Deniz & Eren" },
  };
  await page.route("**/api/cart", route => route.fulfill({ json: [item] }));
  await page.route("**/api/checkout/summary?physical=physical-item", route => route.fulfill({
    json: {
      items: [item], pricing: { gross_cents: 0, net_cents: 0, vat_cents: 0 },
      customer: { full_name: "Test Kullanıcı", email: "test@example.test", phone: "05551234567" },
      blockers: { empty_cart: false, quote_only_items: false },
      payment_methods: { bank_transfer: { enabled: true }, online_link: { enabled: false } },
    },
  }));
  await page.route("**/api/checkout/orders", async route => {
    const request = route.request().postDataJSON();
    expect(request.physical_item_id).toBe(item.id);
    expect(request.consents).toBeUndefined();
    await route.fulfill({ json: { order: { ...order, status: "awaiting_quote" } } });
  });
  const priced = { ...order, status: "quote_ready", gross_cents: 120000 };
  await page.route("**/api/checkout/orders/quote-order", route => route.fulfill({ json: { order: priced } }));
  await page.route("**/api/checkout/orders/quote-order/accept-quote", async route => {
    expect(route.request().postDataJSON()).toEqual({
      gross_cents: 120000, consents: { preliminary_information: true, distance_sales: true, privacy_notice: true },
    });
    await route.fulfill({ json: { order: { ...priced, status: "awaiting_transfer" }, bank_transfer: { configured: false } } });
  });
  await page.goto("/sepet");
  const cookies = page.getByRole("button", { name: "Yalnızca zorunlu", exact: true });
  if (await cookies.isVisible()) await cookies.click();
  await page.getByRole("link", { name: "Altın Damask için teklif iste" }).click();
  await expect(page.getByLabel("Organizasyon adı")).toHaveValue("Deniz & Eren");
  await page.getByLabel("Şehir").fill("Elazığ");
  await page.getByLabel("Fatura adresi").fill("Test Mahallesi Elazığ");
  await page.locator('[name="privacy_notice"]').check();
  await page.getByRole("button", { name: "Teklif iste" }).click();
  await expect(page.getByText("Teklif talebiniz alındı.")).toBeVisible();
  await expect(page.getByText("Ödenecek tutar")).toHaveCount(0);
  await page.goto("/checkout?order=quote-order");
  await expect(page.getByText(/KDV dâhil toplam/)).toBeVisible();
  for (const name of ["preliminary_information", "distance_sales", "privacy_notice"]) {
    await page.locator(`[name="${name}"]`).check();
  }
  await page.getByRole("button", { name: "Teklifi kabul et" }).click();
  await expect(page.getByText("Ödenecek tutar")).toBeVisible();
});
