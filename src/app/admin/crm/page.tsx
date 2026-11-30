"use client";

import { CalendarDays, ChevronLeft, ChevronRight, CircleDollarSign, FileText, Plus, Receipt, Search, WalletCards, X } from "lucide-react";
import { useMemo, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { AdminShell } from "@/components/admin/AdminShell";
import { CrmPipelineBoard } from "@/components/admin/CrmPipelineBoard";
import { Notice } from "@/components/admin/Fields";
import { api } from "@/lib/api";
import { BUSINESS_CRM_STATUS_LABELS, businessCrmTotals } from "@/lib/business-crm";
import type { Account, BusinessCrmJob } from "@/lib/models";

const money = (cents: number) => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(cents / 100);
const supported = ["photography", "venue", "planner", "bridal"] as const;
const typeLabels: Record<(typeof supported)[number], string> = { photography: "Fotoğrafçı", venue: "Düğün salonu", planner: "Organizasyon", bridal: "Gelinlikçi" };
const detailFields = {
  photography: [["shoot_type", "Çekim türü"], ["delivery_date", "Teslim tarihi"], ["album", "Albüm / video detayları"]],
  venue: [["guest_count", "Davetli sayısı"], ["hall", "Salon"], ["menu", "Menü ve düzen"]],
  planner: [["concept", "Konsept"], ["setup_time", "Kurulum saati"], ["suppliers", "Tedarikçi notları"]],
  bridal: [["transaction_type", "Satış / kiralama"], ["model", "Model ve beden"], ["deposit", "Depozito"], ["fitting_date", "Prova tarihi"], ["delivery_date", "Teslim tarihi"], ["return_date", "İade tarihi"], ["return_status", "İade durumu"]],
} as const;

type Tab = "dashboard" | "pipeline" | "customers" | "jobs" | "calendar";

export default function BusinessCrmPage() {
  const qc = useQueryClient();
  const [tab, setTab] = useState<Tab>("dashboard");
  const [createOpen, setCreateOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [search, setSearch] = useState("");
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<Account>("/auth/me") });
  const jobs = useQuery({ queryKey: ["business-crm-jobs"], queryFn: () => api<BusinessCrmJob[]>("/admin/business-crm/jobs") });
  const selected = jobs.data?.find((job) => job.id === selectedId) || null;
  const visible = useMemo(() => (jobs.data || []).filter((job) => [job.title, job.customer_name, job.event_type].join(" ").toLocaleLowerCase("tr-TR").includes(search.toLocaleLowerCase("tr-TR"))), [jobs.data, search]);

  async function refresh(job?: BusinessCrmJob) {
    await qc.invalidateQueries({ queryKey: ["business-crm-jobs"] });
    if (job) setSelectedId(job.id);
  }

  const businessTypes = (me.data?.business_types || []).filter((type): type is (typeof supported)[number] => supported.includes(type as (typeof supported)[number]));

  return <AdminShell><div className="business-crm-shell">
    <header className="business-crm-heading"><div><p className="admin-kicker">İŞLETME CRM</p><h1>Müşteri, satış ve operasyon merkezi</h1><p>Talepten teklife, organizasyondan tahsilata tüm müşteri sürecini tek yerden yönetin.</p></div><button className="admin-button primary" type="button" onClick={() => setCreateOpen(true)}><Plus size={17} /> Yeni iş oluştur</button></header>
    <nav className="business-crm-tabs" aria-label="CRM bölümleri">
      {([['dashboard','Genel bakış'],['pipeline','Satış pipeline'],['customers','Müşteriler'],['jobs','İşler ve finans'],['calendar','Takvim']] as const).map(([id,label]) => <button type="button" key={id} className={tab === id ? "is-active" : ""} onClick={() => setTab(id)}>{label}</button>)}
    </nav>
    {jobs.error ? <Notice>{jobs.error.message}</Notice> : null}
    {tab === "pipeline" ? <CrmPipelineBoard /> : tab === "customers" ? <CustomerView jobs={jobs.data || []} onSelect={(id) => { setSelectedId(id); setTab("jobs"); }} /> : tab === "dashboard" ? <DashboardView jobs={jobs.data || []} onSelect={(id) => { setSelectedId(id); setTab("jobs"); }} /> : tab === "calendar" ? <CalendarView jobs={visible} onSelect={(id) => { setSelectedId(id); setTab("jobs"); }} /> : <section className="business-crm-workspace">
        <div className="business-crm-list-panel"><div className="business-crm-list-head"><div><h2>Tüm işler</h2><span>{visible.length} kayıt</span></div><label><Search size={16} /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Müşteri veya iş ara" /></label></div>
          {jobs.isLoading ? <div className="admin-empty">CRM işleri yükleniyor…</div> : visible.length ? <div className="business-crm-job-list">{visible.map((job) => { const value = businessCrmTotals(job); return <button type="button" className={selectedId === job.id ? "is-active" : ""} onClick={() => setSelectedId(job.id)} key={job.id}><span className={`business-crm-status ${job.status}`}>{BUSINESS_CRM_STATUS_LABELS[job.status]}</span><strong>{job.title}</strong><small>{job.customer_name} · {new Date(`${job.event_date}T12:00:00`).toLocaleDateString("tr-TR")}</small><div><span>{money(value.paid_cents)} alındı</span><span>{money(value.balance_cents)} kaldı</span></div></button>; })}</div> : <div className="admin-empty"><h3>Henüz iş oluşturulmadı</h3><p>İlk müşteri işini oluşturarak takvim ve tahsilat takibine başlayın.</p></div>}
        </div>
        <JobDetail job={selected} refresh={refresh} />
      </section>}
    {createOpen ? <CreateJobDialog businessTypes={businessTypes} onClose={() => setCreateOpen(false)} onCreated={async (job) => { setCreateOpen(false); await refresh(job); }} /> : null}
  </div></AdminShell>;
}

