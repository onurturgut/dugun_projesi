import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { canAccess, weddingScope } from "../src/lib/policy";

const photographyOwner = {
  id: "photography-owner",
  email: "photo@example.com",
  display_name: "Fotoğrafçı İşletmesi",
  role: "partner" as const,
  staff_role: "partner_owner" as const,
  partner_id: "photo-partner",
  business_types: ["photography" as const],
  disabled: false,
  assigned_event_ids: ["assigned-wedding"],
};

test("photography business owner can access owned and explicitly assigned organizations", () => {
  assert.deepEqual(weddingScope(photographyOwner), {
    $or: [
      { partner_id: "photo-partner" },
      { id: { $in: ["assigned-wedding"] } },
    ],
  });
  assert.equal(canAccess(photographyOwner, { id: "assigned-wedding", partner_id: "venue-partner" } as never), true);
  assert.equal(canAccess(photographyOwner, { id: "other-wedding", partner_id: "venue-partner" } as never), false);
});

test("business account management is platform-only while photographer assignment uses business owners", () => {
  const handler = readFileSync("src/lib/server/handler.ts", "utf8");
  assert.match(handler, /route === "admin\/accounts"[\s\S]*?requirePlatform\(user\)/);
  assert.match(handler, /route === "admin\/photographers"[\s\S]*?business_types: "photography"/);
  assert.match(handler, /staff_role: "partner_owner"[\s\S]*?Aktif fotoğrafçı işletmesi bulunamadı/);
  assert.match(handler, /automaticPhotographer[\s\S]*?participant_role: "photographer"/);
  assert.match(handler, /event\.partner_id !== user\.partner_id[\s\S]*?photographer_sales/);
  const wizard = readFileSync("src/components/admin/EventWizardV2.tsx", "utf8");
  assert.match(wizard, /photographerPackage\.data\?\.active && !isPhotographyBusiness/);
});

test("single-owner migration archives extra accounts and has rollback support", () => {
  const migration = readFileSync("scripts/migrate-single-business-owner.mjs", "utf8");
  const setup = readFileSync("scripts/setup.mjs", "utf8");
  assert.match(migration, /archived_reason: MIGRATION/);
  assert.match(migration, /deleteMany\(\{ userId: account\.id \}\)/);
  assert.match(migration, /if \(rollback\)/);
  assert.match(migration, /photographer_account_id: item\.owner\.id/);
  assert.match(setup, /users_partner_active_owner_uq/);
});
