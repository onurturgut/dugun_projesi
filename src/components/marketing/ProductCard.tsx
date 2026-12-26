"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowRight, Heart } from "lucide-react";
import {
  DIGITAL_INVITATION_PRICE_CENTS,
  PHYSICAL_INVITATION_UNIT_PRICE_CENTS,
  type CatalogItem,
  type ProductCategory,
} from "@/lib/product-collections";
import { qrWeddingPackages } from "@/lib/qr-wedding-packages";
import styles from "./products-catalog.module.css";

const startingPackage = qrWeddingPackages[0];
const money = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

export function ProductCard({
  theme,
  category,
  href,
  catalogLabel,
  favorite,
  favoritePending,
  onToggleFavorite,
  physicalPriceLabel,
  unoptimized,
}: {
  theme: Pick<
    CatalogItem,
    "image" | "name" | "description" | "tags" | "unitPriceCents"
  >;
  category: ProductCategory;
  href: string;
  catalogLabel: string;
  favorite: boolean;
  favoritePending: boolean;
  onToggleFavorite: () => void;
  physicalPriceLabel?: string;
  unoptimized?: boolean;
}) {
  const digital = category === "qr-wedding-paketleri" || category === "dijital-davetiyeler";
  return (
    <article className={styles.card} data-category={category}>
      <div className={styles.cardImage}>
        <Image
          src={theme.image}
          alt={`${theme.name} ${catalogLabel} önizlemesi`}
          fill
          unoptimized={unoptimized}
          sizes="(max-width: 640px) 92vw, (max-width: 940px) 45vw, 32vw"
        />
        <button
          className={styles.favoriteButton}
          type="button"
          aria-label={`${theme.name} tasarımını ${favorite ? "favorilerden kaldır" : "favorilere ekle"}`}
          disabled={favoritePending}
          aria-pressed={favorite}
          onClick={onToggleFavorite}
        >
          <Heart fill={favorite ? "currentColor" : "none"} />
        </button>
        {!digital && <Link href={href}>
          Detayları İncele <ArrowRight />
        </Link>}
      </div>
      <div className={styles.cardBody}>
        <div className={styles.cardTitle}>
          <h3>{theme.name}</h3>
          {digital && <Link href={href} aria-label={`${theme.name} detaylarını incele`} className={styles.detailLink}>
            <ArrowRight size={20} aria-hidden="true" />
          </Link>}
        </div>
        {!digital && <>
          <p>{theme.description}</p>
          <div className={styles.tags}>
            {(
              theme.tags || [
                "Foto/Video Yükleme",
                "Galeri",
                "Kişiselleştirilebilir",
              ]
            ).map((tag) => (
              <span key={tag}>{tag}</span>
            ))}
          </div>
        </>}
        {category === "qr-wedding-paketleri" ? (
          <p className={styles.cardPrice}>
            {money.format(startingPackage.gross_cents / 100)}’den başlayan fiyatlarla
          </p>
        ) : null}
        {category === "dijital-davetiyeler" ? (
          <p className={styles.cardPrice}>
            {money.format(DIGITAL_INVITATION_PRICE_CENTS / 100)} · KDV dahil
          </p>
        ) : null}
        {category === "fiziksel-davetiyeler" ? (
          <p className={styles.cardPrice}>
            {physicalPriceLabel ?? (
              <>
                {money.format(
                  (theme.unitPriceCents ??
                    PHYSICAL_INVITATION_UNIT_PRICE_CENTS) / 100,
                )}{" "}
                / adet · KDV dahil
              </>
            )}
          </p>
        ) : null}
        {!digital && <Link className={styles.customize} href={href}>
          {category === "paketler" ? "Paketi İncele" : "Tasarımı İncele"}{" "}
          <ArrowRight />
        </Link>}
      </div>
    </article>
  );
}
