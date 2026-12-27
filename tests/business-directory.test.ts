import test from "node:test";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import {
  businessStorefrontInput,
  builtInPublicBusiness,
  defaultStorefront,
  mergePublicBusinesses,
  publicBusiness,
  storefrontPublicationIssues,
} from "../src/lib/business-directory";
import type { Partner } from "../src/lib/models";

const partner: Partner = {
  id: "business-1",
  name: "Örnek İşletme",
  phone: "05321234567",
  address: "Örnek açık adres",
  logo_url: "/covers/couple-1.jpg",
  active: true,
  created_at: "2026-11-14T00:00:00.000Z",
  business_types: ["photography", "florist"],
};

test("legacy active businesses remain publicly discoverable without leaking contact data", () => {
  const result = publicBusiness(partner);
  assert.equal(result?.name, partner.name);
  assert.deepEqual(result?.business_types, ["photography", "florist"]);
  assert.equal(result?.phone, null);
  assert.equal(result?.whatsapp_phone, null);
  assert.equal(result?.address, null);
});

test("draft and suspended storefronts are not public", () => {
  const storefront = defaultStorefront(partner);
  assert.equal(publicBusiness({ ...partner, storefront }), null);
  assert.equal(
    publicBusiness({
      ...partner,
      storefront: { ...storefront, status: "suspended" },
    }),
    null,
  );
});

test("temporary storefronts are only visible after publication and never expose claim information", () => {
  const temporary: Partner = {
    ...partner,
    active: false,
    temporary: { invite_hash: "internal-only" },
    storefront: defaultStorefront(partner),
  };
  assert.equal(publicBusiness(temporary), null);
  const result = publicBusiness({
    ...temporary,
    storefront: { ...defaultStorefront(partner), status: "published" },
  });
  assert.equal(result?.unverified, true);
  assert.equal(result?.phone, null);
  assert.equal(result?.address, null);
  assert.equal(JSON.stringify(result).includes("internal-only"), false);
});

test("published storefront exposes only explicitly enabled contact fields", () => {
  const storefront = {
    ...defaultStorefront(partner),
    slug: "ornek-isletme",
    status: "published" as const,
    show_phone: true,
  };
  const result = publicBusiness({ ...partner, storefront });
  assert.equal(result?.slug, "ornek-isletme");
  assert.equal(result?.phone, partner.phone);
  assert.equal(result?.address, null);
});

test("published storefront exposes only saved HTTPS social profile links", () => {
  const settings = {
    version: 1 as const,
    profile: {
      public_name: "",
      website_url: "",
      instagram_url: "https://instagram.com/example",
      tiktok_url: "https://tiktok.com/@example",
      facebook_url: "https://facebook.com/example",
      service_cities: [],
      working_hours: "",
      operations_contact_name: "",
      operations_contact_email: "",
    },
    brand: {
      customer_facing_name: "",
      support_phone: "",
      support_email: "",
      primary_color: "#B78A42",
      welcome_text: "",
      completion_text: "",
      show_partner_brand: true,
    },
    locations: [],
    organization_defaults: { event_type: "Düğün", venue: "", hero_message: "", thank_you_message: "" },
    notifications: { approval_updates: true, photographer_delivery: true, quota_warning: true, retention_warning: true, print_updates: true, finance_updates: true, weekly_summary: false },
    privacy: { customer_data_contact_email: "", security_alerts: true },
  };
  const result = publicBusiness({ ...partner, settings });
  assert.deepEqual(result?.social_links, {
    website: null,
    instagram: "https://instagram.com/example",
    tiktok: "https://tiktok.com/@example",
    facebook: "https://facebook.com/example",
  });
});

test("storefront input rejects unknown fields and unsafe links", () => {
  const input = {
    ...defaultStorefront(partner),
    cover_images: ["javascript:alert(1)"],
    unknown: true,
  };
  assert.equal(businessStorefrontInput.safeParse(input).success, false);
  assert.equal(
    businessStorefrontInput.safeParse({
      ...defaultStorefront(partner),
      map_url: "javascript:alert(1)",
    }).success,
    false,
  );
});

