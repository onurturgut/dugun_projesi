import { expect, test } from "@playwright/test";

test("İş ortaklarımız listesinde Onur ile başlayan adlar gösterilmez", async ({ page }) => {
  const names = ["onur_baskıcı", "Onur Düğün", "  ONURMEN Fotoğrafçı", "Mavi Kare Stüdyo", "Stüdyo Onur"];
  await page.route("**/api/partners", (route) => route.fulfill({
    json: names.map((name, id) => ({ id: String(id), name })),
  }));
  await page.goto("/");
  const partners = page.getByRole("region", { name: "İş Ortaklarımız" });
  await expect(partners.getByText("Mavi Kare Stüdyo", { exact: true })).toHaveCount(2);
  await expect(partners.getByText("Stüdyo Onur", { exact: true })).toHaveCount(2);
  await expect(partners.getByText(/^\s*onur/i)).toHaveCount(0);
});

test("İş ortaklarının ardından Elazığ rehberi ve işletme maketleri görünür", async ({ page, request }) => {
  const businesses: { slug: string }[] = await (await request.get("/api/businesses")).json();
  await page.goto("/");
  const discovery = page.getByRole("region", { name: "Elazığ’daki düğün ve organizasyon işletmelerini keşfet" });
  await expect(discovery.locator("xpath=preceding-sibling::*[1]")).toHaveAttribute("aria-labelledby", "home-partners-title");
  const directory = "/isletmeler?q=Elaz%C4%B1%C4%9F";
  const laptop = discovery.getByRole("link", { name: "Elazığ işletme rehberini aç" });
  const phone = discovery.getByRole("link").last();
  await expect(laptop).toHaveAttribute("href", directory);
  await expect(discovery.getByRole("link", { name: "İşletmeleri incele" })).toHaveAttribute("href", directory);
  const published = businesses.some(({ slug }) => slug === "beylerbeyi-sarayi");
  await expect(phone).toHaveAttribute("href", published ? "/isletmeler/beylerbeyi-sarayi" : directory);
  for (const image of await discovery.locator("img").all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  }
  expect((await laptop.boundingBox())!.x).toBeLessThan((await phone.boundingBox())!.x);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.goto(directory);
  await expect(page.locator("#business-search")).toHaveValue("Elazığ");
});

test("Ana sayfada fiziksel davetiye fotoğrafları ve erişilebilir katalog bağlantıları", async ({ page, request }) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const response = await page.goto("/");
  expect(response?.status()).toBe(200);

  await expect(page.getByText("DENEYİMİN HER DETAYI", { exact: true })).toHaveCount(0);
  const grid = page.getByRole("region", { name: "Fiziksel Davetiyeler" });
  await expect(grid.locator("img")).toHaveCount(3);
  for (const image of await grid.locator("img").all()) {
    await image.scrollIntoViewIfNeeded();
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const preview = await request.get("/api/physical-invitation-preview?q=4030");
  const items: { slug: string }[] = preview.ok() ? (await preview.json()).items : [];
  const models = [
    ["Fildişi Mühür", "eko-polen-40301"],
    ["Gümüş Zambak", "eko-polen-40302"],
    ["Okaliptüs", "eko-polen-40303"],
  ];
  const available = models.filter(([, slug]) => items.some((item) => item.slug === slug));
  if (available.length) {
    for (const [name, slug] of available) {
      await expect(grid.getByRole("link", { name }))
        .toHaveAttribute("href", `/urunlerimiz/fiziksel-davetiyeler/${slug}`);
    }
    await expect(grid.getByRole("link", { name: "Tüm davetiyeleri incele" }))
      .toHaveAttribute("href", "/urunlerimiz/fiziksel-davetiyeler");
  } else {
    await expect(grid.getByRole("link", { name: "İletişime geç" })).toHaveAttribute("href", "/iletisim");
  }
  expect(errors).toEqual([]);
});
