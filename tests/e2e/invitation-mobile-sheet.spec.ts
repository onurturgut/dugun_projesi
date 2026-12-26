import { expect, test } from "@playwright/test";

test("Mobil stüdyo bölüm panelini açar, değişiklikleri korur ve ödeme taslağı oluşturur", async ({ page, baseURL }) => {
  await page.context().addCookies([{
    name: "shineqr_consent",
    value: encodeURIComponent(JSON.stringify({ necessary: true, analytics: false, marketing: false, version: 1 })),
    url: baseURL!,
  }]);
  let saved: Record<string, unknown> = {};
  await page.route("**/api/admin/invitation-drafts", async (route) => {
    saved = route.request().postDataJSON();
    await route.fulfill({ json: saved });
  });
  await page.route("**/checkout?invitationDraft=*", (route) => route.fulfill({ body: "checkout" }));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/urunlerimiz/dijital-davetiyeler/fildisi-muhur");
  await page.getByRole("button", { name: "Davetiyeyi düzenle" }).click();
  const nav = page.getByRole("navigation", { name: "Davetiye bölümleri" });
  const panel = page.getByRole("dialog");
  const preview = page.locator('[data-invitation-studio] [data-theme="eko-40301-v2"]');
  await expect(preview).toBeVisible();
  await expect(panel).toHaveCount(0);
  await page.screenshot({ path: "output/design-qa/editor-redesign/390-preview.png" });
  await nav.getByRole("button", { name: "Konum" }).click();
  await expect(panel).toHaveAccessibleName("Konum");
  const venue = "Çınarlı Bahçe İstanbul Açık Hava Düğün ve Nikâh Salonu";
  await panel.getByLabel("Mekân adı", { exact: true }).first().fill(venue);
  await panel.getByLabel("Açık adres", { exact: true }).first().fill("Üsküdar, İstanbul");
  await expect(panel.getByRole("link", { name: "Haritada ara" })).toHaveAttribute("href", /maps\/search/);
  await page.screenshot({ path: "output/design-qa/editor-redesign/390-location.png" });
  await panel.getByRole("button", { name: /Önceki/ }).click();
  await expect(panel).toHaveAccessibleName("Aile");
  await panel.getByLabel("Gelin ailesi").fill("Çiğdem ve Çağlar Aksoy");
  await panel.getByLabel("Bu bölümü kullanmıyorum").check();
  await panel.getByRole("button", { name: /Sonraki/ }).click();
  await expect(panel.getByLabel("Mekân adı", { exact: true }).first()).toHaveValue(venue);
  await page.keyboard.press("Escape");
  await expect(panel).toHaveCount(0);
  await nav.getByRole("button", { name: "Konum" }).click();
  const handle = await panel.getByRole("heading", { name: "Konum" }).boundingBox();
  await page.mouse.move(handle!.x + 10, handle!.y + 5);
  await page.mouse.down();
  await page.mouse.move(handle!.x + 10, handle!.y + 110, { steps: 8 });
  await page.mouse.up();
  await expect(panel).toHaveCount(0);
  await nav.getByRole("button", { name: "Kapak" }).click();
  const name = "İpek Zeynep Gülşah Çağla Aksoy";
  await panel.getByLabel("Gelin adı", { exact: true }).fill(name);
  await panel.getByRole("button", { name: "Paneli kapat" }).click();
  await expect(preview.locator("h1")).toContainText(name);
  for (const width of [320, 360, 390, 430, 768]) {
    await page.setViewportSize({ width, height: 844 });
    await nav.getByRole("button", { name: "Aile" }).click();
    await expect(panel.getByLabel("Gelin ailesi")).toHaveValue("Çiğdem ve Çağlar Aksoy");
    await expect(panel.getByLabel("Bu bölümü kullanmıyorum")).toBeChecked();
    expect(await panel.evaluate((node) => node.scrollWidth <= node.clientWidth)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    if (width === 320) await page.screenshot({ path: "output/design-qa/editor-redesign/320-family.png" });
    await page.mouse.click(15, 90);
    await expect(panel).toHaveCount(0);
  }
  await page.getByRole("button", { name: /Satın Al/ }).click();
  await expect(page).toHaveURL(/\/checkout\?invitationDraft=/);
  expect(saved.content).toMatchObject({ bride_name: name, venue, show_families: false });
});
