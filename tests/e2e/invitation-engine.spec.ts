import { mkdir } from "node:fs/promises";
import { expect, test, type Page } from "@playwright/test";

import { currentInvitationThemes, invitationThemePreview, themeKey } from "../../src/components/invitation/engine/themes";

const themes = currentInvitationThemes.map((theme) => ({ ...theme, key: themeKey(theme) }));

async function dismissCookies(page: Page) {
  await page.getByRole("button", { name: "Yalnızca zorunlu", exact: true }).click();
}

async function expectNoOverflow(page: Page) {
  const offenders = await page.evaluate(() => {
    const checks = document.querySelectorAll<HTMLElement>("[data-invitation-engine], [data-invitation-engine] h1, [data-invitation-engine] h1 span, [data-invitation-engine] h3, [data-invitation-engine] strong");
    return [...checks].filter((element) => element.clientWidth > 0 && element.scrollWidth > element.clientWidth + 1)
      .map((element) => element.textContent?.slice(0, 45));
  });
  expect(offenders).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)).toBeLessThanOrEqual(1);
}

test("every current theme opens in the live phone editor", async ({ page }) => {
  for (const theme of themes) {
    await page.goto(`/davetiye-onizleme?tema=${theme.key}`);
    const invitation = page.locator(`[data-theme="${theme.key}"]`);
    await expect(invitation).toBeVisible();
    await expect(invitation).toHaveAttribute("data-cover", theme.cover);
    await expectNoOverflow(page);
  }
});