function Metric({ icon: Icon, label, value, tone }: { icon: typeof CalendarDays; label: string; value: string; tone?: string }) { return <article className={tone || ""}><span><Icon size={18} /></span><div><small>{label}</small><strong>{value}</strong></div></article>; }

function DashboardView({ jobs, onSelect }: { jobs: BusinessCrmJob[]; onSelect: (id: string) => void }) {
  const totals = jobs.reduce((sum, job) => { const value = businessCrmTotals(job); return { revenue: sum.revenue + value.paid_cents, balance: sum.balance + value.balance_cents, expense: sum.expense + value.expense_cents, profit: sum.profit + value.profit_cents }; }, { revenue: 0, balance: 0, expense: 0, profit: 0 });
  const today = new Date().toISOString().slice(0, 10);
  const upcoming = jobs.filter((job) => job.event_date >= today && !["completed", "cancelled"].includes(job.status)).sort((a, b) => a.event_date.localeCompare(b.event_date)).slice(0, 5);
  const receivables = jobs.flatMap((job) => job.payments.filter((payment) => !payment.paid_at).map((payment) => ({ ...payment, job }))).sort((a, b) => a.due_at.localeCompare(b.due_at)).slice(0, 6);
  const typeCounts = supported.map((type) => ({ type, count: jobs.filter((job) => job.business_type === type).length }));
  const maxTypeCount = Math.max(1, ...typeCounts.map((item) => item.count));
  return <div className="business-crm-dashboard">
    <section className="business-crm-metrics">
      <Metric icon={CalendarDays} label="Aktif işler" value={String(jobs.filter((job) => !["completed","cancelled"].includes(job.status)).length)} />
      <Metric icon={CircleDollarSign} label="Tahsil edilen" value={money(totals.revenue)} />
      <Metric icon={WalletCards} label="Bekleyen alacak" value={money(totals.balance)} tone={totals.balance ? "warning" : undefined} />
      <Metric icon={Receipt} label="İş giderleri" value={money(totals.expense)} />
      <Metric icon={CircleDollarSign} label="Tahmini net kâr" value={money(totals.profit)} tone="success" />
    </section>
    <section className="business-crm-dashboard-grid">
      <article className="business-crm-dashboard-card wide"><header><div><span>OPERASYON</span><h2>Yaklaşan işler</h2></div><small>{upcoming.length} iş</small></header>{upcoming.length ? <div className="dashboard-job-list">{upcoming.map((job) => <button type="button" onClick={() => onSelect(job.id)} key={job.id}><time>{new Date(`${job.event_date}T12:00:00`).toLocaleDateString("tr-TR", { day: "2-digit", month: "short" })}</time><span><strong>{job.title}</strong><small>{job.customer_name} · {job.venue || typeLabels[job.business_type]}</small></span><em>{job.start_time || "Tüm gün"}</em></button>)}</div> : <p className="admin-hint">Yaklaşan iş bulunmuyor.</p>}</article>
      <article className="business-crm-dashboard-card"><header><div><span>FİNANS</span><h2>Yaklaşan tahsilatlar</h2></div></header>{receivables.length ? <div className="dashboard-receivable-list">{receivables.map((item) => <button type="button" onClick={() => onSelect(item.job.id)} key={item.id}><span><strong>{item.job.customer_name}</strong><small className={item.due_at < today ? "is-overdue" : ""}>{item.due_at < today ? "Gecikti · " : "Vade · "}{new Date(`${item.due_at}T12:00:00`).toLocaleDateString("tr-TR")}</small></span><b>{money(item.amount_cents)}</b></button>)}</div> : <p className="admin-hint">Bekleyen tahsilat bulunmuyor.</p>}</article>
      <article className="business-crm-dashboard-card"><header><div><span>PORTFÖY</span><h2>İş türü dağılımı</h2></div></header><div className="dashboard-type-bars">{typeCounts.map((item) => <div key={item.type}><span><strong>{typeLabels[item.type]}</strong><small>{item.count}</small></span><i><b style={{ width: `${(item.count / maxTypeCount) * 100}%` }} /></i></div>)}</div></article>
    </section>
  </div>;
}

