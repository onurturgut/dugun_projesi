"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Grid2X2,
  Heart,
  ImageIcon,
  Layers3,
  Mail,
  Menu,
  Package,
  Play,
  QrCode,
  Search,
  ShieldCheck,
  ShoppingCart,
  Smartphone,
  UploadCloud,
  UserRound,
} from "lucide-react";
import styles from "./products-catalog.module.css";

type CatalogItem = {
  name: string;
  image: string;
  style: string;
  description: string;
  tags?: string[];
};

const themes: CatalogItem[] = [
  { name: "Ivory Editorial", image: "/wedding-designs/01_Ivory_Editorial.png", style: "Editorial", description: "Zamansız, sade ve editoryal bir düğün deneyimi." },
  { name: "Velvet Flow", image: "/wedding-designs/02_Velvet_Flow.png", style: "Romantik", description: "Bordo tonları ve zarif detaylarla güçlü bir görünüm." },
  { name: "Botanical", image: "/wedding-designs/03_Botanical.png", style: "Doğal", description: "Doğal dokular ve botanik ayrıntılarla yumuşak bir tema." },
  { name: "Modern Arch", image: "/wedding-designs/04_Modern_Arch.png", style: "Modern", description: "Mimari çizgilerle modern ve dengeli bir tasarım." },
  { name: "Aurora", image: "/wedding-designs/05_Aurora.png", style: "Minimal", description: "Derin tonlar ve ince ışıklarla modern bir atmosfer." },
  { name: "Champagne", image: "/wedding-designs/06_Champagne.png", style: "Klasik", description: "Şampanya tonlarında sıcak ve zamansız bir görünüm." },
  { name: "Retro Romance", image: "/wedding-designs/07_Retro_Romance.png", style: "Romantik", description: "Nostaljik detaylarla romantik bir düğün anlatısı." },
  { name: "Mediterranean", image: "/wedding-designs/08_Mediterranean.png", style: "Doğal", description: "Akdeniz ferahlığını taşıyan aydınlık bir deneyim." },
  { name: "Cinematic", image: "/wedding-designs/09_Cinematic.png", style: "Modern", description: "Sinematik kontrastlarla güçlü bir görsel hikâye." },
  { name: "Timeless", image: "/wedding-designs/10_Timeless.png", style: "Klasik", description: "Yıllar sonra da zarif kalacak klasik bir seçim." },
];

const invitationThemes: CatalogItem[] = [
  { name: "Botanical Davetiye", image: "/digital-invitation/botanical/gallery-1.jpg", style: "Romantik", description: "Pudra tonları, çiçek çerçeveleri ve zarif editoryal düzen.", tags: ["Galeri", "Program", "Menü", "RSVP"] },
  { name: "Bluebell — Zamansız Zarafet", image: "/digital-invitation/bluebell/bluebell-watercolor.png", style: "Botanik", description: "Mavi çan çiçekleri, fildişi kâğıt ve klasik davetiye estetiği.", tags: ["Sinematik Açılış", "İki Etkinlik", "Galeri", "Müzik"] },
];

const loadingScreens: CatalogItem[] = [
  { name: "Wedding Envelope", image: "/intro/wedding-envelope-loading-9x16-poster.jpg", style: "Romantik", description: "Zarif zarf açılışıyla başlayan sinematik yükleme ekranı." },
  { name: "Wedding Album", image: "/intro/wedding-album-loading-9x16-poster.jpg", style: "Klasik", description: "Albüm estetiğini dijital açılış deneyimine taşıyan tasarım." },
  { name: "Blush Floral", image: "/intro/blush-floral-envelope-loading-9x16-poster.jpg", style: "Botanik", description: "Pudra çiçekleri ve yumuşak geçişlerle romantik açılış." },
  { name: "Floral Envelope", image: "/intro/phone-floral-envelope-loading-9x16-poster.jpg", style: "Botanik", description: "Mobil ekrana özel çiçekli zarf animasyonu." },
  { name: "Pink Velvet", image: "/intro/pink-velvet-curtain-loading-9x16-poster.jpg", style: "Modern", description: "Kadife perde dokusuyla güçlü ve teatral bir giriş." },
  { name: "Autumn I", image: "/intro/autumn-phone-variant-1-loading-9x16-poster.jpg", style: "Doğal", description: "Sonbahar tonlarında sıcak ve yalın açılış tasarımı." },
  { name: "Autumn II", image: "/intro/autumn-phone-variant-2-loading-9x16-poster.jpg", style: "Doğal", description: "Mevsim renkleriyle hazırlanmış ikinci sonbahar yorumu." },
  { name: "Autumn III", image: "/intro/autumn-phone-variant-3-loading-9x16-poster.jpg", style: "Doğal", description: "Derin sonbahar tonlarıyla sinematik mobil açılış." },
];

