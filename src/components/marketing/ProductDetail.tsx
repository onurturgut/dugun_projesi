"use client";

import Image from "next/image";
import Link from "next/link";
import { useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, Check, ChevronRight, Heart, ImageIcon, Mail, Package, Play, QrCode, Share2, SlidersHorizontal, Smartphone, Sparkles } from "lucide-react";
import type { CatalogItem, ProductCategory } from "@/lib/product-collections";
import styles from "./product-detail.module.css";

const categoryLabels: Record<ProductCategory, string> = {
  "tum-urunler": "Tüm Ürünler", "wedding-ekranlari": "Wedding Ekranları", "dijital-davetiyeler": "Dijital Davetiyeler",
  "loading-ekranlari": "Loading Ekranları", "qr-kod-tasarimlari": "QR Kod Tasarımları", "fiziksel-davetiyeler": "Fiziksel Ürünler", paketler: "Paketler",
};

const features = [
  [Smartphone, "Mobil Uyumlu", "Tüm ekranlarda dengeli görünüm"], [Sparkles, "Akıcı Deneyim", "Zarif ve etkileyici geçişler"],
  [SlidersHorizontal, "Kişiselleştirilebilir", "İsim, tarih, metin, renk ve font"], [ImageIcon, "Galeri Desteği", "Fotoğraf ve video paylaşımı"],
] as const;

const standardSections = [
  [Mail, "Dijital Davetiye", "Etkinlik bilgilerinizi, programınızı ve davet metninizi aynı tasarım diliyle sunun.", "/urunlerimiz/dijital-davetiyeler"],
  [QrCode, "QR Kod Tasarımı", "Misafirleri doğrudan özel deneyiminize yönlendiren, baskıya uygun QR yüzeyleri.", "/urunlerimiz/qr-kod-tasarimlari"],
  [Package, "Paket Seçenekleri", "Depolama, fiziksel ürün ve dijital davetiye haklarını ihtiyacınıza göre seçin.", "/urunlerimiz/paketler"],
] as const;

export function ProductDetail({ category, item }: { category: ProductCategory; item: CatalogItem }) {
  const [favorite, setFavorite] = useState(false);
  const [selectedImage, setSelectedImage] = useState(item.image);
  const accent = item.accent;
  const categoryHref = category === "wedding-ekranlari" ? "/urunlerimiz" : `/urunlerimiz/${category}`;

  return <div className={styles.page}>
    <header className={styles.header}>
      <Link href="/" aria-label="ShineQR ana sayfa"><Image src="/brand/shineqr-lockup.png" alt="ShineQR" width={186} height={64} priority /></Link>
      <nav aria-label="Ana menü"><Link href="/urunlerimiz">Ürünler</Link><Link href="/nasil-calisir">Nasıl Çalışır?</Link><Link href="/isletmeler">İşletmeleri Keşfet</Link><Link href="/paketler">Paketler</Link><Link href="/isletmeler-icin">İşletmeler İçin</Link></nav>
      <Link className={styles.account} href="/auth">Hesabım</Link>
    </header>
    <main>
      <nav className={styles.breadcrumb} aria-label="Sayfa yolu"><Link href="/urunlerimiz">Ürünler</Link><ChevronRight /><Link href={categoryHref}>{categoryLabels[category]}</Link><ChevronRight /><strong>{item.name}</strong></nav>
      <section className={styles.productHero}>
        <div className={styles.gallery}>
          <div className={styles.thumbRail} aria-label="Ürün görünümleri">{item.gallery.slice(0, 5).map((image, index) => <button data-active={image === selectedImage || undefined} key={image} type="button" onClick={() => setSelectedImage(image)} aria-label={`${item.name} görünüm ${index + 1}`}><Image src={image} alt="" fill sizes="72px" /></button>)}</div>
          <div className={styles.stage} style={{ "--product-accent": accent } as CSSProperties}><Image src={selectedImage} alt={`${item.name} ürün önizlemesi`} fill priority sizes="(max-width: 900px) 100vw, 48vw" /><span className={styles.stageBadge}>{item.style}</span></div>
        </div>
        <div className={styles.summary}>
          <div className={styles.summaryTop}><span>Premium tasarım</span><div><button type="button" onClick={() => setFavorite((value) => !value)} aria-pressed={favorite} aria-label="Favorilere ekle"><Heart fill={favorite ? "currentColor" : "none"} /></button><button type="button" aria-label="Paylaş"><Share2 /></button></div></div>
          <h1>{item.name}</h1><p className={styles.lead}>{item.description}</p>
          <p className={styles.description}>ShineQR deneyimiyle uyumlu, etkinliğinizin görsel dilini davetiyeden anı galerisine kadar tutarlı biçimde taşıyan esnek bir tasarım.</p>
          <div className={styles.featureGrid}>{features.map(([Icon, title, text]) => <div key={title}><Icon /><strong>{title}</strong><span>{text}</span></div>)}</div>
          <div className={styles.actions}><Link href="/auth">Tasarımı Özelleştir <ArrowRight /></Link><Link href="/tasarim-onizleme"><Play /> Canlı Önizleme</Link></div>
        </div>
      </section>
      <section className={styles.detailPanel}>
        <div className={styles.about}><p className={styles.kicker}>TASARIM HAKKINDA</p><h2>Tek bir tasarım dili, eksiksiz bir ShineQR deneyimi.</h2><p>{item.description} Tasarım; düğün, nişan ve özel davetler için mobil öncelikli, okunabilir ve kişiselleştirilebilir bir yapı sunar.</p><ul><li><Check />Düğün, nişan ve özel davetlere uygun</li><li><Check />Hızlı kurulum ve kolay özelleştirme</li><li><Check />ShineQR ekosistemiyle uyumlu</li></ul></div>
        <div className={styles.standardGrid}>{standardSections.map(([Icon, title, text, href]) => <article key={title}><Icon /><h3>{title}</h3><p>{text}</p><Link href={href}>Seçenekleri incele <ArrowRight /></Link></article>)}</div>
      </section>
      <section className={styles.process}><div><p className={styles.kicker}>NASIL ÇALIŞIR?</p><h2>Üç adımda size özel.</h2></div><ol><li><span>01</span><strong>Tasarımı seçin</strong><p>Etkinliğinizin stiline uyan koleksiyonu belirleyin.</p></li><li><span>02</span><strong>Detayları kişiselleştirin</strong><p>Metin, renk, tarih ve görsel alanlarını düzenleyin.</p></li><li><span>03</span><strong>Pakete ekleyin</strong><p>QR ve davetiye haklarınızla deneyimi tamamlayın.</p></li></ol></section>
      <Link className={styles.back} href={categoryHref}><ArrowLeft /> Koleksiyona dön</Link>
    </main>
  </div>;
}
