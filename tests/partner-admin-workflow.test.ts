import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { passwordSchema, registrationPassword } from "../src/lib/server/validation";

test("partner list supports type and status filtering", () => {
  const page = readFileSync("src/app/admin/partners/page.tsx", "utf8");
  assert.match(page, /business_types\?\.includes\(businessType\)/);
  assert.match(page, /status === "active" \? item\.active : !item\.active/);
  assert.match(page, /Tüm işletme türleri/);
  assert.match(page, /Filtreleri temizle/);
  assert.match(page, /href="\/admin\/partners\/new"/);
  assert.doesNotMatch(page, /admin-drawer/);
});

test("partner creation collects storefront data in a six-step workflow", () => {
  const wizard = readFileSync("src/app/admin/partners/new/page.tsx", "utf8");
  assert.match(wizard, /İşletme bilgileri/);
  assert.match(wizard, /Yetkili hesap/);
  assert.match(wizard, /Dijital mağaza/);
  assert.match(wizard, /İşletme görselleri/);
  assert.match(wizard, /Ürün ve hizmetler/);
  assert.match(wizard, /Kontrol ve oluşturma/);
  assert.match(wizard, /business_types: BusinessType\[\]/);
  assert.match(wizard, /publish_storefront/);
  assert.match(wizard, /short_description/);
  assert.match(wizard, /service_cities/);
  assert.match(wizard, /CityMultiSelect/);
  assert.match(wizard, /WorkingHoursEditor/);
  assert.match(wizard, /cover_images\.length < 5/);
  assert.match(wizard, /InitialCatalogEditor/);
  assert.match(wizard, /latitude/);
  assert.match(wizard, /longitude/);
  assert.match(wizard, /show_phone/);
  assert.match(wizard, /show_address/);
  assert.match(wizard, /method: partner \? "PATCH" : "POST"/);
  assert.match(wizard, /temporary \? \[0, 2, 3, 5\] : \[0, 1, 2, 3, 4, 5\]/);
  assert.match(wizard, /step === 5/);
});

test("partner creation persists storefront and settings in the account transaction", () => {
  const handler = readFileSync("src/lib/server/handler.ts", "utf8");
  const route = handler.slice(
    handler.indexOf('if ((route === "admin/partners" || editTemporary) && user)'),
    handler.indexOf('if (route === "admin/photographers"'),
  );
  assert.match(route, /storefront: businessStorefrontInput\.optional\(\)/);
  assert.match(route, /storefrontPublicationIssues\(\s*partner,\s*storefront,?\s*\)/);
  assert.match(route, /"storefront\.slug": storefront\.slug/);
  assert.match(route, /withTransaction/);
  assert.match(route, /storefront,/);
  assert.match(route, /settings,/);
  assert.match(route, /initial_catalog: z\s*\.array\(businessCatalogItemInput\)/);
  assert.match(route, /business_catalog_items/);
  assert.match(route, /cover_images\.length < 5/);
});

test("registration accepts eight characters and keeps the character requirements", () => {
  assert.equal(registrationPassword.safeParse("Abc12345").success, true);
  for (const invalid of ["Abc1234", "abc12345", "ABC12345", "Abcdefgh", "Ab1" + "x".repeat(62)]) {
    assert.equal(registrationPassword.safeParse(invalid).success, false);
  }
});

test("registration recognizes Turkish capital and lowercase letters", () => {
  for (const [upper, lower] of ["Çç", "Ğğ", "İi", "Iı", "Öö", "Şş", "Üü"]) {
    assert.equal(registrationPassword.safeParse(upper + lower + "123456").success, true);
    assert.equal(registrationPassword.safeParse(upper + "1234567").success, false);
    assert.equal(registrationPassword.safeParse(lower + "1234567").success, false);
  }
});

test("central password policy accepts 8 to 64 characters", () => {
  assert.equal(passwordSchema.safeParse("1234567").success, false);
  assert.equal(passwordSchema.safeParse("12345678").success, true);
  assert.equal(passwordSchema.safeParse("x".repeat(64)).success, true);
  assert.equal(passwordSchema.safeParse("x".repeat(65)).success, false);
});

test("storefront gallery assets remain public and protected from cleanup", () => {
  const covers = readFileSync("src/lib/server/covers.ts", "utf8");
  assert.match(covers, /"storefront\.cover_images": url/);
  assert.match(covers, /"storefront\.cover_images": row\.url/);
  assert.match(covers, /business_catalog_items/);
});

test("initial catalog fields explain the expected input", () => {
  const editor = readFileSync("src/components/admin/InitialCatalogEditor.tsx", "utf8");
  assert.match(editor, /Sunduğunuz bir iş için Hizmet/);
  assert.match(editor, /Benzer kayıtları gruplandıran/);
  assert.match(editor, /Fiyatın neyin karşılığı olduğunu/);
  assert.match(editor, /KDV dahil satış fiyatını/);
  assert.match(editor, /En az 10, en fazla 1\.200 karakter/);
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
