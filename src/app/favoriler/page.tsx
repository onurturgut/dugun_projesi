"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart, HeartOff } from "lucide-react";
import { UnifiedHeader } from "@/components/marketing/UnifiedHeader";
import { api, ApiError } from "@/lib/api";
import type { ProductFavorite } from "@/lib/models";
import styles from "./favoriler.module.css";

const categoryLabels: Record<string, string> = {
  "tum-urunler": "Tüm ürünler",
  "wedding-ekranlari": "Wedding ekranları",
  "dijital-davetiyeler": "Dijital davetiyeler",
  "loading-ekranlari": "Loading ekranları",
  "qr-kod-tasarimlari": "QR kod tasarımları",
  "fiziksel-davetiyeler": "Fiziksel davetiyeler",
  paketler: "Paketler",
};

function productName(slug: string) {
  return slug
    .split("-")
    .filter(Boolean)
    .map((part) => `${part[0]?.toLocaleUpperCase("tr-TR")}${part.slice(1)}`)
    .join(" ");
}

export default function FavoritesPage() {
  const [items, setItems] = useState<ProductFavorite[]>([]);
  const [loading, setLoading] = useState(true);
  const [unauthorized, setUnauthorized] = useState(false);

  useEffect(() => {
    api<ProductFavorite[]>("/favorites")
      .then(setItems)
      .catch((reason) => {
        if (reason instanceof ApiError && reason.status === 401)
          setUnauthorized(true);
      })
      .finally(() => setLoading(false));
  }, []);

  async function remove(productKey: string) {
    await api("/favorites", {
      method: "DELETE",
      body: JSON.stringify({ product_key: productKey }),
    });
    setItems((current) =>
      current.filter((item) => item.product_key !== productKey),
    );
  }

  return (
    <div className={styles.page}>
      <UnifiedHeader />
      <main className={styles.main}>
        <header className={styles.heading}>
          <p>HESABIM</p>
          <h1>Favorilerim</h1>
          <span>Beğendiğiniz ShineQR ürünlerini burada saklayabilirsiniz.</span>
        </header>
        {loading ? (
          <p className={styles.status}>Favoriler yükleniyor…</p>
        ) : unauthorized ? (
          <section className={styles.empty}>
            <Heart />
            <h2>Favorilerinizi görmek için giriş yapın.</h2>
            <Link href="/auth?returnTo=%2Ffavoriler">Giriş yap</Link>
          </section>
        ) : items.length === 0 ? (
          <section className={styles.empty}>
            <Heart />
            <h2>Henüz favoriniz bulunmuyor.</h2>
            <p>
              Beğendiğiniz ürünlerdeki kalp ikonunu kullanarak listenizi
              oluşturun.
            </p>
            <Link href="/urunlerimiz">Ürünleri incele</Link>
          </section>
        ) : (
          <section className={styles.grid} aria-label="Favori ürünler">
            {items.map((item) => (
              <article key={item.id}>
                <div>
                  <small>
                    {categoryLabels[item.category] || item.category}
                  </small>
                  <h2>{productName(item.product_slug)}</h2>
                </div>
                <div className={styles.actions}>
                  <Link
                    href={`/urunlerimiz/${item.category}/${item.product_slug}`}
                  >
                    Ürünü görüntüle
                  </Link>
                  <button
                    type="button"
                    onClick={() => remove(item.product_key)}
                  >
                    <HeartOff aria-hidden="true" /> Favoriden çıkar
                  </button>
                </div>
              </article>
            ))}
          </section>
        )}
      </main>
    </div>
  );
}
