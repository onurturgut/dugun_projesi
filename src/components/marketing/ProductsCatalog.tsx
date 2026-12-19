"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CalendarDays,
  ChevronDown,
  Clock3,
  FileCheck2,
  Grid2X2,
  Heart,
  ImageIcon,
  Layers3,
  LockKeyhole,
  Mail,
  MapPin,
  MonitorSmartphone,
  Package,
  Palette,
  Play,
  Printer,
  QrCode,
  Smartphone,
  Type,
  UploadCloud,
} from "lucide-react";
import type { CSSProperties } from "react";
import {
  catalogs,
  DIGITAL_INVITATION_PRICE_CENTS,
  PHYSICAL_INVITATION_UNIT_PRICE_CENTS,
  productSlug,
  type ProductCategory,
} from "@/lib/product-collections";
import styles from "./products-catalog.module.css";
import { UnifiedHeader } from "./UnifiedHeader";
import { api, ApiError } from "@/lib/api";
import { qrWeddingPackages } from "@/lib/qr-wedding-packages";

const startingPackage = qrWeddingPackages[0];
const money = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

const categories = [
  [Grid2X2, "Tümü", "/urunlerimiz/tum-urunler", "tum-urunler"],
  [QrCode, "Dijital Anı", "/urunlerimiz", "qr-wedding-paketleri"],
  [
    Smartphone,
    "Dijital Davetiyeler",
    "/urunlerimiz/dijital-davetiyeler",
    "dijital-davetiyeler",
  ],
  [
    Mail,
    "Fiziksel Davetiyeler",
    "/urunlerimiz/fiziksel-davetiyeler",
    "fiziksel-davetiyeler",
  ],
  [Package, "Paketler", "/urunlerimiz/paketler", "paketler"],
] as const;

const heroContent = {
  "tum-urunler": {
    eyebrow: "SHINEQR KOLEKSİYONLARI",
    title: "Tek konsept, bütün bir davet deneyimi.",
    description:
      "Wedding ekranından fiziksel davetiyeye kadar tüm parçaları aynı tasarım dili içinde keşfedin.",
    visualLabel: "Tüm koleksiyon",
    primary: "Koleksiyonları keşfet",
    features: [
      [Palette, "Tek tasarım dili"],
      [MonitorSmartphone, "Dijital deneyim"],
      [Printer, "Fiziksel ürünler"],
      [Package, "Tam koleksiyon"],
    ],
  },
  "qr-wedding-paketleri": {
    eyebrow: "DİJİTAL ANI",
    title: "Düğününüzdeki hiçbir an kaybolmasın.",
    description:
      "Misafirleriniz masadaki QR kodu okutsun, uygulama indirmeden fotoğraf ve videolarını size özel albüme yüklesin.",
    visualLabel: "Dijital Anı",
    primary: "Tasarımları keşfet",
    features: [
      [Smartphone, "Uygulama gerekmez"],
      [QrCode, "QR'ı okut, yükle"],
      [UploadCloud, "Tek albümde topla"],
      [LockKeyhole, "Güvenle sakla"],
    ],
  },
  "wedding-ekranlari": {
    eyebrow: "MİSAFİR ANI DENEYİMİ",
    title: "Anıları tek bir Wedding ekranında toplayın.",
    description:
      "Misafirler fotoğraf, video ve mesajlarını telefondan kolayca yüklesin; düğününüzün tüm anıları size özel alanda biriksin.",
    visualLabel: "Wedding ekranı",
    primary: "Wedding tasarımlarını keşfet",
    features: [
      [UploadCloud, "Fotoğraf ve video"],
      [ImageIcon, "Özel galeri"],
      [LockKeyhole, "Kontrollü erişim"],
      [Smartphone, "Mobil uyum"],
    ],
  },
  "dijital-davetiyeler": {
    eyebrow: "PAYLAŞILABİLİR DAVET",
    title: "Davetiniz, herkesin telefonunda.",
    description:
      "İsim, tarih, mekan ve davet metnini koleksiyonunuza uygun mobil bir deneyimle sunun.",
    visualLabel: "Dijital davetiye",
    primary: "Dijital davetiyeleri keşfet",
    features: [
      [CalendarDays, "Tarih ve program"],
      [MapPin, "Konum bilgisi"],
      [Clock3, "Geri sayım"],
      [Mail, "Tek linkle paylaşım"],
    ],
  },
  "loading-ekranlari": {
    eyebrow: "İLK KARŞILAMA",
    title: "Wedding deneyimi daha açılırken başlasın.",
    description:
      "İsim, tarih ve koleksiyon atmosferini taşıyan loading ekranıyla misafirlerinizi ilk saniyeden karşılayın.",
    visualLabel: "Loading page",
    primary: "Loading tasarımlarını keşfet",
    features: [
      [Layers3, "Akıcı geçiş"],
      [Type, "İsim ve tarih"],
      [Palette, "Koleksiyon uyumu"],
      [Smartphone, "Mobil öncelikli"],
    ],
  },
  "qr-kod-tasarimlari": {
    eyebrow: "FİZİKSEL QR KOLEKSİYONU",
    title: "Masa kartından karşılama tabelasına.",
    description:
      "Wedding ekranınıza yönlendiren yatay ve dikey mini QR kartlarını, karşılama tabelasıyla aynı konseptte sunun.",
    visualLabel: "QR ürünleri",
    primary: "QR tasarımlarını keşfet",
    features: [
      [QrCode, "Yatay mini QR"],
      [QrCode, "Dikey mini QR"],
      [MonitorSmartphone, "Karşılama tabelası"],
      [Printer, "Baskıya uygun"],
    ],
  },
  "fiziksel-davetiyeler": {
    eyebrow: "BASKILI DAVETİYE",
    title: "Davetinizin ilk dokunuşu.",
    description:
      "Davetiye ve zarf tasarımını, koleksiyonun dijital parçalarıyla aynı görsel kimlik içinde tamamlayın.",
    visualLabel: "Fiziksel davetiye",
    primary: "Davetiyeleri keşfet",
    features: [
      [Printer, "Baskı seçenekleri"],
      [FileCheck2, "Onay akışı"],
      [Type, "Kişisel metin"],
      [Mail, "Davetiye ve zarf"],
    ],
  },
  paketler: {
    eyebrow: "TAM SHINEQR DENEYİMİ",
    title: "Koleksiyonun tüm parçaları bir arada.",
    description:
      "Wedding, loading, dijital ve fiziksel davetiye ile QR ürünlerini sunum görseli üzerinden birlikte inceleyin.",
    visualLabel: "Paket sunumu",
    primary: "Paketleri keşfet",
    features: [
      [MonitorSmartphone, "Wedding"],
      [Mail, "Dijital davetiye"],
      [QrCode, "QR ürünleri"],
      [Package, "Fiziksel davetiye"],
    ],
  },
} satisfies Record<
  ProductCategory,
  {
    eyebrow: string;
    title: string;
    description: string;
    visualLabel: string;
    primary: string;
    features: readonly (readonly [typeof Smartphone, string])[];
  }
