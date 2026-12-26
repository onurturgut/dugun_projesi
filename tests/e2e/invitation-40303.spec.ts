import { expect, test } from "@playwright/test";

const key = "eko-40303-v2";
const output = `output/design-qa/${key}`;

test("Okaliptüs is a live invitation with a responsive guest view", async ({ page, baseURL }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => {
    if (message.type() !== "error") return;
    const expectedGuestCheck = /\/api\/(auth\/me|favorites)$/.test(message.location().url)
      && message.text().includes("401");
    if (!expectedGuestCheck) errors.push(message.text());
  });
  await page.context().addCookies([{
    name: "shineqr_consent",
    value: encodeURIComponent(JSON.stringify({ necessary: true, analytics: false, marketing: false, version: 1 })),
    url: baseURL!,
  }]);
  await page.goto("/urunlerimiz/dijital-davetiyeler/okaliptus");
  await expect(page.locator(`#urun-deneyimi [data-theme="${key}"] footer`)).toBeVisible();
  await page.getByRole("button", { name: "Davetiyeyi düzenle" }).click();
  const productPreview = page.locator(`[data-invitation-studio] [data-theme="${key}"]`);
  await expect(productPreview).toBeVisible();
  await expect(productPreview.locator("h1")).toContainText("Defne");
  const mobile = page.viewportSize()!.width <= 820;
  if (mobile) {
    await page.getByLabel("Diğer işlemler").click();
    await page.getByRole("button", { name: "Telefon maketi" }).click();
  }
  await productPreview.getByRole("button", { name: "Davetiyeyi aç", exact: true }).click();
  await page.getByRole("button", { name: "Diğer", exact: true }).click();
  await page.getByLabel("Kapanış mesajı", { exact: true }).fill("Bahçede görüşmek üzere");
  await expect(productPreview.locator("footer")).toContainText("Bahçede görüşmek üzere");
  if (mobile) {
    await page.getByRole("button", { name: "Paneli kapat" }).click();
    await page.getByLabel("Diğer işlemler").click();
  }
  await page.getByRole("button", { name: "Açılışı oynat" }).click();
  await expect(productPreview.locator("[data-invitation-opening]")).toBeVisible();

  await page.goto(`/davetiye-onizleme/${key}`);
  const preview = page.locator(`[data-theme="${key}"]`);
  const bride = "İpek Zeynep Gülşah Çağla Aksoy";
  const groom = "Özgür Çağatay Deniz Eren Yalçın";
  const venue = "Çınarlı Bahçe İstanbul Açık Hava Düğün ve Nikâh Salonu";
  const message = "Güzel anılar biriktirmek ve yeni başlangıcımızı kutlamak için en sevdiklerimizi bu özel akşamda yanımızda görmekten mutluluk duyarız.";
  for (const [label, value] of [
    ["Gelin adı", bride],
    ["Damat adı", groom],
    ["Gelin ailesi (isteğe bağlı)", "Çiğdem ve Çağlar Aksoy"],
    ["Damat ailesi (isteğe bağlı)", "Şule ve Özgür Yalçın"],
    ["Davet türü", "Nikâh"],
    ["Tarih", "2030-05-22"],
    ["Saat", "20:30"],
    ["Mekân adı", venue],
    ["Mekân adresi (isteğe bağlı)", "İstanbul, Çınarlı Bahçe"],
    ["Yol tarifi bağlantısı (isteğe bağlı)", "https://example.com/yol"],
    ["Davet metni", message],
  ]) await page.getByLabel(label, { exact: true }).fill(value);
  for (const value of [bride, groom, venue, message, "Çiğdem ve Çağlar Aksoy", "Şule ve Özgür Yalçın", "İstanbul, Çınarlı Bahçe", "20:30", "Nikâh Daveti"]) {
    await expect(preview).toContainText(value);
  }
  await expect(preview.getByRole("link", { name: "Takvime Ekle" })).toHaveAttribute("href", /20300522/);
  await expect(preview.getByRole("link", { name: "Yol Tarifi" })).toHaveAttribute("href", "https://example.com/yol");

  for (const width of [320, 360, 390, 430, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await expect(preview.locator("h1")).toContainText(bride);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    expect(await preview.locator("h1 span").evaluateAll((names) =>
      names.every((name) => name.scrollWidth <= name.clientWidth + 1),
    )).toBe(true);
    if (width === 390) await preview.locator("h1").screenshot({ path: `${output}/390-phone-long-copy.png` });
    if (width === 1440) await page.screenshot({ path: `${output}/1440-editor.png` });
  }

  await page.goto(`/davetiye-onizleme/${key}?gorunum=misafir`);
  await page.getByRole("button", { name: "Davetiyeyi aç", exact: true }).click();
  await expect(preview.locator("h1")).toContainText("Defne");
  for (const width of [320, 390, 430, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
    await page.screenshot({ path: `${output}/${width}-page.png` });
  }
  expect(errors).toEqual([]);
});

test("Okaliptüs opens the flap before lifting the letter and the opening can be skipped", async ({ page, baseURL }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.context().addCookies([{
    name: "shineqr_consent",
    value: encodeURIComponent(JSON.stringify({ necessary: true, analytics: false, marketing: false, version: 1 })),
    url: baseURL!,
  }]);
  const guest = `/davetiye-onizleme/${key}?gorunum=misafir`;
  await page.goto(guest);
  const gate = page.locator("[data-invitation-opening]");
  await gate.screenshot({ path: `${output}/390-closed-envelope.png` });
  const stages = gate.locator("[data-fold-flap]").evaluate(async (flap) => {
    const letter = flap.parentElement!.querySelector<HTMLElement>("[data-fold-letter]")!;
    const result: string[] = [];
    while (flap.isConnected) {
      if ((flap as HTMLElement).style.transform.includes("rotateX") && !result.includes("flap")) result.push("flap");
      if (letter.style.transform && !result.includes("letter")) result.push("letter");
      await new Promise(requestAnimationFrame);
    }
    return result;
  });
  await page.getByRole("button", { name: "Davetiyeyi aç", exact: true }).click();
  await expect(gate).toHaveCount(0);
  expect(await stages).toEqual(["flap", "letter"]);
  const invitation = page.locator(`[data-theme="${key}"]`);
  for (const chapter of ["countdown", "families", "location", "program", "gallery", "reply"]) {
    const section = invitation.locator(`[data-chapter="${chapter}"]`);
    await section.scrollIntoViewIfNeeded();
    await expect(section).toBeVisible();
    await expect(section.locator("[data-invitation-reveal]")).toHaveCSS("opacity", "1");
    await section.screenshot({ path: `${output}/390-${chapter}.png` });
  }
  await invitation.locator("footer").screenshot({ path: `${output}/390-closing.png` });
  await page.reload();
  await page.getByRole("button", { name: "Açılışı geç", exact: true }).click();
  await expect(gate).toHaveCount(0);
});
