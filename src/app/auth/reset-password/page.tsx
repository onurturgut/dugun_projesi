"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { api } from "@/lib/api";
import { ArrowRight, Check } from "lucide-react";
import { passwordLimits } from "@/lib/password-policy";
import { PasswordInput } from "../PasswordInput";
import styles from "../auth.module.css";

function ResetForm() {
  const params = useSearchParams();
  const token = params.get("token");
  const returnTo = params.get("returnTo");
  const loginHref = returnTo
    ? `/auth?returnTo=${encodeURIComponent(returnTo)}`
    : "/auth";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setBusy(true);
    setError("");
    try {
      if (token) {
        await api("/auth/reset-password", {
          method: "POST",
          body: JSON.stringify({ token, password }),
        });
        setMessage("Parolanız yenilendi. Şimdi giriş yapabilirsiniz.");
      } else {
        const result = await api<{ message: string }>("/auth/forgot-password", {
          method: "POST",
          body: JSON.stringify({ email }),
        });
        setMessage(result.message);
      }
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "İşlem tamamlanamadı.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className={styles.content} aria-labelledby="reset-title">
      <h1 id="reset-title">
        {token ? "Yeni parolanızı belirleyin." : "Parolanızı yenileyin."}
      </h1>
      {message ? (
        <div className={styles.supportNotice} role="status">
          <Check size={20} aria-hidden="true" />
          <p>{message}</p>
        </div>
      ) : (
        <>
          <p className={styles.intro}>
            {token
              ? "En az 8 karakter, büyük ve küçük harf ile rakam kullanın."
              : "Hesabınız uygunsa e-posta adresinize 30 dakika geçerli bir bağlantı gönderilir."}
          </p>
          {error && (
            <p role="alert" className={styles.error}>
              {error}
            </p>
          )}
          <form className={styles.form} onSubmit={submit}>
            {token ? (
              <div className={styles.field}>
                <label htmlFor="reset-password">Yeni parola</label>
                <PasswordInput
                  id="reset-password"
                  autoComplete="new-password"
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  minLength={passwordLimits.min}
                  maxLength={passwordLimits.max}
                  disabled={busy}
                  required
                />
              </div>
            ) : (
              <label className={styles.field}>
                <span>E-posta veya kullanıcı adı</span>
                <input
                  autoComplete="username"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  minLength={3}
                  maxLength={254}
                  required
                  disabled={busy}
                />
              </label>
            )}
            <button type="submit" className={styles.submit} disabled={busy}>
              {busy
                ? "İşleniyor…"
                : token
                  ? "Parolayı yenile"
                  : "Bağlantı gönder"}
              {!busy && <ArrowRight size={18} aria-hidden="true" />}
            </button>
          </form>
        </>
      )}
      <Link className={styles.backButton} href={loginHref}>
        Giriş ekranına dön
      </Link>
    </section>
  );
}

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={<p role="status">Yükleniyor…</p>}>
      <ResetForm />
    </Suspense>
  );
}