>;

export function ProductsCatalog({
  category = "qr-wedding-paketleri",
}: {
  category?: ProductCategory;
}) {
  const catalog = catalogs[category];
  const styleOptions = useMemo(
    () => [...new Set(catalog.items.map((item) => item.style))],
    [catalog.items],
  );
  const [selectedStyles, setSelectedStyles] = useState<string[]>([]);
  const [favorites, setFavorites] = useState<Set<string>>(new Set());
  const [favoritesAvailable, setFavoritesAvailable] = useState(false);
  const filteredThemes = useMemo(
    () =>
      selectedStyles.length
        ? catalog.items.filter((item) => selectedStyles.includes(item.style))
        : catalog.items,
    [catalog.items, selectedStyles],
  );
  const hero = heroContent[category];
  const featured = catalog.items[0];
  const heroPreviews = catalog.items.slice(1, 3);

  useEffect(() => {
    api<Array<{ product_key: string }>>("/favorites")
      .then((items) => {
        setFavorites(new Set(items.map((item) => item.product_key)));
        setFavoritesAvailable(true);
      })
      .catch((reason) => {
        if (!(reason instanceof ApiError && reason.status === 401))
          console.error(reason);
      });
  }, []);

  async function toggleFavorite(product: string) {
    if (!favoritesAvailable) {
      window.location.assign(
        `/auth?next=${encodeURIComponent(window.location.pathname)}`,
      );
      return;
    }
    const key = `${category}:${product}`;
    const selected = favorites.has(key);
    setFavorites((current) => {
      const next = new Set(current);
      if (selected) next.delete(key);
      else next.add(key);
      return next;
    });
    try {
      await api(
        "/favorites",
        selected
          ? { method: "DELETE", body: JSON.stringify({ product_key: key }) }
          : {
              method: "POST",
              body: JSON.stringify({ category, product_slug: product }),
            },
      );
    } catch {
      setFavorites((current) => {
        const next = new Set(current);
        if (selected) next.add(key);
        else next.delete(key);
        return next;
      });
    }
  }

  function toggleStyle(style: string) {
    setSelectedStyles((current) =>
      current.includes(style)
        ? current.filter((item) => item !== style)
        : [...current, style],
    );
  }

  return (
    <div className={styles.page} data-category={category}>
      <UnifiedHeader />

      <main>
        <div className={styles.breadcrumb}>
          <Link href="/">Anasayfa</Link>
          <span>/</span>
          <strong>Ürünlerimiz</strong>
        </div>
        <section
          className={styles.hero}
          style={
            { "--hero-accent": featured?.accent || "#8c6526" } as CSSProperties
          }
        >
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>{hero.eyebrow}</p>
            <h1>{hero.title}</h1>
            <p>{hero.description}</p>
            <div className={styles.benefits}>
              {hero.features.map(([Icon, label]) => (
                <span key={label}>
                  <Icon />
                  {label}
                </span>
              ))}
            </div>
            <div className={styles.heroActions}>
              <a className={styles.primaryButton} href="#tasarimlar">
                {hero.primary} <ArrowRight />
              </a>
              <Link className={styles.secondaryButton} href="/nasil-calisir">
                <Play />
                Nasıl Çalışır?
              </Link>
            </div>
            {category === "qr-wedding-paketleri" ? (
              <p className={styles.startingPrice}>
                Paketler {money.format(startingPackage.gross_cents / 100)}'den
                başlar <span>· KDV dahil</span>
              </p>
            ) : null}
          </div>
          <div className={styles.heroVisual}>
            <div className={styles.heroGlow} />
            {featured && (
              <Link
                className={styles.featuredPreview}
                href={`/urunlerimiz/${category}/${productSlug(featured.name)}`}
              >
                <span className={styles.visualLabel}>{hero.visualLabel}</span>
                <Image
                  src={featured.image}
                  alt={`${featured.name} ${catalog.label} önizlemesi`}
                  fill
                  priority
                  sizes="(max-width: 850px) 72vw, 34vw"
                />
                <div>
                  <small>ÖNE ÇIKAN KOLEKSİYON</small>
                  <strong>{featured.name}</strong>
                  <span>
                    Detayları incele <ArrowRight />
                  </span>
                </div>
              </Link>
            )}
            <div className={styles.previewStack}>
              {heroPreviews.map((preview) => (
                <Link
                  href={`/urunlerimiz/${category}/${productSlug(preview.name)}`}
                  key={preview.name}
                >
                  <Image
                    src={preview.image}
                    alt={`${preview.name} önizlemesi`}
                    fill
                    sizes="150px"
                  />
                  <span>{preview.name}</span>
                </Link>
              ))}
            </div>
            <p className={styles.collectionCount}>
              <strong>{catalog.items.length}</strong>
              <span>
                tasarım
                <br />
                bu kategoride
              </span>
            </p>
          </div>
        </section>

        {category === "qr-wedding-paketleri" ? (
          <section
            className={styles.howItWorks}
            aria-labelledby="memory-how-title"
          >
            <header>
              <p>NASIL ÇALIŞIR?</p>
              <h2 id="memory-how-title">Üç adımda bütün anılar bir arada.</h2>
            </header>
            <ol>
              <li>
                <span>01</span>
                <Palette />
                <div>
                  <strong>Tasarımınızı seçin</strong>
                  <p>Davetinize en uygun koleksiyonu belirleyin.</p>
                </div>
              </li>
              <li>
                <span>02</span>
                <QrCode />
                <div>
                  <strong>QR kartlarını yerleştirin</strong>
                  <p>Misafirler kodu telefonlarıyla kolayca okutsun.</p>
                </div>
              </li>
              <li>
                <span>03</span>
                <ImageIcon />
                <div>
                  <strong>Anılarınızı indirin</strong>
                  <p>Fotoğraf ve videoları tek albümde teslim alın.</p>
                </div>
              </li>
            </ol>
          </section>
        ) : null}

        <nav className={styles.categoryStrip} aria-label="Ürün kategorileri">
          {categories.map(([Icon, label, href, slug]) => (
            <Link
              key={label}
              className={slug === category ? styles.activeCategory : ""}
              href={href}
            >
              <Icon />
              <span>{label}</span>
            </Link>
          ))}
        </nav>

        <section className={styles.catalog} id="tasarimlar">
          <aside className={styles.filters}>
            <div className={styles.filterTitle}>
              <h2>Kategoriler</h2>
              <ChevronDown />
            </div>
            {categories.slice(1).map(([, label, href, slug]) => (
              <Link
                className={styles.filterLink}
                data-active={slug === category || undefined}
                href={href}
                key={slug}
              >
                {label} <span>({catalogs[slug].items.length})</span>
              </Link>
            ))}
            <div className={styles.filterGroup}>
              <div className={styles.filterTitle}>
                <h2>Tema Rengi</h2>
                <ChevronDown />
              </div>
              <div className={styles.swatches} aria-label="Tema renkleri">
                <i />
                <i />
                <i />
                <i />
                <i />
                <i />
              </div>
            </div>
            <div className={styles.filterGroup}>
              <div className={styles.filterTitle}>
                <h2>Tasarım Stili</h2>
                <ChevronDown />
              </div>
              {styleOptions.map((style) => (
                <label key={style}>
                  <input
                    checked={selectedStyles.includes(style)}
                    onChange={() => toggleStyle(style)}
                    type="checkbox"
                  />{" "}
                  {style}
                </label>
              ))}
            </div>
          </aside>

          <div className={styles.results}>
            <div className={styles.resultsHeader}>
              <div>
                <h2>{catalog.title}</h2>
                <p>{catalog.description}</p>
              </div>
              <select aria-label="Sıralama">
                <option>Önerilen Sıralama</option>
                <option>İsme göre A-Z</option>
              </select>
            </div>
            <div className={styles.grid}>
              {filteredThemes.map((theme) => (
                <article
                  className={styles.card}
                  data-category={category}
                  key={theme.name}
                >
                  <div className={styles.cardImage}>
                    <Image
                      src={theme.image}
                      alt={`${theme.name} ${catalog.label} önizlemesi`}
                      fill
                      sizes="(max-width: 700px) 82vw, (max-width: 1100px) 40vw, 22vw"
                    />
                    <button
                      className={styles.favoriteButton}
                      type="button"
                      aria-label={`${theme.name} tasarımını ${favorites.has(`${category}:${productSlug(theme.name)}`) ? "favorilerden kaldır" : "favorilere ekle"}`}
                      aria-pressed={favorites.has(
                        `${category}:${productSlug(theme.name)}`,
                      )}
                      onClick={() => toggleFavorite(productSlug(theme.name))}
                    >
                      <Heart
                        fill={
                          favorites.has(
                            `${category}:${productSlug(theme.name)}`,
                          )
                            ? "currentColor"
                            : "none"
                        }
                      />
                    </button>
                    <Link
                      href={`/urunlerimiz/${category}/${productSlug(theme.name)}`}
                    >
                      Detayları İncele <ArrowRight />
                    </Link>
                  </div>
                  <div className={styles.cardBody}>
                    <div className={styles.cardTitle}>
                      <h3>{theme.name}</h3>
                    </div>
                    <p>{theme.description}</p>
                    {category === "qr-wedding-paketleri" ? (
                      <ul className={styles.memoryIncludes}>
                        <li>
                          <QrCode /> QR masa kartları
                        </li>
                        <li>
                          <Smartphone /> Misafir yükleme sayfası
                        </li>
                        <li>
                          <ImageIcon /> Size özel dijital albüm
                        </li>
                      </ul>
                    ) : (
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
                    )}
                    {category === "qr-wedding-paketleri" ? (
                      <p className={styles.cardPrice}>
                        {money.format(startingPackage.gross_cents / 100)}'den
                        başlayan paketlerle
                      </p>
                    ) : null}
                    {category === "dijital-davetiyeler" ? (
                      <p className={styles.cardPrice}>
                        {money.format(DIGITAL_INVITATION_PRICE_CENTS / 100)} ·
                        KDV dahil
                      </p>
                    ) : null}
                    {category === "fiziksel-davetiyeler" ? (
                      <p className={styles.cardPrice}>
                        {money.format(
                          PHYSICAL_INVITATION_UNIT_PRICE_CENTS / 100,
                        )}{" "}
                        / adet · KDV dahil
                      </p>
                    ) : null}
                    <Link
                      className={styles.customize}
                      href={`/urunlerimiz/${category}/${productSlug(theme.name)}`}
                    >
                      {category === "paketler"
                        ? "Paketi İncele"
                        : "Tasarımı İncele"}{" "}
                      <ArrowRight />
                    </Link>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
}