const qrDesigns: CatalogItem[] = [
  { name: "Minimal", image: "/shineqr_qrkodlar/ShineQR_5_QR_Tasarimi/shineqr_mnimal.jpg", style: "Minimal", description: "Sade tipografi ve temiz yüzeylerle modern QR kartı." },
  { name: "Velvet Flow", image: "/qr-flat/02_Velvet_Flow_On_Yuz.webp", style: "Romantik", description: "Kadife hissi veren derin tonlarda QR koleksiyonu." },
  { name: "Botanical", image: "/qr-flat/03_Botanical_On_Yuz.webp", style: "Botanik", description: "Doğal çiçek detaylarıyla zarif QR kartı." },
  { name: "Aurora", image: "/qr-flat/04_Aurora_On_Yuz.webp", style: "Modern", description: "Gece tonları ve ince ışık detaylarıyla modern tasarım." },
  { name: "Share The Love", image: "/qr-flat/05_Share_The_Love_On_Yuz.webp", style: "Romantik", description: "Anı paylaşımını öne çıkaran sıcak QR kartı." },
];

const physicalProducts: CatalogItem[] = [
  { name: "Dikey Mini Kart", image: "/design-center/presentations/velvet-flow/portrait-mini/velvet-flow-cream-portrait-mini-presentation.png", style: "7,5 × 10 cm", description: "Çift taraflı, masa üstü kullanıma uygun dikey QR kartı.", tags: ["300 DPI", "Çift Taraf", "3 mm Taşma"] },
  { name: "Yatay Mini Kart", image: "/design-center/mockups/velvet-flow/landscape-mini/velvet-flow-cream-landscape-mini-front.png", style: "10 × 7,5 cm", description: "Çift taraflı, yatay masa kartı formatında fiziksel QR ürünü.", tags: ["300 DPI", "Çift Taraf", "3 mm Taşma"] },
  { name: "Karşılama Tabelası", image: "/design-center/presentations/velvet-flow/welcome-sign-500x700/velvet-flow-cream-welcome-sign-presentation.png", style: "50 × 70 cm", description: "Etkinlik girişinde anı paylaşımını başlatan karşılama tabelası.", tags: ["300 DPI", "Tek Yüz", "3 mm Taşma"] },
];

const packages: CatalogItem[] = [
  { name: "Başlangıç", image: "/marketing/qr-card-options.webp", style: "Plan 01", description: "30 mini QR, 30 GB depolama ve etkinlik günü yükleme kapsamı.", tags: ["1 Etkinlik", "12 Ay Dijital Saklama", "Sınırsız Revizyon"] },
  { name: "Davet", image: "/marketing/printed-memories.webp", style: "Plan 02", description: "50 mini QR, 1 karşılama tabelası ve 7 günlük yükleme penceresi.", tags: ["1 Etkinlik", "50 GB Depolama", "12 Ay Dijital Saklama"] },
  { name: "Premium Hikâye", image: "/marketing/shineqr-wedding-hero-composition.png", style: "Plan 03", description: "70 mini QR, dijital davetiye ve iki etkinlik için geniş kapsam.", tags: ["2 Etkinlik", "100 GB Depolama", "Dijital Davetiye"] },
];

