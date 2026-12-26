"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { CircleAlert, LoaderCircle } from "lucide-react";
import { api } from "@/lib/api";
import { passwordLimits } from "@/lib/password-policy";
import { PasswordInput } from "../PasswordInput";
import styles from "../auth.module.css";

type AccountType = "individual" | "business";

export default function RegisterPage() {
  const searchParams = useSearchParams();
  const [type, setType] = useState<AccountType>(searchParams.get("type") === "business" ? "business" : "individual");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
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
          ...(type === "business" ? { business_name: form.get("business_name"), business_type: form.get("business_type") } : {}),
        }),
      });
      window.location.replace(type === "business" ? "/auth?onboarding=business" : "/auth?registered=1");
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : "Hesap oluşturulamadı.");
    } finally {
      setBusy(false);
    }
  }

  return <main className={styles.registerPage}>
    <section className={styles.registerCard} aria-labelledby="register-title">
      <header className={styles.registerHeader}>
        <Link href="/auth">← Giriş ekranına dön</Link>
        <h1 id="register-title">ShineQR hesabınızı oluşturun.</h1>
        <p>{type === "business" ? "İşletmenizi oluşturun; vitrin ve hizmet bilgilerinizi yönetim panelinde tamamlayın." : "Beğendiğiniz ürünleri kaydedin; organizasyonunuzu satın alma sırasında oluşturun."}</p>
      </header>
      <div className={styles.accountType} aria-label="Hesap türü">
        <button type="button" data-active={type === "individual"} onClick={() => setType("individual")}>Bireysel kayıt</button>
        <button type="button" data-active={type === "business"} onClick={() => setType("business")}>İşletmem için</button>
      </div>
      {error ? <div className={styles.error} role="alert"><CircleAlert size={18}/><span>{error}</span></div> : null}
      <form className={styles.registerForm} onSubmit={submit}>
        <label>Ad soyad<input name="display_name" autoComplete="name" minLength={2} maxLength={100} required disabled={busy}/></label>
        {type === "business" ? <>
          <label>İşletme adı<input name="business_name" autoComplete="organization" minLength={2} maxLength={160} required disabled={busy}/></label>
          <label>İşletme türü<select name="business_type" required disabled={busy} defaultValue=""><option value="" disabled>Seçin</option><option value="venue">Düğün salonu</option><option value="planner">Organizasyon firması</option><option value="photography">Fotoğraf ve video</option><option value="print_vendor">Baskı ve albüm</option><option value="bridal">Gelinlik</option><option value="florist">Çiçek ve dekorasyon</option><option value="invitation">Davetiye</option><option value="music_entertainment">Müzik ve eğlence</option><option value="beauty">Kuaför ve güzellik</option><option value="transportation">Ulaşım</option><option value="other">Diğer</option></select></label>
        </> : null}
        <label>E-posta<input name="email" type="email" autoComplete="email" maxLength={254} required disabled={busy}/></label>
        <label>Telefon <small>İsteğe bağlı, 05XXXXXXXXX biçiminde</small><input name="phone" type="tel" autoComplete="tel" pattern="0[0-9]{10}" maxLength={11} disabled={busy}/></label>
        <div className={styles.registerPassword}>
          <label htmlFor="register-password">
            Parola <small>En az {passwordLimits.min} karakter, büyük ve küçük harf ile rakam kullanın.</small>
          </label>
          <PasswordInput id="register-password" name="password" autoComplete="new-password" minLength={passwordLimits.min} maxLength={passwordLimits.max} required disabled={busy} />
        </div>
        <div className={styles.registerActions}><button type="submit" disabled={busy}>{busy ? <><LoaderCircle size={17}/> Oluşturuluyor…</> : type === "business" ? "İşletme hesabı oluştur" : "Bireysel hesap oluştur"}</button><Link href="/auth">Zaten hesabım var</Link></div>
      </form>
    </section>
  </main>;
}
