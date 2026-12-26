import { expect, test } from "@playwright/test";

const key = "eko-40302-v2";
const detail = "/urunlerimiz/dijital-davetiyeler/gumus-zambak";

test("40302 animates its pocket and exposes the short invitation flow", async ({ page, baseURL }) => {
  await page.context().addCookies([{
    name: "shineqr_consent", url: baseURL!,
    value: encodeURIComponent(JSON.stringify({ version: 1, necessary: true, analytics: false, marketing: false })),
  }]);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/urunlerimiz/fiziksel-davetiyeler/eko-polen-40302");
  await expect(page.locator(`a[href="/davetiye-onizleme/${key}"]`)).toBeVisible();
  await page.goto(`/davetiye-onizleme/${key}?gorunum=misafir`);
  const invitation = page.locator(`[data-theme="${key}"]`);
  const gate = invitation.locator("[data-invitation-opening]");
  await expect(gate.locator("[data-fold-pocket]")).toBeVisible();
  await expect(gate.locator("[data-fold-seal]")).toHaveCount(0);
  await page.screenshot({ path: `output/design-qa/${key}/390-opening.png` });
  await gate.getByRole("button", { name: "Davetiyeyi aç", exact: true }).click();
  await expect.poll(() => gate.locator("[data-fold-letter]").evaluate((el) => (el as HTMLElement).style.transform)).not.toBe("");
  await page.screenshot({ path: `output/design-qa/${key}/390-letter.png` });
  await expect(gate).toHaveCount(0);
  for (const section of ["countdown", "families", "location", "program", "gallery", "reply"]) {
    await expect(invitation.locator(`[data-chapter="${section}"]`)).toBeVisible();
  }
  for (const width of [320, 360, 390, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  expect(await invitation.locator("footer").evaluate((footer) =>
    footer.closest("article")!.getBoundingClientRect().bottom - footer.getBoundingClientRect().bottom)).toBeLessThanOrEqual(1);
  await page.locator('[data-chapter="reply"]').getByLabel("Adınız Soyadınız").fill("Deneme Misafir");
  await page.getByRole("radio", { name: "Katılacağım", exact: true }).check();
  await page.getByRole("button", { name: "Yanıtı gönder" }).click();
  await expect(page.getByRole("status")).toContainText("Bilgi gönderilmedi");
});

test("40302 digital product opens the editable preview from its phone card", async ({ page, baseURL }) => {
  await page.context().addCookies([{
    name: "shineqr_consent", url: baseURL!,
    value: encodeURIComponent(JSON.stringify({ version: 1, necessary: true, analytics: false, marketing: false })),
  }]);
  await page.goto("/urunlerimiz/dijital-davetiyeler");
  const card = page.locator("article").filter({ has: page.getByRole("heading", { name: "Gümüş Zambak", exact: true }) });
  await expect(card.locator("img")).toHaveAttribute("src", /eko-40302-v2.*product-phone/);
  await card.locator(`a[href="${detail}"]`).first().click();
  await expect(page.locator(`#urun-deneyimi [data-theme="${key}"] footer`)).toBeVisible();
  await page.getByRole("button", { name: "Davetiyeyi düzenle" }).click();
  const editor = page.locator("[data-invitation-studio]");
  const mobile = page.viewportSize()!.width <= 820;
  if (mobile) {
    await editor.getByLabel("Diğer işlemler").click();
    await editor.getByRole("button", { name: "Telefon maketi" }).click();
    await editor.getByRole("button", { name: "Kapak", exact: true }).click();
  }
  await expect(editor.locator('img[src="/editor/phone-14-frame.png"]')).toBeVisible();
  await editor.getByLabel("Gelin adı", { exact: true }).fill("İpek");
  if (mobile) await editor.getByRole("button", { name: "Paneli kapat" }).click();
  await editor.getByRole("button", { name: "Davetiyeyi aç", exact: true }).click();
  await expect(editor.locator(`[data-theme="${key}"] h1`)).toContainText("İpek");
});