const catalogs = {
  "tum-urunler": { label: "Tüm Ürünler", title: "ShineQR Ürünleri", description: "Dijital deneyimden basılı QR ürünlerine kadar tüm ShineQR koleksiyonunu keşfedin.", items: [...themes.slice(0, 4), ...invitationThemes, ...loadingScreens.slice(0, 4), ...qrDesigns, ...physicalProducts, ...packages] },
  "wedding-ekranlari": { label: "Wedding Ekranları", title: "Wedding Ekranı Tasarımları", description: "Etkinliğinize özel, modern ve şık temalar. Misafirleriniz anılarını yüklesin, tek bir albümde birleşsin.", items: themes },
  "dijital-davetiyeler": { label: "Dijital Davetiyeler", title: "Dijital Davetiye Tasarımları", description: "Etkinlik bilgileri, galeri ve RSVP akışını zarif bir mobil deneyimde birleştirin.", items: invitationThemes },
  "loading-ekranlari": { label: "Loading Ekranları", title: "Loading Ekranı Tasarımları", description: "Misafirlerinizi karşılayan sinematik ve mobil öncelikli açılış ekranları.", items: loadingScreens },
  "qr-kod-tasarimlari": { label: "QR Kod Tasarımları", title: "QR Kod Tasarımları", description: "Etkinliğinizin görsel diliyle uyumlu, baskıya hazır QR kart koleksiyonları.", items: qrDesigns },
  "fiziksel-davetiyeler": { label: "Fiziksel Ürünler", title: "Fiziksel QR Ürünleri", description: "Masa kartları ve karşılama tabelalarıyla dijital deneyimi etkinlik alanına taşıyın.", items: physicalProducts },
  paketler: { label: "Paketler", title: "ShineQR Paketleri", description: "Etkinliğinizin kapsamına göre QR, depolama ve davetiye haklarını karşılaştırın.", items: packages },
} as const;

export type ProductCategory = keyof typeof catalogs;

const categories = [
  [Grid2X2, "Tümü", "/urunlerimiz/tum-urunler", "tum-urunler"],
  [ImageIcon, "Wedding Ekranları", "/urunlerimiz", "wedding-ekranlari"],
  [Smartphone, "Dijital Davetiyeler", "/urunlerimiz/dijital-davetiyeler", "dijital-davetiyeler"],
  [Layers3, "Loading Ekranları", "/urunlerimiz/loading-ekranlari", "loading-ekranlari"],
  [QrCode, "QR Kod Tasarımları", "/urunlerimiz/qr-kod-tasarimlari", "qr-kod-tasarimlari"],
  [Mail, "Fiziksel Davetiyeler", "/urunlerimiz/fiziksel-davetiyeler", "fiziksel-davetiyeler"],
  [Package, "Paketler", "/urunlerimiz/paketler", "paketler"],
] as const;

