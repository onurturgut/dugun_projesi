"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BadgeCheck, Building2, CalendarDays, Camera, Layers3, Leaf, Search, Sparkles } from "lucide-react";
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
  { type: "invitation", title: "Davetiye", Icon: Sparkles },
  { type: "bridal", title: "Gelinlik", Icon: Sparkles },
  { type: "music_entertainment", title: "Müzik & Eğlence", Icon: CalendarDays },
  { type: "beauty", title: "Kuaför & Güzellik", Icon: Sparkles },
  { type: "transportation", title: "Ulaşım", Icon: Building2 },
  { type: "other", title: "Diğer Hizmetler", Icon: Layers3 },
];
const benefits = [
  { Icon: BadgeCheck, title: "Doğrulanmış İşletmeler", copy: "Güvenilir ve onaylı hizmet sağlayıcılar" },
  { Icon: Layers3, title: "Zengin Hizmet Çeşidi", copy: "Düğünden davetiyeye, her detay tek yerde" },
  { Icon: Leaf, title: "Kolay Keşif", copy: "İhtiyacınıza uygun işletmeleri hızlıca bulun" },
  { Icon: Search, title: "Hızlı Arama", copy: "Şehir, kategori ve hizmete göre uygun işletmeyi bulun" },
];

export function BusinessDirectory() {
  const [search, setSearch] = useState("");
  const [type, setType] = useState<BusinessType | "all">("all");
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
      <div className={styles.discoveryHeroCopy}><p className={styles.discoveryKicker}>SHINEQR İŞLETMELER</p><h1>Düğün ve Organizasyon<br />İşletmelerini Keşfedin</h1><p>Türkiye genelindeki yayınlanmış işletmeleri keşfedin; hizmet şehrine, kategoriye veya sundukları hizmetlere göre arayın.</p>
        <form className={styles.discoverySearch} onSubmit={submitSearch}><Search aria-hidden="true" /><label className="sr-only" htmlFor="business-search">İşletme, hizmet veya kategori ara</label><input id="business-search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="İşletme, hizmet veya kategori ara..." /><button type="submit">Ara <ArrowRight /></button></form>
      </div>
    </section>
    <section className={styles.discoveryBenefits} aria-label="Keşif avantajları">{benefits.map(({ Icon, title, copy }) => <div key={title}><Icon /><span><strong>{title}</strong><small>{copy}</small></span></div>)}</section>
    <section className={styles.discoveryCategories}><header><p>KATEGORİLERE GÖRE KEŞFET</p><h2>Hayalinizdeki Güne Uygun Hizmetleri Bulun</h2></header><div>{categories.map(({ type: categoryType, title, Icon }) => <button key={categoryType} type="button" aria-pressed={type === categoryType} onClick={() => selectCategory(categoryType)}><span className={styles.categoryIcon}><Icon aria-hidden="true" /></span><strong>{title}</strong></button>)}</div></section>
    <section className={styles.discoveryDirectory} aria-labelledby="business-heading"><header><p>YAYINLANAN İŞLETMELER</p><h2 id="business-heading">Dijital Mağazalar</h2><span>Hizmetlerini ve iletişim bilgilerini yayınlamış ShineQR işletmelerini inceleyin.</span></header>
      {businesses.isLoading && !visible.length ? <div className={styles.state}>İşletmeler yükleniyor…</div> : businesses.error && !visible.length ? <div className={styles.state} role="alert">İşletmeler şu anda yüklenemedi. Lütfen daha sonra yeniden deneyin.</div> : visible.length ? <div className={styles.discoveryGrid}>
        {visible.map((business) => (
          <article className={styles.discoveryCard} key={business.id}>
            <div className={styles.discoveryMedia}>
              <Image
                src={imageFor(business)}
                alt=""
                fill
                sizes="(max-width: 760px) calc(100vw - 40px), (max-width: 900px) 47vw, (max-width: 1540px) 18vw, 275px"
              />
            </div>
            <div className={styles.discoveryCardBody}>
              <p className={styles.discoveryMeta}>
                {[
                  ...business.business_types.map((item) => BUSINESS_TYPE_LABELS[item]),
                  business.service_cities.join(", ") || "Hizmet bölgesi belirtilmedi",
                ].join(" · ")}
              </p>
              <h3>{business.name}</h3>
              <Link className={styles.discoveryLink} href={`/isletmeler/${business.slug}`}>
                Dijital mağazayı incele
                <span className={styles.discoveryArrow} aria-hidden="true">
                  <ArrowRight />
                </span>
              </Link>
            </div>
          </article>
        ))}
      </div> : <div className={styles.state}>Bu arama ve kategoriyle eşleşen yayınlanmış bir işletme bulunamadı. <button type="button" onClick={() => { setSearch(""); setType("all"); }}>Tüm işletmeleri göster</button></div>}
    </section>
  </>;
}
