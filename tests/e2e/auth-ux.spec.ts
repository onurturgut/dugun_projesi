import { expect, test } from "@playwright/test";

test.beforeEach(async ({ page, baseURL }) => {
  await page.context().addCookies([{
    name: "shineqr_consent",
    value: encodeURIComponent(JSON.stringify({ necessary: true, analytics: false, marketing: false, version: 1 })),
    url: baseURL!,
  }]);
});

test("Auth theme, keyboard tabs, password visibility and reset return path", async ({ page }) => {
  await page.goto("/auth?returnTo=%2Fsepet");
  await page.getByRole("button", { name: "Gece moduna geç" }).click();
  await page.reload();
  await expect(page.getByRole("button", { name: "Gündüz moduna geç" })).toBeVisible();
  const heading = page.getByRole("heading", { name: "Tekrar hoş geldiniz." });
  await expect(heading).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(page.locator("main > div").first()).toHaveCSS("background-color", "rgb(24, 33, 38)");
  await expect(page.locator("#auth-password")).toHaveCSS("color", "rgb(255, 255, 255)");
  await page.getByRole("tab", { name: "Giriş Yap" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("tab", { name: "Kayıt Ol" })).toBeFocused();
  await expect(page.locator("#register-password")).toHaveCSS("color", "rgb(255, 255, 255)");
  await expect(page.getByRole("button", { name: "Hesap oluştur", exact: true })).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  const password = page.locator("#auth-password");
  await page.getByRole("button", { name: "Parolayı göster" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await page.getByRole("link", { name: "Parolamı unuttum" }).click();
  await page.waitForURL("**/auth/reset-password?*");
  await expect(page.getByRole("heading", { name: "Parolanızı yenileyin." })).toBeVisible();
  await page.getByRole("link", { name: "Giriş ekranına dön" }).click();
  await expect(page).toHaveURL(/\/auth\?returnTo=%2Fsepet$/);
});

test("Auth registration, business linking and two-step verification fit the screen", async ({ page }) => {
  await page.route("**/api/auth/login", route => route.fulfill({ status: 428, json: { error: "Doğrulama gerekli" } }));
  await page.goto("/auth");
  await page.waitForLoadState("networkidle");
  await page.locator('input[type="email"]').fill("test@example.test");
  await page.locator("#auth-password").fill("TestPassword123!");
  await page.locator('button[type="submit"]').click();
  const code = page.getByLabel("6 haneli doğrulama kodu");
  await expect(code).toBeFocused();
  await code.fill("123456");
  await expect(page.getByRole("button", { name: "Kodu doğrula" })).toBeEnabled();
  await page.getByRole("button", { name: "Farklı hesap kullan" }).click();
  await page.getByRole("tab", { name: "Kayıt Ol" }).click();
  await page.getByRole("link", { name: "İşletme hesabı oluştur veya işletmeni bağla" }).click();
  await page.getByRole("button", { name: "İşletmeyi bağla" }).click();
  await expect(page.getByLabel("Kayıt bağlantısı veya kodu")).toBeVisible();
  await expect(page.getByRole("button", { name: "Bağlantı talebi gönder" })).toBeDisabled();
  await expect(page.getByRole("link", { name: "Zaten hesabım var" })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
});
