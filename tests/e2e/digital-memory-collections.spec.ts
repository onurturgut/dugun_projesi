import { expect, test } from "@playwright/test";

function verifyCollection(name: string, slug: string, concept: string) {
  test(`${name} links from Dijital Anı to all product surfaces`, async ({ page, request }) => {
    const detail = `/urunlerimiz/qr-wedding-paketleri/${slug}`;
    const assets = `/design-concepts/${concept}`;

    await page.goto("/urunlerimiz");
    const collection = page.locator('article[data-category="qr-wedding-paketleri"]')
      .filter({ has: page.getByRole("heading", { name, exact: true }) });
    await expect(collection).toBeVisible();
    await expect(collection.locator("img")).toHaveAttribute("src", /collection-presentation-concept/);
    await expect(collection.locator("img")).toHaveAttribute("src", new RegExp(concept));
    await expect(collection.locator(`a[href="${detail}"]`).first()).toBeAttached();
    expect((await page.goto(detail))?.ok()).toBe(true);

    for (const [route, label, files] of [
      ["loading", "Loading Page", ["loading-screen"]],
      ["wedding", "Wedding Page", ["wedding-upload-screen"]],
      ["qr-kod", "QR Kod", ["qr-horizontal-9x16", "qr-vertical-10x16", "welcome-board-50x70"]],
    ] as const) {
      const link = page.getByRole("region", { name: /Dijital Anı ürün sayfaları/ })
        .getByRole("link", { name: new RegExp(label) });
      await expect(link).toHaveAttribute("href", `${detail}/${route}`);
      expect((await page.goto(`${detail}/${route}`))?.ok()).toBe(true);
      for (const file of files) {
        const filename = `${file}-concept.png`;
        await expect(page.locator(`main img[src*="${concept}"][src*="${filename}"]`).first()).toBeVisible();
        expect((await request.get(`${assets}/${filename}`)).ok()).toBe(true);
      }
      if (route === "qr-kod") {
        await expect(page.getByText("Görsellerdeki QR kodları örnektir.", { exact: false })).toBeVisible();
      }
      await page.goto(detail);
    }
  });
}

verifyCollection("Gümüş Zambak", "gumus-zambak", "gumus-zambak-sunum-v2");
verifyCollection("Fildişi Mühür", "fildisi-muhur", "fildisi-muhur-sunum-v1");
verifyCollection("Okaliptüs", "okaliptus", "okaliptus-sunum-v1");

for (const [name, slug, concept] of [
  ["Fildişi Mühür", "fildisi-muhur", "fildisi-muhur-sunum-v1"],
  ["Gümüş Zambak", "gumus-zambak", "gumus-zambak-sunum-v2"],
  ["Okaliptüs", "okaliptus", "okaliptus-sunum-v1"],
] as const) {
  test(`${name} Loading preview plays inline through to the end`, async ({ page }) => {
    const directory = `/design-concepts/${concept}`;
    await page.goto(`/urunlerimiz/qr-wedding-paketleri/${slug}/loading`);
    const video = page.locator("video");
    await expect(video).toBeVisible();
    await expect(video).toHaveAttribute("poster", `${directory}/loading-screen-concept.png`);
    await expect(video).toHaveJSProperty("playsInline", true);
    await expect(video).toHaveJSProperty("paused", true);
    await video.evaluate((element: HTMLVideoElement) => element.play());
    await expect.poll(() => video.evaluate((element: HTMLVideoElement) => element.currentTime)).toBeGreaterThan(0.5);
    await expect(video).toHaveJSProperty("ended", true);
    expect(await video.evaluate((element: HTMLVideoElement) => element.duration)).toBeGreaterThan(6);
    expect(await video.evaluate(async (element: HTMLVideoElement, referencePath) => {
      const reference = new Image();
      reference.src = referencePath;
      await reference.decode();
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 96;
      const context = canvas.getContext("2d")!;
      context.drawImage(element, 0, 0, 96, 96);
      const frame = context.getImageData(0, 0, 96, 96).data;
      context.drawImage(reference, 0, 0, 96, 96);
      const expected = context.getImageData(0, 0, 96, 96).data;
      return frame.reduce((total, channel, index) => total + Math.abs(channel - expected[index]), 0) / frame.length;
    }, `${directory}/wedding-upload-screen-concept.png`)).toBeLessThan(4);
  });
}