for (const theme of themes) {
  test(`${theme.name} renders a distinct cover at six widths and opens accessibly`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    page.on("console", (message) => { if (message.type() === "error") errors.push(message.text()); });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/davetiye-onizleme/${theme.key}?gorunum=misafir`);
    await dismissCookies(page);
    await page.evaluate(() => document.fonts.ready);
    const folder = `output/design-qa/${theme.key}`;
    await mkdir(folder, { recursive: true });
    await expect(page.locator("[data-invitation-engine]")).toHaveAttribute("data-cover", theme.cover);
    await expect(page.getByRole("button", { name: "Davetiyeyi aç" })).toBeEnabled();
    await page.screenshot({ path: `${folder}/390-opening.png` });
    await page.getByRole("button", { name: "Davetiyeyi aç" }).click();
    await expect(page.locator("[data-invitation-opening]")).toHaveCount(0);
    for (const width of [320, 390, 430, 768, 1024, 1440]) {
      await page.setViewportSize({ width, height: width === 1440 ? 1000 : 844 });
      await expectNoOverflow(page);
      if ([320, 390, 430, 1440].includes(width)) {
        await page.screenshot({ path: `${folder}/${width}-page.png`, fullPage: width === 390 });
      }
    }
    const sample = invitationThemePreview(theme);
    if (sample.show_families && (sample.bride_family || sample.groom_family)) {
      await expect(page.getByRole("heading", { name: "Ailelerimiz" })).toBeVisible();
    }
    if (sample.menu.length) await expect(page.getByRole("heading", { name: "Davet Menüsü" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Takvime Ekle" })).toHaveAttribute("href", new RegExp(`dates=${sample.event_date.replaceAll("-", "")}`));
    expect(errors).toEqual([]);
  });

  test(`${theme.name} applies local edits, links and long Turkish text`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.setViewportSize({ width: 1440, height: 1000 });
    await page.goto(`/davetiye-onizleme/${theme.key}`);
    await dismissCookies(page);
    await page.evaluate(() => document.fonts.ready);
    const folder = `output/design-qa/${theme.key}`;
    await mkdir(folder, { recursive: true });
    await page.screenshot({ path: `${folder}/1440-editor.png` });
    const changed = [
      ["Gelin adı", "Özge Nilüfer Şahiner Aydın"],
      ["Damat adı", "Çağrı Özgür Gündoğdu Şener"],
      ["Davet türü", "Nişan"],
      ["Tarih", "2027-08-14"],
      ["Saat", "17:45"],
      ["Mekân adı", "Büyük Çınarların Altındaki Şehir Ormanı Ziyafet Bahçesi"],
      ["Davet metni", "Bu neşeli akşamı paylaşmak için sizi bahçemize bekliyoruz. Yıldızların altında uzun sohbetler ve güzel anılar biriktireceğiz."],
      ["Gelin ailesi (isteğe bağlı)", "Şahiner Aydın Ailesi"],
      ["Damat ailesi (isteğe bağlı)", "Gündoğdu Şener Ailesi"],
      ["Mekân adresi (isteğe bağlı)", "Üsküdar, İstanbul"],
      ["Yol tarifi bağlantısı (isteğe bağlı)", "https://maps.example.com/venue"],
    ];
    for (const [label, value] of changed) await page.getByLabel(label, { exact: true }).fill(value);
    const invitation = page.locator("[data-invitation-engine]");
    await expect(invitation.getByRole("heading", { level: 1 })).toContainText(changed[0][1]);
    await expect(invitation.getByRole("heading", { level: 1 })).toContainText(changed[1][1]);
    await expect(invitation.getByText("Nişan Daveti")).toBeVisible();
    await expect(invitation.getByText(theme.cover === "pearl" ? "17.45" : "17:45").first()).toBeVisible();
    await expect(invitation.getByText(changed[5][1]).first()).toBeVisible();
    await expect(invitation.getByText(changed[6][1]).first()).toBeVisible();
    await expect(invitation.locator('[data-chapter="families"]').getByText(changed[7][1])).toBeVisible();
    await expect(invitation.locator('[data-chapter="families"]').getByText(changed[8][1])).toBeVisible();
    await expect(invitation.getByText(changed[9][1])).toBeVisible();
    await expect(invitation.getByRole("link", { name: "Yol Tarifi" })).toHaveAttribute("href", changed[10][1]);
    await expect(invitation.getByRole("link", { name: "Takvime Ekle" })).toHaveAttribute("href", /dates=20270814T144500Z/);
    await page.getByLabel("Gelin ailesi (isteğe bağlı)", { exact: true }).fill("");
    await page.getByLabel("Damat ailesi (isteğe bağlı)", { exact: true }).fill("");
    await expect(invitation.getByRole("heading", { name: "Ailelerimiz" })).toHaveCount(0);
    await page.getByLabel("Tarih", { exact: true }).fill("2020-08-14");
    await expect(invitation.getByRole("heading", { name: "Büyük güne doğru" })).toHaveCount(0);
    await page.getByLabel("Tarih", { exact: true }).fill("2027-08-14");
    await page.setViewportSize({ width: 320, height: 844 });
    await expectNoOverflow(page);
    await page.setViewportSize({ width: 390, height: 844 });
    await expectNoOverflow(page);
    await page.screenshot({ path: `${folder}/390-phone-long-copy.png` });
    await page.getByRole("button", { name: "Tam ekranda aç" }).click();
    await page.getByRole("button", { name: "Açılışı geç" }).click();
    await expect(invitation.getByRole("heading", { level: 1 })).toContainText(changed[0][1]);
    expect(errors).toEqual([]);
  });
}

test("motion-enabled opening reaches the cover and reveals a scrolled section", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/davetiye-onizleme/kraft-muhur-v2?gorunum=misafir");
  await dismissCookies(page);
  await expect(page.locator("[data-fold-flap]")).toBeVisible();
  await page.getByRole("button", { name: "Davetiyeyi aç" }).click();
  await expect.poll(async () => page.locator("[data-fold-flap]").evaluateAll(
    (elements) => elements.some((element) => (element as HTMLElement).style.transform.includes("rotateX")),
  )).toBe(true);
  await expect(page.locator("[data-invitation-opening]")).toHaveCount(0);
  const section = page.getByRole("heading", { name: "Günün Akışı" });
  await section.scrollIntoViewIfNeeded();
  await expect(section).toBeInViewport();
});

test("Kraft Mühür v2 shows the paper gallery and a local reply demo", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/davetiye-onizleme/kraft-muhur-v2?gorunum=misafir");
  await dismissCookies(page);
  await page.getByRole("button", { name: /Açılışı geç/ }).click();
  const gallery = page.locator('[data-chapter="gallery"]');
  await expect(gallery.getByRole("heading", { name: "Davetiye Detayları" })).toBeVisible();
  await gallery.getByRole("button", { name: "Sonraki fotoğraf" }).click();
  await expect(gallery.getByText("Kâğıt ve baskı · 2 / 3")).toBeVisible();
  const reply = page.locator('[data-chapter="reply"]');
  await reply.getByText("Katılacağım", { exact: true }).click();
  await reply.getByLabel("Ad soyad").fill("Örnek Misafir");
  await reply.getByLabel("Kişi sayısı").fill("2");
  await reply.getByRole("button", { name: "Yanıtı önizle" }).click();
  await expect(reply.getByRole("status")).toContainText("Bilgi gönderilmedi");
  const folder = "output/design-qa/kraft-muhur-v2";
  for (const chapter of ["program", "gallery", "reply"]) {
    await page.locator(`[data-chapter="${chapter}"]`).screenshot({ path: `${folder}/390-${chapter}.png` });
  }
  await page.locator("[data-invitation-engine] footer").screenshot({ path: `${folder}/390-closing.png` });
});
