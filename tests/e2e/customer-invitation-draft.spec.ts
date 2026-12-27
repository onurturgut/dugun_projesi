import { expect, test } from "@playwright/test";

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
