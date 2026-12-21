import { expect, test } from "@playwright/test";

const key = "eko-40301-v2";

test("40301 opens from its physical SKU and animates its date seal and letter", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/urunlerimiz/fiziksel-davetiyeler/eko-polen-40301");
  const cookies = page.getByRole("button", { name: /zorunlu/i });
  if (await cookies.isVisible()) await cookies.click();
  await expect(page.locator(`a[href="/davetiye-onizleme/${key}"]`)).toBeVisible();

  await page.goto(`/davetiye-onizleme/${key}?gorunum=misafir`);
  const opening = page.locator("[data-invitation-opening]");
  await expect(opening.locator("[data-fold-seal]")).toHaveText("3007");
  const box = await opening.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(843);
  await page.screenshot({ path: "output/design-qa/eko-40301-v2/390-opening.png" });
  await page.getByRole("button", { name: "Davetiyeyi aç", exact: true }).click();
  await expect(opening.locator("[data-fold-seal]")).toBeDisabled();
  await expect.poll(() => opening.locator("[data-fold-flap]").evaluate((el) => (el as HTMLElement).style.transform)).not.toBe("");
  await page.screenshot({ path: "output/design-qa/eko-40301-v2/390-flap.png", animations: "allow", timeout: 1200 });
  await expect.poll(() => opening.locator("[data-fold-letter]").evaluate((el) => (el as HTMLElement).style.transform)).not.toBe("");
  await page.screenshot({ path: "output/design-qa/eko-40301-v2/390-letter.png", animations: "allow", timeout: 1200 });
  await expect(opening).toHaveCount(0);
  await expect(page.locator("[data-invitation-engine] h1 > span")).toHaveText(["Begüm", "Atilla"]);
  for (const chapter of ["countdown", "location", "reply"]) {
    const section = page.locator(`[data-chapter="${chapter}"]`);
    await expect(section).toBeVisible();
    await section.scrollIntoViewIfNeeded();
    await expect(section.locator("[data-invitation-reveal]")).toHaveCSS("opacity", "1");
    await section.screenshot({ path: `output/design-qa/eko-40301-v2/390-${chapter}.png` });
  }
  await page.locator("[data-invitation-engine] footer").screenshot({ path: "output/design-qa/eko-40301-v2/390-closing.png" });
  for (const width of [320, 390, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 844 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    const gap = await page.locator("[data-invitation-engine] footer").evaluate((footer) =>
      footer.closest("article")!.getBoundingClientRect().bottom - footer.getBoundingClientRect().bottom);
    expect(gap).toBeLessThanOrEqual(1);
  }
  await page.screenshot({ path: "output/design-qa/eko-40301-v2/1440-page.png", fullPage: true });
  expect(errors).toEqual([]);
});

test("40301 uses the existing phone editor and updates the seal date", async ({ page }) => {
  await page.goto("/davetiye-onizleme?tema=eko-40301-v2");
  const cookies = page.getByRole("button", { name: /zorunlu/i });
  if (await cookies.isVisible()) await cookies.press("Enter", { timeout: 5000 });
  const invitation = page.locator('[data-theme="eko-40301-v2"]');
  await expect(page.locator('img[src="/editor/phone-14-frame.png"]')).toBeVisible();
  await page.getByLabel("Tarih", { exact: true }).fill("2027-11-26");
  await expect(invitation.locator("[data-fold-seal]")).toHaveText("2611");
  await invitation.locator("[data-fold-seal]").click({ timeout: 10000 });
  await expect(invitation.locator("time").first()).toHaveAttribute("datetime", "2027-11-26");
  await page.getByRole("button", { name: "Diğer", exact: true }).click();
  await page.getByLabel("Kapanış mesajı", { exact: true }).fill("Birlikte kutlamak dileğiyle");
  await expect(invitation.locator("footer")).toContainText("Birlikte kutlamak dileğiyle");
});

test("40301 is a digital product with a phone screenshot and an editable detail preview", async ({ page, baseURL }) => {
  const detailPath = "/urunlerimiz/dijital-davetiyeler/fildisi-muhur";
  await page.context().addCookies([{
    name: "shineqr_consent",
    value: encodeURIComponent(JSON.stringify({ necessary: true, analytics: false, marketing: false, version: 1 })),
    url: baseURL!,
  }]);
  await page.goto("/urunlerimiz/dijital-davetiyeler");
  const shopCard = page.locator("article").filter({ has: page.getByRole("heading", { name: "Fildişi Mühür", exact: true }) });
  await expect(shopCard.locator("img")).toHaveAttribute("src", /product-phone/);
  await shopCard.getByRole("link", { name: /detay/i }).first().click();
  await expect(page).toHaveURL(new RegExp(detailPath + "$"));
  const preview = page.locator("#urun-deneyimi");
  await expect(preview.locator('img[src="/editor/phone-14-frame.png"]')).toBeVisible();
  await preview.getByRole("button", { name: "Davetiyeyi aç", exact: true }).click();
  await preview.getByLabel("Gelin adı", { exact: true }).fill("İpek");
  await expect(preview.locator('[data-theme="eko-40301-v2"] h1')).toContainText("İpek");
});
