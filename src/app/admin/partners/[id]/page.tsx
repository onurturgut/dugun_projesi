"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  ArrowLeft,
  Building2,
  CalendarDays,
  Camera,
  HardDrive,
  Users,
} from "lucide-react";
import { AdminShell } from "@/components/admin/AdminShell";
import { Field, Notice, TextField } from "@/components/admin/Fields";
import { PartnerLogoUpload } from "@/components/admin/PartnerLogoUpload";
import { SelectField } from "@/components/admin/SelectField";
import { api, type Account, type Partner } from "@/lib/api";
import { formatBytes } from "@/lib/config";
import { accountHasPermission } from "@/lib/access-control";
import { referralPattern } from "@/lib/referral";
type Photographer = {
  id: string;
  display_name: string;
  email: string;
  disabled: boolean;
};
type EventRow = {
  id: string;
  title: string;
  lifecycle_status?: string;
  wedding_date?: string;
  photo_count?: number;
  video_count?: number;
  media_bytes?: number;
  photographers: Photographer[];
};
type Activity = { at: string; action: string; actor_role?: string };
type Detail = {
  partner: Partner;
  events: EventRow[];
  accounts: Account[];
  activity: Activity[];
};
type ManagedAccount = Pick<
  Account,
  "id" | "display_name" | "email" | "role" | "partner_id" | "disabled"
