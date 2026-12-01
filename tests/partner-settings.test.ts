import { test } from "node:test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { canManagePartnerSettings, defaultPartnerSettings, partnerSettingsInput, resolvePartnerSettings } from "../src/lib/partner-settings";

test("partner settings start with safe notification defaults", () => {
  const settings = defaultPartnerSettings({ name: "Işık Davet" });
  assert.equal(settings.profile.public_name, "Işık Davet");
  assert.equal(settings.notifications.quota_warning, true);
  assert.equal(settings.notifications.weekly_summary, false);
  assert.equal(settings.profile.tiktok_url, "");
  assert.equal(settings.profile.facebook_url, "");
  assert.equal(settings.operations.photography.default_delivery_days, 14);
  assert.equal(settings.operations.venue.schedule_conflict_warning, true);
});

test("social profile links require HTTPS", () => {
  const settings = defaultPartnerSettings({ name: "Işık Davet" });
  const input = {
    profile: settings.profile,
    brand: settings.brand,
    locations: settings.locations,
    organization_defaults: settings.organization_defaults,
    notifications: settings.notifications,
    privacy: settings.privacy,
    operations: settings.operations,
  };
  assert.equal(partnerSettingsInput.safeParse({ ...input, profile: { ...input.profile, tiktok_url: "http://tiktok.com/example" } }).success, false);
  assert.equal(partnerSettingsInput.safeParse({ ...input, profile: { ...input.profile, facebook_url: "https://facebook.com/example" } }).success, true);
});

test("partner settings reject non-HTTPS links and unknown commercial fields", () => {
  const settings = defaultPartnerSettings({ name: "Işık Davet" });
  assert.equal(partnerSettingsInput.safeParse({ ...settings, version: undefined }).success, false);
  const input = {
    profile: { ...settings.profile, website_url: "http://example.com" },
    organization_defaults: settings.organization_defaults,
    notifications: settings.notifications,
  };
  assert.equal(partnerSettingsInput.safeParse(input).success, false);
  assert.equal(partnerSettingsInput.safeParse({ ...input, commission_rate: 50 }).success, false);
});

test("legacy partners receive defaults without mutating stored settings", () => {
  const settings = resolvePartnerSettings({ name: "Salon A" });
  assert.equal(settings.organization_defaults.event_type, "Düğün");
  assert.equal(settings.version, 1);
  assert.equal(settings.operations.bridal.default_fitting_minutes, 60);
});

test("business operation defaults are validated and bounded", () => {
  const settings = defaultPartnerSettings({ name: "Salon A" });
  const valid = {
    profile: settings.profile,
    brand: settings.brand,
    locations: settings.locations,
    organization_defaults: settings.organization_defaults,
    notifications: settings.notifications,
    privacy: settings.privacy,
    operations: settings.operations,
  };
  assert.equal(partnerSettingsInput.safeParse(valid).success, true);
  assert.equal(partnerSettingsInput.safeParse({
    ...valid,
    operations: {
      ...valid.operations,
      photography: { ...valid.operations.photography, default_delivery_days: 0 },
    },
  }).success, false);
  assert.equal(partnerSettingsInput.safeParse({
    ...valid,
    operations: {
      ...valid.operations,
      planner: { ...valid.operations.planner, default_setup_time: "25:00" },
    },
  }).success, false);
});

test("only an active partner owner with a tenant can manage partner settings", () => {
  assert.equal(canManagePartnerSettings({ role: "partner", staff_role: "partner_owner", partner_id: "partner-a", disabled: false }), true);
  assert.equal(canManagePartnerSettings({ role: "partner", staff_role: "partner_sales", partner_id: "partner-a", disabled: false }), false);
  assert.equal(canManagePartnerSettings({ role: "partner", staff_role: "partner_owner", partner_id: null, disabled: false }), false);
  assert.equal(canManagePartnerSettings({ role: "platform", staff_role: "platform_admin", partner_id: null, disabled: false }), false);
  assert.equal(canManagePartnerSettings({ role: "partner", staff_role: "partner_owner", partner_id: "partner-a", disabled: true }), false);
});

test("storefront studio exposes horizontal sections and a two-column live editor", () => {
  const workspace = readFileSync("src/components/admin/StorefrontWorkspace.tsx", "utf8");
  const settings = readFileSync("src/components/admin/StorefrontSettingsPanel.tsx", "utf8");
  const css = readFileSync("src/components/admin/admin.css", "utf8");

  assert.match(workspace, /storefront-section-nav/);
  assert.match(workspace, /#storefront-gallery/);
  assert.match(workspace, /#storefront-contact/);
  assert.match(workspace, /#storefront-location/);
  assert.match(settings, /<StorefrontLivePreview/);
  assert.match(settings, /<StorefrontCatalogPanel/);
  const preview = readFileSync("src/components/admin/StorefrontLivePreview.tsx", "utf8");
  assert.match(preview, /businessStyles from "\.\.\/business\/business\.module\.css"/);
  assert.match(preview, /businessStyles\.storefrontDetail/);
  assert.match(preview, /businessStyles\.profileHero/);
  assert.match(preview, /businessStyles\.storefrontColumns/);
  const imageEditor = readFileSync("src/components/admin/StorefrontImageEditor.tsx", "utf8");
  assert.match(imageEditor, /storefront-crop-actions/);
  assert.match(imageEditor, /Kırp ve yükle/);
  assert.match(css, /\.storefront-crop-actions\s*\{[\s\S]*?position:\s*sticky/);
  assert.match(css, /\.storefront-section-nav nav\s*\{[\s\S]*?grid-template-columns:\s*repeat\(6,/);
  assert.match(css, /\.storefront-settings\s*\{[\s\S]*?grid-template-columns:\s*minmax\(0, 1\.08fr\) minmax\(360px, \.92fr\)/);
  assert.match(css, /\.storefront-settings > \.storefront-live-preview\s*\{[\s\S]*?position:\s*sticky/);
  assert.match(css, /\.storefront-settings \.partner-settings-grid > \*/);
});
