import { expect, test } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const route = "/urunlerimiz/dijital-davetiyeler/altin-damask";
const output = "output/design-qa/altin-damask";

type OverflowItem = {
  element: string;
  className: string;
  text: string;
  clientWidth: number;
  scrollWidth: number;
};

async function overflowItems(page: import("@playwright/test").Page) {
  return page.locator("body").evaluate((body) => {
    const visible = (element: Element) => {
      const style = getComputedStyle(element);
      const rect = element.getBoundingClientRect();
      return style.display !== "none" && style.visibility !== "hidden" && rect.width > 0 && rect.height > 0;
    };
    return Array.from(body.querySelectorAll<HTMLElement>("*"))
      .filter((element) => visible(element) && element.scrollWidth > element.clientWidth + 1)
      .filter((element) => !String(element.className).includes("thumbRail"))
      .map((element) => ({
        element: element.tagName.toLowerCase(),
        className: element.className || "",
        text: (element.textContent || "").trim().replace(/\s+/g, " ").slice(0, 100),
        clientWidth: element.clientWidth,
        scrollWidth: element.scrollWidth,
      })) satisfies OverflowItem[];
  });
}

async function dismissCookieBanner(page: import("@playwright/test").Page) {
  const requiredOnly = page.getByRole("button", { name: /zorunlu/i });
  if (await requiredOnly.isVisible().catch(() => false)) await requiredOnly.click();
}

for (const width of [1440, 430, 390, 320]) {
  test(`Altın Damask stays within ${width}px viewport`, async ({ page }) => {
    await mkdir(output, { recursive: true });
    await page.setViewportSize({ width, height: width === 1440 ? 1000 : 844 });
    await page.goto(route, { waitUntil: "networkidle" });
    await dismissCookieBanner(page);
    await page.evaluate(() => document.fonts.ready);
    await page.addStyleTag({ content: "*,*::before,*::after{animation:none!important;transition:none!important}" });

    const preview = page.locator('[class*="previewPhone"]').first();
    await expect(preview).toBeVisible();
    await page.screenshot({ path: `${output}/${width}-page.png`, fullPage: false });
    await preview.screenshot({ path: `${output}/${width}-phone.png` });
    if (width === 1440) await page.locator('[class*="editorShell"]').screenshot({ path: `${output}/1440-editor.png` });

    const overflows = await overflowItems(page);
    const documentWidth = await page.evaluate(() => ({ viewport: window.innerWidth, page: document.documentElement.scrollWidth }));
    console.log(`OVERFLOW ${width}: ${JSON.stringify(overflows)}`);
    expect(documentWidth.page, "The document itself must not overflow horizontally").toBeLessThanOrEqual(documentWidth.viewport);
    expect(overflows, `Unexpected horizontal overflow at ${width}px`).toEqual([]);
  });
}

test("Altın Damask handles long dynamic copy", async ({ page }) => {
  const runtimeErrors: string[] = [];
  page.on("pageerror", (error) => runtimeErrors.push(error.message));
  page.on("console", (message) => { if (message.type() === "error") runtimeErrors.push(message.text()); });
  await mkdir(output, { recursive: true });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(route, { waitUntil: "networkidle" });
  await dismissCookieBanner(page);
  await page.getByLabel("Gelin adı").fill("Aleksandra Nur");
  await page.getByLabel("Damat adı").fill("Muhammed Alparslan");
  await page.getByLabel("Gelin ailesi").fill("Aleksandra Ailesi");
  await page.getByLabel("Damat ailesi").fill("Alparslan Ailesi");
  await page.getByLabel("Davet türü").selectOption("Nişan");
  await page.getByLabel("Mekân adı").fill("Sait Halim Paşa Yalısı Boğaz Davet Salonu");
  await page.getByLabel("Mekân adresi").fill("Emirgan, İstanbul");
  await page.getByLabel(/Yol tarifi bağlantısı/).fill("https://maps.google.com/?q=Emirgan");
  await page.getByLabel("Davet metni").fill("Hayatımızın bu çok özel gününde mutluluğumuzu paylaşmanız için sizleri aramızda görmekten büyük mutluluk duyacağız.");
  console.log(`RUNTIME ERRORS: ${JSON.stringify(runtimeErrors)}`);
  await page.evaluate(() => document.fonts.ready);

  const preview = page.locator('[class*="previewPhone"]').first();
  await expect(page.getByLabel("Gelin adı")).toHaveValue("Aleksandra Nur");
  await expect(page.getByLabel("Damat adı")).toHaveValue("Muhammed Alparslan");
  await expect(preview.locator("h1")).toContainText("Aleksandra Nur");
  await expect(preview).toContainText("Aleksandra Ailesi");
  await expect(preview).toContainText("Alparslan Ailesi");
  await expect(preview).toContainText("Nişan");
  await expect(preview).toContainText("Emirgan, İstanbul");
  await expect(preview.getByRole("link", { name: "Yol Tarifi" }).first()).toHaveAttribute("href", "https://maps.google.com/?q=Emirgan");
  await preview.evaluate((element) => { element.scrollTop = 0; });
  await preview.screenshot({ path: `${output}/390-phone-long-copy.png` });
  const headingMetrics = await preview.locator("h1").evaluate((heading) => ({
    clientWidth: heading.clientWidth,
    scrollWidth: heading.scrollWidth,
    clientHeight: heading.clientHeight,
    scrollHeight: heading.scrollHeight,
    fontSize: getComputedStyle(heading).fontSize,
    lineHeight: getComputedStyle(heading).lineHeight,
  }));
  const copyMetrics = await preview.locator('[class*="heroCopy"]').evaluate((copy) => ({ clientHeight: copy.clientHeight, scrollHeight: copy.scrollHeight }));
  console.log(`LONG HEADING: ${JSON.stringify(headingMetrics)}`);
  console.log(`LONG COPY: ${JSON.stringify(copyMetrics)}`);
  expect(copyMetrics.scrollHeight, "Long hero content must fit its allocated height").toBeLessThanOrEqual(copyMetrics.clientHeight + 1);
  const overflows = await overflowItems(page);
  console.log(`OVERFLOW LONG COPY: ${JSON.stringify(overflows)}`);
  expect(overflows, "Long dynamic copy must not cause horizontal overflow").toEqual([]);
});
