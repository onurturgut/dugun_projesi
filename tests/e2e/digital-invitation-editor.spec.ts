import { expect, test } from "@playwright/test";

const eventId = "editor-visual-test";

test.describe("digital invitation editor studio", () => {
  test.beforeEach(async ({ page }) => {
    await page.setExtraHTTPHeaders({ "x-shineqr-visual-qa": "role-panel-contract" });
    await page.route("**/api/**", async (route) => {
      const { pathname } = new URL(route.request().url());
      if (pathname === "/api/admin/notifications") {
        await route.fulfill({ json: { items: [], total: 0 } });
        return;
      }
      if (pathname === "/api/auth/me") {
        await route.fulfill({ contentType: "application/json", body: JSON.stringify({ id: "visual-owner", email: "owner@example.test", display_name: "Davet Sahibi", role: "owner", disabled: false, must_change_password: false, theme: "light" }) });
        return;
      }
      if (pathname === `/api/admin/weddings/${eventId}`) {
        await route.fulfill({ contentType: "application/json", body: JSON.stringify({ id: eventId, slug: "editor-visual-test", title: "Zeynep & Emir", bride_name: "Zeynep", groom_name: "Emir", event_type: "Düğün", wedding_date: "2027-06-19", cover_images: [], digital_invitation_access: { granted: true } }) });
        return;
      }
      if (pathname === `/api/admin/weddings/${eventId}/digital-invitation`) {
        await route.fulfill({ contentType: "application/json", body: JSON.stringify({ template_version: 1, status: "draft", theme_id: "botanical", content: { theme_id: "botanical" }, event_date: "2027-06-19", event_time: "19:00", venue: "", map_url: "", message: "" }) });
        return;
      }
      await route.fulfill({ contentType: "application/json", body: JSON.stringify({}) });
    });
  });

  test("keeps one live renderer inside the provided phone and updates cover controls", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 960 });
    await page.goto(`/admin/${eventId}/invitation`);
    await expect(page.getByRole("heading", { name: "İlk izlenimi düzenleyin" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Davetiye bölümleri" }).getByRole("button")).toHaveCount(8);

    const screen = page.locator("[class*=screenScroll]");
    const frame = page.locator('img[alt="Mor iPhone çerçevesi ve Dynamic Island"]');
    await expect(frame).toBeVisible();
    await expect(frame).toHaveJSProperty("complete", true);
    await expect(page.locator("[class*=hero] h1")).toContainText("Zeynep");

    const viewport = await screen.boundingBox();
    const phone = await page.locator("div[class*=_phone__]").boundingBox();
    expect(viewport).not.toBeNull();
    expect(phone).not.toBeNull();
    expect((viewport!.width / viewport!.height)).toBeGreaterThan(0.42);
    expect((viewport!.width / viewport!.height)).toBeLessThan(0.54);
    expect(viewport!.x).toBeGreaterThan(phone!.x);
    expect(viewport!.x + viewport!.width).toBeLessThan(phone!.x + phone!.width);

    await expect(screen.getByRole("button", { name: "Açılışı geç" })).toHaveCount(0);
    await screen.evaluate((node) => { node.scrollTop = 240; });
    const beforeScroll = await screen.evaluate((node) => node.scrollTop);
    await page.getByLabel("Gelin adı").fill("Defne Uzun İsim Testi");
    await expect(page.locator("[class*=hero] h1")).toContainText("Defne Uzun İsim Testi");
    await expect.poll(() => screen.evaluate((node) => node.scrollTop)).toBe(beforeScroll);
    await page.screenshot({ path: "output/design-qa/editor-redesign/1440-editor.png", fullPage: false });

    await page.getByLabel("Yazı karakteri").selectOption("serif");
    await expect(page.locator("[class*=hero] h1 > span").first()).toHaveCSS("font-family", /Georgia/);
    await page.getByRole("button", { name: "Açılışı oynat" }).click();
    await expect(screen).toHaveJSProperty("scrollTop", 0);
    await page.getByRole("button", { name: "Nasıl kullanılır?" }).click();
    await expect(page.getByRole("dialog", { name: "Davetiyenizi düzenleyin" })).toBeVisible();
  });

  test("fits a narrow mobile viewport without page overflow", async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(`/admin/${eventId}/invitation`);
    await page.getByRole("button", { name: "Kapak", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "Kapak" })).toBeVisible();
    const dimensions = await page.evaluate(() => ({ client: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth }));
    expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.client);
    await page.screenshot({ path: "output/design-qa/editor-redesign/390-editor.png", fullPage: false });
    await page.getByRole("button", { name: "Paneli kapat" }).click();
    await page.getByLabel("Diğer işlemler").click();
    await page.getByRole("button", { name: "Telefon maketi" }).click();
    await expect(page.locator('img[alt="Mor iPhone çerçevesi ve Dynamic Island"]')).toBeVisible();
  });
});
