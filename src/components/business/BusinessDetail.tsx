"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Building2, Camera, ChevronLeft, ChevronRight, Clock3, Expand, Home, MapPin, MessageCircle, Navigation, Phone, X } from "lucide-react";
import { SiGoogleforms } from "react-icons/si";
import { useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { BUSINESS_TYPE_LABELS, type PublicBusiness } from "@/lib/business-directory";
import type { PublicCatalogItem } from "@/lib/business-catalog";
import { DEMO_BUSINESS_SLUG, demoBusiness, demoCatalog } from "@/lib/demo-business";
import styles from "./business.module.css";
import { LeadForm } from "./LeadForm";

const fallbackImage = "/marketing/shineqr-wedding-hero-composition.png";
const money = (cents: number) => new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(cents / 100);

export function BusinessDetail({ slug }: { slug: string }) {
  const isDemo = slug === DEMO_BUSINESS_SLUG;
  const [category, setCategory] = useState("Tümü");
  const [selectedProduct, setSelectedProduct] = useState<PublicCatalogItem | null>(null);
  const [galleryIndex, setGalleryIndex] = useState<number | null>(null);
  const [showLeadForm, setShowLeadForm] = useState(false);
  const business = useQuery({ queryKey: ["public-business", slug], queryFn: () => isDemo ? Promise.resolve(demoBusiness) : api<PublicBusiness>(`/businesses/${encodeURIComponent(slug)}`) });
  const catalog = useQuery({ queryKey: ["public-business-catalog", slug], queryFn: () => isDemo ? Promise.resolve(demoCatalog) : api<PublicCatalogItem[]>(`/businesses/${encodeURIComponent(slug)}/catalog`) });
  const categories = useMemo(() => ["Tümü", ...Array.from(new Set((catalog.data || []).map((entry) => entry.category)))], [catalog.data]);
  const visibleCatalog = (catalog.data || []).filter((entry) => category === "Tümü" || entry.category === category);
  const gallery = useMemo(() => {
    const images = (business.data?.cover_images || []).filter((image) => image.startsWith("/"));
    return [...images, ...(catalog.data || []).map((entry) => entry.image_url)]
      .filter((image, index, source) => image.startsWith("/") && source.indexOf(image) === index)
      .slice(0, 6);
  }, [business.data?.cover_images, catalog.data]);

  useEffect(() => {
    if (!selectedProduct && galleryIndex === null) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setSelectedProduct(null);
        setGalleryIndex(null);
      }
      if (galleryIndex !== null && gallery.length && event.key === "ArrowLeft") setGalleryIndex((galleryIndex - 1 + gallery.length) % gallery.length);
      if (galleryIndex !== null && gallery.length && event.key === "ArrowRight") setGalleryIndex((galleryIndex + 1) % gallery.length);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [gallery.length, galleryIndex, selectedProduct]);

  useEffect(() => {
    if (!showLeadForm) return;
    const form = document.getElementById("teklif-formu");
    form?.scrollIntoView({ behavior: "smooth", block: "start" });
    form?.focus({ preventScroll: true });
  }, [showLeadForm]);

  const openLeadForm = () => {
    setSelectedProduct(null);
    setShowLeadForm(true);
  };

  if (business.isLoading) return <div className={styles.state}>Mağaza yükleniyor…</div>;
  if (!business.data) return <div className={styles.state} role="alert">Bu işletme mağazası bulunamadı veya yayında değil.</div>;

  const item = business.data;
  const hero = gallery[0] || fallbackImage;
  const businessType = item.business_types.map((type) => BUSINESS_TYPE_LABELS[type]).join(" · ");
  const whatsappHref = item.whatsapp_phone ? `https://wa.me/90${item.whatsapp_phone.slice(1)}` : null;
  const directionsHref = item.map_url || (item.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(item.address)}` : null);
  const socialLinks = [
    { key: "instagram", label: "Instagram", href: item.social_links.instagram, icon: "/business-ui/instagram.svg" },
    { key: "tiktok", label: "TikTok", href: item.social_links.tiktok, icon: "/business-ui/tiktok.svg" },
    { key: "facebook", label: "Facebook", href: item.social_links.facebook, icon: "/business-ui/facebook.svg" },
    { key: "website", label: "Web Sitesi", href: item.social_links.website, icon: "/business-ui/website.svg" },
  ].filter((social) => Boolean(social.href));

  return (
    <article className={styles.storefrontDetail}>
      <div className={styles.breadcrumbRow}>
        <nav aria-label="Sayfa yolu"><Link href="/"><Home size={15} /><span className="sr-only">Ana sayfa</span></Link><ChevronRight size={14} /><Link href="/isletmeler">İşletmeler</Link><ChevronRight size={14} /><span>{businessType}</span><ChevronRight size={14} /><strong>{item.name}</strong></nav>
        <button className={styles.topContact} type="button" onClick={openLeadForm}><MessageCircle size={18} /> İletişime Geç</button>
      </div>

      <section className={styles.profileHero}>
        <div className={styles.profileCopy}>
          <div className={styles.profileIdentity}>
            <span className={styles.profileLogo}>{item.logo_url.startsWith("/") ? <Image src={item.logo_url} alt="" width={72} height={72} /> : <Building2 />}</span>
            <div><div className={styles.titleLine}><h1>{item.name}</h1>{isDemo ? <span className={styles.demoBadge}>Demo vitrin</span> : null}</div>{item.unverified ? <span className={styles.demoBadge}>İşletme tarafından henüz doğrulanmadı</span> : <span className={styles.verified}><BadgeCheck size={17} /> ShineQR Doğrulanmış İş Ortağı</span>}<p className={styles.metaLine}><Camera size={16} /> {businessType}<i /><MapPin size={16} /> {item.service_cities.join(", ")}</p></div>
          </div>
          <div className={styles.aboutCopy}><h2>Hakkımızda</h2><p>{item.about || item.short_description || "İşletme mağaza içeriğini henüz tamamlamadı."}</p></div>
          <div className={styles.quickActions}>
            {whatsappHref ? <a href={whatsappHref} target="_blank" rel="noopener noreferrer" className={styles.whatsapp}><Image src="/business-ui/whatsapp.svg" alt="" width={20} height={20} /> WhatsApp</a> : null}
            {item.phone ? <a href={`tel:${item.phone}`}><Image src="/business-ui/phone.svg" alt="" width={20} height={20} /> Ara</a> : null}
            {directionsHref ? <a href={directionsHref} target="_blank" rel="noopener noreferrer"><Image src="/business-ui/directions.svg" alt="" width={20} height={20} /> Yol Tarifi</a> : null}
            {!item.unverified && <button type="button" className={styles.requestAction} onClick={openLeadForm} aria-expanded={showLeadForm} aria-controls="teklif-formu"><SiGoogleforms size={19} /> Talep</button>}
          </div>
        </div>
        <div className={styles.heroGallery}>
          <div className={styles.heroMain}><Image src={hero} alt={`${item.name} vitrin görseli`} fill priority sizes="(max-width: 850px) 100vw, 52vw" /></div>
          <div className={styles.heroThumbs}>{(gallery.length ? gallery : [fallbackImage]).slice(0, 4).map((image) => <div key={image}><Image src={image} alt="" fill sizes="130px" /></div>)}</div>
        </div>
      </section>

      {!item.unverified && showLeadForm ? <div id="teklif-formu" className={styles.leadFormReveal} tabIndex={-1}><LeadForm slug={slug} catalog={catalog.data || []} /></div> : null}

      <div className={styles.storefrontColumns}>
        <div className={styles.storefrontMain}>
          <section className={styles.productsSection} aria-labelledby="products-heading">
            <h2 id="products-heading">Ürünler &amp; Hizmetler</h2>
            <div className={styles.productFilters} aria-label="Hizmet kategorileri">{categories.map((name) => <button type="button" key={name} className={category === name ? styles.activeProductFilter : ""} onClick={() => setCategory(name)}>{name}</button>)}</div>
            {visibleCatalog.length ? <div className={styles.productGrid}>{visibleCatalog.map((entry) => <article className={styles.productCard} key={entry.id}><button type="button" className={styles.productImage} onClick={() => setSelectedProduct(entry)} aria-label={`${entry.name} detaylarını aç`}><Image src={entry.image_url.startsWith("/") ? entry.image_url : fallbackImage} alt="" fill sizes="(max-width: 700px) 100vw, 36vw" /><span><Expand size={17} /> İncele</span></button><div className={styles.productCopy}><h3>{entry.name}</h3><p>{entry.description}</p><button type="button" onClick={() => setSelectedProduct(entry)}>Detayları Gör<ArrowRight size={16} /></button></div></article>)}</div> : <div className={styles.state}>Bu kategoride yayınlanmış hizmet bulunmuyor.</div>}
          </section>

          {gallery.length ? <section className={styles.photoGallery}><div><h2>Fotoğraf Galerisi</h2><button type="button" onClick={() => setGalleryIndex(0)}>Tüm Galeriyi Gör <ArrowRight size={16} /></button></div><div id="galeri">{gallery.map((image, index) => <button type="button" key={image} onClick={() => setGalleryIndex(index)} aria-label={`${index + 1}. galeri görselini büyüt`}><Image src={image} alt="" fill sizes="(max-width: 700px) 50vw, 16vw" /><span><Expand size={18} /></span></button>)}</div></section> : null}
        </div>

        <aside className={styles.contactSidebar}>
          <div className={styles.sidebarBusiness}><span className={styles.sidebarLogo}>{item.logo_url.startsWith("/") ? <Image src={item.logo_url} alt="" width={55} height={55} /> : <Building2 />}</span><div><h2>{item.name}</h2>{item.unverified ? <p>İşletme tarafından henüz doğrulanmadı</p> : <p><BadgeCheck size={16} /> ShineQR<br />Doğrulanmış İş Ortağı</p>}</div></div>
          <div className={styles.sidebarBlock}><h3>Bize Ulaşın</h3><p>{item.short_description}</p>{whatsappHref ? <a className={styles.sidebarWhatsapp} href={whatsappHref} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} /><span>WhatsApp ile İletişim</span></a> : null}{item.phone ? <a href={`tel:${item.phone}`}><Phone size={18} /><span>Ara</span></a> : null}</div>
          {item.working_hours ? <div className={styles.sidebarBlock}><h3><Clock3 size={20} /> Çalışma Saatleri</h3>{isDemo ? <dl><div><dt>Pzt – Cuma</dt><dd>09:00 – 19:00</dd></div><div><dt>Cumartesi</dt><dd>09:00 – 18:00</dd></div><div><dt>Pazar</dt><dd>Kapalı</dd></div></dl> : <p>{item.working_hours}</p>}</div> : null}
          {socialLinks.length ? <div className={styles.sidebarBlock}><h3>Bizi Takip Edin</h3><div className={styles.socialLinks}>{socialLinks.map((social) => <a key={social.key} className={styles[social.key]} href={social.href || undefined} target="_blank" rel="noopener noreferrer" aria-label={`${item.name} ${social.label} sayfasını aç`}><Image src={social.icon} alt="" width={24} height={24} /><span>{social.label}</span><ChevronRight size={17} /></a>)}</div></div> : null}
          {item.address ? <div className={styles.sidebarBlock}><h3><MapPin size={20} /> Konum</h3><p>{item.address}</p>{directionsHref ? <a className={styles.directions} href={directionsHref} target="_blank" rel="noopener noreferrer"><Navigation size={17} /><span>Yol Tarifi Al</span></a> : null}</div> : null}
        </aside>
      </div>

      {selectedProduct ? <div className={styles.dialogBackdrop} role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedProduct(null); }}><section className={styles.productDialog} role="dialog" aria-modal="true" aria-labelledby="product-dialog-title"><button type="button" className={styles.dialogClose} onClick={() => setSelectedProduct(null)} aria-label="Detay penceresini kapat"><X /></button><div className={styles.dialogMedia}><Image src={selectedProduct.image_url.startsWith("/") ? selectedProduct.image_url : fallbackImage} alt="" fill sizes="(max-width: 760px) 100vw, 50vw" /></div><div className={styles.dialogCopy}><span>{selectedProduct.category}</span><h2 id="product-dialog-title">{selectedProduct.name}</h2><p>{selectedProduct.description}</p><dl><div><dt>Tür</dt><dd>{selectedProduct.kind === "product" ? "Ürün" : selectedProduct.kind === "package" ? "Paket" : "Hizmet"}</dd></div><div><dt>Fiyatlandırma</dt><dd>{selectedProduct.price_display === "quote_only" ? "Teklif ile belirlenir" : `${selectedProduct.price_display === "from" ? "Başlangıç " : ""}${money(selectedProduct.gross_price_cents || 0)}`}</dd></div></dl><button type="button" onClick={openLeadForm}>Bu hizmet için teklif alın <ArrowRight size={17} /></button></div></section></div> : null}

      {galleryIndex !== null && gallery[galleryIndex] ? <div className={styles.lightbox} role="dialog" aria-modal="true" aria-label="Fotoğraf galerisi"><button type="button" className={styles.lightboxClose} onClick={() => setGalleryIndex(null)} aria-label="Galeriyi kapat"><X /></button>{gallery.length > 1 ? <button type="button" className={styles.lightboxPrevious} onClick={() => setGalleryIndex((galleryIndex - 1 + gallery.length) % gallery.length)} aria-label="Önceki fotoğraf"><ChevronLeft /></button> : null}<div className={styles.lightboxImage}><Image src={gallery[galleryIndex]} alt={`${item.name} galeri görseli ${galleryIndex + 1}`} fill priority sizes="100vw" /></div>{gallery.length > 1 ? <button type="button" className={styles.lightboxNext} onClick={() => setGalleryIndex((galleryIndex + 1) % gallery.length)} aria-label="Sonraki fotoğraf"><ChevronRight /></button> : null}<p>{galleryIndex + 1} / {gallery.length}</p></div> : null}
    </article>
  );
}
