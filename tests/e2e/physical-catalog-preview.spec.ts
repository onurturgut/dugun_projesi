import sharp from "sharp";
import { formatPhysicalCents } from "../../src/lib/physical-invitation-pricing";
import { expect, test } from "@playwright/test";

const catalog = "/urunlerimiz/fiziksel-davetiyeler";
const api = "/api/physical-invitation-preview";

test.beforeEach(async ({ request }) => {
  const probe = await request.get(api);
  test.skip(probe.status() === 404 || probe.status() === 503, "Requires the approved local inventory");
  expect(probe.ok()).toBeTruthy();
});

test("filters and pages draft records without exposing private fields", async ({ request }) => {
  const all = await (await request.get(api)).json();
  expect(all).toMatchObject({ total: 456, pages: 19, page: 1 });
  expect(all.items).toHaveLength(25);

  const categories = [
    ["eko-polen", 131], ["polen-sade", 123], ["stylish", 86], ["sunnet", 116],
  ] as const;
  for (const [category, total] of categories) {
    const ids = new Set();
    for (let page = 1; page <= Math.ceil(total / 25); page++) {
      const result = await (await request.get(api, { params: { category, page } })).json();
      expect(result).toMatchObject({ total, page });
      expect(result.items).toHaveLength(Math.min(25, total - (page - 1) * 25));
      for (const item of result.items) {
        expect(Object.keys(item).sort()).toEqual(["code", "collection", "cover", "id", "name", "salePriceCents", "saleVatIncluded", "slug"]);
        expect(item).toMatchObject({ collection: category, saleVatIncluded: null });
        expect(Number.isSafeInteger(item.salePriceCents) && item.salePriceCents > 0).toBe(true);
        expect(ids.has(item.id)).toBe(false);
        ids.add(item.id);
      }
    }
    expect(ids.size).toBe(total);
  }

  const exact = await (await request.get(api + "?category=eko-polen&q=40301&page=-5")).json();
  expect(exact).toMatchObject({ total: 1, page: 1, items: [{ code: "40301" }] });
  const missing = await (await request.get(api + "?q=999999")).json();
  expect(missing).toMatchObject({ total: 0, pages: 0, items: [] });
  const image = await request.get(all.items[0].cover);
  expect(image.headers()["content-type"]).toBe("image/webp");
  for (const [size, width] of [["thumb", 180], ["cover", 540], ["detail", 1280]] as const) {
    const result = await request.get(all.items[0].cover + "&size=" + size);
    expect(result.ok()).toBeTruthy();
    expect(result.headers()["cache-control"]).toContain("private");
    const dimensions = await sharp(await result.body()).metadata();
    expect(dimensions.format).toBe("webp");
    expect(dimensions.width).toBeLessThanOrEqual(width);
  }

  expect((await request.get(api + "?id=unknown&image=0")).status()).toBe(404);
});

