import { expect, test } from "@playwright/test";

test("Favoriler ve Sepet panelleri sayfadan ayrılmadan ürünleri günceller", async ({ page, baseURL }) => {
  await page.context().addCookies([{
    name: "shineqr_consent",
    value: encodeURIComponent(JSON.stringify({ necessary: true, analytics: false, marketing: false, version: 1 })),
    url: baseURL!,
  }]);
  const account = { role: "customer", display_name: "Test" };
  const favorites = [{
    id: "favorite", category: "qr-wedding-paketleri", product_slug: "fildisi-muhur",
    product_key: "qr-wedding-paketleri:fildisi-muhur",
  }];
  const cart = [
    {
      id: "memory", product_category: "qr-wedding-paketleri", product_name: "Fildişi Mühür",
      collection_id: "fildisi-muhur-sunum-v1", package_snapshot: { name: "Dijital Anı", gross_cents: 120000 },
      personalization: { event_type: "düğün", bride_name: "Deniz", groom_name: "Eren" },
    },
    {
      id: "physical", product_category: "fiziksel-davetiyeler",
      product_snapshot: { name: "Altın Damask", image: "/brand/shineqr-lockup.png" },
      personalization: { invitation_quantity: 100 },
    },
  ];
  await page.route("**/api/auth/me", route => route.fulfill({ json: account }));
  await page.route("**/api/favorites", route => {
    if (route.request().method() === "DELETE") {
      favorites.pop();
      return route.fulfill({ json: { ok: true } });
    }
    return route.fulfill({ json: favorites });
  });
  await page.route("**/api/cart", route => route.fulfill({ json: cart }));
  await page.route("**/api/cart/physical", route => {
    cart.pop();
    return route.fulfill({ json: { ok: true } });
  });
  await page.goto("/urunlerimiz");
  const header = page.locator("header").first();
  await header.getByRole("button", { name: "Favorilerim", exact: true }).click();
  const panel = page.getByRole("dialog", { name: "Favorilerim" });
  await expect(panel.getByRole("link", { name: /Fildişi Mühür/ })).toHaveAttribute("href", "/urunlerimiz/qr-wedding-paketleri/fildisi-muhur");
  await panel.getByRole("button", { name: "Fildişi Mühür favorilerden çıkar" }).click();
  await expect(panel.getByText("Favorileriniz henüz boş.")).toBeVisible();
  await page.keyboard.press("Escape");
  await header.getByRole("button", { name: "Sepeti aç" }).click();
  const bag = page.getByRole("dialog", { name: "Sepetim" });
  await expect(bag.getByText("100 adet")).toBeVisible();
  await expect(bag.getByRole("link", { name: "Sepeti görüntüle" })).toHaveAttribute("href", "/sepet");
  await expect(bag.getByRole("link", { name: "Siparişi tamamla" })).toHaveCount(0);
  await bag.getByRole("button", { name: "Altın Damask sepetten çıkar" }).click();
  await expect(bag.getByRole("link", { name: "Siparişi tamamla" })).toHaveAttribute("href", "/checkout");
  await expect(bag.getByText("Toplam · KDV dâhil")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page).toHaveURL(/\/urunlerimiz$/);
  if (await header.getByRole("button", { name: "Menüyü aç" }).isVisible()) {
    await header.getByRole("button", { name: "Menüyü aç" }).click();
    await page.getByRole("dialog", { name: "Mobil menü" }).getByRole("button", { name: "Sepet" }).click();
    await expect(bag.getByText("Deniz&Eren")).toBeVisible();
    await bag.getByRole("button", { name: "Paneli kapat" }).click();
    await expect(bag).toBeHidden();
  }
});

test("Misafir seçimi girişten sonra hesaba kaydedilir ve detaydan kaldırılır", async ({ page }) => {
  let signedIn = false;
  let favorites: unknown[] = [];
  const account = { role: "customer", display_name: "Test", must_change_password: false };
  await page.route("**/api/auth/login", async (route) => {
    signedIn = true;
    await route.fulfill({ json: account });
  });
  await page.route("**/api/auth/me", (route) =>
    route.fulfill({ status: signedIn ? 200 : 401, json: signedIn ? account : {} }),
  );
  await page.route("**/api/favorites", async (route) => {
    if (!signedIn) return route.fulfill({ status: 401, json: {} });
    const request = route.request();
    if (request.method() === "GET") return route.fulfill({ json: favorites });
    if (request.method() === "DELETE") {
      expect(request.postDataJSON()).toEqual({ product_key: "qr-wedding-paketleri:fildisi-muhur" });
      favorites = [];
      return route.fulfill({ json: { ok: true } });
    }
    const selection = request.postDataJSON();
    expect(selection).toEqual({ category: "qr-wedding-paketleri", product_slug: "fildisi-muhur" });
    const item = { ...selection, id: "favorite", product_key: "qr-wedding-paketleri:fildisi-muhur" };
    favorites.push(item);
    await route.fulfill({ status: 201, json: item });
  });
  await page.goto("/urunlerimiz");
  const cookies = page.getByRole("button", { name: "Yalnızca zorunlu", exact: true });
  if (await cookies.isVisible()) await cookies.click();
  const memory = page.getByRole("region", { name: "Dijital Anı" });
  const heart = memory.getByRole("button", { name: /Fildişi Mühür tasarımını favorilere ekle/ });
  await heart.click();
  await page.waitForURL("**/auth?*");
  await page.locator('input[type="email"]').fill("test@example.test");
  await page.locator("#auth-password").fill("TestPassword123!");
  await page.locator('button[type="submit"]').click();
  await expect(page).toHaveURL(/\/favoriler$/);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Fildişi Mühür" })).toHaveCount(1);
  await page.getByRole("link", { name: "Ürünü görüntüle" }).click();
  const remove = page.getByRole("button", { name: "Favorilerden kaldır", exact: true });
  await expect(remove).toHaveAttribute("aria-pressed", "true");
  await remove.click();
  await expect(page.getByRole("button", { name: "Favorilere ekle", exact: true })).toHaveAttribute("aria-pressed", "false");
  await page.goto("/favoriler");
  await expect(page.getByText("Henüz favoriniz bulunmuyor.")).toBeVisible();
  await page.goto("/urunlerimiz");
  await heart.click();
  await expect(memory.getByRole("button", { name: /Fildişi Mühür tasarımını favorilerden kaldır/ }))
    .toHaveAttribute("aria-pressed", "true");
  await page.goto("/favoriler");
  await page.getByRole("button", { name: "Favoriden çıkar" }).click();
  await expect(page.getByText("Henüz favoriniz bulunmuyor.")).toBeVisible();
  expect(favorites).toHaveLength(0);
});