function normalizedPhone(value: string) { const digits = value.replace(/\D/g, ""); return digits.startsWith("90") && digits.length === 12 ? `0${digits.slice(2)}` : digits.length === 10 ? `0${digits}` : digits; }
function CustomerView({ jobs, onSelect }: { jobs: BusinessCrmJob[]; onSelect: (id: string) => void }) {
  const customers = useMemo(() => {
    const grouped = new Map<string, BusinessCrmJob[]>();
    jobs.forEach((job) => { const key = normalizedPhone(job.customer_phone) || `${job.customer_name}|${job.customer_email}`; grouped.set(key, [...(grouped.get(key) || []), job]); });
    return [...grouped.entries()].map(([key, customerJobs]) => ({ key, jobs: customerJobs, name: customerJobs[0].customer_name, phone: customerJobs[0].customer_phone, email: customerJobs[0].customer_email }));
  }, [jobs]);
  return <section className="crm-customers-view"><header className="crm-pipeline-header"><div><span>MÜŞTERİ PROFİLLERİ</span><h2>Tek müşteri, birden fazla iş</h2><p>Telefon numarasına göre eşleşen işler ve finansal durum birlikte gösterilir.</p></div><b>{customers.length} müşteri</b></header><div className="crm-customer-grid">{customers.map((customer) => { const totals = customer.jobs.reduce((sum, job) => { const item = businessCrmTotals(job); return { sales: sum.sales + job.gross_total_cents, paid: sum.paid + item.paid_cents, balance: sum.balance + item.balance_cents, expense: sum.expense + item.expense_cents }; }, { sales: 0, paid: 0, balance: 0, expense: 0 }); return <article key={customer.key}><header><div><strong>{customer.name}</strong><span>{customer.phone || customer.email || "İletişim bilgisi yok"}</span></div><em>{customer.jobs.length} iş</em></header><div className="crm-customer-money"><span>Toplam satış <b>{money(totals.sales)}</b></span><span>Tahsilat <b>{money(totals.paid)}</b></span><span>Açık bakiye <b>{money(totals.balance)}</b></span><span>Gider <b>{money(totals.expense)}</b></span></div><div className="crm-customer-jobs">{customer.jobs.map((job) => <button type="button" onClick={() => onSelect(job.id)} key={job.id}><span><strong>{job.title}</strong><small>{job.event_type} · {new Date(`${job.event_date}T12:00:00`).toLocaleDateString("tr-TR")}</small></span><b>{money(job.gross_total_cents)}</b></button>)}</div></article>; })}{!customers.length ? <div className="admin-empty"><h3>Henüz müşteri işi yok</h3><p>İş oluşturulduğunda müşteri profili burada otomatik oluşur.</p></div> : null}</div></section>;
}

