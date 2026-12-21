"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useLayoutEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  CircleAlert,
  Eye,
  EyeOff,
  LoaderCircle,
  MailCheck,
  Moon,
  ShieldCheck,
  Sun,
} from "lucide-react";
import { api, ApiError } from "@/lib/api";
import styles from "./auth.module.css";

type AuthTab = "login" | "register";
type View = "form" | "mfa" | "registered";
type Theme = "light" | "dark";
const themeKey = "shineqr-auth-theme";

function safeReturnTo(value: string | null) {
  return value?.startsWith("/") && !value.startsWith("//") ? value : null;
}

function passwordScore(password: string) {
  return [
    password.length >= 12,
    /[a-z]/.test(password) && /[A-Z]/.test(password),
    /\d/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ].filter(Boolean).length;
}

export default function AuthPage() {
  const searchParams = useSearchParams();
  const usernameRef = useRef<HTMLInputElement>(null);
  const totpRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<AuthTab>(
    searchParams.get("tab") === "register" ||
      searchParams.get("registered") === "1"
      ? "register"
      : "login",
  );
  const [view, setView] = useState<View>(
    searchParams.get("registered") === "1" ? "registered" : "form",
  );
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [passwordVisible, setPasswordVisible] = useState(false);
  const [remember, setRemember] = useState(true);
  const [totp, setTotp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [capsLock, setCapsLock] = useState(false);
  const [theme, setTheme] = useState<Theme>("light");
  const [registrationEmail, setRegistrationEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  const strength = useMemo(
    () => passwordScore(registerPassword),
    [registerPassword],
  );

  useLayoutEffect(() => {
    const savedTheme = window.localStorage.getItem(themeKey);
    const activeTheme =
      savedTheme === "light" || savedTheme === "dark"
        ? savedTheme
        : window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";
    document.documentElement.dataset.authTheme = activeTheme;
    setTheme(activeTheme);
  }, []);

  const selectTab = (nextTab: AuthTab) => {
    setTab(nextTab);
    setView("form");
    setError("");
  };

  const submitLogin = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await api<{ must_change_password: boolean; role: string }>(
        "/auth/login",
        {
          method: "POST",
          body: JSON.stringify({
            email: username,
            password,
            remember,
            ...(view === "mfa" ? { totp } : {}),
          }),
        },
      );
      const returnTo = safeReturnTo(
        searchParams.get("returnTo") || searchParams.get("next"),
      );
      const destination = result.must_change_password
        ? "/account/password"
        : returnTo ||
          (result.role === "customer" || result.role === "owner"
            ? "/urunlerimiz/tum-urunler"
            : searchParams.get("onboarding") === "business"
              ? "/admin/storefront"
              : "/admin");
      window.location.replace(destination);
    } catch (caught) {
      if (caught instanceof ApiError && caught.status === 428) {
        setView("mfa");
        setTotp("");
        window.setTimeout(() => totpRef.current?.focus());
        return;
      }
      setError(caught instanceof Error ? caught.message : "Giriş yapılamadı.");
      window.setTimeout(() => usernameRef.current?.focus());
    } finally {
      setBusy(false);
    }
  };

  const submitRegistration = async (
    event: React.FormEvent<HTMLFormElement>,
  ) => {
    event.preventDefault();
    if (busy) return;
    const form = new FormData(event.currentTarget);
    const passwordValue = String(form.get("password") || "");
    if (passwordValue !== form.get("confirm_password")) {
      setError("Parola tekrarı eşleşmiyor.");
      return;
    }
    if (!form.get("terms")) {
      setError("Devam etmek için üyelik ve gizlilik koşullarını onaylayın.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      const email = String(form.get("email") || "")
        .trim()
        .toLowerCase();
      await api("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          account_type: "individual",
          display_name: form.get("display_name"),
          email,
          phone: form.get("phone"),
          password: passwordValue,
        }),
      });
      if (searchParams.get("returnTo") === "/admin/drafts?resume=1") {
        try {
          await api("/auth/login", {
            method: "POST",
            body: JSON.stringify({ email, password: passwordValue, remember: false }),
          });
          window.location.replace("/admin/drafts?resume=1");
          return;
        } catch {
          // Keep the registration success screen available for manual sign-in.
        }
      }
      setRegistrationEmail(email);
      setView("registered");
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Hesap oluşturulamadı.",
      );
    } finally {
      setBusy(false);
    }
  };

  const toggleTheme = () => {
    const nextTheme = theme === "light" ? "dark" : "light";
    document.documentElement.dataset.authTheme = nextTheme;
    window.localStorage.setItem(themeKey, nextTheme);
    setTheme(nextTheme);
  };

  return (
    <main className={styles.page} data-theme={theme}>
      <section className={styles.shell} aria-labelledby="auth-title">
        <div className={styles.formPanel}>
          <div className={styles.topbar}>
            <Link href="/" className={styles.homeLink}>
              <ArrowLeft size={15} aria-hidden="true" /> Ana sayfa
            </Link>
            <button
              type="button"
              className={styles.themeToggle}
              onClick={toggleTheme}
              aria-label={
                theme === "light" ? "Gece moduna geç" : "Gündüz moduna geç"
              }
            >
              {theme === "light" ? <Moon size={17} /> : <Sun size={17} />}
            </button>
          </div>
          <div className={styles.formBody}>
            <div className={styles.brand}>
              <Image
                src="/brand/shineqr-lockup-transparent.png"
                alt="ShineQR"
                width={210}
                height={72}
                priority
                className={styles.mark}
              />
            </div>
            <div className={styles.content}>
              {view === "registered" ? (
                <div className={styles.confirmation} role="status">
                  <div className={styles.iconBadge}>
                    <MailCheck size={22} />
                  </div>
                  <p className={styles.kicker}>HESABINIZ HAZIR</p>
                  <h1 id="auth-title">Aramıza hoş geldiniz.</h1>
                  <p className={styles.intro}>
                    {registrationEmail
                      ? `${registrationEmail} adresiyle hesabınız oluşturuldu.`
                      : "Hesabınız başarıyla oluşturuldu."}{" "}
                    E-posta bağlantılı doğrulama etkinleştirildiğinde doğrulama
                    mesajınız bu adrese gönderilecek.
                  </p>
                  <button
                    type="button"
                    className={styles.submit}
                    onClick={() => {
                      setUsername(registrationEmail);
                      selectTab("login");
                    }}
                  >
                    <span>GİRİŞ YAP</span>
                    <ArrowRight size={17} />
                  </button>
                </div>
              ) : (
                <>
                  {view !== "mfa" ? (
                    <div
                      className={styles.authTabs}
                      role="tablist"
                      aria-label="Hesap işlemleri"
                    >
                      <button
                        type="button"
                        role="tab"
                        aria-selected={tab === "login"}
                        onClick={() => selectTab("login")}
                      >
                        Giriş Yap
                      </button>
                      <button
                        type="button"
                        role="tab"
                        aria-selected={tab === "register"}
                        onClick={() => selectTab("register")}
                      >
                        Kayıt Ol
                      </button>
                    </div>
                  ) : null}
                  <p className={styles.kicker}>
                    {view === "mfa"
                      ? "GÜVENLİK DOĞRULAMASI"
                      : tab === "login"
                        ? "HESABINIZA GİRİŞ"
                        : "YENİ HESAP"}
                  </p>
                  <h1 id="auth-title">
                    {view === "mfa"
                      ? "Doğrulama kodunu girin."
                      : tab === "login"
                        ? "Tekrar hoş geldiniz."
                        : "Anılarınızı bir araya getirin."}
                  </h1>
                  <p className={styles.intro}>
                    {view === "mfa"
                      ? "Authenticator uygulamanızdaki 6 haneli kodu kullanın."
                      : tab === "login"
                        ? "Sepetinize, favorilerinize ve organizasyonlarınıza tek yerden ulaşın."
                        : "Ücretsiz hesabınızı oluşturun; satın alma sonrasında aynı hesap organizasyon hesabınıza dönüşsün."}
                  </p>
                  {error ? (
                    <div className={styles.error} role="alert" id="auth-error">
                      <CircleAlert size={18} />
                      <span>{error}</span>
                    </div>
                  ) : null}
                  {tab === "login" || view === "mfa" ? (
                    <form onSubmit={submitLogin} className={styles.form}>
                      {view === "form" ? (
                        <>
                          <label className={styles.field}>
                            <span>E-posta</span>
                            <input
                              ref={usernameRef}
                              type="email"
                              autoComplete="email"
                              required
                              maxLength={254}
                              disabled={busy}
                              aria-invalid={Boolean(error)}
                              value={username}
                              onChange={(event) => {
                                setUsername(event.target.value);
                                setError("");
                              }}
                            />
                          </label>
                          <div className={styles.field}>
                            <div className={styles.fieldHeader}>
                              <label htmlFor="auth-password">Parola</label>
                              <Link
                                href="/auth/reset-password"
                                className={styles.helpButton}
                              >
                                Parolamı unuttum
                              </Link>
                            </div>
                            <div className={styles.passwordWrap}>
                              <input
                                id="auth-password"
                                type={passwordVisible ? "text" : "password"}
                                autoComplete="current-password"
                                required
                                maxLength={256}
                                disabled={busy}
                                aria-invalid={Boolean(error)}
                                value={password}
                                onChange={(event) => {
                                  setPassword(event.target.value);
                                  setError("");
                                }}
                                onKeyDown={(event) =>
                                  setCapsLock(
                                    event.getModifierState("CapsLock"),
                                  )
                                }
                                onKeyUp={(event) =>
                                  setCapsLock(
                                    event.getModifierState("CapsLock"),
                                  )
                                }
                                onBlur={() => setCapsLock(false)}
                              />
                              <button
                                type="button"
                                className={styles.passwordToggle}
                                onClick={() =>
                                  setPasswordVisible((current) => !current)
                                }
                                aria-label={
                                  passwordVisible
                                    ? "Parolayı gizle"
                                    : "Parolayı göster"
                                }
                              >
                                {passwordVisible ? (
                                  <EyeOff size={18} />
                                ) : (
                                  <Eye size={18} />
                                )}
                              </button>
                            </div>
                            {capsLock ? (
                              <span
                                className={styles.capsWarning}
                                role="status"
                              >
                                Caps Lock açık
                              </span>
                            ) : null}
                          </div>
                          <label className={styles.rememberChoice}>
                            <input
                              type="checkbox"
                              checked={remember}
                              onChange={(event) =>
                                setRemember(event.target.checked)
                              }
                              disabled={busy}
                            />
                            <span>Bu cihazda beni hatırla</span>
                          </label>
                        </>
                      ) : (
                        <label className={styles.field}>
                          <span>6 haneli doğrulama kodu</span>
                          <input
                            ref={totpRef}
                            className={styles.codeInput}
                            inputMode="numeric"
                            autoComplete="one-time-code"
                            pattern="[0-9]{6}"
                            maxLength={6}
                            required
                            disabled={busy}
                            value={totp}
                            onChange={(event) =>
                              setTotp(
                                event.target.value
                                  .replace(/\D/g, "")
                                  .slice(0, 6),
                              )
                            }
                          />
                        </label>
                      )}
                      <button
                        type="submit"
                        disabled={busy || (view === "mfa" && totp.length !== 6)}
                        className={styles.submit}
                      >
                        <span>
                          {busy ? (
                            <>
                              <LoaderCircle
                                className={styles.spinner}
                                size={18}
                              />{" "}
                              Doğrulanıyor…
                            </>
                          ) : view === "mfa" ? (
                            "KODU DOĞRULA"
                          ) : (
                            "GİRİŞ YAP"
                          )}
                        </span>
                        {!busy ? <ArrowRight size={17} /> : null}
                      </button>
                      {view === "mfa" ? (
                        <button
                          type="button"
                          className={styles.backButton}
                          onClick={() => {
                            setView("form");
                            setTotp("");
                            setError("");
                          }}
                        >
                          Farklı hesap kullan
                        </button>
                      ) : null}
                    </form>
                  ) : (
                    <form onSubmit={submitRegistration} className={styles.form}>
                      <label className={styles.field}>
                        <span>Ad soyad</span>
                        <input
                          name="display_name"
                          autoComplete="name"
                          minLength={2}
                          maxLength={100}
                          required
                          disabled={busy}
                        />
                      </label>
                      <label className={styles.field}>
                        <span>E-posta</span>
                        <input
                          name="email"
                          type="email"
                          autoComplete="email"
                          maxLength={254}
                          required
                          disabled={busy}
                        />
                      </label>
                      <label className={styles.field}>
                        <span>
                          Telefon <small>(isteğe bağlı)</small>
                        </span>
                        <input
                          name="phone"
                          type="tel"
                          autoComplete="tel"
                          inputMode="tel"
                          pattern="0[0-9]{10}"
                          maxLength={11}
                          disabled={busy}
                        />
                      </label>
                      <label className={styles.field}>
                        <span>Parola</span>
                        <input
                          name="password"
                          type="password"
                          autoComplete="new-password"
                          minLength={12}
                          maxLength={64}
                          required
                          disabled={busy}
                          value={registerPassword}
                          onChange={(event) =>
                            setRegisterPassword(event.target.value)
                          }
                        />
                        <small>
                          En az 12 karakter; büyük/küçük harf ve rakam kullanın.
                        </small>
                        <span className={styles.strength} data-score={strength}>
                          Parola gücü:{" "}
                          {strength < 2
                            ? "Zayıf"
                            : strength < 4
                              ? "Orta"
                              : "Güçlü"}
                        </span>
                      </label>
                      <label className={styles.field}>
                        <span>Parola tekrar</span>
                        <input
                          name="confirm_password"
                          type="password"
                          autoComplete="new-password"
                          minLength={12}
                          maxLength={64}
                          required
                          disabled={busy}
                        />
                      </label>
                      <label className={styles.consent}>
                        <input
                          name="terms"
                          type="checkbox"
                          required
                          disabled={busy}
                        />
                        <span>
                          Üyelik koşullarını ve gizlilik bildirimini okudum,
                          kabul ediyorum.
                        </span>
                      </label>
                      <button
                        type="submit"
                        disabled={busy}
                        className={styles.submit}
                      >
                        <span>
                          {busy ? (
                            <>
                              <LoaderCircle
                                className={styles.spinner}
                                size={18}
                              />{" "}
                              Oluşturuluyor…
                            </>
                          ) : (
                            "HESAP OLUŞTUR"
                          )}
                        </span>
                        {!busy ? <ArrowRight size={17} /> : null}
                      </button>
                    </form>
                  )}
                  {view === "form" ? (
                    <>
                      <div className={styles.divider}>
                        <span>veya</span>
                      </div>
                      <button
                        type="button"
                        className={styles.googleButton}
                        disabled
                        title="Google bağlantısı yapılandırıldığında etkinleşecek"
                      >
                        <span className={styles.googleMark}>G</span> Google ile
                        devam et <small>Yakında</small>
                      </button>
                    </>
                  ) : null}
                  <p className={styles.sessionNote}>
                    <ShieldCheck size={14} /> Güvenli bağlantı ve sunucu tarafı
                    oturum ile korunur.
                  </p>
                </>
              )}
            </div>
          </div>
          <footer className={styles.footer}>
            <span>© {new Date().getFullYear()} SHINEQR</span>
            <Link href="/iletisim">Destek</Link>
          </footer>
        </div>
      </section>
    </main>
  );
}