export function ProductsCatalog({ category = "wedding-ekranlari" }: { category?: ProductCategory }) {
  const catalog = catalogs[category];
  const styleOptions = useMemo(() => [...new Set(catalog.items.map((item) => item.style))], [catalog.items]);
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const filteredThemes = useMemo(
    () => selectedStyles.length ? catalog.items.filter((item) => selectedStyles.includes(item.style)) : catalog.items,
    [catalog.items, selectedStyles],
  );

  function toggleStyle(style: string) {
    setSelectedStyles((current) => current.includes(style) ? current.filter((item) => item !== style) : [...current, style]);
  }

  function toggleFavorite(name: string) {
    setFavorites((current) => current.includes(name) ? current.filter((item) => item !== name) : [...current, name]);
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/" aria-label="ShineQR ana sayfa">
          <Image src="/brand/shineqr-lockup.png" alt="ShineQR" width={186} height={64} priority />
        </Link>
        <nav className={styles.nav} aria-label="Ana menü">
          <Link href="/">Anasayfa</Link>
          <Link className={styles.activeNav} href="/urunlerimiz">Ürünlerimiz <ChevronDown size={15} /></Link>
          <Link href="/nasil-calisir">Nasıl Çalışır?</Link>
          <Link href="/isletmeler">Referanslar</Link>
          <Link href="/iletisim">İletişim</Link>
        </nav>
        <div className={styles.headerActions} aria-label="Hızlı işlemler">
          <Link href="/urunlerimiz" aria-label="Ara"><Search /></Link>
          <Link href="/auth" aria-label="Hesabım"><UserRound /></Link>
          <Link className={styles.cart} href="/paketler" aria-label="Paketler"><ShoppingCart /><span>0</span></Link>
          <button className={styles.menuButton} type="button" onClick={() => setMobileMenuOpen((open) => !open)} aria-expanded={mobileMenuOpen} aria-label="Menüyü aç"><Menu /></button>
        </div>
        {mobileMenuOpen && <nav className={styles.mobileNav} aria-label="Mobil menü">
          <Link href="/">Anasayfa</Link><Link href="/urunlerimiz">Ürünlerimiz</Link><Link href="/nasil-calisir">Nasıl Çalışır?</Link><Link href="/iletisim">İletişim</Link>
        </nav>}
      </header>

      <main>
        <div className={styles.breadcrumb}><Link href="/">Anasayfa</Link><span>/</span><strong>Ürünlerimiz</strong></div>
        <section className={styles.hero}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>Dijital anı deneyimi</p>
            <h1>Wedding<br />Ekranları</h1>
            <p>Düğün ve özel organizasyonlarınızda misafirlerinizin fotoğraf ve videolarını kolayca yükleyebileceği, size özel dijital anı ekranları.</p>
            <div className={styles.benefits}>
              <span><UploadCloud />Fotoğraf &amp;<br />Video Yükleme</span>
              <span><ImageIcon />Özel Galeri<br />ve Albüm</span>
              <span><ShieldCheck />Güvenli ve<br />Kontrollü Erişim</span>
              <span><Layers3 />3 Ay<br />Saklama Süresi</span>
            </div>
            <div className={styles.heroActions}>
              <a className={styles.primaryButton} href="#tasarimlar">Tüm Tasarımları Keşfet <ArrowRight /></a>
              <Link className={styles.secondaryButton} href="/nasil-calisir"><Play />Nasıl Çalışır?</Link>
            </div>
          </div>
          <div className={styles.heroVisual}>
            <Image src="/marketing/shineqr-products-hero.png" alt="ShineQR QR kod, fotoğraf yükleme, loading ekranı ve dijital davetiye ürünleri" fill priority sizes="(max-width: 850px) 100vw, 58vw" />
          </div>
        </section>

        <nav className={styles.categoryStrip} aria-label="Ürün kategorileri">
          {categories.map(([Icon, label, href, slug]) => <Link key={label} className={slug === category ? styles.activeCategory : ""} href={href}><Icon /><span>{label}</span></Link>)}
        </nav>

        <section className={styles.catalog} id="tasarimlar">
          <aside className={styles.filters}>
            <div className={styles.filterTitle}><h2>Kategoriler</h2><ChevronDown /></div>
            {categories.slice(1).map(([, label, href, slug]) => <Link className={styles.filterLink} data-active={slug === category || undefined} href={href} key={slug}>{label} <span>({catalogs[slug].items.length})</span></Link>)}
            <div className={styles.filterGroup}>
              <div className={styles.filterTitle}><h2>Tema Rengi</h2><ChevronDown /></div>
              <div className={styles.swatches} aria-label="Tema renkleri"><i /><i /><i /><i /><i /><i /></div>
            </div>
            <div className={styles.filterGroup}>
              <div className={styles.filterTitle}><h2>Tasarım Stili</h2><ChevronDown /></div>
              {styleOptions.map((style) => <label key={style}><input checked={selectedStyles.includes(style)} onChange={() => toggleStyle(style)} type="checkbox" /> {style}</label>)}
            </div>
          </aside>

          <div className={styles.results}>
            <div className={styles.resultsHeader}>
              <div><h2>{catalog.title}</h2><p>{catalog.description}</p></div>
              <select aria-label="Sıralama"><option>Önerilen Sıralama</option><option>İsme göre A-Z</option></select>
            </div>
            <div className={styles.grid}>
              {filteredThemes.map((theme, index) => <article className={styles.card} key={theme.name}>
                <div className={styles.cardImage}>
                  <Image src={theme.image} alt={`${theme.name} Wedding ekranı`} fill sizes="(max-width: 700px) 82vw, (max-width: 1100px) 40vw, 22vw" />
                  <button type="button" onClick={() => toggleFavorite(theme.name)} data-active={favorites.includes(theme.name) || undefined} aria-label={`${theme.name} favorilere ekle`}><Heart fill={favorites.includes(theme.name) ? "currentColor" : "none"} /></button>
                  <Link href="/auth">Anılarınızı Yükleyin <ArrowRight /></Link>
                </div>
                <div className={styles.cardBody}>
                  <div className={styles.cardTitle}><h3>{theme.name}</h3>{index === 0 && <span>Popüler</span>}</div>
                  <p>{theme.description}</p>
                  <div className={styles.tags}>{(theme.tags || ["Foto/Video Yükleme", "Galeri", "Kişiselleştirilebilir"]).map((tag) => <span key={tag}>{tag}</span>)}</div>
                  <Link className={styles.customize} href="/auth">Tasarımı Özelleştir <ArrowRight /></Link>
                </div>
              </article>)}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
