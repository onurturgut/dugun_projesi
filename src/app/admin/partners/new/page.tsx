"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Building2, Check, ImagePlus, ShieldCheck, UserRound } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Field, Notice, PasswordField, TextField } from "@/components/admin/Fields";
import { PartnerLogoUpload } from "@/components/admin/PartnerLogoUpload";
import { api } from "@/lib/api";
import { BUSINESS_TYPE_LABELS } from "@/lib/business-directory";
import type { Account, BusinessType } from "@/lib/models";

const steps = [
  { title: "İşletme bilgileri", icon: Building2 },
  { title: "Yetkili hesap", icon: UserRound },
  { title: "Marka ve logo", icon: ImagePlus },
  { title: "Kontrol", icon: ShieldCheck },
] as const;

type Draft = {
  name: string; phone: string; address: string; business_types: BusinessType[];
  display_name: string; username: string; password: string; logo_url: string;
};

const initialDraft: Draft = { name: "", phone: "", address: "", business_types: ["planner"], display_name: "", username: "", password: "", logo_url: "" };

export default function NewPartnerPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [draftId] = useState(() => crypto.randomUUID());
  const [draft, setDraft] = useState<Draft>(initialDraft);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<Account>("/auth/me") });

  function update<K extends keyof Draft>(key: K, value: Draft[K]) { setDraft((current) => ({ ...current, [key]: value })); }
  function validate(currentStep = step) {
    if (currentStep === 0) {
      if (draft.name.trim().length < 1) return "İşletme adını girin.";
      if (!/^0[0-9]{10}$/.test(draft.phone)) return "Telefon numarası 0 ile başlayan 11 rakam olmalıdır.";
      if (draft.address.trim().length < 5) return "İşletme adresini en az 5 karakter olarak girin.";
      if (!draft.business_types.length) return "En az bir işletme türü seçin.";
    }
    if (currentStep === 1) {
      if (!draft.display_name.trim()) return "Yetkili adını girin.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.username)) return "Geçerli bir e-posta adresi girin.";
      if (draft.password.length < 8) return "Geçici şifre en az 8 karakter olmalıdır.";
      if (draft.password.length > 64) return "Geçici şifre en fazla 64 karakter olabilir.";
    }
    return "";
  }
  function next() { const issue = validate(); if (issue) return setError(issue); setError(""); setStep((current) => Math.min(3, current + 1)); window.scrollTo({ top: 0, behavior: "smooth" }); }
  async function submit() {
    const issue = validate(0) || validate(1); if (issue) return setError(issue);
    setBusy(true); setError("");
    try {
      const result = await api<{ id: string }>("/admin/partners", { method: "POST", body: JSON.stringify({ ...draft, id: draftId }) });
      router.push(`/admin/partners/${result.id}`);
    } catch (cause) { setError((cause as Error).message); setBusy(false); }
  }
  const roleCopy = draft.business_types.includes("photography") ? "İlk yetkili hesabı Fotoğrafçı rolüyle oluşturulur." : draft.business_types.includes("print_vendor") ? "İlk yetkili hesabı Baskıcı rolüyle oluşturulur." : "İlk yetkili hesabı İşletme yöneticisi rolüyle oluşturulur.";

  return <AdminShell>
    <div className="partner-wizard-page">
      <header className="partner-wizard-heading"><div><Link href="/admin/partners" className="admin-back-link"><ArrowLeft size={16} /> İşletmelere dön</Link><p className="admin-kicker">YENİ KAYIT</p><h1>İşletme oluştur</h1><p>İşletme ve ilk yetkili hesabını dört kısa adımda hazırlayın.</p></div><span>Adım {step + 1} / {steps.length}</span></header>
      {me.isLoading ? <div className="admin-empty">Yetki kontrol ediliyor…</div> : me.data?.role !== "platform" ? <Notice>Bu alan yalnızca platform yöneticisine açıktır.</Notice> : <>
        <nav className="partner-wizard-steps" aria-label="İşletme oluşturma adımları">{steps.map((item, index) => { const Icon = item.icon; return <button type="button" key={item.title} className={index === step ? "active" : index < step ? "complete" : ""} onClick={() => { if (index < step) { setError(""); setStep(index); } }} aria-current={index === step ? "step" : undefined} disabled={index > step}><span>{index < step ? <Check size={16} /> : <Icon size={16} />}</span><small>0{index + 1}</small><strong>{item.title}</strong></button>; })}</nav>
        <div className="partner-wizard-progress" aria-hidden="true"><i style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>
        {error ? <Notice>{error}</Notice> : null}
        <section className="partner-wizard-card">
          {step === 0 ? <div className="partner-wizard-section"><header><span>01</span><div><h2>İşletme bilgileri</h2><p>Temel iletişim bilgilerini ve işletmenin hizmet alanlarını belirleyin.</p></div></header><div className="partner-wizard-fields"><Field label="İşletme adı" value={draft.name} onChange={(e) => update("name", e.target.value)} maxLength={120} required /><Field label="Telefon numarası" value={draft.phone} onChange={(e) => update("phone", e.target.value.replace(/\D/g, "").slice(0, 11))} inputMode="numeric" placeholder="05xxxxxxxxx" required /><TextField label="İşletme adresi" value={draft.address} onChange={(e) => update("address", e.target.value)} minLength={5} maxLength={500} required /></div><fieldset className="partner-type-grid"><legend>İşletme türleri <small>En az bir tür seçin</small></legend>{Object.entries(BUSINESS_TYPE_LABELS).map(([value, label]) => { const type = value as BusinessType; const checked = draft.business_types.includes(type); return <label key={type} className={checked ? "selected" : ""}><input type="checkbox" checked={checked} onChange={() => update("business_types", checked ? draft.business_types.filter((item) => item !== type) : [...draft.business_types, type])} /><span><Check size={15} /></span><strong>{label}</strong></label>; })}</fieldset></div> : null}
          {step === 1 ? <div className="partner-wizard-section"><header><span>02</span><div><h2>Yetkili hesap</h2><p>İşletmeye ilk giriş yapacak yetkilinin hesap bilgilerini oluşturun.</p></div></header><div className="partner-wizard-fields"><Field label="Yetkili adı" value={draft.display_name} onChange={(e) => update("display_name", e.target.value)} maxLength={100} autoComplete="name" required /><Field label="Yetkili e-posta adresi" type="email" value={draft.username} onChange={(e) => update("username", e.target.value)} maxLength={254} autoComplete="email" placeholder="yetkili@isletme.com" required /><PasswordField label="Geçici şifre" value={draft.password} onChange={(e) => update("password", e.target.value)} minLength={8} maxLength={64} autoComplete="new-password" required /><p className="partner-password-help">8–64 karakter kullanın. Uzun ve tahmin edilmesi zor bir parola seçin; kullanıcı ilk girişte parolasını değiştirecektir.</p></div><div className="partner-role-note"><ShieldCheck size={18} /><div><strong>İlk hesap rolü</strong><p>{roleCopy}</p></div></div></div> : null}
          {step === 2 ? <div className="partner-wizard-section"><header><span>03</span><div><h2>Marka ve logo</h2><p>İşletme logosunu ekleyin. Bu adımı logosuz da tamamlayabilirsiniz.</p></div></header><div className="partner-logo-stage"><PartnerLogoUpload partnerId={draftId} partnerName={draft.name || "Yeni işletme"} value={draft.logo_url} draft disabled={busy} onUploaded={async (url) => update("logo_url", url)} /><div><strong>Logo önerisi</strong><p>Kare, yüksek çözünürlüklü PNG, JPG veya WebP kullanın. Logo daha sonra işletme detayından değiştirilebilir.</p></div></div></div> : null}
          {step === 3 ? <div className="partner-wizard-section"><header><span>04</span><div><h2>Kontrol ve oluşturma</h2><p>Kaydı oluşturmadan önce bilgileri son kez kontrol edin.</p></div></header><div className="partner-review-grid"><Review title="İşletme" onEdit={() => setStep(0)}><strong>{draft.name}</strong><p>{draft.business_types.map((type) => BUSINESS_TYPE_LABELS[type]).join(" · ")}</p><p>{draft.phone}<br />{draft.address}</p></Review><Review title="Yetkili hesap" onEdit={() => setStep(1)}><strong>{draft.display_name}</strong><p>{draft.username}</p><p>Geçici şifre ilk girişte değiştirilecek.</p></Review><Review title="Marka" onEdit={() => setStep(2)}><strong>{draft.logo_url ? "Logo yüklendi" : "Logo eklenmedi"}</strong><p>Logo daha sonra düzenlenebilir.</p></Review></div></div> : null}
          <footer className="partner-wizard-actions"><Link href="/admin/partners" className="admin-button">Vazgeç</Link><div>{step > 0 ? <button type="button" className="admin-button" onClick={() => { setError(""); setStep((current) => current - 1); }}>Geri</button> : null}{step < 3 ? <button type="button" className="admin-button primary" onClick={next}>Devam et <ArrowRight size={16} /></button> : <button type="button" className="admin-button primary" disabled={busy} onClick={() => void submit()}>{busy ? "Oluşturuluyor…" : "İşletmeyi oluştur"}</button>}</div></footer>
        </section>
      </>}
    </div>
  </AdminShell>;
}

function Review({ title, onEdit, children }: { title: string; onEdit: () => void; children: React.ReactNode }) {
  return <article><header><h3>{title}</h3><button type="button" onClick={onEdit}>Düzenle</button></header>{children}</article>;
}
