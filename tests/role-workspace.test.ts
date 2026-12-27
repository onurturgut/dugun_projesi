import assert from "node:assert/strict";
import test from "node:test";
import { existsSync, readFileSync } from "node:fs";
import { workspaceForAccount } from "../src/lib/role-workspace";

test("every approved business type receives a dedicated V4 workspace", () => {
  const cases = [
    ["photography", "FOTOĞRAFÇI"],
    ["venue", "DÜĞÜN SALONU"],
    ["planner", "ORGANİZASYON"],
    ["print_vendor", "BASKI"],
    ["bridal", "GELİNLİK"],
    ["florist", "ÇİÇEKÇİ"],
  ] as const;
  for (const [businessType, expected] of cases) {
    const workspace = workspaceForAccount({
      role: "partner",
      staff_role: "partner_owner",
      business_types: [businessType],
    });
    assert.match(workspace.eyebrow, new RegExp(expected));
    assert.ok(workspace.modules.length >= 4);
  }
});

test("organization planning controls live inside the workspace and creation is not duplicated", () => {
  const page = readFileSync("src/app/admin/page.tsx", "utf8");
  const overview = readFileSync(
    "src/components/admin/RoleWorkspaceOverview.tsx",
    "utf8",
  );

  assert.match(page, /controls=\{/);
  assert.match(page, /organization-planning-filter-grid/);
  assert.doesNotMatch(page, /admin-new-event-button/);
  assert.match(overview, /role-workspace-planning-controls/);
  assert.match(overview, /aria-expanded=\{creationOpen\}/);
});

test("guest owner and platform never inherit partner workspaces", () => {
  assert.match(
    workspaceForAccount({ role: "owner" }).eyebrow,
    /ORGANİZASYON SAHİBİ/,
  );
  assert.match(workspaceForAccount({ role: "platform" }).eyebrow, /PLATFORM/);
});

test("individual customer receives a commerce workspace without tenant modules", () => {
  const workspace = workspaceForAccount({ role: "customer" });
  assert.match(workspace.eyebrow, /BİREYSEL HESAP/);
  assert.equal(workspace.primaryAction.href, "/urunlerimiz/tum-urunler");
  assert.deepEqual(workspace.modules, []);
});

test("partner storefront is a dedicated workspace instead of account settings", () => {
  const workspace = workspaceForAccount({
    role: "partner",
    staff_role: "partner_owner",
    business_types: ["photography"],
  });
  const storefront = workspace.modules.find(
    (module) => module.href === "/admin/storefront",
  );
  assert.equal(storefront?.href, "/admin/storefront");
});

test("partner owner navigation excludes platform-managed photographers and authorized accounts", () => {
  const shell = readFileSync("src/components/admin/AdminShell.tsx", "utf8");
  const partnerNavigation = shell.slice(
    shell.indexOf('label: "CRM ve iş takibi"'),
  );
  assert.doesNotMatch(partnerNavigation, /label: "Fotoğrafçılar"/);
  assert.doesNotMatch(partnerNavigation, /label: "Yetkili hesaplar"/);
});

test("account settings use one canonical route above the tenant identity", () => {
  const shell = readFileSync("src/components/admin/AdminShell.tsx", "utf8");
  const accountSection = shell.indexOf('className="dashboard-account-section"');
  const tenantIdentity = shell.indexOf('className="dashboard-tenant"');
  assert.ok(accountSection > 0 && tenantIdentity > accountSection);
  assert.match(shell, /href="\/account\/settings"/);
  assert.doesNotMatch(shell, /href="\/account\/password"/);
  assert.match(shell, /accountSettingsActive\s*\? "Hesap ayarları"/);
});

test("legacy password route redirects and partner settings omit team management", () => {
  const passwordPage = readFileSync(
    "src/app/account/password/page.tsx",
    "utf8",
  );
  const settingsPage = readFileSync(
    "src/app/account/settings/page.tsx",
    "utf8",
  );
  const roleCenter = readFileSync(
    "src/components/admin/AccountRoleCenter.tsx",
    "utf8",
  );
  assert.match(passwordPage, /router\.replace\("\/account\/settings"\)/);
  assert.match(settingsPage, /export \{ default \}/);
  assert.doesNotMatch(
    roleCenter.slice(roleCenter.indexOf(': account.role === "owner"')),
    /İşletme personeli ve görev rollerini yönetin/,
  );
});

test("authenticated admin entry uses a document navigation", () => {
  const authPage = readFileSync("src/app/auth/page.tsx", "utf8");
  const passwordPage = readFileSync(
    "src/app/account/password/page.tsx",
    "utf8",
  );

  assert.match(authPage, /window\.location\.replace\(/);
  assert.match(passwordPage, /window\.location\.replace\("\/admin"\)/);
  assert.doesNotMatch(authPage, /router\.(?:push|replace)\([^)]*\/admin/);
});

test("public header login actions open authentication instead of business marketing", () => {
  const header = readFileSync(
    "src/components/marketing/UnifiedHeader.tsx",
    "utf8",
  );
  assert.match(header, /const accountHref = signedIn \? "\/admin" : "\/auth"/);
  assert.match(header, /signedIn \? "Hesabım" : "Giriş Yap"/);
  const shoppingPanel = readFileSync("src/components/marketing/ShoppingPanel.tsx", "utf8");
  assert.match(shoppingPanel, /returnTo=%2Ffavoriler/);
  assert.doesNotMatch(header, /href="\/isletmeler-icin"[^>]*>Giri/);
});

test("customer account shell exposes commerce links without tenant operations", () => {
  const shell = readFileSync("src/components/admin/AdminShell.tsx", "utf8");
  assert.match(shell, /me\.data\?\.role === "customer"/);
  assert.match(shell, /href: "\/favoriler", label: "Favorilerim"/);
  assert.match(shell, /href: "\/sepet", label: "Sepetim"/);
  assert.match(shell, /href: "\/admin\/orders", label: "Siparişlerim"/);
});

test("product details use the inline invitation editor without a management link", () => {
  const detail = readFileSync("src/components/marketing/ProductDetail.tsx", "utf8");
  assert.doesNotMatch(detail, /\/admin\/design-center/);
  assert.match(detail, /Davetiyeyi düzenle/);
  assert.match(detail, /DigitalInvitationEditor/);
});

test("authentication screen exposes registration beside login in one flow", () => {
  const auth = readFileSync("src/app/auth/page.tsx", "utf8");
  const css = readFileSync("src/app/auth/auth.module.css", "utf8");
  assert.match(auth, /className=\{styles\.authTabs\}/);
  assert.match(auth, /role="tablist"/);
  assert.match(auth, />\s*Kayıt Ol\s*</);
  assert.match(auth, /onSubmit=\{submitRegistration\}/);
  assert.match(css, /\.formPanel\s*\{[^}]*overflow-y:\s*auto/s);
});

test("business operations live in CRM while account settings stay personal", () => {
  const page = readFileSync("src/app/account/password/page.tsx", "utf8");
  const crm = readFileSync("src/app/admin/crm/page.tsx", "utf8");
  const panel = readFileSync(
    "src/components/admin/CrmOperationsSettingsPanel.tsx",
    "utf8",
  );
  assert.doesNotMatch(page, /PartnerSettingsPanel/);
  assert.doesNotMatch(page, /İşletme ayarları/);
  assert.match(crm, /CrmOperationsSettingsPanel/);
  assert.match(crm, /\["settings", "Ayarlar"\]/);
  assert.match(panel, /types\.includes\("photography"\)/);
  assert.match(panel, /types\.includes\("venue"\)/);
  assert.match(panel, /types\.includes\("bridal"\)/);
  assert.match(panel, /types\.includes\("planner"\)/);
  assert.match(panel, /Mağaza bilgileri Dijital Mağaza’da yönetilir/);
  assert.doesNotMatch(panel, /Müşteriye görünen ad/);
});

test("account settings use a responsive settings center instead of competing columns", () => {
  const page = readFileSync("src/app/account/password/page.tsx", "utf8");
  const security = readFileSync(
    "src/components/admin/SecurityPanel.tsx",
    "utf8",
  );
  const css = readFileSync("src/components/admin/admin.css", "utf8");
  assert.match(page, /account-settings-center/);
  assert.match(page, /account-settings-sidebar/);
  assert.match(page, /activeView === "security"/);
  assert.match(page, /<SecurityPanel view="profile"/);
  assert.match(page, /<SecurityPanel view="sessions"/);
  assert.match(
    security,
    /type SecurityView = "profile" \| "appearance" \| "security" \| "sessions"/,
  );
  assert.match(
    css,
    /\.account-settings-center\s*\{[\s\S]*?grid-template-columns:\s*248px minmax\(0, 1fr\)/,
  );
  assert.match(
    css,
    /@media \(max-width: 700px\)[\s\S]*?\.account-settings-sidebar\s*\{[\s\S]*?display:\s*flex/,
  );
});

test("retired admin pages are absent and the owner can open the event invitation", () => {
  const shell = readFileSync("src/components/admin/AdminShell.tsx", "utf8");
  for (const route of ["products", "design-center", "development-operations"]) {
    assert.doesNotMatch(shell, new RegExp(`/admin/${route}`));
    assert.equal(existsSync(`src/app/admin/${route}/page.tsx`), false);
  }
  const owner = workspaceForAccount({ role: "owner", owner_event_id: "event-id" });
  assert.equal(owner.modules.find((module) => module.metricLabel === "Davetiye")?.href, "/admin/event-id/invitation");
});

test("business CRM exposes reporting, statements, onboarding and quote sharing", () => {
  const crm = readFileSync("src/app/admin/crm/page.tsx", "utf8");
  const quotes = readFileSync("src/components/admin/CrmQuotePanel.tsx", "utf8");
  const storefront = readFileSync(
    "src/components/admin/StorefrontSettingsPanel.tsx",
    "utf8",
  );
  assert.match(crm, /\["reports", "Raporlar"\]/);
  assert.match(crm, /Satış ve dönüşüm raporları/);
  assert.match(crm, /Müşteri ekstresini görüntüle/);
  assert.match(crm, /CRM’inizi üç adımda kullanmaya başlayın/);
  assert.match(quotes, /Yazdır \/ PDF/);
  assert.match(quotes, /https:\/\/wa\.me/);
  assert.match(quotes, /mailto:/);
  assert.match(storefront, /operations: settings\.data\.operations/);
});

test("business CRM uses Turkish customer-facing terminology", () => {
  const crm = readFileSync("src/app/admin/crm/page.tsx", "utf8");
  const board = readFileSync(
    "src/components/admin/CrmPipelineBoard.tsx",
    "utf8",
  );
  const quotes = readFileSync("src/components/admin/CrmQuotePanel.tsx", "utf8");
  assert.match(crm, /\["pipeline", "Satış süreci"\]/);
  assert.match(board, /SATIŞ SÜRECİ/);
  assert.match(board, /Satış süreci panosu/);
  assert.match(quotes, /Sürümlü teklifler/);
  assert.doesNotMatch(board, /SATIŞ PIPELINE|Satış pipeline/);
  assert.doesNotMatch(quotes, /Versiyonlu teklifler|Teklif v\{/);
});

test("only the platform creates organizations and the wizard collects one full payment", () => {
  const wizard = readFileSync("src/components/admin/EventWizardV2.tsx", "utf8");
  const handler = readFileSync("src/lib/server/handler.ts", "utf8");
  assert.match(wizard, /Tek seferde tam ödeme/);
  assert.doesNotMatch(wizard, /kapora|Nakit|payment-plans/);
  assert.match(handler, /amount !== remaining/);
  assert.equal(workspaceForAccount({ role: "partner" }).primaryAction.href, "/admin/finance");
});
test("platform finance work is consolidated under one navigation entry", () => {
  const shell = readFileSync("src/components/admin/AdminShell.tsx", "utf8");
  const finance = readFileSync("src/app/admin/finance/page.tsx", "utf8");
  const legacyPricing = readFileSync(
    "src/app/admin/finance-center/page.tsx",
    "utf8",
  );
  const legacyAccounts = readFileSync(
    "src/app/admin/current-accounts/page.tsx",
    "utf8",
  );
  const legacyAccounting = readFileSync(
    "src/app/admin/accounting/page.tsx",
    "utf8",
  );

  const platformNavigation = shell.slice(
    shell.indexOf('me.data?.role === "platform"'),
    shell.indexOf(': me.data?.role === "owner"'),
  );
  assert.equal(
    (platformNavigation.match(/href: "\/admin\/finance"/g) || []).length,
    1,
  );
  assert.match(platformNavigation, /label: "Finans"/);
  assert.doesNotMatch(
    platformNavigation,
    /Finans ve Fiyatlandırma|Satış defteri ve hakediş|Cari hesaplar|Muhasebe işlemleri/,
  );
  assert.match(finance, /İşletme komisyonları/);
  assert.match(finance, /Giderler/);
  assert.match(finance, /Siparişler/);
  for (const redirect of [legacyPricing, legacyAccounts, legacyAccounting])
    assert.match(redirect, /redirect\("\/admin\/finance"\)/);
});
