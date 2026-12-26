"use client";
import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { api, type Account } from "@/lib/api";
import { Notice, PasswordField } from "@/components/admin/Fields";
import { SecurityPanel } from "@/components/admin/SecurityPanel";
import { AdminShell } from "@/components/admin/AdminShell";
import { AccountRoleCenter } from "@/components/admin/AccountRoleCenter";
import { Eye, Heart, LockKeyhole, MonitorSmartphone, UserRound, Workflow } from "lucide-react";

type SettingsView = "profile" | "security" | "appearance" | "sessions" | "workspace";
export default function AccountSettingsPage() {
  const [error, setError] = useState(""),
    [busy, setBusy] = useState(false),
    [activeView, setActiveView] = useState<SettingsView>("profile");
  const router = useRouter(),
    qc = useQueryClient();
  const pathname = usePathname();
  useEffect(() => {
    if (pathname === "/account/password") router.replace("/account/settings");
  }, [pathname, router]);
  const me = useQuery({
    queryKey: ["me"],
    queryFn: () => api<Account>("/auth/me"),
  });
  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError("");
    if (form.get("password") !== form.get("confirm")) {
      setError("Yeni şifreler eşleşmiyor.");
      return;
    }
    setBusy(true);
    try {
      await api("/auth/password", {
        method: "POST",
        body: JSON.stringify({
          current_password: form.get("current_password"),
          password: form.get("password"),
        }),
      });
      qc.clear();
      // Keep the server-side AdminLayout auth guard, but enter it through a
      // document navigation to avoid the development RSC timing crash.
      window.location.replace("/admin");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (pathname === "/account/password")
    return <div className="admin-empty">Hesap ayarlarına yönlendiriliyorsunuz…</div>;
  return (
    <AdminShell>
      <div className="admin-heading account-settings-heading">
        <div>
          <p className="admin-kicker">HESAP</p>
          <h1>Hesap ayarları</h1>
          <p className="admin-subtitle">
            Profil, görünüm ve güvenlik tercihlerinizi tek yerden yönetin.
          </p>
        </div>
        {me.data ? <span className="account-type-badge">{me.data.role === "platform" ? "Süperadmin" : me.data.role === "owner" ? "Organizasyon sahibi" : me.data.partner_name || "İşletme hesabı"}</span> : null}
      </div>
      <div className="account-settings-center">
        <aside className="account-settings-sidebar" aria-label="Hesap ayarları">
          <span>HESAP</span>
          {([
            ["profile", "Profil", UserRound], ["security", "Güvenlik", LockKeyhole],
            ["appearance", "Görünüm", Eye], ["sessions", "Oturumlar", MonitorSmartphone],
            ["workspace", "Çalışma alanı", Workflow],
          ] as const).map(([id, label, Icon]) => <button key={id} type="button" className={activeView === id ? "active" : ""} onClick={() => setActiveView(id)}><Icon size={17}/><span>{label}</span></button>)}
          <button type="button" onClick={() => router.push("/favoriler")}>
            <Heart size={17} /><span>Favorilerim</span>
          </button>
        </aside>
        <main className="account-settings-content">
          {activeView === "profile" ? <SecurityPanel view="profile" /> : null}
          {activeView === "appearance" ? <SecurityPanel view="appearance" /> : null}
          {activeView === "sessions" ? <SecurityPanel view="sessions" /> : null}
          {activeView === "security" ? <div className="account-security-stack">
            <form id="password-settings" onSubmit={submit} className="admin-panel account-password-card">
              <div className="admin-section-heading"><div><span>PAROLA</span><h2>Parola değiştir</h2><p>Başka bir yerde kullanmadığınız, 8–64 karakterlik bir parola belirleyin.</p></div></div>
              <div className="account-password-fields">
                <PasswordField label="Mevcut / geçici şifre" name="current_password" autoComplete="current-password" required />
                <PasswordField label="Yeni şifre" name="password" autoComplete="new-password" minLength={8} maxLength={64} required />
                <PasswordField label="Yeni şifre tekrar" name="confirm" autoComplete="new-password" minLength={8} maxLength={64} required />
              </div>
              {error && <Notice>{error}</Notice>}
              <button disabled={busy} className="admin-button primary account-save-button">{busy ? "Kaydediliyor…" : "Parolayı güncelle"}</button>
            </form>
            <SecurityPanel view="security" />
          </div> : null}
          {activeView === "workspace" && me.data ? <AccountRoleCenter account={me.data} /> : null}
        </main>
      </div>
    </AdminShell>
  );
}
