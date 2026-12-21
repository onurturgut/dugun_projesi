import { expect, test } from "@playwright/test";

test("verified physical SKU opens its pinned studio and editor", async ({ page }) => {
  await page.goto("/urunlerimiz/fiziksel-davetiyeler/polen-sade-22600");
  const cookies = page.getByRole("button", { name: "Yalnızca zorunlu", exact: true });
  if (await cookies.isVisible()) await cookies.click();
  const link = page.locator('a[href="/davetiye-onizleme/kraft-muhur-v2"]');
  await expect(link).toHaveCount(1);
  await link.click();
  await expect(page.locator('[data-theme="kraft-muhur-v2"]')).toBeVisible();

  await page.locator('a[href="/davetiye-onizleme?tema=kraft-muhur-v2"]').click();
  const cover = page.locator('[data-theme="kraft-muhur-v2"] h1');
  await expect(cover).toHaveCount(1);
  const name = "Defne İpek Çağla Özgür Şen";
  await page.getByLabel("Gelin adı", { exact: true }).fill(name);
  await expect(cover).toContainText(name);
});

test("Kraft v1 keeps its own cover when v2 is in the catalog", async ({ page }) => {
  await page.goto("/davetiye-onizleme/kraft-muhur-v1?gorunum=misafir");
  const earlier = page.locator('[data-theme="kraft-muhur-v1"]');
  await expect(earlier).toBeVisible();
  await expect(earlier).not.toHaveAttribute("data-art-direction", "engraving");
  await page.goto("/davetiye-onizleme/kraft-muhur-v2?gorunum=misafir");
  await expect(page.locator('[data-theme="kraft-muhur-v2"]')).toHaveAttribute("data-art-direction", "engraving");
});