test("storefront input accepts versioned local business gallery assets", () => {
  assert.equal(
    businessStorefrontInput.safeParse({
      ...defaultStorefront(partner),
      cover_images: ["/businesses/botanik-kerem-garden/aerial.webp"],
    }).success,
    true,
  );
});

test("published storefront can expose an explicit public address and HTTPS map link", () => {
  const storefront = {
    ...defaultStorefront(partner),
    status: "published" as const,
    show_address: true,
    public_address: "Elazığ Merkez",
    map_url: "https://maps.google.com/?q=Elazig",
  };
  const result = publicBusiness({ ...partner, storefront });
  assert.equal(result?.address, "Elazığ Merkez");
  assert.equal(result?.map_url, "https://maps.google.com/?q=Elazig");
});

test("publishing requires a meaningful description, category and service city", () => {
  const storefront = defaultStorefront(partner);
  assert.deepEqual(storefrontPublicationIssues(partner, storefront), [
    "Kısa açıklama en az 20 karakter olmalı.",
    "En az bir hizmet şehri gerekli.",
  ]);
  assert.deepEqual(
    storefrontPublicationIssues(partner, {
      ...storefront,
      short_description:
        "Özel günlere profesyonel fotoğraf ve dekorasyon hizmeti.",
      service_cities: ["Elazığ"],
    }),
    [],
  );
});

test("business detail and directory consume the same public color palette", () => {
  const css = readFileSync("src/components/business/business.module.css", "utf8");

  assert.match(css, /--business-bg:\s*#fff/);
  assert.match(css, /--business-primary:\s*#1d2529/);
  assert.match(css, /--business-accent:\s*#e7e3db/);
  assert.match(css, /--business-border:\s*#e7e3db/);
  assert.match(css, /\.storefrontSite:has\(\.storefrontDetail\)/);
  assert.match(
    css,
    /\.storefrontSite:has\(\.storefrontDetail\) \.productFilters \.activeProductFilter[\s\S]*?background:\s*var\(--business-primary\)/,
  );
});

test("business detail keeps its header and location action responsive", () => {
  const css = readFileSync("src/components/business/business.module.css", "utf8");

  assert.match(css, /\.storefrontBrand\s*\{[\s\S]*?height:\s*100%[\s\S]*?overflow:\s*hidden/);
  assert.match(css, /\.storefrontBrand img\s*\{[\s\S]*?height:\s*min\(52px, calc\(100% - 10px\)\)/);
  assert.match(
    css,
    /@media \(max-width: 980px\)[\s\S]*?\.storefrontColumns\s*\{\s*grid-template-columns:\s*minmax\(0, 1fr\)/,
  );
  assert.match(
    css,
    /\.storefrontSite:has\(\.storefrontDetail\) \.sidebarBlock \.directions\s*\{\s*color:\s*#fff/,
  );
  assert.match(css, /\.topContact\s*\{[\s\S]*?min-height:\s*44px/);
});

test("built-in businesses appear in the directory and resolve by slug", () => {
  const business = builtInPublicBusiness("botanik-kerem-garden");
  assert.equal(business?.name, "Botanik Kerem Garden Kır Düğün Ve Organizasyon Salonu");
  assert.equal(mergePublicBusinesses([])[0]?.slug, "botanik-kerem-garden");
});

test("a stored business replaces its built-in fallback without duplication", () => {
  const builtIn = builtInPublicBusiness("botanik-kerem-garden")!;
  const stored = { ...builtIn, name: "Veritabanındaki ad" };
  const result = mergePublicBusinesses([stored]);
  assert.equal(result.filter((item) => item.slug === stored.slug).length, 1);
  assert.equal(result.find((item) => item.slug === stored.slug)?.name, stored.name);
});
