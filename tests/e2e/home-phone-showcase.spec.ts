import { expect, test } from "@playwright/test";

test("Ana sayfada üç telefon kaydırınca beşli görünüme geçer", async ({ page, baseURL }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.context().addCookies([{
    name: "shineqr_consent",
    value: encodeURIComponent(JSON.stringify({ necessary: true, analytics: false, marketing: false, version: 1 })),
    url: baseURL!,
  }]);
  await page.goto("/");
  const phones = page.locator("[data-phone]");
  const visible = () => phones.evaluateAll((nodes) =>
    nodes.filter((node) => Number(getComputedStyle(node).opacity) > 0.98).length,
  );
  await expect(phones).toHaveCount(5);
  await expect.poll(visible).toBe(3);
  await expect(page.getByRole("link", { name: "Etkinliğim İçin Başla" })).toBeVisible();
  await page.getByRole("link", { name: "Kaydır" }).click();
  await expect.poll(visible).toBe(5);
  await expect.poll(() => phones.locator("img").evaluateAll((images) =>
    images.every((image) => image.clientWidth > image.parentElement!.clientWidth * 1.5 &&
      image.clientHeight >= image.parentElement!.clientHeight),
  )).toBe(true);
  await expect(page.getByRole("heading", { name: "Davetiyeden albüme" })).toBeInViewport();
  await expect(page.getByRole("link", { name: "Tasarımları keşfet", exact: false }).first()).toHaveAttribute("href", "/urunlerimiz");
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.evaluate(() => window.scrollTo(0, 0));
  await expect.poll(visible).toBe(3);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.locator("[data-copy]")).toBeVisible();
  await expect(phones.nth(2).locator("img")).toBeInViewport();
});

test("Nasıl çalışır menüsü ana sayfadaki adımları görünür alana getirir", async ({ page, baseURL }) => {
  await page.context().addCookies([{
    name: "shineqr_consent",
    value: encodeURIComponent(JSON.stringify({ necessary: true, analytics: false, marketing: false, version: 1 })),
    url: baseURL!,
  }]);
  for (const path of ["/", "/isletmeler"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    const menu = page.getByRole("button", { name: "Menüyü aç" });
    if (await menu.isVisible()) await menu.click();
    await page.locator("header").getByRole("link", { name: "Nasıl çalışır?" }).click();
    await expect(page).toHaveURL(/\/#deneyim$/);
    await expect(page.locator("#unified-mobile-navigation")).toBeHidden();
    await expect(page.getByRole("heading", { name: "Nasıl çalışır?" })).toBeInViewport();
  }
  await page.goto("/nasil-calisir");
  await expect(page).toHaveURL(/\/#deneyim$/);
  await expect(page.getByRole("heading", { name: "Nasıl çalışır?" })).toBeInViewport();
});

test("Mobil menü odağı korur, arka planı kilitler ve kapandığında odağı geri verir", async ({ page, baseURL }) => {
  await page.context().addCookies([{
    name: "shineqr_consent",
    value: encodeURIComponent(JSON.stringify({ necessary: true, analytics: false, marketing: false, version: 1 })),
    url: baseURL!,
  }]);
  await page.setViewportSize({ width: 360, height: 560 });
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Menüyü aç" });
  const panel = page.getByRole("dialog", { name: "Mobil menü" });
  await trigger.click();
  await expect(panel).toBeVisible();
  await expect(page.locator("html")).toHaveCSS("overflow-y", "hidden");
  await expect(panel.getByRole("button", { name: "Favorilerim" })).toBeVisible();
  await expect(panel.getByRole("button", { name: "Sepet" })).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(panel.locator(":focus")).toHaveCount(1);
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(trigger).toBeFocused();
  await expect(page.locator("html")).toHaveCSS("overflow-y", "auto");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await trigger.click();
  await expect(panel).toHaveCSS("transform", "matrix(1, 0, 0, 1, 0, 0)");
  await page.mouse.click(8, 250);
  await expect(panel).toBeHidden();
  await trigger.click();
  await page.setViewportSize({ width: 1024, height: 700 });
  await expect(panel).toBeHidden();
});

test("Nasıl çalışır adımları ve davetiye maketleri ürün detayına bağlanır", async ({ page, baseURL }) => {
  await page.context().addCookies([{
    name: "shineqr_consent",
    value: encodeURIComponent(JSON.stringify({ necessary: true, analytics: false, marketing: false, version: 1 })),
    url: baseURL!,
  }]);
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  const steps = page.getByRole("region", { name: "Nasıl çalışır?" });
  const invitations = page.getByRole("region", { name: "Dijital Davetiyeler" });
  await expect(page.getByText("SİZE UYGUN SHINEQR")).toHaveCount(0);
  await expect(steps.getByRole("button")).toHaveCount(5);
  for (const title of ["QR kodu okutun", "Anılarınızı paylaşın", "Albümünüzü keşfedin", "Dijital Davetiye", "Fiziksel Davetiye"]) {
    await steps.getByRole("button", { name: new RegExp(title) }).click();
    await expect(steps.getByRole("img", { name: title })).toBeVisible();
    if (title.endsWith("Davetiye")) {
      await expect(steps.getByRole("link", { name: new RegExp(title, "i") })).toHaveAttribute("href",
        title === "Dijital Davetiye" ? "/#dijital-davetiyeler" : "/#fiziksel-davetiyeler");
    }
  }
  await expect(invitations.getByRole("link")).toHaveCount(3);
  await expect(invitations.locator("article p")).toHaveCount(3);
  const screens = invitations.locator("article img");
  await expect.poll(() => screens.evaluateAll((images) =>
    images.every((image) => image.clientHeight >= image.parentElement!.clientHeight),
  )).toBe(true);
  expect(await screens.evaluateAll((images) => new Set(images.map((image) =>
    image.parentElement!.getBoundingClientRect().top,
  )).size)).toBe(3);
  await invitations.getByRole("link", { name: "Gümüş Zambak" }).click();
  await expect(page).toHaveURL(/\/urunlerimiz\/dijital-davetiyeler\/gumus-zambak$/, { timeout: 45_000 });
});
