import { expect, test } from "@playwright/test";

test("Ürünlerimiz kategorileri, stil filtresi ve sıralama doğru ürünleri gösterir", async ({ page, baseURL }) => {
  await page.context().addCookies([{
    name: "shineqr_consent",
    value: encodeURIComponent(JSON.stringify({ necessary: true, analytics: false, marketing: false, version: 1 })),
    url: baseURL!,
  }]);
  await page.goto("/urunlerimiz");
  const memory = page.getByRole("region", { name: "Dijital Anı" });
  const invitations = page.getByRole("region", { name: "Dijital Davetiyeler" });
  await expect(memory.locator("article")).toHaveCount(3);
  await expect(invitations.locator("article")).toHaveCount(3);
  const style = page.getByLabel("Tasarım stili");
  await style.selectOption("Botanik");
  await expect(memory.locator("h3")).toHaveText(["Gümüş Zambak", "Okaliptüs"]);
  await expect(invitations.locator("h3")).toHaveText(["Gümüş Zambak", "Okaliptüs"]);
  await style.selectOption("");
  await page.getByLabel("Sıralama").selectOption("name");
  await expect(memory.locator("h3")).toHaveText(["Fildişi Mühür", "Gümüş Zambak", "Okaliptüs"]);
  const categories = page.getByRole("navigation", { name: "Ürün kategorileri" });
  await categories.getByRole("link", { name: "Dijital Davetiyeler" }).click();
  await expect(memory).toHaveCount(0);
  await expect(invitations.locator("article")).toHaveCount(3);
  await categories.getByRole("link", { name: "Dijital Anı" }).click();
  await expect(invitations).toHaveCount(0);
  await expect(memory.locator("article")).toHaveCount(3);
  await categories.getByRole("link", { name: "Tümü" }).click();
  await expect(page.locator("main article")).toHaveCount(6);
  for (const width of [320, 390, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 920 });
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
});