function CreateJobDialog({ businessTypes, onClose, onCreated }: { businessTypes: Array<(typeof supported)[number]>; onClose: () => void; onCreated: (job: BusinessCrmJob) => void }) {
  const first = businessTypes[0] || "photography";
  const [type, setType] = useState<(typeof supported)[number]>(first);
  const [busy, setBusy] = useState(false);
  const [details, setDetails] = useState<Record<string,string>>({});
  async function submit(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); setBusy(true); const data = new FormData(event.currentTarget); try { const job = await api<BusinessCrmJob>("/admin/business-crm/jobs", { method: "POST", body: JSON.stringify({ business_type: type, status: "scheduled", title: data.get("title"), customer_name: data.get("customer_name"), customer_phone: data.get("customer_phone"), customer_email: data.get("customer_email"), event_type: data.get("event_type"), event_date: data.get("event_date"), start_time: data.get("start_time"), end_time: data.get("end_time"), venue: data.get("venue"), address: data.get("address"), gross_total_cents: Math.round(Number(data.get("gross_total")) * 100), notes: data.get("notes"), details }) }); toast.success("CRM işi oluşturuldu."); onCreated(job); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "İş oluşturulamadı."); } finally { setBusy(false); } }
  return <div className="business-crm-dialog-backdrop"><form className="business-crm-dialog" onSubmit={submit}><header><div><span>YENİ CRM İŞİ</span><h2>Müşteri işini oluştur</h2><p>Etkinlik, finans ve belge takibi bu kayıt üzerinden yürütülür.</p></div><button type="button" onClick={onClose} aria-label="Kapat"><X /></button></header><div className="business-crm-type-picker">{businessTypes.length ? businessTypes.map((item) => <button type="button" className={type === item ? "is-active" : ""} onClick={() => setType(item)} key={item}>{typeLabels[item]}</button>) : <p>Hesabınızda desteklenen bir işletme türü bulunamadı.</p>}</div><div className="business-crm-form-grid"><Field name="title" label="İş başlığı" required /><Field name="customer_name" label="Müşteri adı" required /><Field name="customer_phone" label="Telefon" /><Field name="customer_email" label="E-posta" type="email" /><Field name="event_type" label="Etkinlik / iş türü" required /><Field name="event_date" label="Etkinlik tarihi" type="date" required /><Field name="start_time" label="Başlangıç" type="time" /><Field name="end_time" label="Bitiş" type="time" /><Field name="venue" label="Mekân" /><Field name="gross_total" label="KDV dâhil toplam (₺)" type="number" required /><Field name="address" label="Adres" wide />{detailFields[type].map(([key,label]) => <label key={key}><span>{label}</span><input value={details[key] || ""} onChange={(event) => setDetails({ ...details, [key]: event.target.value })} /></label>)}<label className="wide"><span>Notlar</span><textarea name="notes" rows={4} /></label></div><footer><button type="button" className="admin-button" onClick={onClose}>Vazgeç</button><button type="submit" className="admin-button primary" disabled={busy || !businessTypes.length}>{busy ? "Oluşturuluyor…" : "İşi oluştur"}</button></footer></form></div>;
}

function Field({ name, label, type = "text", required, wide }: { name: string; label: string; type?: string; required?: boolean; wide?: boolean }) { return <label className={wide ? "wide" : ""}><span>{label}</span><input name={name} type={type} required={required} min={type === "number" ? 0 : undefined} step={type === "number" ? ".01" : undefined} /></label>; }

