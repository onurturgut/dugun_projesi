"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, ArrowRight, Building2, Check, ImagePlus, PackagePlus, ShieldCheck, Store, Trash2, UserRound } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Field, Notice, PasswordField, TextField } from "@/components/admin/Fields";
import { PartnerLogoUpload } from "@/components/admin/PartnerLogoUpload";
import { CityMultiSelect } from "@/components/admin/CityMultiSelect";
import { InitialCatalogEditor, type InitialCatalogItem } from "@/components/admin/InitialCatalogEditor";
import { StorefrontImageEditor, storefrontImagePresets } from "@/components/admin/StorefrontImageEditor";
import { WorkingHoursEditor } from "@/components/admin/WorkingHoursEditor";
import { api } from "@/lib/api";
import { BUSINESS_TYPE_LABELS } from "@/lib/business-directory";
import type { Account, BusinessType } from "@/lib/models";

const steps = [
  { title: "İşletme bilgileri", icon: Building2 },
  { title: "Yetkili hesap", icon: UserRound },
  { title: "Dijital mağaza", icon: Store },
  { title: "Görseller", icon: ImagePlus },
  { title: "Katalog", icon: PackagePlus },
  { title: "Kontrol", icon: ShieldCheck },
] as const;

type Draft = {
  name: string; phone: string; address: string; business_types: BusinessType[];
  display_name: string; username: string; password: string; logo_url: string;
  public_name: string; slug: string; short_description: string; about: string;
  service_cities: string[]; whatsapp_phone: string;
  public_address: string; map_url: string; working_hours: string;
  latitude: string; longitude: string; cover_images: string[]; catalog_items: InitialCatalogItem[];
  website_url: string; instagram_url: string; tiktok_url: string; facebook_url: string;
  show_phone: boolean; show_address: boolean; publish_storefront: boolean;
};

const initialDraft: Draft = {
  name: "", phone: "", address: "", business_types: ["planner"], display_name: "", username: "", password: "", logo_url: "",
  public_name: "", slug: "", short_description: "", about: "", service_cities: [], whatsapp_phone: "",
  public_address: "", map_url: "", working_hours: "", latitude: "", longitude: "", cover_images: [], catalog_items: [], website_url: "", instagram_url: "", tiktok_url: "", facebook_url: "",
  show_phone: false, show_address: false, publish_storefront: false,
};

