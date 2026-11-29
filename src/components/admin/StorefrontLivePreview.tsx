"use client";

import Image from "next/image";
import { BadgeCheck, Building2, Camera, ChevronRight, Clock3, MapPin, MessageCircle, Navigation, Phone } from "lucide-react";
import { AiFillTikTok } from "react-icons/ai";
import { FaFacebook } from "react-icons/fa";
import { RiInstagramFill } from "react-icons/ri";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { BUSINESS_TYPE_LABELS } from "@/lib/business-directory";
import type { BusinessCatalogItem, BusinessStorefront, BusinessType, PartnerSettings } from "@/lib/models";
import businessStyles from "../business/business.module.css";

const fallbackImage = "/marketing/shineqr-wedding-hero-composition.png";

export function StorefrontLivePreview({ storefront, partner, profile, businessTypes }: {
  storefront: BusinessStorefront;
  partner: { name: string; logo_url: string; phone: string; address: string };
  profile: PartnerSettings["profile"];
  businessTypes: BusinessType[];
}) {
  const catalog = useQuery({ queryKey: ["storefront-catalog"], queryFn: () => api<BusinessCatalogItem[]>("/admin/storefront-catalog") });
  const activeItems = (catalog.data || []).filter((item) => item.active).slice(0, 4);
  const gallery = [...storefront.cover_images, ...activeItems.map((item) => item.image_url)]
    .filter((image, index, source) => image && source.indexOf(image) === index)
    .slice(0, 6);
  const hero = gallery[0] || fallbackImage;
  const name = profile.public_name || partner.name;
  const businessType = businessTypes.map((type) => BUSINESS_TYPE_LABELS[type]).join(" · ");
  const address = storefront.show_address ? storefront.public_address || partner.address : "";
  const socialLinks = [
    { href: profile.instagram_url, label: "Instagram", icon: RiInstagramFill },
    { href: profile.tiktok_url, label: "TikTok", icon: AiFillTikTok },
    { href: profile.facebook_url, label: "Facebook", icon: FaFacebook },
  ].filter((item) => item.href);

  return (
    <aside className="storefront-live-preview" aria-label="Canlı mağaza önizlemesi">
      <header><div><strong>Canlı önizleme</strong><span>Gerçek işletme detay sayfasıyla aynı görünüm.</span></div><i>{storefront.status === "published" ? "Yayında" : "Taslak"}</i></header>
      <div className="storefront-preview-browser">
        <div className="storefront-preview-bar"><span /><span /><span /><small>shineqr.com/isletmeler/{storefront.slug || "magaza"}</small></div>
        <div className="storefront-preview-viewport">
          <div className={`${businessStyles.storefrontSite} storefront-preview-canvas`}>
            <article className={businessStyles.storefrontDetail}>
              <section className={businessStyles.profileHero}>
                <div className={businessStyles.profileCopy}>
                  <div className={businessStyles.profileIdentity}>
                    <span className={businessStyles.profileLogo}>{partner.logo_url ? <Image src={partner.logo_url} alt="" width={72} height={72} unoptimized /> : <Building2 />}</span>
                    <div><div className={businessStyles.titleLine}><h1>{name}</h1></div><span className={businessStyles.verified}><BadgeCheck size={17} /> ShineQR Doğrulanmış İş Ortağı</span><p className={businessStyles.metaLine}><Camera size={16} /> {businessType || "İşletme"}<i /><MapPin size={16} /> {storefront.service_cities.join(", ") || "Hizmet bölgesi"}</p></div>
                  </div>
                  <div className={businessStyles.aboutCopy}><h2>Hakkımızda</h2><p>{storefront.about || storefront.short_description || "İşletme mağaza içeriğini henüz tamamlamadı."}</p></div>
                  <div className={businessStyles.quickActions}>
                    {storefront.whatsapp_phone ? <a href="#preview" onClick={(event) => event.preventDefault()} className={businessStyles.whatsapp}><MessageCircle size={18} /> WhatsApp</a> : null}
                    {storefront.show_phone ? <a href="#preview" onClick={(event) => event.preventDefault()}><Phone size={18} /> Ara</a> : null}
                    {address ? <a href="#preview" onClick={(event) => event.preventDefault()}><MapPin size={18} /> Yol Tarifi</a> : null}
                  </div>
                </div>
                <div className={businessStyles.heroGallery}>
                  <div className={businessStyles.heroMain}><Image src={hero} alt="" fill unoptimized sizes="620px" /></div>
                  <div className={businessStyles.heroThumbs}>{(gallery.length ? gallery : [fallbackImage]).slice(0, 4).map((image) => <div key={image}><Image src={image} alt="" fill unoptimized sizes="160px" /></div>)}</div>
                </div>
              </section>

              <div className={businessStyles.storefrontColumns}>
                <div className={businessStyles.storefrontMain}>
                  <section className={businessStyles.productsSection}>
                    <h2>Ürünler &amp; Hizmetler</h2>
                    <div className={businessStyles.productFilters}><button type="button" className={businessStyles.activeProductFilter}>Tümü</button>{[...new Set(activeItems.map((item) => item.category))].map((category) => <button type="button" key={category}>{category}</button>)}</div>
                    {activeItems.length ? <div className={businessStyles.productGrid}>{activeItems.map((item) => <article className={businessStyles.productCard} key={item.id}><div className={businessStyles.productImage}><Image src={item.image_url || fallbackImage} alt="" fill unoptimized sizes="320px" /></div><div className={businessStyles.productCopy}><h3>{item.name}</h3><p>{item.description}</p><button type="button">Detayları Gör <ChevronRight size={16} /></button></div></article>)}</div> : <div className={businessStyles.state}>Yayınlanmış ürün veya hizmet ekleyin.</div>}
                  </section>

                  {gallery.length ? <section className={businessStyles.photoGallery}><div><h2>Fotoğraf Galerisi</h2><button type="button">Tüm Galeriyi Gör <ChevronRight size={16} /></button></div><div>{gallery.map((image) => <div key={image}><Image src={image} alt="" fill unoptimized sizes="180px" /></div>)}</div></section> : null}

                  <section className={businessStyles.leadSection}>
                    <div><p className={businessStyles.eyebrow}>TEKLİF FORMU</p><h2>İşletmeyle iletişime geçin.</h2><p>Talebiniz doğrudan bu işletmenin ShineQR CRM alanına iletilir.</p></div>
                    <div className={businessStyles.leadForm}><label><span>Adınız ve soyadınız</span><input disabled /></label><label><span>Telefon</span><input disabled /></label><label><span>Mesajınız</span><textarea disabled /></label><button type="button" className={businessStyles.primaryAction} disabled>Talebi işletmeye gönder</button></div>
                  </section>
                </div>

                <aside className={businessStyles.contactSidebar}>
                  <div className={businessStyles.sidebarBusiness}><span className={businessStyles.sidebarLogo}>{partner.logo_url ? <Image src={partner.logo_url} alt="" width={55} height={55} unoptimized /> : <Building2 />}</span><div><h2>{name}</h2><p><BadgeCheck size={16} /> ShineQR<br />Doğrulanmış İş Ortağı</p></div></div>
                  <div className={businessStyles.sidebarBlock}><h3>Bize Ulaşın</h3><p>{storefront.short_description || "Kısa mağaza açıklamanız burada görünecek."}</p>{storefront.whatsapp_phone ? <a href="#preview" onClick={(event) => event.preventDefault()} className={businessStyles.sidebarWhatsapp}><MessageCircle size={18} /> WhatsApp ile İletişim</a> : null}{storefront.show_phone ? <a href="#preview" onClick={(event) => event.preventDefault()}><Phone size={18} /> Ara</a> : null}</div>
                  {profile.working_hours ? <div className={businessStyles.sidebarBlock}><h3><Clock3 size={20} /> Çalışma Saatleri</h3><p>{profile.working_hours}</p></div> : null}
                  {socialLinks.length ? <div className={businessStyles.sidebarBlock}><h3>Bizi Takip Edin</h3><div className={businessStyles.socialLinks}>{socialLinks.map(({ href, label, icon: Icon }) => <a href="#preview" onClick={(event) => event.preventDefault()} key={href}><Icon size={20} /> {label}<ChevronRight size={17} /></a>)}</div></div> : null}
                  {address ? <div className={businessStyles.sidebarBlock}><h3><MapPin size={20} /> Konum</h3><p>{address}</p><a href="#preview" onClick={(event) => event.preventDefault()} className={businessStyles.directions}><Navigation size={17} /> Yol Tarifi Al</a></div> : null}
                </aside>
              </div>
            </article>
          </div>
        </div>
      </div>
    </aside>
  );
}
