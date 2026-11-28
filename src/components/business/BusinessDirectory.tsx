"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Building2, CalendarDays, Camera, Heart, Layers3, Leaf, MapPin, Search, Sparkles, Star } from "lucide-react";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api";
import { BUSINESS_TYPE_LABELS, type PublicBusiness } from "@/lib/business-directory";
import type { BusinessType } from "@/lib/models";
import styles from "./business.module.css";
import { demoBusiness } from "@/lib/demo-business";

const fallbackImage = "/marketing/celebration.webp";
const imageFor = (business: PublicBusiness) => business.cover_images.find((image) => image.startsWith("/")) || fallbackImage;
const categories: { type: BusinessType; title: string; Icon: typeof Building2 }[] = [
  { type: "venue", title: "Düğün Salonu", Icon: Building2 },
  { type: "planner", title: "Organizasyon", Icon: CalendarDays },
  { type: "photography", title: "Fotoğraf & Video", Icon: Camera },
  { type: "print_vendor", title: "Baskı & Albüm", Icon: Layers3 },
  { type: "florist", title: "Çiçek & Dekorasyon", Icon: Sparkles },
  { type: "invitation", title: "Davetiye", Icon: Heart },
];
const benefits = [
  { Icon: BadgeCheck, title: "Doğrulanmış İşletmeler", copy: "Güvenilir ve onaylı hizmet sağlayıcılar" },
  { Icon: Layers3, title: "Zengin Hizmet Çeşidi", copy: "Düğünden davetiyeye, her detay tek yerde" },
  { Icon: Leaf, title: "Kolay Keşif", copy: "İhtiyacınıza uygun işletmeleri hızlıca bulun" },
  { Icon: Heart, title: "Favorilerine Ekle", copy: "Beğendiğiniz işletmeleri kaydedin, sonra inceleyin" },
];

export function BusinessDirectory() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState<BusinessType | "all">("all");
  const [favorites, setFavorites] = useState<string[]>([]);
  const businesses = useQuery({ queryKey: ["public-businesses"], queryFn: () => api<PublicBusiness[]>("/businesses"), initialData: [demoBusiness] });
  const visible = useMemo(() => {
    const term = search.trim().toLocaleLowerCase("tr-TR");
    const source = [demoBusiness, ...(businesses.data || []).filter((item) => item.id !== demoBusiness.id)];
    return source.filter((business) => {
      const haystack = [business.name, business.short_description, ...business.service_cities, ...business.featured_services].join(" ").toLocaleLowerCase("tr-TR");
      return (type === "all" || business.business_types.includes(type)) && (!term || haystack.includes(term));
    });
  }, [businesses.data, search, type]);
  const selectCategory = (category: BusinessType) => { setType(category); document.getElementById("business-heading")?.scrollIntoView({ behavior: "smooth" }); };
  const submitSearch = (event: React.FormEvent) => { event.preventDefault(); document.getElementById("business-heading")?.scrollIntoView({ behavior: "smooth" }); };

  return <>
    <section className={styles.discoveryHero}>
      <Image src="/marketing/celebration.webp" alt="Mum ışığında hazırlanmış zarif düğün masası" fill priority sizes="100vw" />
      <div className={styles.discoveryHeroCopy}><p className={styles.discoveryKicker}>SHINEQR İŞLETMELER</p><h1>Düğün ve Organizasyon<br />İşletmelerini Keşfedin</h1><p>Düğün, nişan ve tüm özel günleriniz için Elazığ’daki en seçkin işletmeleri keşfedin, hizmetlerini inceleyin ve dijital mağazalarına ulaşın.</p>
        <form className={styles.discoverySearch} onSubmit={submitSearch}><Search aria-hidden="true" /><label className="sr-only" htmlFor="business-search">İşletme, hizmet veya kategori ara</label><input id="business-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="İşletme, hizmet veya kategori ara..." /><button type="submit">Ara <ArrowRight /></button></form>
      </div>
    </section>
    <section className={styles.discoveryBenefits} aria-label="Keşif avantajları">{benefits.map(({ Icon, title, copy }) => <div key={title}><Icon /><span><strong>{title}</strong><small>{copy}</small></span></div>)}</section>
    <section className={styles.discoveryCategories}><header><p>KATEGORİLERE GÖRE KEŞFET</p><h2>Hayalinizdeki Güne Uygun Hizmetleri Bulun</h2></header><div>{categories.map(({ type: categoryType, title, Icon }) => <button key={categoryType} type="button" aria-pressed={type === categoryType} onClick={() => selectCategory(categoryType)}><span className={styles.categoryIcon}><Icon aria-hidden="true" /></span><strong>{title}</strong></button>)}</div></section>
    <section className={styles.discoveryDirectory} aria-labelledby="business-heading"><header><p>ÖNE ÇIKAN İŞLETMELER</p><h2 id="business-heading">Seçkin İşletmeler</h2><span>Elazığ’daki öne çıkan düğün ve organizasyon işletmelerini keşfedin.</span></header>
      {businesses.isLoading && !visible.length ? <div className={styles.state}>İşletmeler yükleniyor…</div> : businesses.error && !visible.length ? <div className={styles.state} role="alert">İşletmeler şu anda yüklenemedi. Lütfen daha sonra yeniden deneyin.</div> : visible.length ? <div className={styles.discoveryGrid}>{visible.map((business) => <article className={styles.discoveryCard} key={business.id}><div className={styles.discoveryMedia}><Image src={imageFor(business)} alt={`${business.name} hizmet alanı`} fill sizes="(max-width: 760px) 100vw, (max-width: 1100px) 50vw, 33vw" /><button type="button" aria-pressed={favorites.includes(business.id)} aria-label={favorites.includes(business.id) ? `${business.name} favorilerden çıkar` : `${business.name} favorilere ekle`} onClick={() => setFavorites((items) => items.includes(business.id) ? items.filter((id) => id !== business.id) : [...items, business.id])}><Heart className={favorites.includes(business.id) ? styles.favorite : ""} /></button></div>
        <div className={styles.discoveryCardBody}><div className={styles.discoveryTitle}><div><h3>{business.name}</h3><small>{business.business_types.map((item) => BUSINESS_TYPE_LABELS[item]).join(" · ")}</small></div><span><Star /> 4,9 <small>(128)</small></span></div><p className={styles.discoveryLocation}><MapPin />{business.service_cities.length ? business.service_cities.join(", ") : "Hizmet bölgesi belirtilmedi"}</p><p>{business.short_description || "İşletmenin özenle hazırladığı hizmetleri ve dijital mağazasını keşfedin."}</p><Link href={`/isletmeler/${business.slug}`}>Dijital mağazayı incele <ArrowRight /></Link></div></article>)}</div> : <div className={styles.state}>Bu arama ve kategoriyle eşleşen yayınlanmış bir işletme bulunamadı. <button type="button" onClick={() => { setSearch(""); setType("all"); }}>Tüm işletmeleri göster</button></div>}
    </section>
  </>;
}
