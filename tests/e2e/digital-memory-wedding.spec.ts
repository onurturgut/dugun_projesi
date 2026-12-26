import { expect, test } from "@playwright/test";

for (const [collection, theme] of [
  ["fildisi-muhur-sunum-v1", "ivory"],
  ["gumus-zambak-sunum-v2", "silver"],
  ["okaliptus-sunum-v1", "eucalyptus"],
]) {
  test(`guest sees the purchased ${collection} opening and upload form`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.route("**/api/weddings/slug/demo-memory", (route) =>
      route.fulfill({
        json: {
          id: "test-memory",
          slug: "demo-memory",
          title: "Düğün",
          bride_name: "Seher",
          groom_name: "Muhammed",
          wedding_date: "2027-06-12",
          venue: "Bahçe Salonu",
          can_upload: true,
          digital_memory_collection: collection,
        },
      }),
    );
    await page.goto("/wedding/demo-memory");
    const opening = page.getByRole("region", {
      name: "Davetinize hoş geldiniz",
    });
    await expect(
      opening.locator(`[data-memory-theme="${theme}"]`),
    ).toBeVisible();
    await expect(opening.getByText("Yükleniyor…")).toBeVisible();
    if (theme === "ivory") {
      await expect(opening.getByText("SEHER")).toBeVisible();
      await expect(opening.getByText("MUHAMMED")).toBeVisible();
      await expect(opening.locator("time")).toHaveAttribute(
        "datetime",
        "2027-06-12",
      );
      await expect(opening.getByText("Anılarınız hazırlanıyor.")).toBeVisible();
    }
    await expect(opening).toHaveCount(0, { timeout: 7000 });
    const pageContent = page.locator(`main[data-memory-theme="${theme}"]`);
    await expect(pageContent.locator("h1")).toContainText("Seher");
    await expect(pageContent.locator("h1")).toContainText("Muhammed");
    if (theme === "ivory") {
      await expect(
        pageContent.getByText("Anılarınızı bizimle paylaşın"),
      ).toBeVisible();
      await expect(pageContent.locator("video")).toHaveAttribute(
        "src",
        /loading-opening-v2\.mp4$/,
      );
    } else {
      await expect(pageContent.getByText("12 Haziran 2027")).toBeVisible();
    }
    await expect(
      pageContent.getByRole("button", {
        name:
          theme === "ivory"
            ? "Fotoğraf ve video seç"
            : "Fotoğraf veya video seç",
      }),
    ).toBeVisible();
    await expect(
      pageContent.getByRole("button", { name: "Yükle", exact: true }),
    ).toBeDisabled();
    await pageContent.locator('input[type="file"]').setInputFiles({
      name: "memory.png",
      mimeType: "image/png",
      buffer: Buffer.from(
        "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
        "base64",
      ),
    });
    await expect(
      pageContent.getByRole("button", { name: "Yükle", exact: true }),
    ).toBeEnabled();
    await expect(
      page.locator('[data-wedding-template="filmstrip"]'),
    ).toHaveCount(0);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
}
