"use client";

import Image from "next/image";
import Link from "next/link";
import { Heart, HeartOff, Package, ShoppingBag, Trash2 } from "lucide-react";
import { digitalMemoryOrderLabels } from "@/lib/checkout-order";
import { publicCatalogs } from "@/lib/product-collections";
import { digitalMemoryOrganization } from "@/lib/qr-wedding-packages";
import { favoriteProduct } from "./favoriteProduct";
import { useCart } from "./useCart";
import { useProductFavorites } from "./useProductFavorites";
import styles from "./shopping-panel.module.css";

const money = new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" });
type Props = { close: () => void };

function ProductPhoto({ src }: { src?: string }) {
  return (
    <span className={styles.photo}>
      {src ? <Image src={src} alt="" width={80} height={96} unoptimized /> : <Package aria-hidden="true" />}
    </span>
  );
}

function PanelStatus({ favorites, guest, loading, error, retry, close }: Props & {
  favorites?: boolean;
  guest: boolean;
  loading: boolean;
  error: boolean;
  retry: () => void;
}) {
  const name = favorites ? "Favorileriniz" : "Sepetiniz";
  const Icon = favorites ? Heart : ShoppingBag;
  if (loading) return <p className={styles.status} role="status">{name} yükleniyor…</p>;
  if (error && !guest) return (
    <div className={styles.status}>
      <p role="alert">{name} yüklenemedi.</p>
      <button type="button" onClick={retry}>Tekrar dene</button>
    </div>
  );
  return (
    <div className={styles.status}>
      <Icon aria-hidden="true" />
      <p>{guest ? `${name} için giriş yapın.` : `${name} henüz boş.`}</p>
      <Link className={styles.primary} onClick={close}
        href={guest ? favorites ? "/auth?returnTo=%2Ffavoriler" : "/auth?next=%2Fsepet" : "/urunlerimiz"}>
        {guest ? "Giriş yap" : "Ürünleri incele"}
      </Link>
    </div>
  );
}

export function FavoritesPanel({ close }: Props) {
  const { query, guest, toggle, pending, error } = useProductFavorites();
  const items = query.data ?? [];
  if (!items.length || query.isError) return (
    <PanelStatus favorites guest={guest} loading={query.isLoading} error={query.isError}
      retry={() => void query.refetch()} close={close} />
  );
  return (
    <>
      <ul className={styles.list}>
        {items.map(item => {
          const product = favoriteProduct(item.category, item.product_slug);
          return (
            <li key={item.id}>
              <Link href={`/urunlerimiz/${item.category}/${item.product_slug}`} onClick={close}>
                <ProductPhoto src={product.image} />
                <span className={styles.info}>
                  <small>{product.label}</small>
                  <strong>{product.name}</strong>
                </span>
              </Link>
              <button type="button" disabled={pending || query.isFetching}
                aria-label={`${product.name} favorilerden çıkar`}
                onClick={() => toggle(item.category, item.product_slug)}>
                <HeartOff aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
      <div className={styles.footer}>
        {error && <p role="alert">Favori güncellenemedi. Tekrar deneyin.</p>}
        <Link className={styles.primary} href="/favoriler" onClick={close}>Tüm favorilerim</Link>
      </div>
    </>
  );
}

export function CartPanel({ close }: Props) {
  const { items, query, guest, total, hasQuoteOnlyItem, remove } = useCart();
  if (!items.length || query.isError) return (
    <PanelStatus guest={guest} loading={query.isLoading} error={query.isError}
      retry={() => void query.refetch()} close={close} />
  );
  const single = items.length === 1 ? items[0] : null;
  return (
    <>
      <ul className={styles.list}>
        {items.map(item => {
          const physical = item.product_category === "fiziksel-davetiyeler";
          const name = physical ? item.product_snapshot.name : digitalMemoryOrderLabels(item).product;
          const image = physical ? item.product_snapshot.image :
            publicCatalogs["qr-wedding-paketleri"].items.find(entry => entry.collection === item.collection_id)?.image;
          return (
            <li key={item.id}>
              <div className={styles.row}>
                <ProductPhoto src={image} />
                <div className={styles.info}>
                  <small>{physical ? "Fiziksel davetiye" : item.package_snapshot.name}</small>
                  <strong>{name}</strong>
                  <small>{physical ? item.personalization.invitation_quantity && `${item.personalization.invitation_quantity} adet`
                    : digitalMemoryOrganization(item.personalization).title}</small>
                  <b>{physical ? "Teklif" : money.format(item.package_snapshot.gross_cents / 100)}</b>
                </div>
              </div>
              <button type="button" disabled={remove.isPending || query.isFetching}
                aria-label={`${name} sepetten çıkar`} onClick={() => remove.mutate(item.id)}>
                <Trash2 aria-hidden="true" />
              </button>
            </li>
          );
        })}
      </ul>
      <div className={styles.footer}>
        {remove.isError && <p role="alert">Ürün sepetten çıkarılamadı. Tekrar deneyin.</p>}
        <div className={styles.total} aria-live="polite">
          <span>{hasQuoteOnlyItem ? "Sepet toplamı" : "Toplam · KDV dâhil"}</span>
          <strong>{total ? money.format(total / 100) : "Teklif bekleniyor"}</strong>
        </div>
        {hasQuoteOnlyItem && total > 0 && <small>Fiziksel davetiye için ayrı teklif alınır.</small>}
        {!hasQuoteOnlyItem ? (
          <Link className={styles.primary} href="/checkout" onClick={close}>Siparişi tamamla</Link>
        ) : single ? (
          <Link className={styles.primary} href={`/checkout?physical=${single.id}`} onClick={close}>Teklif iste</Link>
        ) : null}
        <Link className={hasQuoteOnlyItem && !single ? styles.primary : styles.secondary}
          href="/sepet" onClick={close}>Sepeti görüntüle</Link>
      </div>
    </>
  );
}
