"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import { ChevronDown, SlidersHorizontal, ArrowDownWideNarrow } from "lucide-react";
import { publicCatalogs as catalogs, productSlug, type ProductCategory } from "@/lib/product-collections";
import styles from "./products-catalog.module.css";
import { ProductCard } from "./ProductCard";
import { UnifiedHeader } from "./UnifiedHeader";
import { useProductFavorites } from "./useProductFavorites";

const collections = ["qr-wedding-paketleri", "dijital-davetiyeler"] as const;
const introductions = {
  "qr-wedding-paketleri": "Misafirleriniz QR kodla fotoğraf ve videolarını ortak albüme yükler.",
  "dijital-davetiyeler": "Davetinizi kişiselleştirin ve tek bağlantıyla paylaşın.",
};

export function ProductsCatalog({
  category = "tum-urunler",
  preview,
}: {
  category?: ProductCategory;
  preview?: { total: number; results: ReactNode };
}) {
  const favorites = useProductFavorites({ enabled: !preview });
  const [style, setStyle] = useState("");
  const [alphabetical, setAlphabetical] = useState(false);
  const groups = collections.filter((key) => category === "tum-urunler" || key === category);
  const stylesInUse = [...new Set(groups.flatMap((key) => catalogs[key].items.map((item) => item.style)))];
  const navigation: ProductCategory[] = ["tum-urunler", ...collections];
  if (preview || process.env.NODE_ENV === "development" || catalogs["fiziksel-davetiyeler"].items.length)
    navigation.push("fiziksel-davetiyeler");

  return (
    <div className={styles.page} data-category={category}>
      <UnifiedHeader />
      <main className={styles.catalog} id="tasarimlar">
        <h1>{preview ? catalogs[category].title : "Ürünlerimiz"}</h1>
        <div className={styles.toolbar}>
          <nav className={styles.categories} aria-label="Ürün kategorileri">
            {navigation.map((key) => (
              <Link key={key} href={key === "tum-urunler" ? "/urunlerimiz" : `/urunlerimiz/${key}`}
                aria-current={key === category ? "page" : undefined}>
                {key === "tum-urunler" ? "Tümü" : key === "fiziksel-davetiyeler" ? (
                  <>Fiziksel<span className={styles.longLabel}>&nbsp;Davetiyeler</span></>
                ) : catalogs[key].label}
              </Link>
            ))}
          </nav>
          {groups.length > 0 && (
            <div className={styles.filters}>
              <label>
                <SlidersHorizontal size={16} aria-hidden="true" />
                <select aria-label="Tasarım stili" value={style} onChange={(event) => setStyle(event.target.value)}>
                  <option value="">Tüm stiller</option>
                  {stylesInUse.map((name) => <option key={name}>{name}</option>)}
                </select>
                <ChevronDown size={14} aria-hidden="true" />
              </label>
              <label>
                <ArrowDownWideNarrow size={16} aria-hidden="true" />
                <select aria-label="Sıralama" value={alphabetical ? "name" : "default"}
                  onChange={(event) => setAlphabetical(event.target.value === "name")}>
                  <option value="default">Katalog sırası</option>
                  <option value="name">İsme göre A-Z</option>
                </select>
                <ChevronDown size={14} aria-hidden="true" />
              </label>
            </div>
          )}
        </div>
        {preview ? preview.results : groups.length === 0 ? (
          <div className={styles.empty}>
            <h2>{catalogs[category].label}</h2>
            <p>Bu kategoride henüz yayınlanmış ürün yok.</p>
            <Link href="/urunlerimiz">Tüm ürünleri gör</Link>
          </div>
        ) : groups.map((key) => {
          const catalog = catalogs[key];
          const items = catalog.items.filter((item) => !style || item.style === style);
          if (alphabetical) items.sort((a, b) => a.name.localeCompare(b.name, "tr-TR"));
          if (!items.length) return null;
          return (
            <section className={styles.collection} key={key} aria-labelledby={key}>
              <div className={styles.collectionHeading}>
                <h2 id={key}>{catalog.label}</h2>
                <p>{introductions[key]}</p>
              </div>
              <div className={styles.grid}>
                {items.map((theme) => {
                  const slug = productSlug(theme.name);
                  return (
                    <ProductCard key={slug} theme={theme} category={key} catalogLabel={catalog.label}
                      href={`/urunlerimiz/${key}/${slug}`} favorite={favorites.has(key, slug)}
                      favoritePending={favorites.pending} onToggleFavorite={() => favorites.toggle(key, slug)} />
                  );
                })}
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
}
