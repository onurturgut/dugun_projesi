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

test("Nasıl çalışır adımları ve davetiye maketleri ürün detayına bağlanır", async ({ page, baseURL }) => {
  await page.context().addCookies([{
    name: "shineqr_consent",
    value: encodeURIComponent(JSON.stringify({ necessary: true, analytics: false, marketing: false, version: 1 })),
    url: baseURL!,
  }]);
  await page.goto("/");
  const steps = page.getByRole("region", { name: "Nasıl çalışır?" });
  const invitations = page.getByRole("region", { name: "Dijital Davetiyeler" });
  await expect(page.getByText("SİZE UYGUN SHINEQR")).toHaveCount(0);
  await expect(steps.getByRole("button")).toHaveCount(3);
  for (const title of ["QR kodu okutun", "Anılarınızı paylaşın", "Albümünüzü keşfedin"]) {
    await steps.getByRole("button", { name: new RegExp(title) }).click();
    await expect(steps.getByRole("img", { name: title })).toBeVisible();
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
  await expect(page).toHaveURL(/\/urunlerimiz\/dijital-davetiyeler\/gumus-zambak$/);
});
