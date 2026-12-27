"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { Building2, Plus, Search, ShieldCheck, SlidersHorizontal, X } from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Notice } from "@/components/admin/Fields";
import { SelectField } from "@/components/admin/SelectField";
import { api } from "@/lib/api";
import { accountHasPermission } from "@/lib/access-control";
import { BUSINESS_TYPE_LABELS } from "@/lib/business-directory";
import type { Account, BusinessType, Partner } from "@/lib/models";

type OverviewItem = { partner_id: string; events: number; customers: number; accounts: number; media: number; bytes: number };

export default function Partners() {
  const qc = useQueryClient();
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [businessType, setBusinessType] = useState<BusinessType | "all">("all");
  const [status, setStatus] = useState<"all" | "active" | "inactive" | "temporary">("all");
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<Account>("/auth/me") });
  const canManage = !!me.data && accountHasPermission(me.data, "partner.manage");
  const list = useQuery({ queryKey: ["partners"], queryFn: () => api<Partner[]>("/admin/partners"), enabled: me.data?.role === "platform" });
  const overview = useQuery({ queryKey: ["partner-overview"], queryFn: () => api<{ items: OverviewItem[]; relationship_model: string; usage_rights: { enforcement: string; reason: string } }>("/admin/partner-overview"), enabled: me.data?.role === "platform" });
  const stats = useMemo(() => ({ active: list.data?.filter((item) => item.active).length || 0, events: overview.data?.items.reduce((sum, item) => sum + item.events, 0) || 0, customers: overview.data?.items.reduce((sum, item) => sum + item.customers, 0) || 0 }), [list.data, overview.data?.items]);
  const partners = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("tr-TR");
    return (list.data || []).filter((item) => (canManage || !item.temporary) && (!term || item.name.toLocaleLowerCase("tr-TR").includes(term)) && (businessType === "all" || item.business_types?.includes(businessType)) && (status === "all" || (item.temporary ? status === "temporary" : (status === "active" ? item.active : !item.active))));
  }, [businessType, canManage, list.data, search, status]);
  const itemFor = (id: string) => overview.data?.items.find((item) => item.partner_id === id);

  async function toggle(partner: Partner) {
    setError("");
    try {
      await api(`/admin/partners/${partner.id}`, { method: "PATCH", body: JSON.stringify({ active: !partner.active }) });
      await qc.invalidateQueries({ queryKey: ["partners"] });
    } catch (cause) { setError((cause as Error).message); }
  }

  return <AdminShell>
    <div className="admin-heading partners-heading">
      <div><p className="admin-kicker">PLATFORM</p><h1>İşletmeler</h1><p className="admin-subtitle">Partner hesaplarını, müşterilerini ve platform kullanımını yönetin.</p></div>
      {me.data?.role === "platform" ? <div className="account-actions">{canManage && <Link className="admin-button" href="/admin/partners/new?temporary=1"><Plus size={17} /> Geçici işletme oluştur</Link>}<Link className="admin-button primary" href="/admin/partners/new"><Plus size={17} /> Yeni işletme</Link></div> : null}
    </div>
    {me.isLoading ? <div className="admin-empty">İşletmeler yükleniyor…</div> : me.data?.role !== "platform" ? <Notice>Bu alan yalnızca platform yöneticisine açıktır.</Notice> : <>
      <section className="partner-stat-grid" aria-label="İşletme özeti"><article><Building2 size={18} /><span>Toplam işletme</span><strong>{list.data?.length || 0}</strong></article><article><ShieldCheck size={18} /><span>Aktif işletme</span><strong>{stats.active}</strong></article><article><span>Organizasyonlar</span><strong>{stats.events}</strong></article><article><span>Müşteriler</span><strong>{stats.customers}</strong></article></section>
      {overview.data ? <div className="partner-policy-note"><ShieldCheck size={18} /><div><strong>Kullanım hakları bilgilendirmesi</strong><p>{overview.data.usage_rights.reason} Müşteri ilişkisi şu anda etkinlik başına tek sahip olarak korunuyor.</p></div></div> : null}
      {error || list.error ? <Notice>{error || list.error?.message}</Notice> : null}
      <div className="partner-list-toolbar admin-filter-bar">
        <label className="admin-search"><Search size={17} /><span className="sr-only">İşletme ara</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="İşletme ara" /></label>
        <label className="partner-filter-control"><SlidersHorizontal size={16} aria-hidden="true" /><span className="sr-only">İşletme türü</span><SelectField value={businessType} onValueChange={(value) => setBusinessType(value as BusinessType | "all")} aria-label="İşletme türüne göre filtrele"><option value="all">Tüm işletme türleri</option>{Object.entries(BUSINESS_TYPE_LABELS).map(([value, label]) => <option value={value} key={value}>{label}</option>)}</SelectField></label>
        <label className="partner-filter-control"><span className="sr-only">İşletme durumu</span><SelectField value={status} onValueChange={(value) => setStatus(value as typeof status)} aria-label="İşletme durumuna göre filtrele"><option value="all">Tüm durumlar</option><option value="active">Aktif</option>{canManage && <option value="temporary">Geçici işletmeler</option>}<option value="inactive">Erişimi kapalı</option></SelectField></label>
        {search || businessType !== "all" || status !== "all" ? <button type="button" className="partner-filter-reset" onClick={() => { setSearch(""); setBusinessType("all"); setStatus("all"); }}><X size={15} /> Filtreleri temizle</button> : null}<span>{partners.length} işletme</span>
      </div>
      <section className="partner-table-shell"><div className="partner-table-head"><span>İşletme</span><span>Kullanım</span><span>Durum</span><span>İşlem</span></div>
        {partners.map((partner) => { const item = itemFor(partner.id); return <article className="partner-table-row" key={partner.id}><div className="partner-identity"><span className="partner-logo-small">{partner.logo_url ? <Image src={partner.logo_url} alt="" fill unoptimized sizes="44px" /> : partner.name.slice(0, 1)}</span><div><Link href={`/admin/partners/${partner.id}`}><strong>{partner.name}</strong></Link><small>{(partner.business_types || ["other"]).map((type) => BUSINESS_TYPE_LABELS[type]).join(" · ")}<br />{new Date(partner.created_at).toLocaleDateString("tr-TR")} tarihinde eklendi</small></div></div><div className="partner-usage"><strong>{item?.events || 0} organizasyon</strong><small>{item?.customers || 0} müşteri · {item?.accounts || 0} hesap · {item?.media || 0} medya</small></div><span className={`admin-status-pill ${partner.active ? "active" : "inactive"}`}><i />{partner.temporary ? (partner.temporary.pending ? "Onay bekliyor" : partner.storefront?.status === "published" ? "Geçici · Yayında" : "Geçici · Taslak") : partner.active ? "Aktif" : "Erişim kapalı"}</span>{partner.temporary ? <Link className="admin-button" href={`/admin/partners/${partner.id}`}>Yönet</Link> : partner.id !== "platform" ? <button className="admin-button" onClick={() => toggle(partner)}>{partner.active ? "Erişimi kapat" : "Erişimi aç"}</button> : <span className="admin-hint">Sistem</span>}</article>; })}
        {partners.length === 0 ? <div className="admin-empty"><h2>İşletme bulunamadı</h2><p>Arama veya filtre seçiminizi değiştirin.</p></div> : null}
      </section>
    </>}
  </AdminShell>;
}
