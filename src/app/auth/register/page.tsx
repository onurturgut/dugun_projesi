"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { CircleAlert, LoaderCircle } from "lucide-react";
import { api } from "@/lib/api";
import { passwordLimits } from "@/lib/password-policy";
import { PasswordInput } from "../PasswordInput";
import styles from "../auth.module.css";

type AccountType = "individual" | "business";
type ClaimPreview = { name: string; address: string; city: string };

export default function RegisterPage() {
  return (
    <Suspense fallback={<p role="status">Kayıt ekranı yükleniyor…</p>}>
      <RegistrationForm />
    </Suspense>
  );
}

function RegistrationForm() {
  const searchParams = useSearchParams();
  const [type, setType] = useState<AccountType>(
    searchParams.get("type") === "business" ? "business" : "individual",
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [linking, setLinking] = useState(false);
  const [code, setCode] = useState("");
  const [preview, setPreview] = useState<ClaimPreview | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    const invitation = new URLSearchParams(window.location.hash.slice(1)).get(
      "claim",
    );
    if (invitation) {
      setType("business");
      setLinking(true);
      setCode(invitation);
      window.history.replaceState(
        null,
        "",
        window.location.pathname + window.location.search,
      );
    }
  }, []);

  useEffect(() => {
    if (!linking || !/^[a-f0-9]{64}$/.test(code) || pending) return;
    const controller = new AbortController();
    api<ClaimPreview>("/auth/business-claim", {
      method: "POST",
      body: JSON.stringify({ code }),
      signal: controller.signal,
    })
      .then((result) => {
        if (!controller.signal.aborted) setPreview(result);
      })
      .catch((reason) => {
        if (!controller.signal.aborted) setError(reason.message);
      });
    return () => controller.abort();
  }, [code, linking, pending]);

  function changeMode(next: AccountType, link = false) {
    setType(next);
    setLinking(link);
    setPreview(null);
    setCode("");
    setError("");
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    if (linking && !preview)
      return setError("Geçerli bir işletme bağlantısı girin.");
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setError("");
    try {
      await api("/auth/register", {
        method: "POST",
        body: JSON.stringify({
          account_type: type,
          display_name: form.get("display_name"),
          email: form.get("email"),
          phone: form.get("phone"),
          password: form.get("password"),
          ...(linking
            ? { claim_code: code }
            : type === "business"
              ? {
                  business_name: form.get("business_name"),
                  business_type: form.get("business_type"),
                }
              : {}),
        }),
      });
      if (linking) {
        setPending(true);
        setCode("");
        return;
      }
      window.location.replace(
        type === "business"
          ? "/auth?onboarding=business"
          : "/auth?registered=1",
      );
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Hesap oluşturulamadı.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.content} aria-labelledby="register-title">
      {pending ? (
        <header className={styles.registerHeader}>
          <h1 id="register-title">Bağlantı talebiniz alındı.</h1>
          <p>
            {preview?.name} için hesabınız yönetici onayı bekliyor. Onaydan
            sonra e-posta adresiniz ve parolanızla giriş yapabilirsiniz.
          </p>
          <Link href="/auth">Giriş ekranına dön</Link>
        </header>
      ) : (
        <>
          <header className={styles.registerHeader}>
            <h1 id="register-title">
              {linking
                ? "İşletmenizi bağlayın."
                : type === "business"
                  ? "İşletme hesabı oluşturun."
                  : "Hesabınızı oluşturun."}
            </h1>
            <p>
              {linking
                ? "Size iletilen kayıt bağlantısını veya kodu girin."
                : type === "business"
                  ? "Vitrininizi ve hizmetlerinizi yönetim panelinden düzenleyin."
                  : "Favorilerinizi kaydedin ve siparişlerinizi takip edin."}
            </p>
          </header>
          <div className={styles.accountType} aria-label="Hesap türü">
            <button
              type="button"
              disabled={busy}
              aria-pressed={type === "individual"}
              onClick={() => changeMode("individual")}
            >
              Bireysel kayıt
            </button>
            <button
              type="button"
              disabled={busy}
              aria-pressed={type === "business"}
              onClick={() => changeMode("business")}
            >
              İşletmem için
            </button>
          </div>
          {type === "business" && (
            <div className={styles.accountType}>
              <button
                type="button"
                disabled={busy}
                aria-pressed={!linking}
                onClick={() => changeMode("business")}
              >
                Yeni işletme
              </button>
              <button
                type="button"
                disabled={busy}
                aria-pressed={linking}
                onClick={() => changeMode("business", true)}
              >
                İşletmeyi bağla
              </button>
            </div>
          )}
          {error ? (
            <div className={styles.error} role="alert">
              <CircleAlert size={18} />
              <span>{error}</span>
            </div>
          ) : null}
          <form className={styles.registerForm} onSubmit={submit}>
            <label>
              Ad soyad
              <input
                name="display_name"
                autoComplete="name"
                minLength={2}
                maxLength={100}
                required
                disabled={busy}
              />
            </label>
            {linking ? (
              <>
                {preview ? (
                  <div className={styles.supportNotice} role="status">
                    <strong>{preview.name}</strong>
                    <p>
                      {[preview.address, preview.city]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => changeMode("business", true)}
                    >
                      Bağlantıyı değiştir
                    </button>
                  </div>
                ) : (
                  <label>
                    Kayıt bağlantısı veya kodu
                    <input
                      autoComplete="off"
                      disabled={busy}
                      value={code}
                      onChange={(event) => {
                        setError("");
                        setCode(
                          event.target.value.trim().split("#claim=").pop() ||
                            "",
                        );
                      }}
                    />
                  </label>
                )}
              </>
            ) : type === "business" ? (
              <>
                <label>
                  İşletme adı
                  <input
                    name="business_name"
                    autoComplete="organization"
                    minLength={2}
                    maxLength={160}
                    required
                    disabled={busy}
                  />
                </label>
                <label>
                  İşletme türü
                  <select
                    name="business_type"
                    required
                    disabled={busy}
                    defaultValue=""
                  >
                    <option value="" disabled>
                      Seçin
                    </option>
                    <option value="venue">Düğün salonu</option>
                    <option value="planner">Organizasyon firması</option>
                    <option value="photography">Fotoğraf ve video</option>
                    <option value="print_vendor">Baskı ve albüm</option>
                    <option value="bridal">Gelinlik</option>
                    <option value="florist">Çiçek ve dekorasyon</option>
                    <option value="invitation">Davetiye</option>
                    <option value="music_entertainment">
                      Müzik ve eğlence
                    </option>
                    <option value="beauty">Kuaför ve güzellik</option>
                    <option value="transportation">Ulaşım</option>
                    <option value="other">Diğer</option>
                  </select>
                </label>
              </>
            ) : null}
            <label>
              E-posta
              <input
                name="email"
                type="email"
                autoComplete="email"
                maxLength={254}
                required
                disabled={busy}
              />
            </label>
            <label>
              Telefon <small>İsteğe bağlı, 05XXXXXXXXX biçiminde</small>
              <input
                name="phone"
                type="tel"
                autoComplete="tel"
                pattern="0[0-9]{10}"
                maxLength={11}
                disabled={busy}
              />
            </label>
            <div className={styles.registerPassword}>
              <label htmlFor="register-password">
                Parola{" "}
                <small>
                  En az {passwordLimits.min} karakter, büyük ve küçük harf ile
                  rakam kullanın.
                </small>
              </label>
              <PasswordInput
                id="register-password"
                name="password"
                autoComplete="new-password"
                minLength={passwordLimits.min}
                maxLength={passwordLimits.max}
                required
                disabled={busy}
              />
            </div>
            <div className={styles.registerActions}>
              <button type="submit" disabled={busy || (linking && !preview)}>
                {busy ? (
                  <>
                    <LoaderCircle size={17} /> Oluşturuluyor…
                  </>
                ) : linking ? (
                  "Bağlantı talebi gönder"
                ) : type === "business" ? (
                  "İşletme hesabı oluştur"
                ) : (
                  "Bireysel hesap oluştur"
                )}
              </button>
              <Link href="/auth">Zaten hesabım var</Link>
            </div>
          </form>
        </>
      )}
    </section>
  );
}
