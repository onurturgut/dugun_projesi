import { mkdir } from "node:fs/promises";
import { join } from "node:path";
import { expect, test } from "@playwright/test";

const pages = [
  {
    slug: "loading",
    heading: "İlk saniyeden koleksiyonunuza ait.",
    section: "Canlı önizleme yakında",
  },
  {
    slug: "wedding",
    heading: "Her misafirin gözünden başka bir an.",
    section: "Dört adımda anılar ortak albümde.",
  },
  {
    slug: "qr-kod",
    heading: "Tek QR deneyimi, üç fiziksel format.",
    section: "Masa üstünde geniş kompozisyon",
  },
] as const;

for (const viewport of [
  { name: "1440", width: 1440, height: 1000 },
  { name: "390", width: 390, height: 844 },
]) {
  for (const entry of pages) {
    test(`${entry.slug} landing ${viewport.name}px`, async ({ page }) => {
      const errors: string[] = [];
      page.on("pageerror", (error) => errors.push(error.message));
      await page.setViewportSize(viewport);
      await page.goto(
        `/urunlerimiz/qr-wedding-paketleri/antrasit-muhur/${entry.slug}`,
      );
      const necessaryCookies = page.getByRole("button", {
        name: "Yalnızca zorunlu",
      });
      if (await necessaryCookies.isVisible().catch(() => false))
        await necessaryCookies.click();
      await expect(
        page.getByRole("heading", { name: entry.heading }).first(),
      ).toBeVisible();
      await expect(
        page.getByText(entry.section, { exact: false }).first(),
      ).toBeVisible();
      expect(
        await page.evaluate(
          () =>
            document.documentElement.scrollWidth <=
            document.documentElement.clientWidth,
        ),
      ).toBe(true);
      expect(errors).toEqual([]);
      const directory = join(
        process.cwd(),
        "output",
        "design-qa",
        "digital-memory",
      );
      await mkdir(directory, { recursive: true });
      await page.screenshot({
        path: join(directory, `${entry.slug}-${viewport.name}.png`),
        fullPage: true,
      });
    });
  }
}

test("landing page selected Dijital Anı product data", async ({ page }) => {
  await page.goto(
    "/urunlerimiz/qr-wedding-paketleri/altin-damask/wedding",
  );
  await expect(page.getByRole("heading", { name: "Altın Damask" })).toBeVisible();
  await expect(page.getByText("Antrasit Mühür")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "QR Kod" })).toHaveAttribute(
    "href",
    "/urunlerimiz/qr-wedding-paketleri/altin-damask/qr-kod",
  );
});

test("Dijital Anı product detail links its own landing pages", async ({
  page,
}) => {
  await page.goto("/urunlerimiz/qr-wedding-paketleri/antrasit-muhur");
  await expect(
    page.getByRole("heading", {
      name: "Antrasit Mühür koleksiyonunun tüm deneyimini inceleyin.",
    }),
  ).toBeVisible();
  const productPages = page.getByRole("region", {
    name: "Antrasit Mühür Dijital Anı ürün sayfaları",
  });
  await expect(productPages.getByRole("link", { name: /Loading Page/ })).toHaveAttribute(
    "href",
    "/urunlerimiz/qr-wedding-paketleri/antrasit-muhur/loading",
  );
  await expect(productPages.getByRole("link", { name: /Wedding Page/ })).toHaveAttribute(
    "href",
    "/urunlerimiz/qr-wedding-paketleri/antrasit-muhur/wedding",
  );
  await expect(productPages.getByRole("link", { name: /QR Kod/ })).toHaveAttribute(
    "href",
    "/urunlerimiz/qr-wedding-paketleri/antrasit-muhur/qr-kod",
  );
});
