"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, CircleAlert, LoaderCircle, MailCheck } from "lucide-react";
import { api, ApiError } from "@/lib/api";
import {
  passwordLimits,
  passwordLowercase,
  passwordUppercase,
} from "@/lib/password-policy";
import { PasswordInput } from "./PasswordInput";
import styles from "./auth.module.css";

type AuthTab = "login" | "register";
type View = "form" | "mfa" | "registered";

function safeReturnTo(value: string | null) {
  return value?.startsWith("/") &&
    !value.startsWith("//") &&
    !/[\\\r\n\t]/.test(value)
    ? value
    : null;
}

function passwordScore(password: string) {
  return [
    password.length >= passwordLimits.min,
    passwordLowercase.test(password) && passwordUppercase.test(password),
    /\d/.test(password),
    /[^\p{L}\p{N}]/u.test(password),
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
  const [remember, setRemember] = useState(true);
  const [totp, setTotp] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [capsLock, setCapsLock] = useState(false);
  const [registrationEmail, setRegistrationEmail] = useState("");
  const [registerPassword, setRegisterPassword] = useState("");
  useEffect(() => {
    if (view === "mfa" && !busy) totpRef.current?.focus();
  }, [view, busy]);
  const strength = useMemo(
    () => passwordScore(registerPassword),
    [registerPassword],
  );

  const destinationPath = safeReturnTo(
    searchParams.get("returnTo") || searchParams.get("next"),
  );
  const resetHref = destinationPath
    ? `/auth/reset-password?returnTo=${encodeURIComponent(destinationPath)}`
    : "/auth/reset-password";

  const selectTab = (nextTab: AuthTab) => {
    setTab(nextTab);
    setView("form");
    setError("");
    setCapsLock(false);
    setRegisterPassword("");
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
      const destination = result.must_change_password
        ? "/account/password"
        : destinationPath ||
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
        return;
      }
      setError(caught instanceof Error ? caught.message : "Giriş yapılamadı.");
      if (view !== "mfa") window.setTimeout(() => usernameRef.current?.focus());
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
      event.currentTarget
        .querySelector<HTMLInputElement>("#register-confirm-password")
        ?.focus();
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
      const destination = searchParams.get("returnTo");
      if (
        destination === "/admin/drafts?resume=1" ||
        destination === "/admin/drafts?resume=1&checkout=1"
      ) {
        try {
          await api("/auth/login", {
            method: "POST",
            body: JSON.stringify({
              email,
              password: passwordValue,
              remember: false,
            }),
          });
          window.location.replace(destination);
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

  return (
    <section className={styles.content} aria-labelledby="auth-title">
      {view === "registered" ? (
        <div className={styles.confirmation} role="status">
          <div className={styles.iconBadge}>
            <MailCheck size={22} />
          </div>
          <h1 id="auth-title">Aramıza hoş geldiniz.</h1>
          <p className={styles.intro}>
            {registrationEmail
              ? `${registrationEmail} adresiyle hesabınız oluşturuldu.`
              : "Hesabınız başarıyla oluşturuldu."}
          </p>
          <button
            type="button"
            className={styles.submit}
            onClick={() => {
              setUsername(registrationEmail);
              selectTab("login");
            }}
          >
            <span>Giriş yap</span>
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
              onKeyDown={(event) => {
                if (busy || !["ArrowLeft", "ArrowRight"].includes(event.key))
                  return;
                event.preventDefault();
                const next = tab === "login" ? "register" : "login";
                selectTab(next);
                event.currentTarget
                  .querySelector<HTMLButtonElement>(`#tab-${next}`)
                  ?.focus();
              }}
            >
              <button
                type="button"
                role="tab"
                id="tab-login"
                aria-controls="account-form"
                tabIndex={tab === "login" ? 0 : -1}
                disabled={busy}
                aria-selected={tab === "login"}
                onClick={() => selectTab("login")}
              >
                Giriş Yap
              </button>
              <button
                type="button"
                role="tab"
                id="tab-register"
                aria-controls="account-form"
                tabIndex={tab === "register" ? 0 : -1}
                disabled={busy}
                aria-selected={tab === "register"}
                onClick={() => selectTab("register")}
              >
                Kayıt Ol
              </button>
            </div>
          ) : null}
          <div
            id="account-form"
            className={styles.formView}
            role={view === "form" ? "tabpanel" : undefined}
            aria-labelledby={view === "form" ? `tab-${tab}` : undefined}
          >
            <h1 id="auth-title">
              {view === "mfa"
                ? "Doğrulama kodunu girin."
                : tab === "login"
                  ? "Tekrar hoş geldiniz."
                  : "Hesabınızı oluşturun."}
            </h1>
            <p className={styles.intro}>
              {view === "mfa"
                ? "Authenticator uygulamanızdaki 6 haneli kodu kullanın."
                : tab === "login"
                  ? "Sepetinize, favorilerinize ve organizasyonlarınıza ulaşın."
                  : "Favorilerinizi kaydedin ve siparişlerinizi takip edin."}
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
                        placeholder="ornek@eposta.com"
                      />
                    </label>
                    <div className={styles.field}>
                      <div className={styles.fieldHeader}>
                        <label htmlFor="auth-password">Parola</label>
                        <Link href={resetHref} className={styles.helpButton}>
                          Parolamı unuttum
                        </Link>
                      </div>
                      <PasswordInput
                        id="auth-password"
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
                          setCapsLock(event.getModifierState("CapsLock"))
                        }
                        onKeyUp={(event) =>
                          setCapsLock(event.getModifierState("CapsLock"))
                        }
                        onBlur={() => setCapsLock(false)}
                      />
                      {capsLock ? (
                        <span className={styles.capsWarning} role="status">
                          Caps Lock açık
                        </span>
                      ) : null}
                    </div>
                    <label className={styles.rememberChoice}>
                      <input
                        type="checkbox"
                        checked={remember}
                        onChange={(event) => setRemember(event.target.checked)}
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
                          event.target.value.replace(/\D/g, "").slice(0, 6),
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
                        <LoaderCircle className={styles.spinner} size={18} />{" "}
                        Doğrulanıyor…
                      </>
                    ) : view === "mfa" ? (
                      "Kodu doğrula"
                    ) : (
                      "Giriş yap"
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
                <div className={styles.field}>
                  <label htmlFor="register-password">Parola</label>
                  <PasswordInput
                    id="register-password"
                    name="password"
                    autoComplete="new-password"
                    minLength={passwordLimits.min}
                    maxLength={passwordLimits.max}
                    required
                    disabled={busy}
                    value={registerPassword}
                    onChange={(event) =>
                      setRegisterPassword(event.target.value)
                    }
                  />
                  <small>
                    En az {passwordLimits.min} karakter, büyük ve küçük harf ile
                    rakam kullanın.
                  </small>
                  {registerPassword && (
                    <span className={styles.strength} data-score={strength}>
                      Parola gücü{" "}
                      {strength < 2 ? "Zayıf" : strength < 4 ? "Orta" : "Güçlü"}
                    </span>
                  )}
                </div>
                <div className={styles.field}>
                  <label htmlFor="register-confirm-password">
                    Parola tekrar
                  </label>
                  <PasswordInput
                    id="register-confirm-password"
                    name="confirm_password"
                    autoComplete="new-password"
                    minLength={passwordLimits.min}
                    maxLength={passwordLimits.max}
                    required
                    disabled={busy}
                  />
                </div>
                <label className={styles.consent}>
                  <input
                    name="terms"
                    type="checkbox"
                    required
                    disabled={busy}
                  />
                  <span>
                    Üyelik koşullarını ve gizlilik bildirimini okudum, kabul
                    ediyorum.
                  </span>
                </label>
                <button type="submit" disabled={busy} className={styles.submit}>
                  <span>
                    {busy ? (
                      <>
                        <LoaderCircle className={styles.spinner} size={18} />{" "}
                        Oluşturuluyor…
                      </>
                    ) : (
                      "Hesap oluştur"
                    )}
                  </span>
                  {!busy ? <ArrowRight size={17} /> : null}
                </button>
              </form>
            )}
          </div>
          {view === "form" && (
            <Link
              className={styles.businessLink}
              href="/auth/register?type=business"
            >
              İşletme hesabı oluştur veya işletmeni bağla
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          )}
        </>
      )}
    </section>
  );
}
