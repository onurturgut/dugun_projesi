import { expect, test } from "@playwright/test";

test("the retired digital invitations landing page returns 404", async ({ request }) => {
  expect((await request.get("/dijital-davetiyeler")).status()).toBe(404);
});

test("the local live template preview opens the invitation editor", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.context().addCookies([{
    name: "shineqr_consent",
    value: encodeURIComponent(JSON.stringify({ necessary: true, analytics: false, marketing: false, version: 1 })),
    url: baseURL!,
  }]);
  await page.goto("/davetiye-onizleme");

  await expect(page).toHaveURL(/\/davetiye-onizleme$/);
  await expect(page.getByRole("heading", { name: "İlk izlenimi düzenleyin" })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Davetiye bölümleri" }).getByRole("button")).toHaveCount(8);
  await expect(page.getByRole("button", { name: "Yayınla" })).toBeDisabled();
  await expect(page.locator('img[alt="Mor iPhone çerçevesi ve Dynamic Island"]')).toBeVisible();
  await expect(page.locator("[class*=hero] h1")).toContainText("Zeynep");
  await page.getByLabel("Gelin adı").fill("Defne");
  await expect(page.locator("[class*=hero] h1")).toContainText("Defne");
  await page.screenshot({ path: "output/design-qa/editor-redesign/public-editor-preview.png", fullPage: false });
});

test("Kraft Mühür opens inside the redesigned phone preview", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.goto("/davetiye-onizleme?tema=kraft-muhur-v2");
  await expect(page.getByRole("heading", { name: "İlk izlenimi düzenleyin" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Davetiyeyi aç" })).toBeVisible();
  await expect(page.locator('img[alt="Mor iPhone çerçevesi ve Dynamic Island"]')).toBeVisible();
  await page.screenshot({ path: "output/design-qa/editor-redesign/kraft-muhur-in-editor.png", fullPage: false });
});
