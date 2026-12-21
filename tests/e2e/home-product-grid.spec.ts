import { expect, test } from "@playwright/test";

test("home experience cards tolerate a partially populated public catalog", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);

  const grid = page.locator("section").filter({ hasText: "SHINEQR ÜRÜN DENEYİMLERİ" });
  const links = grid.getByRole("link");
  await expect(links.first()).toBeVisible();
  for (const link of await links.all()) {
    await expect(link.locator("img")).toHaveAttribute("src", /.+/);
  }
  expect(errors).toEqual([]);
});
