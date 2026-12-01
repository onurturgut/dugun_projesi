import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { passwordSchema } from "../src/lib/server/validation";

test("partner list supports type and status filtering", () => {
  const page = readFileSync("src/app/admin/partners/page.tsx", "utf8");
  assert.match(page, /business_types\?\.includes\(businessType\)/);
  assert.match(page, /status === "active" \? item\.active : !item\.active/);
  assert.match(page, /Tüm işletme türleri/);
  assert.match(page, /Filtreleri temizle/);
  assert.match(page, /href="\/admin\/partners\/new"/);
  assert.doesNotMatch(page, /admin-drawer/);
});

test("partner creation is a four-step full-page workflow", () => {
  const wizard = readFileSync("src/app/admin/partners/new/page.tsx", "utf8");
  assert.match(wizard, /İşletme bilgileri/);
  assert.match(wizard, /Yetkili hesap/);
  assert.match(wizard, /Marka ve logo/);
  assert.match(wizard, /Kontrol ve oluşturma/);
  assert.match(wizard, /business_types: BusinessType\[\]/);
  assert.match(wizard, /method: "POST"/);
  assert.match(wizard, /step === 3/);
});

test("central password policy accepts 8 to 64 characters", () => {
  assert.equal(passwordSchema.safeParse("1234567").success, false);
  assert.equal(passwordSchema.safeParse("12345678").success, true);
  assert.equal(passwordSchema.safeParse("x".repeat(64)).success, true);
  assert.equal(passwordSchema.safeParse("x".repeat(65)).success, false);
});

test("homepage partner strip includes active businesses without requiring a logo", () => {
  const handler = readFileSync("src/lib/server/handler.ts", "utf8");
  const strip = readFileSync("src/components/marketing/HomePartnerStrip.tsx", "utf8");
  const publicRoute = handler.slice(
    handler.indexOf('if (route === "partners" && method === "GET")'),
    handler.indexOf('if (route === "businesses" && method === "GET")'),
  );

  assert.match(publicRoute, /active: true, id: \{ \$nin: \["platform", "demo-partner"\] \}/);
  assert.doesNotMatch(publicRoute, /logo_url/);
  assert.match(publicRoute, /projection: \{ _id: 0, id: 1, name: 1 \}/);
  assert.match(strip, /partner\.name/);
});