>;
const businessTypeLabels = {
  venue: "Düğün salonu",
  planner: "Organizasyon firması",
  photography: "Fotoğraf işletmesi",
  print_vendor: "Baskıcı",
  other: "Diğer",
} as const;
function PartnerEditForm({
  partner,
  onSaved,
}: {
  partner: Partner;
  onSaved: () => Promise<unknown>;
}) {
  const [name, setName] = useState(partner.name);
  const [phone, setPhone] = useState(partner.phone || "");
  const [address, setAddress] = useState(partner.address || "");
  const [logo, setLogo] = useState(partner.logo_url || "");
  const [types, setTypes] = useState<NonNullable<Partner["business_types"]>>(
    partner.business_types?.length ? partner.business_types : ["other"],
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api(`/admin/partners/${partner.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          name,
          phone,
          address,
          logo_url: logo,
          business_types: types,
        }),
      });
      await onSaved();
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }
  function toggleType(type: keyof typeof businessTypeLabels, checked: boolean) {
    setTypes((current) =>
      checked
        ? [...new Set([...current, type])]
        : current.filter((item) => item !== type),
    );
  }
  return (
    <section className="admin-panel">
      <div>
        <p className="admin-kicker">İŞLETME PROFİLİ</p>
        <h2>Bilgileri düzenle</h2>
      </div>
      {error ? <Notice>{error}</Notice> : null}
      <form className="partner-create-form" onSubmit={submit}>
        <Field
          label="İşletme adı"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          maxLength={120}
        />
        <Field
          label="Telefon numarası"
          type="text"
          inputMode="numeric"
          pattern="0[0-9]{10}"
          minLength={11}
          maxLength={11}
          value={phone}
          onChange={(event) =>
            setPhone(event.target.value.replace(/\D/g, "").slice(0, 11))
          }
          placeholder="05xxxxxxxxx"
          autoComplete="tel"
          required
        />
        <TextField
          label="İşletme adresi"
          value={address}
          onChange={(event) => setAddress(event.target.value)}
          required
          minLength={5}
          maxLength={500}
          placeholder="Mahalle, cadde/sokak, bina no, ilçe ve il"
          autoComplete="street-address"
        />
        <fieldset className="permission-grid">
          <legend>İşletme türleri</legend>
          {Object.entries(businessTypeLabels).map(([type, label]) => (
            <label key={type}>
              <input
                type="checkbox"
                checked={types.includes(
                  type as keyof typeof businessTypeLabels,
                )}
                onChange={(event) =>
                  toggleType(
                    type as keyof typeof businessTypeLabels,
                    event.target.checked,
                  )
                }
              />
              {label}
            </label>
          ))}
        </fieldset>
        <PartnerLogoUpload
          partnerId={partner.id}
          partnerName={name}
          value={logo}
          disabled={busy}
          onUploaded={async (url) => setLogo(url)}
        />
        <button
          className="admin-button primary"
          disabled={busy || !types.length}
        >
          {busy ? "Kaydediliyor…" : "İşletme bilgilerini kaydet"}
        </button>
      </form>
    </section>
  );
}
export default function PartnerDetailPage() {
  const params = useParams<{ id: string }>();
  const queryClient = useQueryClient();
  const me = useQuery({ queryKey: ["me"], queryFn: () => api<Account>("/auth/me") });
  const [codeError, setCodeError] = useState("");
  const [savingCode, setSavingCode] = useState(false);
  const detail = useQuery({
    queryKey: ["partner-detail", params.id],
    queryFn: () => api<Detail>(`/admin/partners/${params.id}`),
  });
  const availableAccounts = useQuery({
    queryKey: ["managed-accounts"],
    queryFn: () => api<ManagedAccount[]>("/admin/accounts"),
    enabled: !!detail.data && !detail.data.partner.temporary,
  });
  const [accountId, setAccountId] = useState("");
  const [linkBusy, setLinkBusy] = useState(false);
  const [linkError, setLinkError] = useState("");
  const linkableAccounts = (availableAccounts.data || []).filter(
    (account) =>
      account.role === "partner" &&
      !account.disabled &&
      (!account.partner_id || account.partner_id === "platform"),
  );
  async function linkAccount() {
    if (!accountId) return;
    setLinkBusy(true);
    setLinkError("");
    try {
      await api(`/admin/partners/${params.id}/link-account`, {
        method: "POST",
        body: JSON.stringify({ account_id: accountId }),
      });
      setAccountId("");
      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["partner-detail", params.id],
        }),
        queryClient.invalidateQueries({ queryKey: ["managed-accounts"] }),
      ]);
    } catch (cause) {
      setLinkError((cause as Error).message);
    } finally {
      setLinkBusy(false);
    }
  }
  if (detail.error)
    return (
      <AdminShell>
        <Notice>{detail.error.message}</Notice>
      </AdminShell>
    );
  if (!detail.data)
    return (
      <AdminShell>
        <div className="admin-empty">İşletme yükleniyor…</div>
      </AdminShell>
    );
  const { partner, events, accounts, activity } = detail.data;
  if (partner.temporary) return <TemporaryPartnerPanel partner={partner} />;
  const media = events.reduce(
      (sum, item) => sum + (item.photo_count || 0) + (item.video_count || 0),
      0,
    ),
    bytes = events.reduce((sum, item) => sum + (item.media_bytes || 0), 0);
  return (
    <AdminShell>
      <Link href="/admin/partners" className="admin-back-link">
        <ArrowLeft size={15} /> İşletmelere dön
      </Link>
      <div className="admin-heading">
        <div>
          <p className="admin-kicker">İŞLETME DETAYI</p>
          <h1>{partner.name}</h1>
          <p className="admin-subtitle">
            {partner.phone ? `Telefon: ${partner.phone}` : "Telefon eklenmedi"}
            {partner.address
              ? ` · Adres: ${partner.address}`
              : " · Adres eklenmedi"}
          </p>
        </div>
        <span
          className={`admin-status-pill ${partner.active ? "active" : "inactive"}`}
        >
          <i />
          {partner.active ? "Aktif" : "Erişim kapalı"}
        </span>
      </div>
      {partner.active && me.data && accountHasPermission(me.data, "partner.manage") && (
        <form className="admin-panel" onSubmit={async (event) => {
          event.preventDefault();
          if (savingCode) return;
          const code = new FormData(event.currentTarget).get("code");
          setCodeError("");
          setSavingCode(true);
          try {
            await api(`/admin/partners/${partner.id}/referral-code`, {
              method: "PATCH", body: JSON.stringify({ code }),
            });
            await detail.refetch();
          } catch (error) {
            setCodeError(error instanceof Error ? error.message : "Davet kodu kaydedilemedi.");
          } finally {
            setSavingCode(false);
          }
        }}>
          <label className="form-field">
            İşletme davet kodu
            <input key={partner.referral_code} name="code" required maxLength={40}
              pattern={referralPattern.source.replace("-", "\\-")} defaultValue={partner.referral_code}
              autoComplete="off" disabled={savingCode} />
          </label>
          <p className="admin-hint">3–40 karakter kullanın. İngilizce harfler, rakamlar, tire ve alt çizgi geçerlidir. Kod değiştiğinde eski bağlantı geçersiz olur.</p>
          <button className="admin-button primary" disabled={savingCode}>
            {savingCode ? "Kaydediliyor…" : "Davet kodunu kaydet"}
          </button>
          {codeError && <p role="alert">{codeError}</p>}
        </form>
      )}
      <section className="partner-stat-grid">
        <article>
          <Building2 />
          <span>Organizasyonlar</span>
          <strong>{events.length}</strong>
        </article>
        <article>
          <Users />
          <span>Yetkili ve müşteriler</span>
          <strong>{accounts.length}</strong>
        </article>
        <article>
          <HardDrive />
          <span>Medya</span>
          <strong>{media}</strong>
        </article>
        <article>
          <span>Depolama</span>
          <strong>{formatBytes(bytes)}</strong>
        </article>
      </section>
      <PartnerEditForm
        partner={partner}
        onSaved={() =>
          queryClient.invalidateQueries({
            queryKey: ["partner-detail", params.id],
          })
        }
      />
      <section className="admin-panel partner-account-link">
        <div>
          <p className="admin-kicker">HESAP BAĞLANTISI</p>
          <h2>Mevcut hesabı işletmeye bağla</h2>
          <p className="admin-hint">
            Yalnızca etkin ve henüz başka bir işletmeye bağlı olmayan işletme
            hesapları listelenir.
          </p>
        </div>
        {linkError ? <Notice>{linkError}</Notice> : null}
        <div className="account-actions">
          <SelectField
            value={accountId}
            onValueChange={setAccountId}
            aria-label="Bağlanacak hesap"
          >
            <option value="">Hesap seçin</option>
            {linkableAccounts.map((account) => (
              <option key={account.id} value={account.id}>
                {account.display_name} · {account.email}
              </option>
            ))}
          </SelectField>
          <button
            type="button"
            className="admin-button primary"
            disabled={!accountId || linkBusy}
            onClick={() => void linkAccount()}
          >
            {linkBusy ? "Bağlanıyor…" : "İşletmeye bağla"}
          </button>
        </div>
        {!availableAccounts.isLoading && !linkableAccounts.length ? (
          <p className="admin-hint">Bağlanabilir hesap bulunmuyor.</p>
        ) : null}
      </section>
      <div className="partner-detail-grid">
        <section className="admin-panel detail-list partner-event-list">
          <header>
            <CalendarDays />
            <div>
              <span>ORGANİZASYONLAR</span>
              <h2>İşletmenin kayıtları</h2>
            </div>
          </header>
          {events.map((event) => (
            <article className="partner-event-row" key={event.id}>
              <Link href={`/admin/${event.id}`}>
                <div>
                  <strong>{event.title}</strong>
                  <small>
                    {event.wedding_date
                      ? new Date(event.wedding_date).toLocaleDateString("tr-TR")
                      : "Tarih yok"}{" "}
                    · {event.lifecycle_status || "yayında"}
                  </small>
                </div>
                <span>
                  {(event.photo_count || 0) + (event.video_count || 0)} medya
                </span>
              </Link>
              <div className="partner-event-photographers">
                <Camera size={15} />
                <div>
                  <b>Atanmış fotoğrafçı</b>
                  {event.photographers.length ? (
                    event.photographers.map((photographer) => (
                      <span key={photographer.id}>
                        {photographer.display_name}
                        <small>
                          {photographer.email}
                          {photographer.disabled ? " · Erişimi kapalı" : ""}
                        </small>
                      </span>
                    ))
                  ) : (
                    <em>Bu organizasyona fotoğrafçı atanmamış.</em>
                  )}
                </div>
              </div>
            </article>
          ))}
          {!events.length ? <p>Organizasyon bulunmuyor.</p> : null}
        </section>
        <section className="admin-panel detail-list">
          <header>
            <Users />
            <div>
              <span>HESAPLAR</span>
              <h2>Yetkili ve müşteriler</h2>
            </div>
          </header>
          {accounts.map((account) => (
            <div className="detail-static-row" key={account.id}>
              <div>
                <strong>{account.display_name}</strong>
                <small>{account.email}</small>
              </div>
              <span>
                {account.disabled
                  ? "Kapalı"
                  : account.role === "owner"
                    ? "Müşteri"
                    : account.staff_role === "photographer"
                      ? "Fotoğrafçı"
                      : "Yetkili"}
              </span>
            </div>
          ))}
        </section>
      </div>
      <section className="admin-panel detail-list partner-activity">
        <header>
          <div>
            <span>SON HAREKETLER</span>
            <h2>İşlem zaman çizelgesi</h2>
          </div>
        </header>
        {activity.map((item, index) => (
          <div className="detail-static-row" key={`${item.at}-${index}`}>
            <div>
              <strong>{item.action}</strong>
              <small>{item.actor_role || "Sistem"}</small>
            </div>
            <time>{new Date(item.at).toLocaleString("tr-TR")}</time>
          </div>
        ))}
        {!activity.length ? <p>İşlem kaydı bulunmuyor.</p> : null}
      </section>
    </AdminShell>
  );
}

function TemporaryPartnerPanel({ partner }: { partner: Partner }) {
  const queryClient = useQueryClient();
  const [url, setUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);
  const pending = partner.temporary?.pending;
  const published = partner.storefront?.status === "published";

  async function submit(action: "issue" | "approve" | "reject") {
    if (busy) return;
    if (action === "reject" && !window.confirm("Talep reddedilecek ve henüz etkinleştirilmemiş hesap kaldırılacak. Devam edilsin mi?")) return;
    setBusy(true);
    setError("");
    setCopied(false);
    try {
      const result = await api<{ code?: string }>(`/admin/partners/${partner.id}/claim`, {
        method: "POST",
        body: JSON.stringify(action === "issue" ? { action } : { action, account_id: pending?.account_id }),
      });
      setUrl(result.code ? `${window.location.origin}/auth/register?type=business#claim=${result.code}` : "");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["partner-detail", partner.id] }),
        queryClient.invalidateQueries({ queryKey: ["partners"] }),
        queryClient.invalidateQueries({ queryKey: ["managed-accounts"] }),
        queryClient.invalidateQueries({ queryKey: ["public-businesses"] }),
        queryClient.invalidateQueries({ queryKey: ["public-business", partner.storefront?.slug] }),
      ]);
    } catch (cause) {
      setError((cause as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <AdminShell>
    <Link href="/admin/partners" className="admin-back-link"><ArrowLeft size={15} /> İşletmelere dön</Link>
    <div className="admin-heading">
      <div>
        <p className="admin-kicker">GEÇİCİ İŞLETME</p>
        <h1>{partner.name}</h1>
        <p className="admin-subtitle">{partner.phone} · {partner.address}</p>
      </div>
      <div className="account-actions">
        {published && <Link className="admin-button" href={`/isletmeler/${partner.storefront?.slug}`}>Mağazayı görüntüle</Link>}
        {!pending && <Link className="admin-button" href={`/admin/partners/new?temporary=${partner.id}`}>Geçici işletmeyi düzenle</Link>}
      </div>
    </div>
    <section className="admin-panel partner-account-link">
      <p className="admin-kicker">{published ? "İşletmeleri Keşfet’te yayında" : "Mağaza taslakta"}</p>
      <h2>İşletmeyi bağla</h2>
      {error && <Notice>{error}</Notice>}
      {pending ? <>
        <p>{pending.display_name} · {pending.email}</p>
        <p>İşletme yetkilisini doğruladıktan sonra hesabı bağlayın. Mevcut mağaza ve yayın durumu korunur.</p>
        <div className="account-actions">
          <button className="admin-button primary" disabled={busy} onClick={() => submit("approve")}>Onayla ve işletmeye bağla</button>
          <button className="admin-button" disabled={busy} onClick={() => submit("reject")}>Talebi reddet</button>
        </div>
      </> : <>
        <p>Tek kullanımlık bağlantıyı doğruladığınız yetkiliyle paylaşın. Bağlantı 7 gün geçerlidir. Yeni bağlantı oluşturmak veya kaydı düzenlemek önceki bağlantıyı iptal eder.</p>
        <div className="account-actions">
          <button className="admin-button primary" disabled={busy} onClick={() => submit("issue")}>Kayıt bağlantısı oluştur</button>
          <button className="admin-button" disabled={busy} onClick={() => queryClient.invalidateQueries({ queryKey: ["partner-detail", partner.id] })}>Talepleri yenile</button>
        </div>
        {url && <>
          <Field label="Yetkili kayıt bağlantısı" value={url} readOnly onFocus={(event) => event.target.select()} />
          <button className="admin-button" onClick={async () => {
            try { await navigator.clipboard.writeText(url); setCopied(true); }
            catch { setError("Bağlantıyı seçip kopyalayın."); }
          }}>{copied ? "Kopyalandı" : "Bağlantıyı kopyala"}</button>
        </>}
      </>}
    </section>
  </AdminShell>;
}
