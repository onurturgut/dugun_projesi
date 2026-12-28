import { expect, test } from "@playwright/test";

test("contact confirmation opens only after storage and preserves failed submissions", async ({ page }) => {
  let requests = 0;
  const keys: string[] = [];
  await page.route("**/api/contact", async (route) => {
    requests++;
    keys.push(route.request().postDataJSON().id);
    await route.fulfill(requests === 1
      ? { status: 503, json: { error: "Tekrar deneyin." } }
      : { status: 201, json: { ok: true } });
  });
  await page.goto("/iletisim");
  const cookies = page.getByRole("button", { name: "Yalnızca zorunlu", exact: true });
  if (await cookies.isVisible()) await cookies.click();
  const form = page.locator("main form");
  await form.getByLabel("Ad soyad").fill("Ayşe Yılmaz");
  await form.getByLabel("E-posta").fill("test@example.com");
  await form.getByLabel("WhatsApp numarası").fill("0530 123 45 67");
  await form.getByLabel("Konu").selectOption("Teknik destek");
  const message = form.getByLabel("Mesaj", { exact: true });
  await message.fill("Davetiyemle ilgili bir sorum var.");
  const send = form.getByRole("button", { name: "Mesajı gönder" });
  await send.click();
  await expect(form.getByRole("alert")).toHaveText("Tekrar deneyin.");
  await expect(message).toHaveValue("Davetiyemle ilgili bir sorum var.");
  const dialog = page.getByRole("dialog", { name: "İletiniz gönderildi" });
  await expect(dialog).toHaveCount(0);
  await send.click();
  await expect(dialog).toBeVisible();
  await expect(dialog).toContainText("En kısa zamanda sizinle WhatsApp üzerinden iletişime geçilecektir.");
  await expect(dialog.locator("svg")).toBeVisible();
  expect(keys).toEqual([keys[0], keys[0]]);
  await dialog.getByRole("button", { name: "Tamam" }).click();
  await expect(message).toHaveValue("");
});