test("opens collection, searches and switches gallery image", async ({ page }, testInfo) => {
  await page.goto(catalog);
  const consent = page.getByRole("button", { name: "Yalnızca zorunlu", exact: true });
  await consent.click();
  await expect(page.getByRole("heading", { name: "Davetinizin ilk dokunuşu." })).toBeVisible();
  await expect(page.getByRole("link", { name: "Davetiyeleri keşfet" })).toHaveAttribute("href", "#tasarimlar");
  await expect(page.getByRole("navigation", { name: "Ürün kategorileri" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Fiziksel Davetiye Tasarımları" })).toBeVisible();
  const featuredImage = page.locator('[class*="featuredPreview"] img');
  await expect.poll(() => featuredImage.evaluate((node: HTMLImageElement) => node.naturalWidth)).toBeGreaterThan(0);
  const cards = page.locator("main article");
  await expect(cards).toHaveCount(25);
  await expect(cards.first().getByText(/\/ adet/)).toBeVisible();
  await expect(cards.first().getByText(/KDV dahil|Fiyat onay\u0131 bekliyor/)).toHaveCount(0);
  await expect.poll(() => cards.first().locator("img").evaluate(
    (node: HTMLImageElement) => node.naturalWidth,
  )).toBeGreaterThan(0);
  if (testInfo.project.name === "phone") {
    expect(await page.locator("[aria-label='Fiziksel davetiye modelleri']").evaluate((grid) =>
      getComputedStyle(grid).gridTemplateColumns.split(" ").length)).toBe(1);
  }
  const favorite = cards.first().getByRole("button", { name: /favorilere ekle/ });
  await favorite.click();
  await expect(cards.first().getByRole("button", { name: /favorilerden/ })).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("link", { name: "Eko Polen", exact: true }).click();
  await expect(page).toHaveURL(/category=eko-polen/);
  await page.getByRole("link", { name: "Sonraki" }).click();
  await expect(page).toHaveURL(/page=2/);
  await page.getByRole("textbox", { name: "Ürün kodu" }).fill("40301");
  await page.getByRole("button", { name: "Ara", exact: true }).click();
  await expect(page).not.toHaveURL(/page=2/);
  await expect(cards).toHaveCount(1);
  await cards.getByRole("link", { name: "Detayları İncele" }).click();
  await expect(page).toHaveURL(/fiziksel-davetiyeler\/eko-polen-40301$/);
  const second = page.getByRole("button", { name: /görünüm 2$/ });
  const third = page.getByRole("button", { name: /görünüm 3$/ });
  await expect(async () => {
    await second.click();
    await expect(second).toHaveAttribute("aria-pressed", "true", { timeout: 1500 });
  }).toPass();
  const stage = page.locator('[class*="stage__"]');
  const image = stage.locator("img");
  await expect(image).toHaveAttribute("src", /image=1&size=detail/);
  await expect.poll(() => image.evaluate((node: HTMLImageElement) => node.naturalWidth)).toBeGreaterThan(0);

  if (testInfo.project.name === "phone") {
    await stage.evaluate((target) => {
      const touch = (clientX: number) => new Touch({ identifier: 1, target, clientX });
      target.dispatchEvent(new TouchEvent("touchstart", { bubbles: true, touches: [touch(220)] }));
      target.dispatchEvent(new TouchEvent("touchend", { bubbles: true, changedTouches: [touch(90)] }));
    });
    await expect(third).toHaveAttribute("aria-pressed", "true");
  }

  await stage.getByRole("button", { name: "Büyük görseli aç" }).click();
  const lightbox = page.getByRole("dialog", { name: "Ürün görseli" });
  await expect(lightbox).toBeVisible();
  await lightbox.getByRole("button", { name: "Sonraki" }).click();
  await expect(lightbox.locator("img")).toHaveAttribute("src", testInfo.project.name === "phone" ? /image=3/ : /image=2/);
  await lightbox.getByRole("button", { name: "Kapat" }).click();
  await expect(lightbox).not.toBeVisible();
});

test("uses the existing detail page and quote form for every collection", async ({ page }) => {
  let submitted: Record<string, unknown> | undefined;
  await page.route("**/api/cart", async (route) => {
    if (route.request().method() === "POST") {
      submitted = route.request().postDataJSON();
    }
    await route.fulfill({ status: 200, json: {} });
  });
  const examples = [
    ["eko-polen-40301", 1458], ["polen-sade-22504", 2592], ["stylish-10301", 1577],
    ["sunnet-30501", 1766], ["eko-polen-40305", 1026], ["altin-damask", 0],
  ] as const;
  for (const [slug, unit] of examples) {
    const code = slug.split("-").at(-1)!;
    const legacy = slug === "altin-damask";
    await page.goto(catalog + "/" + slug);
    const title = legacy ? /Altın Damask/ : new RegExp(code);
    await expect(page.getByRole("heading", { name: title, level: 1 })).toBeVisible();
    const consent = page.getByRole("button", { name: "Yalnızca zorunlu", exact: true });
    if (await consent.isVisible()) await consent.click();
    const panel = page.locator('[class*="physicalPurchasePanel"]');
    await expect(panel.locator("select").nth(0).locator("option")).toHaveCount(4);
    const envelope = panel.getByLabel("Zarf isim baskısı");
    await expect(envelope).toHaveCount(slug === "eko-polen-40305" ? 0 : 1);
    await expect(panel.getByLabel("Davetiye adedi").locator("option")).toHaveCount(20);
    await expect(panel.getByRole("link", { name: "WhatsApp ile sipariş" })).toHaveAttribute("href", "/iletisim");
    await expect(page.getByRole("navigation", { name: /ürün seçenekleri/ })).toHaveCount(legacy ? 1 : 0);
    await expect(panel.getByText("Fiyat onayı bekliyor")).toHaveCount(0);
    if (!legacy) {
      const price = panel.locator('[class*="physicalUnitPrice"] strong');
      await expect(price.first()).toContainText(formatPhysicalCents(unit));
      await expect(price.last()).toHaveText(formatPhysicalCents(unit * 50));
      const detailRequests: string[] = [];
      const record = (request: import("@playwright/test").Request) => {
        if (request.url().includes(catalog + "/" + slug)) detailRequests.push(request.url());
      };
      page.on("request", record);
      await panel.getByLabel("Davetiye adedi").selectOption("1000");
      await expect(price.last()).toHaveText(formatPhysicalCents(unit * 1000));
      await panel.getByLabel("Davetiye adedi").selectOption("50");
      await expect(price.last()).toHaveText(formatPhysicalCents(unit * 50));
      page.off("request", record);
      expect(detailRequests).toEqual([]);
      await expect(panel.getByText(/KDV dahil/)).toHaveCount(0);
    }
    if (slug === "eko-polen-40301" || slug === "eko-polen-40305" || legacy) {
      await panel.locator("select").nth(0).selectOption({ index: 1 });
      if (await envelope.count()) await envelope.selectOption({ index: 2 });
      const total = panel.locator('[class*="physicalUnitPrice"] strong').last();
      const previousTotal = await total.textContent();
      await panel.getByLabel("Davetiye adedi").selectOption("100");
      if (legacy) await expect(total).not.toHaveText(previousTotal!);
      await panel.getByRole("link", { name: "Sepete ekle", exact: true }).click();
      const form = page.getByRole("dialog", { name: "Baskı bilgilerini gir" });
      await expect(form).toBeVisible();
      await form.getByRole("button", { name: "Devam et" }).click();
      await form.getByRole("button", { name: "Devam et" }).click();
      submitted = undefined;
      await form.getByRole("button", { name: "Kaydet ve sepete ekle" }).click();
      await expect.poll(() => submitted).toMatchObject({
        product_category: "fiziksel-davetiyeler",
        product_slug: legacy ? "altin-damask-v1" : slug,
        collection_id: legacy ? "altin-damask-v1" : "eko-polen",
        invitation_quantity: 100,
        invitation_print: "Tek renk ofset baskı",
        envelope_print: slug === "eko-polen-40305" ? "" : "Varak yaldız baskı",
      });
      expect(submitted).not.toHaveProperty("unitPriceCents");
      expect(submitted).not.toHaveProperty("totalCents");
    } else {
      await expect(page.getByRole("button", { name: /görünüm [0-9]+$/ })).toHaveCount(0);
    }
  }
  await page.goto(catalog + "/unknown-00000");
  await expect(page.getByRole("heading", { name: "Aradığınız sayfa burada değil." })).toBeVisible();
});
