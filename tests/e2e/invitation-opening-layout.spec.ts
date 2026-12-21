import { expect, test } from "@playwright/test";

test.describe("invitation opening and content height", () => {
  test("scaled editor preview ends scrolling at the visible invitation footer", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.goto("/davetiye-onizleme?tema=kraft-muhur-v2");
    const scrollRoot = page.locator("[data-invitation-scroll-root]");
    await page.getByRole("button", { name: "Açılışı geç" }).click();
    const scaledPreview = page.locator("[data-invitation-preview-scale]");
    const footer = scaledPreview.locator("footer");
    await expect(footer).toBeVisible();
    await expect.poll(() => scaledPreview.evaluate((node) => (node as HTMLElement).style.height)).not.toBe("");
    await scrollRoot.evaluate((node) => { const root = node as HTMLElement; root.scrollTop = root.scrollHeight; });
    await expect.poll(() => footer.evaluate((node) => {
      const root = node.closest("[data-invitation-scroll-root]")!;
      return Math.abs(node.getBoundingClientRect().bottom - root.getBoundingClientRect().bottom);
    })).toBeLessThanOrEqual(3);
  });

  test("fills the phone viewport with the envelope and locks scroll until GSAP completes", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.goto("/davetiye-onizleme?tema=kraft-muhur-v2");

    const scrollRoot = page.locator("[data-invitation-scroll-root]");
    const gate = page.locator("[data-invitation-opening]");
    const envelope = page.locator("[data-opening-card]");
    const seal = page.locator("[data-fold-seal]");
    await expect(gate).toBeVisible();
    await expect(page.locator("[data-chapter]")).toHaveCount(0);

    const screenBox = await scrollRoot.boundingBox();
    const envelopeBox = await envelope.boundingBox();
    const sealBox = await seal.boundingBox();
    expect(screenBox).not.toBeNull();
    expect(envelopeBox).not.toBeNull();
    expect(sealBox).not.toBeNull();
    expect(Math.abs(envelopeBox!.x - screenBox!.x)).toBeLessThanOrEqual(2);
    expect(Math.abs(envelopeBox!.y - screenBox!.y)).toBeLessThanOrEqual(2);
    expect(Math.abs(envelopeBox!.width - screenBox!.width)).toBeLessThanOrEqual(2);
    expect(Math.abs(envelopeBox!.height - screenBox!.height)).toBeLessThanOrEqual(2);
    expect(Math.abs((sealBox!.x + sealBox!.width / 2) - (screenBox!.x + screenBox!.width / 2))).toBeLessThanOrEqual(2);
    expect(Math.abs((sealBox!.y + sealBox!.height / 2) - (screenBox!.y + screenBox!.height / 2))).toBeLessThanOrEqual(2);
    await expect.poll(() => scrollRoot.evaluate((node) => (node as HTMLElement).style.overflow)).toBe("hidden");

    await seal.click();
    await page.waitForTimeout(250);
    await expect(gate).toBeVisible();
    await expect(page.locator("[data-chapter]")).toHaveCount(0);
    await expect.poll(() => scrollRoot.evaluate((node) => (node as HTMLElement).style.overflow)).toBe("hidden");
    await expect(gate).toHaveCount(0, { timeout: 6000 });
    await expect(page.locator("[data-chapter]").first()).toBeVisible();
    await expect.poll(() => scrollRoot.evaluate((node) => (node as HTMLElement).style.overflow)).toBe("");
  });

  test("uses the same full-screen opening at a real mobile width", async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/davetiye-onizleme/kraft-muhur-v2?gorunum=misafir");
    const envelope = page.locator("[data-opening-card]");
    const seal = page.locator("[data-fold-seal]");
    await expect(envelope).toBeVisible();
    await expect.poll(() => page.evaluate(() => document.documentElement.style.overflow)).toBe("hidden");
    const screenBox = await page.evaluate(() => ({ x: 0, y: 0, width: innerWidth, height: innerHeight }));
    const envelopeBox = await envelope.boundingBox();
    const sealBox = await seal.boundingBox();
    expect(envelopeBox).not.toBeNull();
    expect(sealBox).not.toBeNull();
    expect(Math.abs(envelopeBox!.width - screenBox!.width)).toBeLessThanOrEqual(2);
    expect(Math.abs(envelopeBox!.height - screenBox!.height)).toBeLessThanOrEqual(2);
    expect(Math.abs((sealBox!.x + sealBox!.width / 2) - (screenBox!.x + screenBox!.width / 2))).toBeLessThanOrEqual(2);
    expect(Math.abs((sealBox!.y + sealBox!.height / 2) - (screenBox!.y + screenBox!.height / 2))).toBeLessThanOrEqual(2);
    await seal.click();
    await expect(page.locator("[data-invitation-opening]")).toHaveCount(0, { timeout: 6000 });
    await expect.poll(() => page.evaluate(() => document.documentElement.style.overflow)).toBe("");
  });

  test("published invitation scroll ends at the actual footer for every current renderer theme", async ({ page }) => {
    let themeId = "botanical";
    await page.route("**/api/weddings/slug/qa-invitation", async (route) => {
      await route.fulfill({
        contentType: "application/json",
        body: JSON.stringify({
          bride_name: "Defne",
          groom_name: "Deniz",
          event_type: "Düğün",
          digital_invitation: {
            status: "published",
            event_date: "2027-09-18",
            event_time: "18:30",
            venue: "",
            map_url: "",
            message: "",
            content: {
              theme_id: themeId,
              loading_style: "none",
              animation_intensity: "reduced",
              bride_name: "Defne",
              groom_name: "Deniz",
              event_type: "Düğün",
              event_date: "2027-09-18",
              event_time: "18:30",
              venue: "",
              venue_address: "",
              message: "",
              timeline: [],
              menu: [],
              gallery_images: [],
              show_countdown: false,
              show_families: false,
              show_gallery: false,
              show_story: false,
              story_title: "",
              story_text: "",
              dress_code_title: "",
              dress_code_note: "",
              special_note: "",
              whatsapp_number: "",
              music_url: "",
              ceremony_date: "",
            },
          },
        }),
      });
    });

    await page.setViewportSize({ width: 390, height: 844 });
    for (const theme of ["botanical", "bluebell-timeless", "altin-damask"]) {
      themeId = theme;
      await page.goto("/invitation/qa-invitation");
      await expect(page.locator("footer").last()).toBeVisible();
      const measurements = await page.evaluate(() => {
        const footer = document.querySelector("footer:last-of-type");
        if (!footer) return null;
        return {
          documentHeight: document.documentElement.scrollHeight,
          footerBottom: footer.getBoundingClientRect().bottom + window.scrollY,
          iframeCount: document.querySelectorAll("iframe").length,
          pinSpacerCount: document.querySelectorAll(".pin-spacer").length,
        };
      });
      expect(measurements).not.toBeNull();
      expect(measurements!.documentHeight - measurements!.footerBottom).toBeLessThanOrEqual(2);
      expect(measurements!.iframeCount).toBe(0);
      expect(measurements!.pinSpacerCount).toBe(0);
    }
  });
});
