"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRight,
  ChevronDown,
  Grid2X2,
  ImageIcon,
  Layers3,
  Mail,
  Menu,
  Package,
  Play,
  QrCode,
  ShieldCheck,
  Smartphone,
  UploadCloud,
  UserRound,
} from "lucide-react";
import {
  catalogs,
  productSlug,
  type ProductCategory,
} from "@/lib/product-collections";
import styles from "./products-catalog.module.css";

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
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const filteredThemes = useMemo(
    () => selectedStyles.length ? catalog.items.filter((item) => selectedStyles.includes(item.style)) : catalog.items,
    [catalog.items, selectedStyles],
  );

  function toggleStyle(style: string) {
    setSelectedStyles((current) => current.includes(style) ? current.filter((item) => item !== style) : [...current, style]);
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/" aria-label="ShineQR ana sayfa">
          <Image src="/brand/shineqr-lockup.png" alt="ShineQR" width={186} height={64} priority />
        </Link>
        <nav className={styles.nav} aria-label="Ana menü">
          <Link className={styles.activeNav} href="/urunlerimiz">Ürünler <ChevronDown size={15} /></Link>
          <Link href="/nasil-calisir">Nasıl Çalışır?</Link>
          <Link href="/isletmeler">İşletmeleri Keşfet</Link>
          <Link href="/paketler">Paketler</Link>
          <Link href="/isletmeler-icin">İşletmeler İçin</Link>
        </nav>
        <div className={styles.headerActions} aria-label="Hızlı işlemler">
          <Link href="/auth" aria-label="Giriş yap"><UserRound /></Link>
          <button className={styles.menuButton} type="button" onClick={() => setMobileMenuOpen((open) => !open)} aria-expanded={mobileMenuOpen} aria-label="Menüyü aç"><Menu /></button>
        </div>
        {mobileMenuOpen && <nav className={styles.mobileNav} aria-label="Mobil menü">
          <Link href="/urunlerimiz">Ürünler</Link><Link href="/nasil-calisir">Nasıl Çalışır?</Link><Link href="/isletmeler">İşletmeleri Keşfet</Link><Link href="/paketler">Paketler</Link><Link href="/isletmeler-icin">İşletmeler İçin</Link>
        </nav>}
      </header>

      <main>
        <div className={styles.breadcrumb}><Link href="/">Anasayfa</Link><span>/</span><strong>Ürünlerimiz</strong></div>
        <section className={styles.hero}>
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>Dijital anı deneyimi</p>
            <h1>{catalog.label}</h1>
            <p>{catalog.description}</p>
            <div className={styles.benefits}>
              <span><UploadCloud />Fotoğraf &amp;<br />Video Yükleme</span>
              <span><ImageIcon />Özel Galeri<br />ve Albüm</span>
              <span><ShieldCheck />Güvenli ve<br />Kontrollü Erişim</span>
              <span><Layers3 />Tek Koleksiyon<br />Tutarlı Tasarım</span>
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
              {filteredThemes.map((theme) => <article className={styles.card} data-category={category} key={theme.name}>
                <div className={styles.cardImage}>
                  <Image src={theme.image} alt={`${theme.name} ${catalog.label} önizlemesi`} fill sizes="(max-width: 700px) 82vw, (max-width: 1100px) 40vw, 22vw" />
                  <Link href={`/urunlerimiz/${category}/${productSlug(theme.name)}`}>Detayları İncele <ArrowRight /></Link>
                </div>
                <div className={styles.cardBody}>
                  <div className={styles.cardTitle}><h3>{theme.name}</h3></div>
                  <p>{theme.description}</p>
                  <div className={styles.tags}>{(theme.tags || ["Foto/Video Yükleme", "Galeri", "Kişiselleştirilebilir"]).map((tag) => <span key={tag}>{tag}</span>)}</div>
                  <Link className={styles.customize} href={`/urunlerimiz/${category}/${productSlug(theme.name)}`}>{category === "paketler" ? "Paketi İncele" : "Tasarımı İncele"} <ArrowRight /></Link>
                </div>
              </article>)}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
