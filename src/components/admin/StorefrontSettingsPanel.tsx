"use client";

import Image from "next/image";
import Link from "next/link";
import { ExternalLink, Save, Store, UploadCloud } from "lucide-react";
import { useEffect, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/lib/api";
import { BUSINESS_TYPE_LABELS } from "@/lib/business-directory";
import type { BusinessStorefront, BusinessType, PartnerSettings } from "@/lib/models";
import { Notice } from "./Fields";
import { StorefrontCatalogPanel } from "./StorefrontCatalogPanel";
import { StorefrontImageEditor, storefrontImagePresets } from "./StorefrontImageEditor";
import { StorefrontLivePreview } from "./StorefrontLivePreview";
import { WorkingHoursEditor } from "./WorkingHoursEditor";

type StorefrontResponse = {
  storefront: BusinessStorefront;
  business_types: BusinessType[];
  preview_url: string;
  partner: { id: string; name: string; logo_url: string; phone: string; address: string };
  profile: PartnerSettings["profile"];
};

export function StorefrontSettingsPanel() {
  const qc = useQueryClient();
  const [form, setForm] = useState<BusinessStorefront | null>(null);
  const [busy, setBusy] = useState(false);
  const [profile, setProfile] = useState<PartnerSettings["profile"] | null>(null);
  const storefront = useQuery({
    queryKey: ["partner-storefront"],
    queryFn: () => api<StorefrontResponse>("/admin/storefront"),
  });
  const settings = useQuery({
    queryKey: ["partner-settings"],
    queryFn: () => api<PartnerSettings>("/admin/partner-settings"),
  });
  useEffect(() => {
    if (storefront.data) setForm(storefront.data.storefront);
  }, [storefront.data]);
  useEffect(() => {
    if (settings.data) setProfile(settings.data.profile);
  }, [settings.data]);

  async function save(status: BusinessStorefront["status"]) {
    if (!form) return;
    setBusy(true);
    try {
      const editable = {
        slug: form.slug,
        short_description: form.short_description,
        about: form.about,
        cover_images: form.cover_images,
        service_cities: form.service_cities,
        featured_services: form.featured_services,
        whatsapp_phone: form.whatsapp_phone,
        public_address: form.public_address,
        map_url: form.map_url,
        latitude: form.latitude,
        longitude: form.longitude,
        show_phone: form.show_phone,
        show_address: form.show_address,
      };
      const updated = await api<StorefrontResponse>("/admin/storefront", {
        method: "PATCH",
        body: JSON.stringify({ ...editable, status }),
      });
      if (profile && settings.data) {
        await api<PartnerSettings>("/admin/partner-settings", {
          method: "PATCH",
          body: JSON.stringify({
            profile,
            brand: settings.data.brand,
            locations: settings.data.locations,
            organization_defaults: settings.data.organization_defaults,
            notifications: settings.data.notifications,
            privacy: settings.data.privacy,
            operations: settings.data.operations,
          }),
        });
      }
      setForm(updated.storefront);
      await Promise.all([
        qc.invalidateQueries({ queryKey: ["partner-storefront"] }),
        qc.invalidateQueries({ queryKey: ["public-businesses"] }),
        qc.invalidateQueries({ queryKey: ["partner-settings"] }),
      ]);
      toast.success(
        status === "published"
          ? "Dijital mağaza yayınlandı."
          : status === "suspended"
            ? "Dijital mağaza yayından kaldırıldı."
            : "Mağaza taslağı kaydedildi.",
      );
    } catch (cause) {
      toast.error(
        cause instanceof Error ? cause.message : "Mağaza kaydedilemedi.",
      );
    } finally {
      setBusy(false);
    }
  }

  if (storefront.error) return <Notice>{storefront.error.message}</Notice>;
  if (!form || !storefront.data || !profile)
    return <div className="admin-empty">Dijital mağaza yükleniyor…</div>;

  const categories = storefront.data?.business_types || [];
  const published = form.status === "published";
  return (
    <section
      id="storefront-settings"
      className="admin-panel partner-settings-section storefront-settings"
    >
      <header>
        <Store size={21} />
        <div>
          <h3>Dijital mağaza</h3>
          <p>
            İşletmenizin genel profilde görünen açıklamasını, hizmet bölgelerini
            ve iletişim tercihlerini yönetin.
          </p>
        </div>
        <span className={`storefront-status ${form.status}`}>
          {published
            ? "Yayında"
            : form.status === "suspended"
              ? "Askıda"
              : "Taslak"}
        </span>
      </header>

      <div
        className="storefront-category-list"
        aria-label="İşletme kategorileri"
      >
        {categories.map((category) => (
          <span key={category}>{BUSINESS_TYPE_LABELS[category]}</span>
        ))}
      </div>

      <StorefrontLivePreview storefront={form} partner={storefront.data.partner} profile={profile} businessTypes={categories} />

      <section className="storefront-studio-section" id="storefront-brand">
        <div className="storefront-studio-heading"><div><span>01</span><h4>Logo ve marka görünümü</h4><p>Logo işletme detayında kare alana yerleşir.</p></div></div>
        <StorefrontImageEditor preset={storefrontImagePresets.logo} partnerId={storefront.data.partner.id} value={storefront.data.partner.logo_url} buttonLabel={storefront.data.partner.logo_url ? "Yeni logo seç ve kırp" : "Logo seç ve kırp"} onUploaded={async (logo_url) => { await api("/admin/storefront-logo", { method: "PATCH", body: JSON.stringify({ logo_url }) }); await storefront.refetch(); }} />
      </section>

      <div className="partner-settings-grid">
        <label className="form-field">
          <span>Vitrinde görünen işletme adı</span>
          <input value={profile.public_name} maxLength={160} placeholder={storefront.data.partner.name} onChange={(event) => setProfile({ ...profile, public_name: event.target.value })} />
        </label>
        <label className="form-field">
          <span>Mağaza adresi</span>
          <div className="storefront-slug-field">
            <small>shineqr.com/isletmeler/</small>
            <input
              value={form.slug}
              maxLength={100}
              pattern="[a-z0-9]+(?:-[a-z0-9]+)*"
              onChange={(event) =>
                setForm({ ...form, slug: event.target.value.toLowerCase() })
              }
            />
          </div>
        </label>
        <label className="form-field">
          <span>WhatsApp telefonu</span>
          <input
            value={form.whatsapp_phone}
            inputMode="numeric"
            placeholder="05xxxxxxxxx"
            onChange={(event) =>
              setForm({
                ...form,
                whatsapp_phone: event.target.value
                  .replace(/\D/g, "")
                  .slice(0, 11),
              })
            }
          />
        </label>
        <label className="form-field partner-settings-wide" id="storefront-location">
          <span>Mağazada gösterilecek açık adres</span>
          <input value={form.public_address} maxLength={500} placeholder={storefront.data.partner.address || "İşletme adresini yazın"} onChange={(event) => setForm({ ...form, public_address: event.target.value })} />
          <small>Bu adres yalnızca “Adresi mağazada göster” seçeneği açıksa yayınlanır.</small>
        </label>
        <label className="form-field partner-settings-wide">
          <span>Harita / yol tarifi bağlantısı</span>
          <input type="url" value={form.map_url} maxLength={1000} placeholder="https://maps.google.com/…" onChange={(event) => setForm({ ...form, map_url: event.target.value })} />
        </label>
        <div className="partner-settings-wide">
          <WorkingHoursEditor value={profile.working_hours} onChange={(working_hours) => setProfile({ ...profile, working_hours })} />
        </div>
        <label className="form-field partner-settings-wide">
          <span>Kısa mağaza açıklaması</span>
          <textarea
            value={form.short_description}
            maxLength={240}
            placeholder="Müşterilerinizin sizi neden tercih etmesi gerektiğini kısaca anlatın."
            onChange={(event) =>
              setForm({ ...form, short_description: event.target.value })
            }
          />
          <small>
            {form.short_description.length}/240 · Yayınlamak için en az 20
            karakter
          </small>
        </label>
        <label className="form-field partner-settings-wide">
          <span>İşletme hakkında</span>
          <textarea
            value={form.about}
            maxLength={4000}
            rows={6}
            onChange={(event) =>
              setForm({ ...form, about: event.target.value })
            }
          />
        </label>
        <label className="form-field partner-settings-wide">
          <span>Hizmet verilen şehirler</span>
          <input
            value={form.service_cities.join(", ")}
            placeholder="Elazığ, Malatya"
            onChange={(event) =>
              setForm({
                ...form,
                service_cities: event.target.value
                  .split(",")
                  .map((item) => item.trim())
                  .filter(Boolean)
                  .slice(0, 20),
              })
            }
          />
          <small>Yayınlamak için en az bir şehir ekleyin.</small>
        </label>
        <label className="form-field partner-settings-wide">
          <span>Öne çıkan hizmetler</span>
          <input
            value={form.featured_services.join(", ")}
            placeholder="Düğün çekimi, albüm, drone"
            onChange={(event) =>
              setForm({
                ...form,
                featured_services: event.target.value
                  .split(",")
                  .map((item) => item.trim())
                  .filter(Boolean)
                  .slice(0, 12),
              })
            }
          />
        </label>
        <label className="form-field" id="storefront-contact">
          <span>Instagram profili</span>
          <input type="url" value={profile.instagram_url} placeholder="https://instagram.com/…" onChange={(event) => setProfile({ ...profile, instagram_url: event.target.value })} />
        </label>
        <label className="form-field">
          <span>TikTok profili</span>
          <input type="url" value={profile.tiktok_url} placeholder="https://tiktok.com/@…" onChange={(event) => setProfile({ ...profile, tiktok_url: event.target.value })} />
        </label>
        <label className="form-field">
          <span>Facebook profili</span>
          <input type="url" value={profile.facebook_url} placeholder="https://facebook.com/…" onChange={(event) => setProfile({ ...profile, facebook_url: event.target.value })} />
        </label>
        <label className="partner-setting-toggle">
          <span>
            <strong>Telefonu mağazada göster</strong>
            <small>
              İşletmenin kayıtlı telefonu genel profilde yayınlanır.
            </small>
          </span>
          <input
            type="checkbox"
            checked={form.show_phone}
            onChange={(event) =>
              setForm({ ...form, show_phone: event.target.checked })
            }
          />
        </label>
        <label className="partner-setting-toggle">
          <span>
            <strong>Adresi mağazada göster</strong>
            <small>İşletmenin kayıtlı adresi genel profilde yayınlanır.</small>
          </span>
          <input
            type="checkbox"
            checked={form.show_address}
            onChange={(event) =>
              setForm({ ...form, show_address: event.target.checked })
            }
          />
        </label>
      </div>

      <section className="storefront-studio-section" id="storefront-gallery">
        <div className="storefront-studio-heading"><div><span>02</span><h4>Kapak ve fotoğraf galerisi</h4><p>İlk görsel büyük kapak, diğerleri galeri küçük resimleri olarak kullanılır.</p></div><small>{form.cover_images.length} / 12 görsel</small></div>
        <div className="storefront-gallery-editor">
          {form.cover_images.map((url, index) => <article key={`${url}-${index}`}><div><Image src={url} alt="" fill unoptimized sizes="240px" /></div><span>{index === 0 ? "Ana kapak" : `Galeri ${index}`}</span><button type="button" onClick={() => setForm({ ...form, cover_images: form.cover_images.filter((_, itemIndex) => itemIndex !== index) })}>Kaldır</button></article>)}
        </div>
        {form.cover_images.length < 12 ? <StorefrontImageEditor preset={storefrontImagePresets.gallery} partnerId={storefront.data.partner.id} onUploaded={(url) => setForm({ ...form, cover_images: [...form.cover_images, url] })} buttonLabel="Galeri görseli ekle" /> : null}
        <div className="storefront-media-note"><UploadCloud size={18} /><p>Görseli yüklemeden önce yakınlaştırabilir ve yatay/dikey konumunu ayarlayabilirsiniz. Çıktı vitrin kartı oranında hazırlanır.</p></div>
      </section>

      <StorefrontCatalogPanel />

      <div className="storefront-actions">
        <button
          type="button"
          className="admin-button"
          disabled={busy}
          onClick={() => save("draft")}
        >
          <Save size={16} /> Taslak kaydet
        </button>
        {published ? (
          <button
            type="button"
            className="admin-button danger"
            disabled={busy}
            onClick={() => save("suspended")}
          >
            Yayından kaldır
          </button>
        ) : (
          <button
            type="button"
            className="admin-button primary"
            disabled={busy}
            onClick={() => save("published")}
          >
            Mağazayı yayınla
          </button>
        )}
        {published && storefront.data ? (
          <Link
            className="admin-button"
            href={storefront.data.preview_url}
            target="_blank"
          >
            Mağazayı görüntüle <ExternalLink size={15} />
          </Link>
        ) : null}
      </div>
    </section>
  );
}
