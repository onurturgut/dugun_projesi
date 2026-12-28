import { expect, test } from "@playwright/test";
import { defaultDigitalInvitationContent } from "../../src/lib/digital-invitation";

test("resume the saved section and update the same invitation draft", async ({ page }) => {
  test.setTimeout(180_000);
  const id = "db84c10a-7a92-43e8-9154-ec75667af83a";
  let draft = {
    id,
    section: "families",
    updated_at: "2026-01-01T10:00:00.000Z",
    content: {
      ...defaultDigitalInvitationContent,
      theme_id: "eko-40301-v2",
      bride_name: "Ayşe Defne",
      bride_family: "Çelik Ailesi",
    },
  };
  const updates: unknown[] = [];
  await page.setExtraHTTPHeaders({ "x-shineqr-visual-qa": "role-panel-contract" });
  await page.route("**/api/**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname === "/api/auth/me")
      return route.fulfill({ json: { id: "customer", role: "customer", display_name: "Test" } });
    if (url.pathname === "/api/cart") return route.fulfill({ json: [] });
    if (url.pathname !== "/api/admin/invitation-drafts")
      return route.fulfill({ json: { items: [] } });
    if (request.method() === "PUT") {
      const update = request.postDataJSON();
      updates.push(update);
      draft = { ...draft, ...update, updated_at: "2026-01-01T11:00:00.000Z" };
      return route.fulfill({ json: draft });
    }
    const locked = { ...draft, id: "locked", order: { status: "awaiting_transfer" } };
    const items = url.searchParams.has("id") ? [draft] : [draft, locked];
    return route.fulfill({ json: { items } });
  });
  await page.goto("/admin/drafts");
  const cookies = page.getByRole("button", { name: "Yalnızca zorunlu", exact: true });
  if (await cookies.isVisible()) await cookies.click();
  const resume = page.getByRole("link", { name: "Düzenlemeye devam" });
  await expect(resume).toHaveCount(1);
  const checkout = page.getByRole("link", { name: "Ödemeye geç" });
  await expect(checkout).toHaveAttribute(
    "href", `/checkout?invitationDraft=${id}`,
  );
  const paymentBox = await checkout.boundingBox();
  const resumeBox = await resume.boundingBox();
  expect(resumeBox!.x).toBeGreaterThanOrEqual(paymentBox!.x + paymentBox!.width);
  expect(resumeBox!.y).toBeLessThan(paymentBox!.y + paymentBox!.height);
  await resume.click();
  const family = page.getByRole("button", { name: "Aile", exact: true });
  const field = page.getByLabel("Gelin ailesi", { exact: true });
  await expect(field).toBeVisible({ timeout: 60_000 });
  await page.reload();
  await expect(family).toHaveAttribute("aria-selected", "true", { timeout: 60_000 });
  const mobile = page.viewportSize()!.width <= 820;
  await expect(field).toHaveValue("Çelik Ailesi");
  await field.fill("Öztürk Ailesi");
  if (mobile) await page.getByRole("button", { name: "Paneli kapat" }).click();
  await page.getByRole("button", { name: "Kaydet", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/drafts$/);
  expect(updates).toEqual([{
    id,
    section: "families",
    expected_updated_at: "2026-01-01T10:00:00.000Z",
    content: { ...draft.content, bride_family: "Öztürk Ailesi", theme_id: "eko-40301-v2" },
  }]);
  await resume.click();
  await expect(field).toHaveValue("Öztürk Ailesi", { timeout: 60_000 });
});

test("guest publishing carries the edited invitation through sign-in", async ({
  page,
}) => {
  await page.route("**/api/admin/invitation-drafts", async (route) => {
    await route.fulfill({ status: 401, json: { error: "Giriş yapın." } });
  });
  await page.goto("/urunlerimiz/dijital-davetiyeler/fildisi-muhur");
  const cookies = page.getByRole("button", {
    name: "Yalnızca zorunlu",
    exact: true,
  });
  await cookies.click();
  await page.getByRole("button", { name: "Davetiyeyi düzenle" }).click();
  const mobile = page.viewportSize()!.width <= 820;
  if (mobile) await page.getByRole("button", { name: "Kapak", exact: true }).click();
  await page.getByLabel("Gelin adı", { exact: true }).fill("Ayşe Defne");
  if (mobile) await page.getByRole("button", { name: "Paneli kapat" }).click();
  await page.getByRole("button", { name: mobile ? "Kaydet" : "Yayınla", exact: true }).click();
  await expect(page).toHaveURL(
    /\/auth\?returnTo=%2Fadmin%2Fdrafts%3Fresume%3D1/,
  );
  const saved = await page.evaluate(() =>
    JSON.parse(
      sessionStorage.getItem("shineqr.pending-invitation-draft") || "{}",
    ),
  );
  expect(saved.content.bride_name).toBe("Ayşe Defne");
  expect(saved.content.theme_id).toBe("eko-40301-v2");
});

test("typing a checkout reference shows the verified business under the field", async ({
  page,
}) => {
  await page.route("**/api/checkout/summary**", async (route) => {
    await route.fulfill({
      json: {
        items: [],
        invitation_draft: {
          id: "test-draft",
          content: { bride_name: "Defne", groom_name: "Deniz" },
        },
        pricing: {
          gross_cents: 250000,
          net_cents: 208333,
          vat_cents: 41667,
          currency: "TRY",
        },
        customer: {
          full_name: "Defne Deniz",
          email: "defne@example.test",
          phone: "",
        },
        blockers: { empty_cart: false, quote_only_items: false },
        payment_methods: {
          bank_transfer: { enabled: true },
          online_link: { enabled: false },
        },
      },
    });
  });
  await page.route("**/api/checkout/partner-reference", async (route) => {
    const { code } = route.request().postDataJSON();
    if (code.toUpperCase() === "ORNEK-STUDYO")
      await route.fulfill({
        json: {
          code,
          partner_id: "test-partner",
          partner_name: "Örnek Stüdyo",
        },
      });
    else
      await route.fulfill({
        status: 400,
        json: { error: "Bu davet kodu kullanılamıyor." },
      });
  });
  await page.goto("/?ref=ornek-studyo");
  await page.waitForFunction(() => sessionStorage.getItem("shineqr-referral") === "ORNEK-STUDYO");
  await page.goto("/checkout?invitationDraft=test-draft");
  const reference = page.getByLabel("İşletme davet kodu");
  await expect(reference).toHaveValue("ORNEK-STUDYO");
  await expect(
    page.getByRole("status").filter({ hasText: "Örnek Stüdyo" }),
  ).toBeVisible();
  await reference.fill("gecersiz-kod");
  await expect(
    page
      .getByRole("alert")
      .filter({ hasText: "Bu davet kodu kullanılamıyor." }),
  ).toBeVisible();
  await expect(page.getByText("Örnek Stüdyo")).toHaveCount(0);
});