function slugify(value: string) {
  return value.toLocaleLowerCase("tr-TR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 100);
}

export default function NewPartnerPage() {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [draftId] = useState(() => crypto.randomUUID());
  const [draft, setDraft] = useState<Draft>(initialDraft);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<Account>("/auth/me") });
  function update<K extends keyof Draft>(key: K, value: Draft[K]) { setDraft((current) => ({ ...current, [key]: value })); }
  function updateName(name: string) {
    setDraft((current) => ({ ...current, name, public_name: !current.public_name || current.public_name === current.name ? name : current.public_name, slug: !current.slug || current.slug === slugify(current.name) ? slugify(name) : current.slug }));
  }
  function validate(currentStep = step) {
    if (currentStep === 0) {
      if (!draft.name.trim()) return "İşletme adını girin.";
      if (!/^0[0-9]{10}$/.test(draft.phone)) return "Telefon numarası 0 ile başlayan 11 rakam olmalıdır.";
      if (draft.address.trim().length < 5) return "İşletme adresini en az 5 karakter olarak girin.";
      if (!draft.business_types.length) return "En az bir işletme türü seçin.";
    }
    if (currentStep === 1) {
      if (!draft.display_name.trim()) return "Yetkili adını girin.";
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(draft.username)) return "Geçerli bir e-posta adresi girin.";
      if (draft.password.length < 8 || draft.password.length > 64) return "Geçici şifre 8–64 karakter olmalıdır.";
    }
    if (currentStep === 2) {
      if (!draft.public_name.trim()) return "Vitrinde görünecek işletme adını girin.";
      if (draft.slug.length < 3 || !/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(draft.slug)) return "Mağaza adresi en az 3 karakter olmalı; yalnızca küçük harf, rakam ve tire kullanılmalıdır.";
      if (draft.whatsapp_phone && !/^0[0-9]{10}$/.test(draft.whatsapp_phone)) return "WhatsApp telefonu 0 ile başlayan 11 rakam olmalıdır.";
      if (draft.publish_storefront && draft.short_description.trim().length < 20) return "Yayınlamak için kısa açıklama en az 20 karakter olmalıdır.";
      if (draft.publish_storefront && !draft.service_cities.length) return "Yayınlamak için en az bir hizmet şehri ekleyin.";
    }
    if (currentStep === 3 && draft.cover_images.length < 5) return "Devam etmek için en az 5 işletme görseli yükleyin.";
    if (currentStep === 4) {
      for (const item of draft.catalog_items) {
        if (item.name.trim().length < 2 || item.category.trim().length < 2 || item.description.trim().length < 10) return "Her katalog kaydı için ad, kategori ve en az 10 karakterlik açıklama girin.";
        if (item.price_display !== "quote_only" && Number(item.gross_price_lira.replace(",", ".")) <= 0) return "Fiyat gösterilen katalog kayıtlarında pozitif fiyat girin.";
      }
    }
    return "";
  }
  function next() { const issue = validate(); if (issue) return setError(issue); setError(""); setStep((value) => Math.min(5, value + 1)); window.scrollTo({ top: 0, behavior: "smooth" }); }
  async function submit() {
    const issue = validate(0) || validate(1) || validate(2) || validate(3) || validate(4); if (issue) return setError(issue);
    setBusy(true); setError("");
    try {
      const result = await api<{ id: string }>("/admin/partners", { method: "POST", body: JSON.stringify({
        id: draftId, name: draft.name, phone: draft.phone, address: draft.address, business_types: draft.business_types,
        display_name: draft.display_name, username: draft.username, password: draft.password, logo_url: draft.logo_url,
        storefront: { slug: draft.slug, status: draft.publish_storefront ? "published" : "draft", short_description: draft.short_description, about: draft.about, cover_images: draft.cover_images, service_cities: draft.service_cities, featured_services: draft.catalog_items.map((item) => item.name.trim()).filter(Boolean).slice(0, 12), whatsapp_phone: draft.whatsapp_phone, public_address: draft.public_address, map_url: draft.map_url, latitude: draft.latitude ? Number(draft.latitude) : null, longitude: draft.longitude ? Number(draft.longitude) : null, show_phone: draft.show_phone, show_address: draft.show_address },
        profile: { public_name: draft.public_name, working_hours: draft.working_hours, website_url: draft.website_url, instagram_url: draft.instagram_url, tiktok_url: draft.tiktok_url, facebook_url: draft.facebook_url },
        initial_catalog: draft.catalog_items.map((item, index) => ({ kind: item.kind, name: item.name, description: item.description, category: item.category, image_url: "", price_display: item.price_display, gross_price_cents: item.price_display === "quote_only" ? null : Math.round(Number(item.gross_price_lira.replace(",", ".")) * 100), unit_label: item.unit_label, active: true, display_order: index })),
      }) });
      router.push(`/admin/partners/${result.id}`);
    } catch (cause) { setError((cause as Error).message); setBusy(false); }
  }
  const roleCopy = draft.business_types.includes("photography") ? "İlk yetkili hesabı Fotoğrafçı rolüyle oluşturulur." : draft.business_types.includes("print_vendor") ? "İlk yetkili hesabı Baskıcı rolüyle oluşturulur." : "İlk yetkili hesabı İşletme yöneticisi rolüyle oluşturulur.";

  return <AdminShell><div className="partner-wizard-page">
    <header className="partner-wizard-heading"><div><Link href="/admin/partners" className="admin-back-link"><ArrowLeft size={16} /> İşletmelere dön</Link><p className="admin-kicker">YENİ KAYIT</p><h1>İşletme oluştur</h1><p>İşletme, ilk yetkili hesabı ve dijital mağazasını birlikte hazırlayın.</p></div><span>Adım {step + 1} / {steps.length}</span></header>
    {me.isLoading ? <div className="admin-empty">Yetki kontrol ediliyor…</div> : me.data?.role !== "platform" ? <Notice>Bu alan yalnızca platform yöneticisine açıktır.</Notice> : <>
      <nav className="partner-wizard-steps" aria-label="İşletme oluşturma adımları">{steps.map((item, index) => { const Icon = item.icon; return <button type="button" key={item.title} className={index === step ? "active" : index < step ? "complete" : ""} onClick={() => { if (index < step) { setError(""); setStep(index); } }} disabled={index > step}><span>{index < step ? <Check size={16} /> : <Icon size={16} />}</span><small>0{index + 1}</small><strong>{item.title}</strong></button>; })}</nav>
      <div className="partner-wizard-progress"><i style={{ width: `${((step + 1) / steps.length) * 100}%` }} /></div>{error ? <Notice>{error}</Notice> : null}
      <section className="partner-wizard-card">
        {step === 0 ? <Section number="01" title="İşletme bilgileri" description="Temel iletişim bilgilerini ve hizmet alanlarını belirleyin."><div className="partner-wizard-fields"><Field label="İşletme adı" value={draft.name} onChange={(e) => updateName(e.target.value)} maxLength={120} required /><Field label="Telefon numarası" value={draft.phone} onChange={(e) => update("phone", e.target.value.replace(/\D/g, "").slice(0, 11))} inputMode="numeric" required /><TextField label="İşletme adresi" value={draft.address} onChange={(e) => setDraft((current) => ({ ...current, address: e.target.value, public_address: !current.public_address || current.public_address === current.address ? e.target.value : current.public_address }))} minLength={5} maxLength={500} required /></div><fieldset className="partner-type-grid"><legend>İşletme türleri</legend>{Object.entries(BUSINESS_TYPE_LABELS).map(([value, label]) => { const type = value as BusinessType; const checked = draft.business_types.includes(type); return <label key={type} className={checked ? "selected" : ""}><input type="checkbox" checked={checked} onChange={() => update("business_types", checked ? draft.business_types.filter((item) => item !== type) : [...draft.business_types, type])} /><span><Check size={15} /></span><strong>{label}</strong></label>; })}</fieldset></Section> : null}
        {step === 1 ? <Section number="02" title="Yetkili hesap" description="İşletmeye ilk giriş yapacak yetkilinin hesap bilgilerini oluşturun."><div className="partner-wizard-fields"><Field label="Yetkili adı" value={draft.display_name} onChange={(e) => update("display_name", e.target.value)} maxLength={100} required /><Field label="Yetkili e-posta adresi" type="email" value={draft.username} onChange={(e) => update("username", e.target.value)} maxLength={254} required /><PasswordField label="Geçici şifre" value={draft.password} onChange={(e) => update("password", e.target.value)} minLength={8} maxLength={64} required /></div><div className="partner-role-note"><ShieldCheck size={18} /><p>{roleCopy}</p></div></Section> : null}
        {step === 2 ? <Section number="03" title="Dijital mağaza" description="Mağaza içeriğini, konumu, sosyal bağlantıları ve çalışma saatlerini belirleyin."><div className="partner-wizard-fields"><Field label="Vitrinde görünen işletme adı" value={draft.public_name} onChange={(e) => update("public_name", e.target.value)} maxLength={160} required /><Field label="Mağaza adresi" value={draft.slug} onChange={(e) => update("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, ""))} maxLength={100} required /><TextField label="Kısa mağaza açıklaması" value={draft.short_description} onChange={(e) => update("short_description", e.target.value)} maxLength={240} /><TextField label="İşletme hakkında" value={draft.about} onChange={(e) => update("about", e.target.value)} maxLength={4000} /></div><CityMultiSelect value={draft.service_cities} onChange={(value) => update("service_cities", value)} /><div className="partner-wizard-fields"><Field label="WhatsApp telefonu" value={draft.whatsapp_phone} onChange={(e) => update("whatsapp_phone", e.target.value.replace(/\D/g, "").slice(0, 11))} /><Field label="Mağazada gösterilecek açık adres" value={draft.public_address} onChange={(e) => update("public_address", e.target.value)} maxLength={500} /><Field label="Google Maps bağlantısı" type="url" value={draft.map_url} onChange={(e) => update("map_url", e.target.value)} placeholder="https://maps.google.com/…" /><Field label="Enlem (opsiyonel)" type="number" step="any" min="-90" max="90" value={draft.latitude} onChange={(e) => update("latitude", e.target.value)} /><Field label="Boylam (opsiyonel)" type="number" step="any" min="-180" max="180" value={draft.longitude} onChange={(e) => update("longitude", e.target.value)} /><Field label="Kurumsal web sitesi" type="url" value={draft.website_url} onChange={(e) => update("website_url", e.target.value)} /><Field label="Instagram" type="url" value={draft.instagram_url} onChange={(e) => update("instagram_url", e.target.value)} /><Field label="TikTok" type="url" value={draft.tiktok_url} onChange={(e) => update("tiktok_url", e.target.value)} /><Field label="Facebook" type="url" value={draft.facebook_url} onChange={(e) => update("facebook_url", e.target.value)} /></div><WorkingHoursEditor value={draft.working_hours} onChange={(value) => update("working_hours", value)} /><div className="partner-role-note"><Toggle label="Telefonu mağazada göster" checked={draft.show_phone} onChange={(value) => update("show_phone", value)} /><Toggle label="Adresi mağazada göster" checked={draft.show_address} onChange={(value) => update("show_address", value)} /><Toggle label="Kayıt tamamlanınca mağazayı yayınla" checked={draft.publish_storefront} onChange={(value) => update("publish_storefront", value)} /></div></Section> : null}
        {step === 3 ? <Section number="04" title="İşletme görselleri" description="Logoyu ve işletmenizi en iyi yansıtan en az 5 yatay görseli yükleyin."><div className="partner-logo-stage"><PartnerLogoUpload partnerId={draftId} partnerName={draft.name || "Yeni işletme"} value={draft.logo_url} draft disabled={busy} onUploaded={async (url) => update("logo_url", url)} /></div><div className="onboarding-gallery"><header><strong>Kapak ve galeri</strong><span>{draft.cover_images.length}/12 görsel · minimum 5</span></header><div>{draft.cover_images.map((url, index) => <article key={url}><img src={url} alt={`İşletme görseli ${index + 1}`} /><button type="button" onClick={() => update("cover_images", draft.cover_images.filter((item) => item !== url))}><Trash2 size={15} /> Kaldır</button></article>)}</div>{draft.cover_images.length < 12 ? <StorefrontImageEditor preset={storefrontImagePresets.gallery} partnerId={draftId} draft buttonLabel="Dosya yükle ve kırp" onUploaded={(url) => update("cover_images", [...draft.cover_images, url])} /> : null}</div></Section> : null}
        {step === 4 ? <Section number="05" title="Ürün ve hizmetler" description="Dijital mağazada yayınlanacak ilk hizmet, ürün veya paketlerinizi ekleyin."><InitialCatalogEditor value={draft.catalog_items} onChange={(value) => update("catalog_items", value)} /></Section> : null}
        {step === 5 ? <Section number="06" title="Kontrol ve oluşturma" description="İşletme, hesap, dijital mağaza ve katalog aynı işlemde oluşturulacak."><div className="partner-review-grid"><Review title="İşletme" onEdit={() => setStep(0)}><strong>{draft.name}</strong><p>{draft.phone}<br />{draft.address}</p></Review><Review title="Yetkili" onEdit={() => setStep(1)}><strong>{draft.display_name}</strong><p>{draft.username}</p></Review><Review title="Dijital mağaza" onEdit={() => setStep(2)}><strong>{draft.public_name}</strong><p>{draft.service_cities.join(", ")}</p><p>{draft.publish_storefront ? "Yayınlanacak" : "Taslak oluşturulacak"}</p></Review><Review title="Görseller" onEdit={() => setStep(3)}><strong>{draft.cover_images.length} galeri görseli</strong><p>{draft.logo_url ? "Logo yüklendi" : "Logo eklenmedi"}</p></Review><Review title="Katalog" onEdit={() => setStep(4)}><strong>{draft.catalog_items.length} kayıt</strong></Review></div></Section> : null}
        <footer className="partner-wizard-actions"><Link href="/admin/partners" className="admin-button">Vazgeç</Link><div>{step > 0 ? <button type="button" className="admin-button" onClick={() => { setError(""); setStep((value) => value - 1); }}>Geri</button> : null}{step < 5 ? <button type="button" className="admin-button primary" onClick={next}>Devam et <ArrowRight size={16} /></button> : <button type="button" className="admin-button primary" disabled={busy} onClick={() => void submit()}>{busy ? "Oluşturuluyor…" : "İşletmeyi ve mağazayı oluştur"}</button>}</div></footer>
      </section>
    </>}
  </div></AdminShell>;
}

function Section({ number, title, description, children }: { number: string; title: string; description: string; children: React.ReactNode }) { return <div className="partner-wizard-section"><header><span>{number}</span><div><h2>{title}</h2><p>{description}</p></div></header>{children}</div>; }
function Toggle({ label, checked, onChange }: { label: string; checked: boolean; onChange: (value: boolean) => void }) { return <label><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)} /> {label}</label>; }
function Review({ title, onEdit, children }: { title: string; onEdit: () => void; children: React.ReactNode }) { return <article><header><h3>{title}</h3><button type="button" onClick={onEdit}>Düzenle</button></header>{children}</article>; }
