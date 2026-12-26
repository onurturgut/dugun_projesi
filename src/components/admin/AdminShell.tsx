"use client";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Building2,
  ChevronDown,
  FileClock,
  Images,
  Heart,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Menu,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Settings,
  ShoppingBag,
  Sun,
  X,
  Users,
  Activity,
  WalletCards,
  Palette,
  Workflow,
  Camera,
  Printer,
  ClipboardList,
  QrCode,
  Share2,
  Store,
  Package,
  ReceiptText,
} from "lucide-react";
import { toast } from "sonner";
import { api, type Account } from "@/lib/api";
import {
  accountAvatarUrl,
  organizationIdFromAdminPath,
} from "@/lib/customer-panel";
import "./admin.css";
import { AdminUtilities } from "./AdminUtilities";
export function AdminShell({ children }: { children: React.ReactNode }) {
  const router = useRouter(),
    pathname = usePathname(),
    searchParams = useSearchParams(),
    qc = useQueryClient();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => api<Account>("/auth/me"),
  });
  const theme = me.data?.theme || "light";
  useEffect(() => {
    const resolved =
      theme === "system"
        ? matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light"
        : theme;
    document.documentElement.dataset.adminTheme = resolved;
    return () => {
      delete document.documentElement.dataset.adminTheme;
    };
  }, [theme]);
  useEffect(() => setMobileOpen(false), [pathname]);
  const toggleTheme = async () => {
    try {
      const next = theme === "dark" ? "light" : "dark";
      await api("/auth/preferences", {
        method: "PATCH",
        body: JSON.stringify({ theme: next }),
      });
      await qc.invalidateQueries({ queryKey: ["me"] });
    } catch (reason) {
      toast.error(
        reason instanceof Error ? reason.message : "Tema değiştirilemedi.",
      );
    }
  };
  const ownerEventId = organizationIdFromAdminPath(pathname);
  const avatarUrl = me.data
    ? accountAvatarUrl(me.data.role, me.data.partner_logo_url)
    : undefined;
  const navigation =
    me.data?.role === "platform"
      ? [
          { href: "/admin", label: "Organizasyonlar", icon: LayoutDashboard },
          { href: "/admin/products", label: "Ürünler", icon: Package },
          {
            href: "/admin/design-center",
            label: "Tasarım Merkezi",
            icon: Palette,
          },
          {
            href: "/admin/design-plans",
            label: "Tasarım Planları",
            icon: ClipboardList,
          },
          { href: "/admin/partners", label: "İşletmeler", icon: Building2 },
          {
            href: "/admin/photographers",
            label: "Fotoğrafçılar",
            icon: Camera,
          },
          {
            href: "/admin/print-jobs",
            label: "Baskı operasyonu",
            icon: Printer,
          },
          { href: "/admin/accounts", label: "Yetkili hesaplar", icon: Users },
          { href: "/admin/operations", label: "Medya merkezi", icon: Activity },
          {
            href: "/admin/finance",
            label: "Finans Merkezi",
            icon: WalletCards,
          },
          ...(!me.data?.staff_role || ["platform_admin", "finance_manager"].includes(me.data.staff_role)
            ? [{ href: "/admin/checkout-orders", label: "Siparişler", icon: ReceiptText }]
            : []),
          { href: "/admin/audit", label: "İşlem kayıtları", icon: FileClock },
          ...(!me.data?.staff_role || me.data.staff_role === "platform_admin"
            ? [
                {
                  href: "/admin/development-operations",
                  label: "Geliştirme operasyonları",
                  icon: Workflow,
                },
              ]
            : []),
        ]
      : me.data?.role === "customer"
        ? [
            {
              href: "/urunlerimiz/tum-urunler",
              label: "Ürünleri keşfet",
              icon: Package,
            },
            { href: "/favoriler", label: "Favorilerim", icon: Heart },
            { href: "/sepet", label: "Sepetim", icon: ShoppingBag },
            { href: "/admin/drafts", label: "Taslaklarım", icon: Images },
            { href: "/admin/orders", label: "Siparişlerim", icon: ReceiptText },
          ]
        : me.data?.role === "owner"
          ? [
              { href: "/admin", label: "Etkinliğim", icon: Images },
              { href: "/favoriler", label: "Favorilerim", icon: Heart },
              { href: "/admin/drafts", label: "Taslaklarım", icon: Images },
              ...(ownerEventId
                ? [
                    {
                      href: `/admin/${ownerEventId}/invitation`,
                      label: "Dijital davetiye",
                      icon: Share2,
                    },
                    {
                      href: `/admin/${ownerEventId}?section=share`,
                      label: "Paylaşım ve QR",
                      icon: QrCode,
                    },
                    {
                      href: `/admin/${ownerEventId}?section=photographer`,
                      label: "Fotoğrafçı talebi",
                      icon: Camera,
                    },
                    {
                      href: `/admin/${ownerEventId}?section=settings`,
                      label: "Organizasyon ayarları",
                      icon: Settings,
                    },
                  ]
                : []),
              {
                href: "/admin/design-center",
                label: "Tasarım Merkezi",
                icon: Palette,
              },
              {
                href: "/admin/orders",
                label: "Siparişlerim",
                icon: ReceiptText,
              },
            ]
          : me.data?.staff_role === "print_vendor"
            ? [
                {
                  href: "/admin/print-jobs",
                  label: "Baskı işlerim",
                  icon: Printer,
                },
                {
                  href: "/admin/design-center",
                  label: "Tasarım Merkezi",
                  icon: Palette,
                },
              ]
            : [
                {
                  href: "/admin",
                  label:
                    me.data?.staff_role === "photographer"
                      ? "Atanmış işler"
                      : "Organizasyonlarım",
                  icon: LayoutDashboard,
                },
                {
                  href: "/admin/design-center",
                  label: "Tasarım Merkezi",
                  icon: Palette,
                },
                ...(!me.data?.staff_role ||
                me.data.staff_role === "partner_owner"
                  ? [
                      {
                        href: "/admin/crm",
                        label: "CRM ve iş takibi",
                        icon: Workflow,
                      },
                    ]
                  : []),
                ...(!me.data?.staff_role ||
                me.data.staff_role === "partner_owner"
                  ? [
                      {
                        href: "/admin/storefront",
                        label: "Dijital mağaza",
                        icon: Store,
                      },
                      {
                        href: "/admin/finance-center",
                        label: "Komisyon ve kazanç",
                        icon: WalletCards,
                      },
                    ]
                  : []),
              ];
  const current = navigation.find((item) => {
    const [hrefPath, hrefQuery] = item.href.split("?");
    const hrefSection = new URLSearchParams(hrefQuery || "").get("section");
    if (hrefPath === "/admin") return pathname === "/admin";
    return (
      pathname === hrefPath &&
      (hrefSection
        ? searchParams.get("section") === hrefSection
        : !searchParams.get("section"))
    );
  });
  const accountSettingsActive = pathname.startsWith("/account/");
  const roleLabel =
    me.data?.role === "platform"
      ? "Platform yönetimi"
      : me.data?.role === "partner"
        ? me.data.business_types?.includes("photography")
          ? "Fotoğrafçı paneli"
          : me.data.business_types?.includes("venue")
            ? "Düğün salonu paneli"
            : me.data.business_types?.includes("planner")
              ? "Organizasyon paneli"
              : me.data.business_types?.includes("print_vendor")
                ? "Baskı paneli"
                : me.data.business_types?.includes("bridal")
                  ? "Gelinlik paneli"
                  : me.data.business_types?.includes("florist")
                    ? "Çiçekçi paneli"
                    : "İşletme paneli"
        : "Müşteri paneli";

  const SidebarContent = () => (
    <>
      <div className="dashboard-sidebar-head">
        <Link
          href="/admin"
          className="dashboard-brand"
          aria-label="ShineQR panel ana sayfası"
        >
          <Image src="/brand/shineqr-mark.png" alt="" width={36} height={36} />
          <span>
            <strong>SHINEQR</strong>
            <small>{roleLabel}</small>
          </span>
        </Link>
        <button
          type="button"
          className="dashboard-collapse"
          onClick={() => setCollapsed((value) => !value)}
          aria-label={collapsed ? "Menüyü genişlet" : "Menüyü daralt"}
        >
          {collapsed ? (
            <PanelLeftOpen size={18} />
          ) : (
            <PanelLeftClose size={18} />
          )}
        </button>
      </div>
      <div className="dashboard-nav-label">ÇALIŞMA ALANI</div>
      <nav className="dashboard-sidebar-nav" aria-label="Panel menüsü">
        {navigation.map(({ href, label, icon: Icon }) => {
          const [hrefPath, hrefQuery] = href.split("?");
          const hrefSection = new URLSearchParams(hrefQuery || "").get(
            "section",
          );
          const active =
            hrefPath === "/admin"
              ? pathname === "/admin" ||
                (me.data?.role !== "owner" &&
                  /^\/admin\/[^/]+\/(design)(\/|$)/.test(pathname))
              : (pathname === hrefPath ||
                  (hrefPath === "/admin/checkout-orders" &&
                    pathname.startsWith(`${hrefPath}/`))) &&
                (hrefSection
                  ? searchParams.get("section") === hrefSection
                  : !searchParams.get("section"));
          return (
            <Link
              href={href}
              key={href}
              aria-current={active ? "page" : undefined}
              title={collapsed ? label : undefined}
            >
              <Icon size={18} strokeWidth={1.7} />
              <span>{label}</span>
            </Link>
          );
        })}
      </nav>
      <div className="dashboard-account-section">
        <div className="dashboard-nav-label">HESAP</div>
        <nav
          className="dashboard-sidebar-nav dashboard-account-nav"
          aria-label="Hesap menüsü"
        >
          <Link
            href="/account/settings"
            aria-current={accountSettingsActive ? "page" : undefined}
            title={collapsed ? "Hesap ayarları" : undefined}
          >
            <Settings size={18} strokeWidth={1.7} />
            <span>Hesap ayarları</span>
          </Link>
        </nav>
      </div>
      <div className="dashboard-sidebar-foot">
        <div className="dashboard-tenant">
          <span className="admin-avatar">
            {avatarUrl ? (
              <Image src={avatarUrl} alt="" fill unoptimized sizes="36px" />
            ) : (
              me.data?.display_name?.slice(0, 1) || "S"
            )}
          </span>
          <span>
            <strong>{me.data?.display_name || "Hesabım"}</strong>
            <small>{me.data?.partner_name}</small>
          </span>
        </div>
      </div>
    </>
  );

  return (
    <div
      className={`admin-app ${collapsed ? "dashboard-collapsed" : ""}`}
      data-role={me.data?.role || "loading"}
    >
      <a href="#admin-content" className="admin-skip">
        İçeriğe geç
      </a>
      <aside className="dashboard-sidebar">
        <SidebarContent />
      </aside>
      {mobileOpen && (
        <>
          <button
            className="dashboard-mobile-backdrop"
            aria-label="Menüyü kapat"
            onClick={() => setMobileOpen(false)}
          />
          <aside
            className="dashboard-mobile-sidebar is-open"
            aria-label="Mobil panel menüsü"
          >
            <button
              className="dashboard-mobile-close"
              type="button"
              onClick={() => setMobileOpen(false)}
              aria-label="Menüyü kapat"
            >
              <X size={20} />
            </button>
            <SidebarContent />
          </aside>
        </>
      )}
      <div className="dashboard-page">
        {me.data?.preview_read_only ? (
          <div className="admin-preview-banner">
            <span>
              <strong>Salt okunur hesap görünümü:</strong>{" "}
              {me.data.display_name}
            </span>
            <button
              className="admin-button"
              onClick={async () => {
                try {
                  await api("/auth/preview-stop", { method: "POST" });
                  qc.clear();
                  window.location.assign("/admin/accounts");
                } catch (reason) {
                  toast.error(
                    reason instanceof Error
                      ? reason.message
                      : "Platform hesabına dönülemedi.",
                  );
                }
              }}
            >
              Platform hesabına dön
            </button>
          </div>
        ) : null}
        <header className="dashboard-topbar">
          <button
            type="button"
            className="dashboard-menu-button"
            onClick={() => setMobileOpen(true)}
            aria-label="Menüyü aç"
            aria-expanded={mobileOpen}
          >
            <Menu size={20} />
          </button>
          <div className="dashboard-breadcrumb" aria-label="Sayfa yolu">
            <span>{roleLabel}</span>
            <ChevronDown size={13} aria-hidden="true" />
            <strong>
              {accountSettingsActive
                ? "Hesap ayarları"
                : current?.label || "Organizasyon"}
            </strong>
          </div>
          <div className="dashboard-topbar-actions">
            <AdminUtilities />
            <button
              className="admin-theme-toggle"
              onClick={toggleTheme}
              disabled={me.data?.preview_read_only}
              aria-label={
                theme === "dark" ? "Gündüz moduna geç" : "Gece moduna geç"
              }
              title={theme === "dark" ? "Gündüz modu" : "Gece modu"}
            >
              {theme === "dark" ? <Sun size={17} /> : <Moon size={17} />}
            </button>
            <details className="admin-account">
              <summary aria-label="Hesap ve gezinme menüsü">
                <span className="admin-avatar">
                  {avatarUrl ? (
                    <Image
                      src={avatarUrl}
                      alt={`${me.data?.partner_name || "İşletme"} logosu`}
                      fill
                      unoptimized
                      sizes="34px"
                    />
                  ) : (
                    me.data?.display_name?.slice(0, 1) || "A"
                  )}
                </span>
                <span className="admin-account-label">Hesabım</span>
                <ChevronDown size={14} />
              </summary>
              <div className="admin-account-menu">
                <p>{me.data?.display_name || "Hesabım"}</p>
                <small className="admin-account-partner">
                  {me.data?.partner_name}
                </small>
                <Link href="/favoriler">
                  <Heart size={16} /> Favorilerim
                </Link>
                <Link href="/account/settings">
                  <KeyRound size={16} /> Hesap ayarları
                </Link>
                <button
                  onClick={async () => {
                    try {
                      await api("/auth/logout", { method: "POST" });
                      qc.clear();
                      router.replace("/auth");
                      router.refresh();
                    } catch {
                      toast.error("Çıkış yapılamadı. Tekrar deneyin.");
                    }
                  }}
                >
                  <LogOut size={16} /> Çıkış yap
                </button>
              </div>
            </details>
          </div>
        </header>
        <main id="admin-content" className="admin-main" tabIndex={-1}>
          {children}
        </main>
      </div>
    </div>
  );
}
