import { expect, test } from "@playwright/test";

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
