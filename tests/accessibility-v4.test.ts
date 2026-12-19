import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { contrastRatio } from "../src/lib/accessibility";
import { allowsVisualQaBypass } from "../src/lib/visual-qa";

test("V4 text tokens meet WCAG AA contrast in light and dark themes", () => {
  assert.ok(contrastRatio("#202426", "#ffffff") >= 4.5);
  assert.ok(contrastRatio("#666968", "#ffffff") >= 4.5);
  assert.ok(contrastRatio("#666968", "#f8f7f4") >= 4.5);
  assert.ok(contrastRatio("#ffffff", "#1d2529") >= 4.5);
  assert.ok(contrastRatio("#80632f", "#ffffff") >= 4.5);
  assert.ok(contrastRatio("#80632f", "#f8f7f4") >= 4.5);
});

test("ShineQR brand contract keeps the white canvas and navy actions", () => {
  const globalCss = readFileSync("src/styles.css", "utf8");
  const marketingCss = readFileSync(
    "src/components/marketing/marketing.module.css",
    "utf8",
  );
  const home = readFileSync(
    "src/components/marketing/MarketingPages.tsx",
    "utf8",
  );

  assert.match(globalCss, /--brand-canvas:\s*#ffffff/);
  assert.match(globalCss, /--gradient-page:\s*linear-gradient\(160deg, #fbfaf8 0%, #f3f1ee 46%, #e5e5e4 100%\)/);
  assert.match(globalCss, /--brand-strong:\s*#1d2529/);
  assert.match(globalCss, /--brand-accent:\s*#ab8848/);
  assert.match(marketingCss, /\.headerCta,\s*\n\.primary\s*\{\s*\n\s*background:\s*#1d2529/);
  assert.match(home, /eyebrow="ÜÇ ADIMDA SHINEQR"/);
  assert.match(home, /className=\{styles\.productScenes\}/);
  assert.match(home, /0\{i \+ 1\}/);
});

test("homepage creative experience keeps the visual-free hero and partner names", () => {
  const home = readFileSync("src/components/marketing/MarketingPages.tsx", "utf8");
  const partners = readFileSync("src/components/marketing/HomePartnerStrip.tsx", "utf8");
  const navigation = readFileSync("src/components/marketing/data.ts", "utf8");

  assert.doesNotMatch(home, /premiumHeroVisual/);
  assert.doesNotMatch(home, /HomeLoadingShowcase/);
  assert.doesNotMatch(partners, /<Image/);
  assert.match(partners, /partner\.name/);
  assert.doesNotMatch(navigation, /\/temalar/);
});

test("public marketing content exposes both customer journeys without unsupported social proof", () => {
  const home = readFileSync("src/components/marketing/MarketingPages.tsx", "utf8");
  const navigation = readFileSync("src/components/marketing/data.ts", "utf8");
  const businesses = readFileSync("src/components/business/BusinessDirectory.tsx", "utf8");
  const catalog = readFileSync("src/components/marketing/ProductsCatalog.tsx", "utf8");

  assert.match(home, /ETKİNLİK SAHİPLERİ/);
  assert.match(home, /İŞLETMELER/);
  assert.match(home, /CRM ve teklif takibi/);
  assert.match(navigation, /İşletmeleri Keşfet/);
  assert.doesNotMatch(businesses, /4[,.]9|128 değerlendirme|favori/i);
  assert.doesNotMatch(catalog, /30 GB|50 GB|100 GB|12 Ay Dijital Saklama/);
});

test("visual QA auth bypass is closed unless both explicit gates match", () => {
  assert.equal(allowsVisualQaBypass(undefined, null), false);
  assert.equal(allowsVisualQaBypass("1", null), false);
  assert.equal(allowsVisualQaBypass(undefined, "role-panel-contract"), false);
  assert.equal(allowsVisualQaBypass("1", "wrong-contract"), false);
  assert.equal(allowsVisualQaBypass("1", "role-panel-contract"), true);
});

test("V4 role workspace exposes focus, reduced motion, mobile and tablet contracts", () => {
  const css = readFileSync("src/components/admin/admin.css", "utf8");
  assert.match(css, /\.role-workspace a:focus-visible/);
  assert.match(css, /prefers-reduced-motion: reduce/);
  assert.match(css, /max-width: 1100px/);
  assert.match(css, /max-width: 680px/);
  assert.match(css, /min-height: 44px/);
  assert.doesNotMatch(css, /--admin-gold:\s*#966d2e/);
  assert.doesNotMatch(css, /--admin-muted:\s*#796b61/);
});

test("V4 application surfaces consume the central font tokens", () => {
  const surfaces = [
    "src/components/admin/admin.css",
    "src/components/v4/ui/V4Ui.module.css",
    "src/components/v4/marketing/V4Marketing.module.css",
    "src/components/business/business.module.css",
  ];

  for (const surface of surfaces) {
    const css = readFileSync(surface, "utf8");
    assert.doesNotMatch(
      css,
      /font(?:-family|\s*:)\s*[^;}]*\b(?:Georgia|Geist|Inter|Manrope|Arial)\b/i,
      `${surface} must use --font-sans or --font-display instead of a local stack`,
    );
  }
});

test("business detail reveals the lead form on demand and uses branded local icons", () => {
  const detail = readFileSync(
    "src/components/business/BusinessDetail.tsx",
    "utf8",
  );
  const css = readFileSync(
    "src/components/business/business.module.css",
    "utf8",
  );

  assert.match(detail, /const \[showLeadForm, setShowLeadForm\] = useState\(false\)/);
  assert.match(detail, /aria-expanded=\{showLeadForm\}/);
  assert.match(detail, /aria-controls="teklif-formu"/);
  assert.match(detail, /showLeadForm \? <div id="teklif-formu"/);
  assert.match(detail, /<SiGoogleforms size=\{19\} \/> Talep/);
  for (const icon of [
    "whatsapp",
    "phone",
    "directions",
    "instagram",
    "tiktok",
    "facebook",
    "website",
  ]) {
    assert.match(detail, new RegExp(`/business-ui/${icon}\\.svg`));
    assert.ok(readFileSync(`public/business-ui/${icon}.svg`, "utf8").includes("<svg"));
  }
  assert.match(css, /\.quickActions \.requestAction/);
  assert.match(css, /\.socialLinks \.instagram/);
  assert.match(css, /prefers-reduced-motion: reduce/);
});
