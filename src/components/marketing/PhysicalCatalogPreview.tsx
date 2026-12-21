"use client";

import { useEffect, useState } from "react";
import { formatPhysicalCents } from "@/lib/physical-invitation-pricing";
import { ProductCard } from "./ProductCard";
import catalogStyles from "./products-catalog.module.css";
import {
  physicalCatalogPath,
  physicalCollections,
  type PhysicalCatalogPage,
  type PhysicalCatalogQuery,
} from "@/lib/physical-catalog";
import styles from "./physical-catalog.module.css";

const favoriteStorageKey = "shineqr:physical-catalog-preview:favorites";
export function PhysicalCatalogPreview({
  query,
  result,
}: {
  query: PhysicalCatalogQuery;
  result: PhysicalCatalogPage | null;
}) {
  const [favorites, setFavorites] = useState<string[]>([]);
  useEffect(() => {
    const saved = window.localStorage.getItem(favoriteStorageKey);
    if (saved) {
      try {
        const ids: unknown = JSON.parse(saved);
        if (Array.isArray(ids))
          setFavorites(
            ids.filter((id): id is string => typeof id === "string"),
          );
      } catch {
        // An invalid preview preference can be replaced by the next selection.
      }
    }
  }, []);

  function toggleFavorite(id: string) {
    const next = favorites.includes(id)
      ? favorites.filter((favorite) => favorite !== id)
      : [...favorites, id];
    setFavorites(next);
    window.localStorage.setItem(favoriteStorageKey, JSON.stringify(next));
  }

  function href(
    page: number,
    category: PhysicalCatalogQuery["category"] | null = query.category,
  ) {
    const params = new URLSearchParams();
    if (category) params.set("category", category);
    if (query.code) params.set("q", query.code);
    if (page > 1) params.set("page", String(page));
    return params.size
      ? physicalCatalogPath + "?" + params
      : physicalCatalogPath;
  }

  return (
    <>
      <nav aria-label="Davetiye koleksiyonları" className={styles.filters}>
        <a
          href={href(1, null)}
          aria-current={!query.category ? "page" : undefined}
        >
          Tümü
        </a>
        {Object.entries(physicalCollections).map(([key, label]) => (
          <a
            key={key}
            href={href(1, key as PhysicalCatalogQuery["category"])}
            aria-current={query.category === key ? "page" : undefined}
          >
            {label}
          </a>
        ))}
      </nav>
      <form action={physicalCatalogPath} className={styles.search}>
        {query.category && (
          <input type="hidden" name="category" value={query.category} />
        )}
        <input
          aria-label="Ürün kodu"
          placeholder="Ürün koduyla ara"
          name="q"
          defaultValue={query.code}
          maxLength={32}
        />
        <button>Ara</button>
      </form>
      {!result ? (
        <p role="alert" className={styles.notice}>
          Yerel katalog yüklenemedi.
        </p>
      ) : (
        <>
          <p className={styles.count}>{result.total} model</p>
          {result.items.length ? (
            <div
              className={catalogStyles.grid}
              aria-label="Fiziksel davetiye modelleri"
            >
              {result.items.map((item) => (
                <ProductCard
                  key={item.id}
                  category="fiziksel-davetiyeler"
                  catalogLabel="Fiziksel Davetiyeler"
                  theme={{
                    image: item.cover,
                    name: item.name,
                    description: `Ürün kodu ${item.code}`,
                    tags: [
                      "Fiziksel Davetiye",
                      "Zarf Tasarımı",
                      "Kişiselleştirilebilir",
                    ],
                  }}
                  href={physicalCatalogPath + "/" + item.slug}
                  favorite={favorites.includes(item.id)}
                  onToggleFavorite={() => toggleFavorite(item.id)}
                  physicalPriceLabel={
                    item.salePriceCents === null
                      ? "Fiyat onayı bekliyor"
                      : formatPhysicalCents(item.salePriceCents) +
                        " / adet" +
                        (item.saleVatIncluded === true ? " · KDV dahil" : "")
                  }
                  unoptimized
                />
              ))}
            </div>
          ) : (
            <p className={styles.notice}>
              Aramanızla eşleşen davetiye bulunamadı.
            </p>
          )}
          {result.pages > 1 && (
            <nav aria-label="Katalog sayfaları" className={styles.pagination}>
              {result.page > 1 && <a href={href(result.page - 1)}>Önceki</a>}
              <span>
                Sayfa {result.page} / {result.pages}
              </span>
              {result.page < result.pages && (
                <a href={href(result.page + 1)}>Sonraki</a>
              )}
            </nav>
          )}
        </>
      )}
    </>
  );
}

export function PhysicalCatalogSkeleton() {
  return (
    <main
      className={styles.catalog}
      aria-busy="true"
      aria-label="Katalog yükleniyor"
    >
      <header className={styles.intro}>
        <h1>Fiziksel Davetiyeler</h1>
      </header>
      <div className={catalogStyles.grid} aria-hidden="true">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className={styles.cover} />
        ))}
      </div>
    </main>
  );
}