function JobDetail({ job, refresh }: { job: BusinessCrmJob | null; refresh: (job?: BusinessCrmJob) => Promise<void> }) {
  const [finance, setFinance] = useState<"payment"|"expense"|null>(null);
  const [documentType, setDocumentType] = useState("receipt");
  if (!job) return <aside className="business-crm-detail is-empty"><CalendarDays size={30} /><h2>İş detayını seçin</h2><p>Tahsilat, gider, belge ve etkinlik bilgileri burada görünür.</p></aside>;
  const jobId = job.id;
  const totals = businessCrmTotals(job);
  async function addFinance(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); const form = new FormData(event.currentTarget); try { const path = finance === "payment" ? "payments" : "expenses"; const body = finance === "payment" ? { amount_cents: Math.round(Number(form.get("amount"))*100), due_at: form.get("date"), paid_at: form.get("paid") === "on" ? form.get("date") : null, method: form.get("method"), note: form.get("note") } : { name: form.get("name"), category: form.get("category"), amount_cents: Math.round(Number(form.get("amount"))*100), paid_at: form.get("date"), vendor: form.get("vendor"), note: form.get("note") }; await api(`/admin/business-crm/jobs/${jobId}/${path}`, { method: "POST", body: JSON.stringify(body) }); toast.success(finance === "payment" ? "Tahsilat eklendi." : "Gider eklendi."); setFinance(null); await refresh(); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Kayıt eklenemedi."); } }
  async function upload(event: React.ChangeEvent<HTMLInputElement>) { const file = event.target.files?.[0]; if (!file) return; const form = new FormData(); form.append("file", file); form.append("type", documentType); try { const response = await fetch(`/api/admin/business-crm/jobs/${jobId}/documents`, { method: "POST", body: form }); const result = await response.json(); if (!response.ok) throw new Error(result.error); toast.success("Belge yüklendi."); await refresh(); } catch (cause) { toast.error(cause instanceof Error ? cause.message : "Belge yüklenemedi."); } finally { event.target.value = ""; } }
  return <aside className="business-crm-detail"><header><div><span>{typeLabels[job.business_type]}</span><h2>{job.title}</h2><p>{job.customer_name} · {job.customer_phone || "Telefon yok"}</p></div><select value={job.status} onChange={async (event) => { await api(`/admin/business-crm/jobs/${job.id}`, { method: "PATCH", body: JSON.stringify({ status: event.target.value }) }); await refresh(); }}>{Object.entries(BUSINESS_CRM_STATUS_LABELS).map(([value,label]) => <option value={value} key={value}>{label}</option>)}</select></header><div className="business-crm-finance-summary"><div><span>Toplam</span><strong>{money(job.gross_total_cents)}</strong></div><div><span>Alınan</span><strong>{money(totals.paid_cents)}</strong></div><div><span>Kalan</span><strong>{money(totals.balance_cents)}</strong></div><div><span>Net kazanç</span><strong>{money(totals.profit_cents)}</strong></div></div><section><h3>Etkinlik</h3><dl><div><dt>Tarih</dt><dd>{new Date(`${job.event_date}T12:00:00`).toLocaleDateString("tr-TR")}</dd></div><div><dt>Saat</dt><dd>{job.start_time || "—"} {job.end_time ? `– ${job.end_time}` : ""}</dd></div><div><dt>Mekân</dt><dd>{job.venue || "—"}</dd></div>{Object.entries(job.details).map(([key,value]) => <div key={key}><dt>{key.replaceAll("_", " ")}</dt><dd>{String(value || "—")}</dd></div>)}</dl></section><section><div className="section-title"><h3>Tahsilatlar</h3><button type="button" onClick={() => setFinance("payment")}><Plus size={15} /> Ekle</button></div>{job.payments.length ? job.payments.map((item) => <p className="finance-row" key={item.id}><span>{item.paid_at ? "Ödendi" : `Vade ${item.due_at}`}</span><strong>{money(item.amount_cents)}</strong></p>) : <p className="admin-hint">Henüz tahsilat yok.</p>}</section><section><div className="section-title"><h3>İş giderleri</h3><button type="button" onClick={() => setFinance("expense")}><Plus size={15} /> Ekle</button></div>{job.expenses.length ? job.expenses.map((item) => <p className="finance-row" key={item.id}><span>{item.name}</span><strong>{money(item.amount_cents)}</strong></p>) : <p className="admin-hint">Henüz gider yok.</p>}</section><section><div className="section-title"><h3>Belgeler</h3><div className="business-crm-document-upload"><select value={documentType} onChange={(event) => setDocumentType(event.target.value)}><option value="receipt">Dekont</option><option value="invoice">Fatura</option><option value="expense_receipt">Gider fişi</option><option value="proposal">Teklif</option><option value="delivery">Teslim belgesi</option><option value="other">Diğer</option></select><label className="admin-button"><FileText size={15} /> Yükle<input hidden type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={upload} /></label></div></div>{job.documents.length ? job.documents.map((item) => <a className="business-crm-document" href={`/api/admin/business-crm-documents/${item.id}`} target="_blank" key={item.id}>{item.file_name}<small>{item.type}</small></a>) : <p className="admin-hint">Dekont veya fatura yüklenmedi.</p>}</section>{finance ? <form className="business-crm-inline-form" onSubmit={addFinance}><h3>{finance === "payment" ? "Tahsilat ekle" : "Gider ekle"}</h3>{finance === "expense" ? <><Field name="name" label="Gider adı" required /><label><span>Kategori</span><select name="category" required><option value="personnel">Personel</option><option value="supplier">Tedarikçi</option><option value="transportation">Ulaşım</option><option value="material">Malzeme</option><option value="other">Diğer</option></select></label><Field name="vendor" label="Tedarikçi" /></> : <label><span>Ödeme yöntemi</span><select name="method"><option value="bank_transfer">Havale/EFT</option><option value="cash">Nakit</option><option value="card">Kart</option><option value="other">Diğer</option></select></label>}<Field name="amount" label="Tutar (₺)" type="number" required /><Field name="date" label={finance === "payment" ? "Vade / ödeme tarihi" : "Ödeme tarihi"} type="date" required />{finance === "payment" ? <label className="check"><input name="paid" type="checkbox" /> Tahsil edildi</label> : null}<Field name="note" label="Not" /><footer><button type="button" className="admin-button" onClick={() => setFinance(null)}>Vazgeç</button><button className="admin-button primary" type="submit">Kaydet</button></footer></form> : null}</aside>;
}

function CalendarView({ jobs, onSelect }: { jobs: BusinessCrmJob[]; onSelect: (id: string) => void }) {
  const [month, setMonth] = useState(() => { const now = new Date(); return new Date(now.getFullYear(), now.getMonth(), 1); });
  const year = month.getFullYear();
  const monthIndex = month.getMonth();
  const leading = (new Date(year, monthIndex, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();
  const cellCount = Math.ceil((leading + daysInMonth) / 7) * 7;
  const today = new Date().toISOString().slice(0, 10);
  const grouped = jobs.reduce<Record<string, BusinessCrmJob[]>>((map, job) => { (map[job.event_date] ||= []).push(job); return map; }, {});
  const cells = Array.from({ length: cellCount }, (_, index) => {
    const day = index - leading + 1;
    if (day < 1 || day > daysInMonth) return null;
    const date = `${year}-${String(monthIndex + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return { day, date, jobs: grouped[date] || [] };
  });
  return <section className="business-crm-calendar monthly"><header><div><span>AYLIK PLAN</span><h2>{month.toLocaleDateString("tr-TR", { month: "long", year: "numeric" })}</h2><p>Etkinlikleri ve planlanan işleri ay görünümünde takip edin.</p></div><div className="calendar-month-actions"><button type="button" onClick={() => setMonth(new Date(year, monthIndex - 1, 1))} aria-label="Önceki ay"><ChevronLeft /></button><button type="button" onClick={() => { const now = new Date(); setMonth(new Date(now.getFullYear(), now.getMonth(), 1)); }}>Bugün</button><button type="button" onClick={() => setMonth(new Date(year, monthIndex + 1, 1))} aria-label="Sonraki ay"><ChevronRight /></button></div></header><div className="calendar-weekdays">{["Pzt", "Sal", "Çar", "Per", "Cum", "Cmt", "Paz"].map((day) => <span key={day}>{day}</span>)}</div><div className="calendar-month-grid">{cells.map((cell, index) => <article className={!cell ? "is-outside" : cell.date === today ? "is-today" : ""} key={cell?.date || `empty-${index}`}>{cell ? <><time>{cell.day}</time><div>{cell.jobs.slice(0, 3).map((job) => <button type="button" onClick={() => onSelect(job.id)} key={job.id}><span>{job.start_time || "Tüm gün"}</span><strong>{job.title}</strong></button>)}{cell.jobs.length > 3 ? <small>+{cell.jobs.length - 3} iş daha</small> : null}</div></> : null}</article>)}</div></section>;
}
