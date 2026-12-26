"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type FormEvent,
} from "react";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  Eye,
  FileCheck2,
  Heart,
  Images,
  LoaderCircle,
  LockKeyhole,
  Mail,
  MapPin,
  MessageSquare,
  MonitorSmartphone,
  Package,
  Palette,
  Play,
  Printer,
  QrCode,
  Share2,
  ShoppingBag,
  Smartphone,
  Type,
  UploadCloud,
  X,
} from "lucide-react";
import {
  DIGITAL_INVITATION_PRICE_CENTS,
  PHYSICAL_INVITATION_UNIT_PRICE_CENTS,
  productSlug,
  type CatalogItem,
  type ProductCategory,
} from "@/lib/product-collections";
import {
  physicalPurchaseOptions,
  physicalQuoteEstimate,
  type PhysicalPurchaseProduct,
} from "@/lib/physical-catalog";
import { formatPhysicalCents } from "@/lib/physical-invitation-pricing";
import { DigitalInvitationEditor } from "@/app/admin/[id]/invitation/DigitalInvitationEditor";
import { invitationThemePreview, resolveInvitationTheme, themeKey, type InvitationTheme } from "@/components/invitation/engine/themes";
import { InvitationRenderer } from "@/components/invitation/InvitationRenderer";
import { defaultDigitalInvitationContent } from "@/lib/digital-invitation";
import styles from "./product-detail.module.css";
import { useProductFavorites } from "./useProductFavorites";
import { UnifiedHeader } from "./UnifiedHeader";
import { QrWeddingPackageConfigurator } from "./QrWeddingPackageConfigurator";
import { api, ApiError, type Account } from "@/lib/api";
import {
  qrWeddingPackages,
  type QrWeddingPackageCode,
} from "@/lib/qr-wedding-packages";

const memoryMoney = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 0,
});

const categoryLabels: Record<ProductCategory, string> = {
  "tum-urunler": "Tüm Ürünler",
  "qr-wedding-paketleri": "Dijital Anı",
  "wedding-ekranlari": "Wedding Ekranları",
  "dijital-davetiyeler": "Dijital Davetiyeler",
  "loading-ekranlari": "Loading Ekranları",
  "qr-kod-tasarimlari": "QR Kod Tasarımları",
  "fiziksel-davetiyeler": "Fiziksel Davetiyeler",
  paketler: "Paketler",
};

const categoryMeta = {
  "qr-wedding-paketleri": {
    eyebrow: "DİJİTAL ANI",
    description:
      "Misafirleriniz QR kodu okutarak uygulama indirmeden fotoğraf ve videolarını size özel albüme yükler.",
    primary: "Paketleri karşılaştır",
    secondary: "Bilgileri doldur",
    features: [
      [QrCode, "QR masa kartları", "Okut ve anını yükle"],
      [Smartphone, "Uygulama gerekmez", "Telefondan kolay kullanım"],
      [Images, "Dijital albüm", "Tüm anılar bir arada"],
      [LockKeyhole, "Güvenli saklama", "12 veya 24 ay"],
    ],
  },
  "wedding-ekranlari": {
    eyebrow: "WEDDING EKRANI",
    description:
      "Misafirlerinizin fotoğraf ve videolarını, isimlerini ve size özel mesajlarını tek bir mobil deneyim üzerinden paylaşmasını sağlar.",
    primary: "Wedding ekranını önizle",
    secondary: "Bu tasarımı seç",
    features: [
      [UploadCloud, "Fotoğraf ve video", "Misafir yükleme alanı"],
      [MessageSquare, "İsim ve mesaj", "Size özel dilekler"],
      [Smartphone, "Mobil uyumlu", "Telefon odaklı deneyim"],
      [LockKeyhole, "Kontrollü erişim", "Organizasyona özel alan"],
    ],
  },
  "dijital-davetiyeler": {
    eyebrow: "DİJİTAL DAVETİYE",
    description:
      "İsim, tarih, mekan ve davet metnini koleksiyonun tasarım dili içinde birleştiren, paylaşılabilir mobil davetiye.",
    primary: "Canlı düzenlemeyi aç",
    secondary: "Bu davetiyeyi seç",
    features: [
      [CalendarDays, "Tarih ve program", "Etkinlik akışı"],
      [MapPin, "Konum bilgisi", "Mekan ve yol tarifi"],
      [Clock3, "Geri sayım", "Davet gününe kalan süre"],
      [Mail, "Tek linkle paylaşım", "Mobil davet deneyimi"],
    ],
  },
  "loading-ekranlari": {
    eyebrow: "LOADING PAGE",
    description:
      "Wedding deneyimi açılırken isimleri, tarihi ve koleksiyon atmosferini karşılayan kısa başlangıç ekranı.",
    primary: "Geçişi oynat",
    secondary: "Loading ekranını seç",
    features: [
      [LoaderCircle, "Akıcı açılış", "Wedding ekranına geçiş"],
      [Type, "İsim ve tarih", "Kişisel karşılama"],
      [Palette, "Koleksiyon uyumu", "Aynı renk ve tipografi"],
      [Smartphone, "Mobil öncelikli", "Farklı ekranlara uyum"],
    ],
  },
  "qr-kod-tasarimlari": {
    eyebrow: "FİZİKSEL QR TASARIMI",
    description:
      "Misafirleri Wedding ekranına yönlendiren masa kartları ve karşılama tabelası, koleksiyonla aynı görsel dilde hazırlanır.",
    primary: "QR formatını seç",
    secondary: "Bu tasarımı seç",
    features: [
      [QrCode, "Okut ve yükle", "Wedding alanına hızlı erişim"],
      [Printer, "Baskıya uygun", "Fiziksel kullanım yüzeyleri"],
      [Palette, "Koleksiyon uyumu", "Tek ve tutarlı tasarım"],
      [MonitorSmartphone, "Mobil yönlendirme", "Telefonla kolay erişim"],
    ],
  },
  "fiziksel-davetiyeler": {
    eyebrow: "FİZİKSEL DAVETİYE",
    description:
      "Davetiye ve zarf tasarımını, baskı tercihlerini ve etkinlik bilgilerini tek bir onay akışında birleştirir.",
    primary: "Davetiye bilgilerini gir",
    secondary: "Bu modeli seç",
    features: [
      [Printer, "Baskı seçimi", "İç ve zarf baskısı"],
      [FileCheck2, "Onay akışı", "Üretimden önce kontrol"],
      [Type, "Kişisel metin", "İsim ve davet bilgileri"],
      [Package, "Davetiye ve zarf", "Modele göre ürün içeriği"],
    ],
  },
  paketler: {
    eyebrow: "TAM KOLEKSİYON",
    description:
      "Koleksiyonun fiziksel ve dijital parçalarını aynı tasarım dili içinde birlikte inceleyin.",
    primary: "Paketi incele",
    secondary: "Koleksiyonu seç",
    features: [
      [MonitorSmartphone, "Wedding", "Misafir yükleme ekranı"],
      [Mail, "Dijital davetiye", "Paylaşılabilir davet"],
      [QrCode, "QR ürünleri", "Masa ve karşılama alanı"],
      [Package, "Fiziksel ürün", "Davetiye ve zarf"],
    ],
  },
  "tum-urunler": {
    eyebrow: "SHINEQR KOLEKSİYONU",
    description:
      "Fiziksel ve dijital ürünleri aynı görsel kimlik içinde tamamlayan koleksiyon.",
    primary: "Koleksiyonu incele",
    secondary: "Bu tasarımı seç",
    features: [
      [MonitorSmartphone, "Wedding", "Mobil deneyim"],
      [Mail, "Davetiye", "Fiziksel ve dijital"],
      [QrCode, "QR ürünleri", "Farklı kullanım alanları"],
      [Palette, "Tek tasarım dili", "Tutarlı koleksiyon"],
    ],
  },
} satisfies Record<
  ProductCategory,
  {
    eyebrow: string;
    description: string;
    primary: string;
    secondary: string;
    features: readonly (readonly [typeof Smartphone, string, string])[];
  }
>;

const surfaceNav = [
  ["wedding-ekranlari", "Wedding", "wedding"],
  ["dijital-davetiyeler", "Dijital Davetiye", "invitation"],
  ["loading-ekranlari", "Loading Page", "loading"],
  ["qr-kod-tasarimlari", "QR Tasarımları", "qrHorizontal"],
  ["fiziksel-davetiyeler", "Fiziksel Davetiye", "physical"],
  ["paketler", "Paket Sunumu", "presentation"],
] as const;

type QrFormat = {
  key: string;
  label: string;
  detail: string;
  image: string | undefined;
};

type PhysicalInvitationOptions = {
  invitationPrint: string;
  envelopePrint: string;
  quantity: string;
};

export function ProductDetail({
  category,
  item,
  physicalProduct,
}: {
  category: ProductCategory;
  item: CatalogItem;
  physicalProduct?: PhysicalPurchaseProduct;
}) {
  const galleryDialog = useRef<HTMLDialogElement>(null);
  const invitationTheme = category === "dijital-davetiyeler"
    ? resolveInvitationTheme(item.invitationThemeKey ?? "")
    : null;
  const [editingInvitation, setEditingInvitation] = useState(false);
  const editInvitation = useRef<HTMLButtonElement>(null);
  const touchStart = useRef<number | null>(null);
  const purchase = physicalPurchaseOptions(physicalProduct);
  const unitPriceCents = physicalProduct
    ? physicalProduct.salePriceCents
    : (item.unitPriceCents ?? PHYSICAL_INVITATION_UNIT_PRICE_CENTS);
  const favorites = useProductFavorites({ preview: Boolean(physicalProduct) });
  const favoriteSlug = physicalProduct?.slug ?? productSlug(item.name);
  const favorite = favorites.has(category, favoriteSlug);
  const [authenticated, setAuthenticated] = useState(false);
  const digitalMemoryGallery = [
    item.surfaces.wedding,
    item.surfaces.loading,
    item.surfaces.qrHorizontal,
    item.surfaces.qrVertical,
    item.surfaces.welcome,
  ].filter((image): image is string => Boolean(image));
  const physicalInvitationImage = item.surfaces.physical || item.image;
  const galleryImages =
    category === "qr-wedding-paketleri"
      ? digitalMemoryGallery
      : category === "fiziksel-davetiyeler"
        ? [
            ...new Set([
              physicalInvitationImage,
              ...(physicalProduct ? item.gallery : []),
            ]),
          ]
        : item.gallery.slice(0, 7);
  const defaultSelectedImage =
    category === "qr-wedding-paketleri"
      ? digitalMemoryGallery[0] || item.image
      : category === "fiziksel-davetiyeler"
        ? physicalInvitationImage
        : item.image;
  const [selectedImage, setSelectedImage] = useState(defaultSelectedImage);
  const [selectedAspectRatio, setSelectedAspectRatio] = useState<number>();
  const [memoryPackageCode, setMemoryPackageCode] =
    useState<QrWeddingPackageCode>("celebration");
  const [physicalOptions, setPhysicalOptions] =
    useState<PhysicalInvitationOptions>({
      invitationPrint: "",
      envelopePrint: purchase.envelopes[0] ?? "",
      quantity: String(purchase.quantities[0]),
    });
  const selectedMemoryPackage = qrWeddingPackages.find(
    (pkg) => pkg.code === memoryPackageCode,
  )!;
  const physicalInvitationTotal = physicalProduct
    ? (physicalQuoteEstimate(physicalProduct, {
        invitation_quantity: Number(physicalOptions.quantity),
        invitation_print: physicalOptions.invitationPrint,
        envelope_print: physicalOptions.envelopePrint,
      })?.totalCents ?? null)
    : Number(physicalOptions.quantity) * (unitPriceCents ?? 0);
  const formatPhysicalPrice = physicalProduct
    ? formatPhysicalCents
    : (cents: number) => memoryMoney.format(cents / 100);
  const selectedPhotoIndex = galleryImages.indexOf(selectedImage);
  function movePhoto(offset: number) {
    const image = galleryImages[selectedPhotoIndex + offset];
    if (image) {
      setSelectedAspectRatio(undefined);
      setSelectedImage(image);
    }
  }
  const meta = categoryMeta[category];
  const slug = productSlug(item.name);
  const categoryHref = `/urunlerimiz/${category}`;
  const availableSurfaces = physicalProduct
    ? []
    : surfaceNav.filter(([, , key]) => Boolean(item.surfaces[key]));
  const qrFormats = useMemo(
    () =>
      [
        {
          key: "qrHorizontal",
          label: "Yatay Mini QR",
          detail: "9 × 16 cm",
          image: item.surfaces.qrHorizontal,
        },
        {
          key: "qrVertical",
          label: "Dikey Mini QR",
          detail: "10 × 16 cm",
          image: item.surfaces.qrVertical,
        },
        {
          key: "welcome",
          label: "Karşılama Tabelası",
          detail: "50 × 70 cm",
          image: item.surfaces.welcome,
        },
      ].filter((format) => Boolean(format.image)),
    [item.surfaces],
  );
  useEffect(() => {
    let active = true;
    api<Account>("/auth/me")
      .then(() => {
        if (active) setAuthenticated(true);
      })
      .catch(() => {
        if (active) setAuthenticated(false);
      });
    return () => {
      active = false;
    };
  }, []);
  useEffect(() => {
    setSelectedAspectRatio(undefined);
    setSelectedImage(defaultSelectedImage);
  }, [category, defaultSelectedImage, item.collection]);
  const selectionTarget = `/admin/design-center?category=${encodeURIComponent(category)}&product=${encodeURIComponent(slug)}`;
  const selectionHref = authenticated
    ? selectionTarget
    : `/auth?returnTo=${encodeURIComponent(selectionTarget)}`;

  useEffect(() => {
    if (!invitationTheme) return;
    const syncEditor = () => setEditingInvitation(window.location.hash === "#duzenle");
    syncEditor();
    window.addEventListener("hashchange", syncEditor);
    return () => window.removeEventListener("hashchange", syncEditor);
  }, [invitationTheme]);

  function closeEditor() {
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    setEditingInvitation(false);
    requestAnimationFrame(() => editInvitation.current?.focus());
  }

  return (
    <div
      className={styles.page}
      data-category={category}
      style={{ "--product-accent": item.accent } as CSSProperties}
    >
      <UnifiedHeader />
      <main>
        <nav className={styles.breadcrumb} aria-label="Sayfa yolu">
          <Link href="/urunlerimiz">Ürünler</Link>
          <ChevronRight />
          <Link href={categoryHref}>{categoryLabels[category]}</Link>
          <ChevronRight />
          <strong>{item.name}</strong>
        </nav>
        {!invitationTheme && availableSurfaces.length > 0 && (
          <nav
            className={styles.surfaceNav}
            aria-label={`${item.name} ürün seçenekleri`}
          >
            <div>
              <span>KOLEKSİYON PARÇALARI</span>
              <strong>{item.name}</strong>
            </div>
            <div className={styles.surfaceLinks}>
              {availableSurfaces.map(([surfaceCategory, label]) => (
                <Link
                  data-active={category === surfaceCategory || undefined}
                  href={`/urunlerimiz/${surfaceCategory}/${slug}`}
                  key={surfaceCategory}
                >
                  {label}
                </Link>
              ))}
            </div>
          </nav>
        )}
        {category === "qr-kod-tasarimlari" && (
          <section
            className={styles.qrChooser}
            aria-labelledby="qr-format-title"
          >
            <div>
              <p className={styles.kicker}>FİZİKSEL QR FORMATLARI</p>
              <h2 id="qr-format-title">Kullanım alanını seçin.</h2>
            </div>
            <div className={styles.qrFormatGrid}>
              {qrFormats.map((format) => (
                <button
                  data-active={selectedImage === format.image || undefined}
                  key={format.key}
                  type="button"
                  onClick={() => setSelectedImage(format.image!)}
                >
                  <span>
                    <QrCode />
                  </span>
                  <strong>{format.label}</strong>
                  <small>{format.detail}</small>
                </button>
              ))}
            </div>
          </section>
        )}
        <section className={styles.productHero}>
          {invitationTheme ? <InvitationProductPreview theme={invitationTheme} /> : (
          <div
            className={styles.gallery}
            data-single={galleryImages.length === 1 || undefined}
          >
            {galleryImages.length > 1 ? (
              <div className={styles.thumbRail} aria-label="Ürün görünümleri">
                {galleryImages.map((image, index) => (
                  <button
                    data-active={image === selectedImage || undefined}
                    aria-pressed={image === selectedImage}
                    key={image}
                    type="button"
                    onClick={() => {
                      setSelectedAspectRatio(undefined);
                      setSelectedImage(image);
                    }}
                    aria-label={`${item.name} görünüm ${index + 1}`}
                  >
                    <Image
                      src={physicalProduct ? image + "&size=thumb" : image}
                      alt=""
                      fill
                      sizes="72px"
                      unoptimized={!!physicalProduct}
                    />
                  </button>
                ))}
              </div>
            ) : null}
            <div
              className={styles.stage}
              data-zoom={category === "fiziksel-davetiyeler" || undefined}
              data-swipe={
                (!!physicalProduct && galleryImages.length > 1) || undefined
              }
              style={{ aspectRatio: selectedAspectRatio || 1.2 }}
              onTouchStart={(event) => {
                if (physicalProduct)
                  touchStart.current = event.touches[0].clientX;
              }}
              onTouchCancel={() => {
                touchStart.current = null;
              }}
              onTouchEnd={(event) => {
                if (touchStart.current === null) return;
                const distance =
                  event.changedTouches[0].clientX - touchStart.current;
                touchStart.current = null;
                if (Math.abs(distance) > 45) movePhoto(distance < 0 ? 1 : -1);
              }}
              onMouseMove={(event) => {
                if (category !== "fiziksel-davetiyeler") return;
                const bounds = event.currentTarget.getBoundingClientRect();
                event.currentTarget.style.setProperty(
                  "--zoom-x",
                  `${((event.clientX - bounds.left) / bounds.width) * 100}%`,
                );
                event.currentTarget.style.setProperty(
                  "--zoom-y",
                  `${((event.clientY - bounds.top) / bounds.height) * 100}%`,
                );
              }}
            >
              <Image
                src={
                  physicalProduct
                    ? selectedImage + "&size=detail"
                    : selectedImage
                }
                unoptimized={!!physicalProduct}
                alt={`${item.name} ${categoryLabels[category]} önizlemesi`}
                fill
                priority
                sizes="(max-width: 900px) 100vw, 48vw"
                onLoad={(event) => {
                  const image = event.currentTarget;
                  if (image.naturalWidth && image.naturalHeight)
                    setSelectedAspectRatio(
                      image.naturalWidth / image.naturalHeight,
                    );
                }}
              />
              {physicalProduct && (
                <button
                  className={styles.galleryExpand}
                  type="button"
                  onClick={() => galleryDialog.current?.showModal()}
                >
                  Büyük görseli aç
                </button>
              )}
              {category !== "fiziksel-davetiyeler" ? (
                <span className={styles.stageBadge}>{item.style}</span>
              ) : null}
            </div>
          </div>
          )}
          {physicalProduct && (
            <dialog
              ref={galleryDialog}
              className={styles.galleryDialog}
              aria-label="Ürün görseli"
            >
              <div className={styles.galleryDialogToolbar}>
                {galleryImages.length > 1 && (
                  <>
                    <button
                      type="button"
                      disabled={selectedPhotoIndex <= 0}
                      onClick={() => movePhoto(-1)}
                    >
                      Önceki
                    </button>
                    <span>
                      {selectedPhotoIndex + 1} / {galleryImages.length}
                    </span>
                    <button
                      type="button"
                      disabled={selectedPhotoIndex >= galleryImages.length - 1}
                      onClick={() => movePhoto(1)}
                    >
                      Sonraki
                    </button>
                  </>
                )}
                <button
                  type="button"
                  onClick={() => galleryDialog.current?.close()}
                >
                  Kapat
                </button>
              </div>
              <div className={styles.galleryDialogImage}>
                <Image
                  src={selectedImage + "&size=detail"}
                  alt={item.name}
                  fill
                  unoptimized
                  sizes="90vw"
                />
              </div>
            </dialog>
          )}
          <div className={styles.summary}>
            <div className={styles.summaryTop}>
              <span>{meta.eyebrow}</span>
              <div>
                <button
                  type="button"
                  disabled={favorites.pending}
                  onClick={() => favorites.toggle(category, favoriteSlug)}
                  aria-pressed={favorite}
                  aria-label={favorite ? "Favorilerden kaldır" : "Favorilere ekle"}
                >
                  <Heart fill={favorite ? "currentColor" : "none"} />
                </button>
                <button type="button" aria-label="Paylaş" onClick={async () => {
                  const url = window.location.href.split("#")[0];
                  try {
                    if (navigator.share) await navigator.share({ title: item.name, url });
                    else {
                      await navigator.clipboard.writeText(url);
                      toast.success("Ürün bağlantısı kopyalandı.");
                    }
                  } catch (error) {
                    if (!(error instanceof DOMException && error.name === "AbortError"))
                      toast.error("Ürün bağlantısı paylaşılamadı.");
                  }
                }}>
                  <Share2 />
                </button>
              </div>
            </div>
            <h1>{item.name}</h1>
            <p className={styles.lead}>{item.description}</p>
            {!invitationTheme && <p className={styles.description}>{meta.description}</p>}
            {category === "dijital-davetiyeler" ? (
              <div className={styles.digitalInvitationPrice}>
                <span>
                  Standart fiyat <small>KDV dahil</small>
                </span>
                <strong>
                  {memoryMoney.format(DIGITAL_INVITATION_PRICE_CENTS / 100)}
                </strong>
              </div>
            ) : null}
            {category === "fiziksel-davetiyeler" ? (
              <div className={styles.physicalPurchasePanel}>
                <div className={styles.physicalUnitPrice}>
                  <div>
                    <span>Birim fiyat</span>
                    <strong>
                      {unitPriceCents === null ? (
                        "Fiyat onayı bekliyor"
                      ) : (
                        <>
                          {formatPhysicalPrice(unitPriceCents)}{" "}
                          <small>/ adet</small>
                        </>
                      )}
                    </strong>
                  </div>
                  <div>
                    <span>Toplam</span>
                    <strong>
                      {physicalInvitationTotal === null
                        ? "Teklif ile belirlenir"
                        : formatPhysicalPrice(physicalInvitationTotal)}
                    </strong>
                  </div>
                </div>
                <label>
                  <b>Davetiye iç baskı</b>
                  <select
                    value={physicalOptions.invitationPrint}
                    onChange={(event) =>
                      setPhysicalOptions((current) => ({
                        ...current,
                        invitationPrint: event.target.value,
                      }))
                    }
                  >
                    <option value="">Lütfen seçim yapınız</option>
                    {purchase.prints.map((option) => (
                      <option key={option}>{option}</option>
                    ))}
                  </select>
                </label>
                {purchase.envelopes.length > 0 && (
                  <label>
                    <b>Zarf isim baskısı</b>
                    <select
                      value={physicalOptions.envelopePrint}
                      onChange={(event) =>
                        setPhysicalOptions((current) => ({
                          ...current,
                          envelopePrint: event.target.value,
                        }))
                      }
                    >
                      {purchase.envelopes.map((option) => (
                        <option key={option}>{option}</option>
                      ))}
                    </select>
                  </label>
                )}
                <a className={styles.physicalFormTrigger} href="#urun-deneyimi">
                  Davetiye bilgilerini gir
                </a>
                <div className={styles.physicalPurchaseActions}>
                  <select
                    aria-label="Davetiye adedi"
                    value={physicalOptions.quantity}
                    onChange={(event) =>
                      setPhysicalOptions((current) => ({
                        ...current,
                        quantity: event.target.value,
                      }))
                    }
                  >
                    {purchase.quantities.map((quantity) => (
                      <option key={quantity} value={quantity}>
                        {quantity}
                      </option>
                    ))}
                  </select>
                  <a href="#urun-deneyimi">Sepete ekle</a>
                  <Link href="/iletisim">WhatsApp ile sipariş</Link>
                </div>
              </div>
            ) : null}
            {category === "qr-wedding-paketleri" ? (
              <div className={styles.heroPackagePicker}>
                <h2>Paketinizi seçin</h2>
                <div role="radiogroup" aria-label="Dijital Anı paketi">
                  {qrWeddingPackages.map((pkg) => (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={memoryPackageCode === pkg.code}
                      data-selected={
                        memoryPackageCode === pkg.code || undefined
                      }
                      onClick={() => setMemoryPackageCode(pkg.code)}
                      key={pkg.code}
                    >
                      <i aria-hidden="true" />
                      <span>
                        <strong>{pkg.name}</strong>
                        <small>
                          {pkg.qr_quantity} QR kart · {pkg.retention_months} ay
                          saklama
                        </small>
                      </span>
                      <b>{memoryMoney.format(pkg.gross_cents / 100)}</b>
                    </button>
                  ))}
                </div>
                <h3>{selectedMemoryPackage.name} içeriği</h3>
                <ul>
                  <li>
                    <QrCode /> {selectedMemoryPackage.qr_quantity} QR kart
                  </li>
                  <li>
                    <MonitorSmartphone />{" "}
                    {selectedMemoryPackage.welcome_sign_quantity || 0} karşılama
                    tabelası
                  </li>
                  <li>
                    <UploadCloud /> {selectedMemoryPackage.upload_days} gün
                    yükleme
                  </li>
                  <li>
                    <LockKeyhole /> {selectedMemoryPackage.retention_months} ay
                    saklama
                  </li>
                </ul>
                <div className={styles.heroTotal}>
                  <span>
                    Toplam <small>(KDV dahil)</small>
                  </span>
                  <strong>
                    {memoryMoney.format(
                      selectedMemoryPackage.gross_cents / 100,
                    )}
                  </strong>
                </div>
                <a className={styles.personalizeButton} href="#urun-deneyimi">
                  Kişiselleştirmeye geç <ArrowRight />
                </a>
              </div>
            ) : category !== "fiziksel-davetiyeler" ? (
              <div className={styles.featureGrid}>
                {meta.features.map(([Icon, title, text]) => (
                  <div key={title}>
                    <Icon />
                    <strong>{title}</strong>
                    <span>{text}</span>
                  </div>
                ))}
              </div>
            ) : null}
            {invitationTheme ? (
              <div className={styles.actions}>
                <button type="button" ref={editInvitation} onClick={() => { window.location.hash = "duzenle"; }}>
                  Davetiyeyi düzenle <ArrowRight />
                </button>
                <Link href={selectionHref}>{meta.secondary}</Link>
              </div>
            ) : category !== "qr-wedding-paketleri" &&
            category !== "fiziksel-davetiyeler" ? (
              <div className={styles.actions}>
                <a href="#urun-deneyimi">
                  {meta.primary} <ArrowRight />
                </a>
                <Link href={selectionHref}>
                  <Play /> {meta.secondary}
                </Link>
              </div>
            ) : null}
            <p className={styles.policyNote}>
              Kesin kapsam ve kullanım hakları seçilen paketinizin onaylı
              içeriğine göre belirlenir.
            </p>
          </div>
        </section>
        {invitationTheme ? (
          editingInvitation && <DigitalInvitationEditor demo demoTheme={invitationTheme} onClose={closeEditor} />
        ) : category === "qr-wedding-paketleri" ? (
          <>
            <DigitalMemoryExperienceLinks item={item} />
            <QrWeddingPackageConfigurator
              item={item}
              packageCode={memoryPackageCode}
              onPackageCodeChange={setMemoryPackageCode}
              hidePackagePicker
            />
          </>
        ) : (
          <CategoryExperience
            category={category}
            item={item}
            selectedImage={selectedImage}
            onSelectImage={setSelectedImage}
            qrFormats={qrFormats}
            physicalOptions={physicalOptions}
            physicalProduct={physicalProduct}
            unitPriceCents={unitPriceCents}
            estimatedTotalCents={physicalInvitationTotal}
          />
        )}
        {!invitationTheme && <section className={styles.detailPanel}>
          <div className={styles.about}>
            <p className={styles.kicker}>TASARIM HAKKINDA</p>
            <h2>
              {physicalProduct
                ? "Fiziksel davetiye tasarımı"
                : "Tek koleksiyon, bütünlüklü bir davet deneyimi."}
            </h2>
            <p>
              {item.description}{" "}
              {!physicalProduct &&
                "Tasarım; fiziksel ve dijital temas noktalarında aynı renk, tipografi ve kompozisyon dilini korur."}
            </p>
            <ul>
              <li>
                <Check />
                Düğün, nişan ve özel davetlere uyarlanabilir
              </li>
              <li>
                <Check />
                İsim, tarih ve içerik alanları kişiselleştirilebilir
              </li>
              {!physicalProduct && (
                <li>
                  <Check />
                  ShineQR koleksiyon parçalarıyla eşleşir
                </li>
              )}
            </ul>
          </div>
          <div className={styles.collectionGrid}>
            {availableSurfaces
              .slice(0, 3)
              .map(([surfaceCategory, label, key]) => (
                <Link
                  href={`/urunlerimiz/${surfaceCategory}/${slug}`}
                  key={surfaceCategory}
                >
                  <span>
                    <Image
                      src={item.surfaces[key]!}
                      alt=""
                      fill
                      sizes="220px"
                    />
                  </span>
                  <strong>{label}</strong>
                  <small>
                    Bu koleksiyonda incele <ArrowRight />
                  </small>
                </Link>
              ))}
          </div>
        </section>}
        <section className={styles.process}>
          <div>
            <p className={styles.kicker}>NASIL ÇALIŞIR?</p>
            <h2>Üç adımda size özel.</h2>
          </div>
          <ol>
            <li>
              <span>01</span>
              <strong>Tasarımı seçin</strong>
              <p>Etkinliğinizin stiline uyan koleksiyonu belirleyin.</p>
            </li>
            <li>
              <span>02</span>
              <strong>Bilgileri tamamlayın</strong>
              <p>Ürün tipine göre gerekli metin, tarih ve seçenekleri girin.</p>
            </li>
            <li>
              <span>03</span>
              <strong>Onaylayın</strong>
              <p>
                Hazırlanan önizlemeyi kontrol ederek sipariş veya yayın adımına
                geçin.
              </p>
            </li>
          </ol>
        </section>
        <Link className={styles.back} href={categoryHref}>
          <ArrowLeft /> Koleksiyona dön
        </Link>
      </main>
    </div>
  );
}

function DigitalMemoryExperienceLinks({ item }: { item: CatalogItem }) {
  const base = `/urunlerimiz/qr-wedding-paketleri/${productSlug(item.name)}`;
  const pages = [
    [
      LoaderCircle,
      "Loading Page",
      "Koleksiyonun açılış ve karşılama deneyimini inceleyin.",
      `${base}/loading`,
      item.surfaces.loading,
    ],
    [
      Images,
      "Wedding Page",
      "Misafirlerin fotoğraf, video ve mesaj yükleme akışını görün.",
      `${base}/wedding`,
      item.surfaces.wedding,
    ],
    [
      QrCode,
      "QR Kod",
      "Yatay, dikey ve karşılama tabelası kullanım alanlarını keşfedin.",
      `${base}/qr-kod`,
      item.surfaces.qrHorizontal,
    ],
  ] as const;
  return (
    <section
      className={styles.memoryPages}
      aria-label={`${item.name} Dijital Anı ürün sayfaları`}
    >
      <div>
        <p className={styles.kicker}>DİJİTAL ANI ÜRÜN SAYFALARI</p>
        <h2>{item.name} koleksiyonunun tüm deneyimini inceleyin.</h2>
      </div>
      <div>
        {pages.map(([Icon, title, text, href, image]) => (
          <Link href={href} key={title}>
            <span className={styles.memoryPageImage}>
              <Image src={image!} alt="" fill sizes="220px" />
            </span>
            <Icon />
            <span>
              <strong>{title}</strong>
              <small>{text}</small>
            </span>
            <ArrowRight />
          </Link>
        ))}
      </div>
    </section>
  );
}

function InvitationProductPreview({ theme }: { theme: InvitationTheme }) {
  const [screen, setScreen] = useState<HTMLDivElement | null>(null);
  const [play, setPlay] = useState(false);
  const content = useMemo(() => ({
    ...invitationThemePreview(theme),
    theme_id: themeKey(theme),
  }), [theme]);

  return (
    <section id="urun-deneyimi" aria-label="Davetiye önizlemesi" className={styles.invitationPreview}>
      <div className={styles.invitationDevice}>
        <div ref={setScreen} role="region" tabIndex={0} aria-label="Davetiye içeriği"
          className={styles.invitationScreen}>
          <InvitationRenderer key={String(play)} content={content} preview={!play} demo scrollRoot={screen} />
        </div>
        <Image src="/editor/phone-14-frame.png" alt="" width={2000} height={2000}
          unoptimized priority className={styles.invitationFrame} />
      </div>
      <div className={styles.previewTools}>
        <span>Telefonun içinde kaydırın</span>
        <button type="button" onClick={() => {
          screen?.scrollTo(0, 0);
          setPlay(!play);
        }}>
          {play ? <Eye size={16} /> : <Play size={16} />}
          {play ? "Kapağa dön" : "Açılışı izle"}
        </button>
      </div>
    </section>
  );
}

function CategoryExperience({
  category,
  item,
  selectedImage,
  onSelectImage,
  qrFormats,
  physicalOptions,
  physicalProduct,
  unitPriceCents,
  estimatedTotalCents,
}: {
  category: ProductCategory;
  item: CatalogItem;
  selectedImage: string;
  onSelectImage: (image: string) => void;
  qrFormats: QrFormat[];
  physicalOptions: PhysicalInvitationOptions;
  physicalProduct?: PhysicalPurchaseProduct;
  unitPriceCents: number | null;
  estimatedTotalCents: number | null;
}) {
  if (category === "dijital-davetiyeler") return <DigitalInvitationExperience item={item} />;
  if (category === "fiziksel-davetiyeler")
    return (
      <PhysicalInvitationExperience
        item={item}
        purchaseOptions={physicalOptions}
        physicalProduct={physicalProduct}
        unitPriceCents={unitPriceCents}
        estimatedTotalCents={estimatedTotalCents}
      />
    );
  if (category === "qr-kod-tasarimlari")
    return (
      <QrExperience
        formats={qrFormats}
        selectedImage={selectedImage}
        onSelectImage={onSelectImage}
      />
    );
  if (category === "wedding-ekranlari")
    return <WeddingExperience item={item} />;
  if (category === "loading-ekranlari")
    return <LoadingExperience item={item} />;
  return null;
}

function WeddingExperience({ item }: { item: CatalogItem }) {
  return (
    <section className={styles.experience} id="urun-deneyimi">
      <ExperienceHead
        kicker="MİSAFİR DENEYİMİ"
        title="QR’ı okutur, anısını sizinle paylaşır."
        text="Wedding ekranı misafirin fotoğraf ve video yükleme yolunu kısa, anlaşılır ve mobil odaklı tutar."
      />
      <div className={styles.phoneDemo}>
        <div className={styles.phone}>
          <Image
            src={item.surfaces.wedding}
            alt={`${item.name} Wedding ekranı`}
            fill
            sizes="320px"
          />
        </div>
        <ol>
          <li>
            <span>01</span>
            <div>
              <strong>QR kodu okutur</strong>
              <p>Organizasyona özel Wedding alanına ulaşır.</p>
            </div>
          </li>
          <li>
            <span>02</span>
            <div>
              <strong>İsim ve mesajını ekler</strong>
              <p>Gelin ve damada özel dileğini bırakır.</p>
            </div>
          </li>
          <li>
            <span>03</span>
            <div>
              <strong>Fotoğraf veya videosunu seçer</strong>
              <p>Telefonundaki anıları yükleme alanına ekler.</p>
            </div>
          </li>
          <li>
            <span>04</span>
            <div>
              <strong>Yüklemeyi tamamlar</strong>
              <p>Başarılı gönderim ekranıyla işlemi tamamlar.</p>
            </div>
          </li>
        </ol>
      </div>
    </section>
  );
}

function LoadingExperience({ item }: { item: CatalogItem }) {
  return (
    <section className={styles.experience} id="urun-deneyimi">
      <ExperienceHead
        kicker="AÇILIŞ DENEYİMİ"
        title="Wedding ekranından önce koleksiyonun atmosferi."
        text="İsim, tarih, monogram ve geçiş hissi Wedding tasarımıyla aynı görsel dilde hazırlanır."
      />
      <div className={styles.phoneDemo}>
        <div className={styles.phone}>
          <Image
            src={item.surfaces.loading}
            alt={`${item.name} loading ekranı`}
            fill
            sizes="320px"
          />
        </div>
        <div className={styles.settingCards}>
          <article>
            <LoaderCircle />
            <strong>Geçiş</strong>
            <p>Açılıştan Wedding ekranına kontrollü akış.</p>
          </article>
          <article>
            <Type />
            <strong>Kişisel içerik</strong>
            <p>İsim, tarih ve karşılama metni.</p>
          </article>
          <article>
            <Palette />
            <strong>Koleksiyon uyumu</strong>
            <p>Renk, tipografi ve süsleme bütünlüğü.</p>
          </article>
        </div>
      </div>
    </section>
  );
}

function DigitalInvitationExperience({ item }: { item: CatalogItem }) {
  const [brideName, setBrideName] = useState("Ela");
  const [groomName, setGroomName] = useState("Deniz");
  const [brideFamily, setBrideFamily] = useState("Yılmaz Ailesi");
  const [groomFamily, setGroomFamily] = useState("Kaya Ailesi");
  const [eventType, setEventType] = useState("Düğün");
  const [date, setDate] = useState("2026-09-14");
  const [time, setTime] = useState("20:00");
  const [venue, setVenue] = useState("Sahil Sultan Yalısı");
  const [venueAddress, setVenueAddress] = useState("İstanbul");
  const [mapUrl, setMapUrl] = useState("");
  const [message, setMessage] = useState(
    "Bu özel günümüzde sizleri de aramızda görmekten mutluluk duyarız.",
  );
  const isAltinDamask = item.collection === "altin-damask-v1";
  const liveContent = {
    ...defaultDigitalInvitationContent,
    theme_id: "altin-damask" as const,
    bride_name: brideName || "Gelin",
    groom_name: groomName || "Damat",
    bride_family: brideFamily,
    groom_family: groomFamily,
    event_type: eventType,
    event_date: date,
    event_time: time,
    venue,
    venue_address: venueAddress,
    map_url: mapUrl,
    message,
    loading_style: "none" as const,
    gallery_images: [
      "/digital-invitation/botanical/gallery-1.jpg",
      "/digital-invitation/botanical/gallery-2.jpg",
      "/digital-invitation/botanical/gallery-3.jpg",
    ],
  };

  return (
    <section className={styles.editorExperience} id="urun-deneyimi">
      <ExperienceHead
        kicker="CANLI KİŞİSELLEŞTİRME"
        title="Bilgileri girin, davetiyeyi aynı anda görün."
        text="Düzenleme alanı ve telefon önizlemesi aynı ekranda tutularak seçimlerin sonucu anında görünür."
      />
      <div className={styles.editorShell}>
        <div className={styles.editorFields}>
          <div className={styles.editorSectionTitle}>
            <span>01</span>
            <div>
              <strong>Çift bilgileri</strong>
              <small>
                Davetiyede görünecek çift, aile ve etkinlik bilgileri
              </small>
            </div>
          </div>
          <div className={styles.twoFields}>
            <label>
              Gelin adı
              <input
                value={brideName}
                onChange={(event) => setBrideName(event.target.value)}
              />
            </label>
            <label>
              Damat adı
              <input
                value={groomName}
                onChange={(event) => setGroomName(event.target.value)}
              />
            </label>
          </div>
          <div className={styles.twoFields}>
            <label>
              Gelin ailesi
              <input
                value={brideFamily}
                onChange={(event) => setBrideFamily(event.target.value)}
              />
            </label>
            <label>
              Damat ailesi
              <input
                value={groomFamily}
                onChange={(event) => setGroomFamily(event.target.value)}
              />
            </label>
          </div>
          <label>
            Davet türü
            <select
              value={eventType}
              onChange={(event) => setEventType(event.target.value)}
            >
              <option>Düğün</option>
              <option>Nikâh</option>
              <option>Nişan</option>
              <option>Kına gecesi</option>
              <option>Sünnet</option>
              <option>Diğer</option>
            </select>
          </label>
          <div className={styles.twoFields}>
            <label>
              Tarih
              <input
                type="date"
                value={date}
                onChange={(event) => setDate(event.target.value)}
              />
            </label>
            <label>
              Saat
              <input
                type="time"
                value={time}
                onChange={(event) => setTime(event.target.value)}
              />
            </label>
          </div>
          <label>
            Mekân adı
            <input
              value={venue}
              onChange={(event) => setVenue(event.target.value)}
            />
          </label>
          <label>
            Mekân adresi
            <textarea
              value={venueAddress}
              onChange={(event) => setVenueAddress(event.target.value)}
            />
          </label>
          <label>
            Yol tarifi bağlantısı <small>(isteğe bağlı)</small>
            <input
              type="url"
              inputMode="url"
              placeholder="https://maps.google.com/..."
              value={mapUrl}
              onChange={(event) => setMapUrl(event.target.value)}
            />
          </label>
          <label>
            Davet metni
            <textarea
              value={message}
              onChange={(event) => setMessage(event.target.value)}
            />
          </label>
          <div className={styles.editorToggles}>
            <span>
              <CalendarDays /> Takvime ekle <b>Açık</b>
            </span>
            <span>
              <MapPin /> Yol tarifi{" "}
              <b>{mapUrl ? "Açık" : "Bağlantı bekliyor"}</b>
            </span>
            <span>
              <Images /> Galeri <b>Açık</b>
            </span>
          </div>
        </div>
        <div className={styles.livePreview}>
          <span>CANLI ÖNİZLEME</span>
          <div className={styles.previewPhone}>
            {isAltinDamask ? (
              <div className={styles.previewLive}>
                <InvitationRenderer content={liveContent} preview />
              </div>
            ) : (
              <Image
                src={item.surfaces.invitation}
                alt={`${item.name} dijital davetiye`}
                fill
                sizes="300px"
              />
            )}
          </div>
          <div className={styles.previewCaption}>
            <strong>
              {[brideName, groomName].filter(Boolean).join(" & ") ||
                "İsimleriniz"}
            </strong>
            <span>
              {date || "Etkinlik tarihi"} · {venue || "Mekân"}
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}

function PhysicalInvitationExperience({
  item,
  purchaseOptions,
  physicalProduct,
  unitPriceCents,
  estimatedTotalCents,
}: {
  item: CatalogItem;
  purchaseOptions: PhysicalInvitationOptions;
  physicalProduct?: PhysicalPurchaseProduct;
  unitPriceCents: number | null;
  estimatedTotalCents: number | null;
}) {
  const router = useRouter();
  const [onboardingOpen, setOnboardingOpen] = useState(false);
  const [currentStep, setCurrentStep] = useState(0);
  const [form, setForm] = useState({
    eventType: "Düğün",
    brideName: "",
    brideSurname: "",
    groomName: "",
    groomSurname: "",
    brideFatherName: "",
    brideMotherName: "",
    groomFatherName: "",
    groomMotherName: "",
    eventDate: "",
    eventTime: "",
    venue: "",
    venuePhone: "",
    address: "",
    hennaDate: "",
    hennaTime: "",
    hennaVenue: "",
    hennaPhone: "",
    hennaAddress: "",
    childName: "",
    childMotherName: "",
    childFatherName: "",
    invitationText: "",
    orderNote: "",
  });
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const invitationQuantity = Number(purchaseOptions.quantity) || 0;
  const formatPhysicalPrice = physicalProduct
    ? formatPhysicalCents
    : (cents: number) => memoryMoney.format(cents / 100);

  useEffect(() => {
    const openFromHash = () => {
      if (window.location.hash === "#urun-deneyimi") setOnboardingOpen(true);
    };
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, []);

  const update = (field: keyof typeof form, value: string) => {
    setForm((current) => ({ ...current, [field]: value }));
    setError("");
  };

  async function saveAndAddToCart(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;
    setPending(true);
    setError("");
    try {
      await api("/cart", {
        method: "POST",
        body: JSON.stringify({
          product_category: "fiziksel-davetiyeler",
          product_slug: physicalProduct?.slug ?? item.collection,
          collection_id: item.collection,
          invitation_print: purchaseOptions.invitationPrint,
          envelope_print: purchaseOptions.envelopePrint,
          event_type: form.eventType,
          bride_name: form.brideName,
          bride_surname: form.brideSurname,
          groom_name: form.groomName,
          groom_surname: form.groomSurname,
          bride_father_name: form.brideFatherName,
          bride_mother_name: form.brideMotherName,
          groom_father_name: form.groomFatherName,
          groom_mother_name: form.groomMotherName,
          event_date: form.eventDate,
          event_time: form.eventTime,
          venue: form.venue,
          venue_phone: form.venuePhone,
          address: form.address,
          henna_date: form.hennaDate,
          henna_time: form.hennaTime,
          henna_venue: form.hennaVenue,
          henna_phone: form.hennaPhone,
          henna_address: form.hennaAddress,
          child_name: form.childName,
          child_mother_name: form.childMotherName,
          child_father_name: form.childFatherName,
          invitation_text: form.invitationText,
          invitation_quantity: invitationQuantity || null,
          order_note: form.orderNote,
        }),
      });
      router.push("/sepet");
      router.refresh();
    } catch (reason) {
      if (reason instanceof ApiError && reason.status === 401) {
        router.push(
          `/auth?next=${encodeURIComponent(window.location.pathname)}`,
        );
        return;
      }
      setError(
        reason instanceof Error
          ? reason.message
          : "Fiziksel davetiye sepete eklenemedi.",
      );
    } finally {
      setPending(false);
    }
  }

  const closeOnboarding = () => {
    setOnboardingOpen(false);
    window.history.replaceState(
      null,
      "",
      `${window.location.pathname}${window.location.search}`,
    );
  };

  if (!onboardingOpen)
    return <span className={styles.invitationModalAnchor} id="urun-deneyimi" />;

  return (
    <section
      className={styles.invitationModalBackdrop}
      id="urun-deneyimi"
      role="dialog"
      aria-modal="true"
      aria-labelledby="invitation-modal-title"
    >
      <div className={styles.invitationModal}>
        <div className={styles.invitationModalTitle}>
          <div>
            <span>DAVETİYE BİLGİLERİ</span>
            <h2 id="invitation-modal-title">Baskı bilgilerini gir</h2>
          </div>
          <button
            type="button"
            onClick={closeOnboarding}
            aria-label="Davetiye bilgilerini kapat"
          >
            <X />
          </button>
        </div>
        <form className={styles.formSteps} onSubmit={saveAndAddToCart}>
          <header className={styles.onboardingHeader}>
            <div>
              <span>DAVETİYE BİLGİLERİ</span>
              <strong>Adım {currentStep + 1} / 3</strong>
            </div>
            <ol aria-label="Form ilerleme durumu">
              {["Kişiler", "Etkinlik", "Notlar"].map((label, index) => (
                <li
                  key={label}
                  data-active={index === currentStep || undefined}
                  data-complete={index < currentStep || undefined}
                >
                  <i>{index + 1}</i>
                  <span>{label}</span>
                </li>
              ))}
            </ol>
          </header>
          {currentStep === 0 ? (
            <FormStep number="01" title="Davet türü ve kişi bilgileri">
              <div
                className={styles.choiceRow}
                role="group"
                aria-label="Davet türü"
              >
                {["Düğün", "Nişan", "Sünnet", "Diğer"].map((eventType) => (
                  <button
                    type="button"
                    key={eventType}
                    data-active={form.eventType === eventType || undefined}
                    aria-pressed={form.eventType === eventType}
                    onClick={() => update("eventType", eventType)}
                  >
                    {eventType === "Düğün" ? "Düğün & Nikâh" : eventType}
                  </button>
                ))}
              </div>
              {form.eventType === "Düğün" || form.eventType === "Nişan" ? (
                <div className={styles.formGrid}>
                  <TextField
                    label="Gelinin adı"
                    placeholder="Adı"
                    value={form.brideName}
                    onChange={(value) => update("brideName", value)}
                  />
                  <TextField
                    label="Gelinin soyadı"
                    placeholder="Soyadı"
                    value={form.brideSurname}
                    onChange={(value) => update("brideSurname", value)}
                  />
                  <TextField
                    label="Damadın adı"
                    placeholder="Adı"
                    value={form.groomName}
                    onChange={(value) => update("groomName", value)}
                  />
                  <TextField
                    label="Damadın soyadı"
                    placeholder="Soyadı"
                    value={form.groomSurname}
                    onChange={(value) => update("groomSurname", value)}
                  />
                  <fieldset className={styles.familyGroup}>
                    <legend>Gelin ailesi</legend>
                    <TextField
                      label="Baba adı"
                      placeholder="Baba adı"
                      value={form.brideFatherName}
                      onChange={(value) => update("brideFatherName", value)}
                    />
                    <TextField
                      label="Anne adı"
                      placeholder="Anne adı"
                      value={form.brideMotherName}
                      onChange={(value) => update("brideMotherName", value)}
                    />
                  </fieldset>
                  <fieldset className={styles.familyGroup}>
                    <legend>Damat ailesi</legend>
                    <TextField
                      label="Baba adı"
                      placeholder="Baba adı"
                      value={form.groomFatherName}
                      onChange={(value) => update("groomFatherName", value)}
                    />
                    <TextField
                      label="Anne adı"
                      placeholder="Anne adı"
                      value={form.groomMotherName}
                      onChange={(value) => update("groomMotherName", value)}
                    />
                  </fieldset>
                </div>
              ) : form.eventType === "Sünnet" ? (
                <div className={styles.formGrid}>
                  <TextField
                    label="Çocuğun adı soyadı"
                    placeholder="Adı ve soyadı"
                    value={form.childName}
                    onChange={(value) => update("childName", value)}
                  />
                  <TextField
                    label="Çocuğun anne adı"
                    placeholder="Anne adı"
                    value={form.childMotherName}
                    onChange={(value) => update("childMotherName", value)}
                  />
                  <TextField
                    label="Çocuğun baba adı"
                    placeholder="Baba adı"
                    value={form.childFatherName}
                    onChange={(value) => update("childFatherName", value)}
                  />
                </div>
              ) : (
                <label className={styles.fullField}>
                  Metin
                  <textarea
                    value={form.invitationText}
                    onChange={(event) =>
                      update("invitationText", event.target.value)
                    }
                  />
                </label>
              )}
            </FormStep>
          ) : null}
          {currentStep === 1 ? (
            <FormStep number="02" title="Davet ve salon bilgileri">
              {form.eventType === "Düğün" || form.eventType === "Nişan" ? (
                <div className={styles.formGrid}>
                  <label className={styles.fullField}>
                    Davetiye metni
                    <Link
                      className={styles.exampleTextsLink}
                      href="/davetiye-metinleri"
                      target="_blank"
                    >
                      Örnek metinler için tıklayın <ArrowRight />
                    </Link>
                    <textarea
                      placeholder="Davet metninizi yazın"
                      value={form.invitationText}
                      onChange={(event) =>
                        update("invitationText", event.target.value)
                      }
                    />
                  </label>
                  <fieldset className={styles.eventDetailGroup}>
                    <legend>Kına gecesi bilgileri</legend>
                    <label>
                      Kına gecesi tarihi
                      <input
                        type="date"
                        value={form.hennaDate}
                        onChange={(event) =>
                          update("hennaDate", event.target.value)
                        }
                      />
                    </label>
                    <label>
                      Kına gecesi saati
                      <input
                        type="time"
                        value={form.hennaTime}
                        onChange={(event) =>
                          update("hennaTime", event.target.value)
                        }
                      />
                    </label>
                    <TextField
                      label="Kına salonu adı"
                      placeholder="Salon adı"
                      value={form.hennaVenue}
                      onChange={(value) => update("hennaVenue", value)}
                    />
                    <TextField
                      label="Kına gecesi telefonu"
                      placeholder="Telefon"
                      type="tel"
                      value={form.hennaPhone}
                      onChange={(value) => update("hennaPhone", value)}
                    />
                    <label className={styles.fullField}>
                      Kına gecesi adresi
                      <textarea
                        value={form.hennaAddress}
                        onChange={(event) =>
                          update("hennaAddress", event.target.value)
                        }
                      />
                    </label>
                  </fieldset>
                  <fieldset className={styles.eventDetailGroup}>
                    <legend>Düğün salonu bilgileri</legend>
                    <label>
                      Düğün tarihi
                      <input
                        type="date"
                        value={form.eventDate}
                        onChange={(event) =>
                          update("eventDate", event.target.value)
                        }
                      />
                    </label>
                    <label>
                      Düğün saati
                      <input
                        type="time"
                        value={form.eventTime}
                        onChange={(event) =>
                          update("eventTime", event.target.value)
                        }
                      />
                    </label>
                    <TextField
                      label="Düğün salonu adı"
                      placeholder="Salon adı"
                      value={form.venue}
                      onChange={(value) => update("venue", value)}
                    />
                    <TextField
                      label="Düğün salonu telefonu"
                      placeholder="Telefon"
                      type="tel"
                      value={form.venuePhone}
                      onChange={(value) => update("venuePhone", value)}
                    />
                    <label className={styles.fullField}>
                      Düğün salonu adresi
                      <textarea
                        placeholder="Davet adresi"
                        value={form.address}
                        onChange={(event) =>
                          update("address", event.target.value)
                        }
                      />
                    </label>
                  </fieldset>
                </div>
              ) : form.eventType === "Sünnet" ? (
                <div className={styles.formGrid}>
                  <label>
                    Sünnet tarihi
                    <input
                      type="date"
                      value={form.eventDate}
                      onChange={(event) =>
                        update("eventDate", event.target.value)
                      }
                    />
                  </label>
                  <label>
                    Sünnet saati
                    <input
                      type="time"
                      value={form.eventTime}
                      onChange={(event) =>
                        update("eventTime", event.target.value)
                      }
                    />
                  </label>
                  <TextField
                    label="Sünnet salonu adı"
                    placeholder="Salon adı"
                    value={form.venue}
                    onChange={(value) => update("venue", value)}
                  />
                  <TextField
                    label="Sünnet salonu telefonu"
                    placeholder="Telefon"
                    type="tel"
                    value={form.venuePhone}
                    onChange={(value) => update("venuePhone", value)}
                  />
                  <label className={styles.fullField}>
                    Sünnet salonu adresi
                    <textarea
                      value={form.address}
                      onChange={(event) =>
                        update("address", event.target.value)
                      }
                    />
                  </label>
                  <label className={styles.fullField}>
                    Davetiye metni
                    <Link
                      className={styles.exampleTextsLink}
                      href="/davetiye-metinleri"
                      target="_blank"
                    >
                      Örnek metinler için tıklayın <ArrowRight />
                    </Link>
                    <textarea
                      value={form.invitationText}
                      onChange={(event) =>
                        update("invitationText", event.target.value)
                      }
                    />
                  </label>
                </div>
              ) : (
                <label className={styles.fullField}>
                  Metin
                  <textarea
                    value={form.invitationText}
                    onChange={(event) =>
                      update("invitationText", event.target.value)
                    }
                  />
                </label>
              )}
            </FormStep>
          ) : null}
          {currentStep === 2 ? (
            <FormStep number="03" title="Sipariş notları ve onay">
              <label className={styles.fullField}>
                Siparişiniz ile ilgili notlar
                <textarea
                  placeholder="Eklemek istediğiniz bilgiler"
                  value={form.orderNote}
                  onChange={(event) => update("orderNote", event.target.value)}
                />
              </label>
              <p className={styles.approvalNote}>
                <FileCheck2 /> Tasarım, üretim öncesinde onayınıza sunulacak
                şekilde hazırlanır. Kesin üretim koşulları onaylı sipariş
                içeriğinde gösterilir.
              </p>
              {invitationQuantity > 0 ? (
                <div className={styles.invitationEstimate}>
                  {unitPriceCents === null || estimatedTotalCents === null ? (
                    <>
                      <span>{invitationQuantity} adet</span>
                      <strong>Teklif ile belirlenir</strong>
                    </>
                  ) : (
                    <>
                      <span>
                        {invitationQuantity} adet ×{" "}
                        {formatPhysicalPrice(unitPriceCents)}
                      </span>
                      <strong>
                        {formatPhysicalPrice(estimatedTotalCents)}
                      </strong>
                      <small>
                        {!physicalProduct ||
                        physicalProduct.saleVatIncluded === true
                          ? "KDV dahil tahmini toplam"
                          : "Tahmini toplam"}
                      </small>
                    </>
                  )}
                </div>
              ) : null}
            </FormStep>
          ) : null}
          <div className={styles.onboardingActions}>
            <button
              type="button"
              disabled={currentStep === 0}
              onClick={() => setCurrentStep((step) => Math.max(0, step - 1))}
            >
              <ArrowLeft /> Geri
            </button>
            {currentStep < 2 ? (
              <button
                type="button"
                onClick={() => setCurrentStep((step) => Math.min(2, step + 1))}
              >
                Devam et <ArrowRight />
              </button>
            ) : null}
          </div>
          {currentStep === 2 ? (
            <div className={styles.formSubmit}>
              <button type="submit" disabled={pending}>
                <ShoppingBag />{" "}
                {pending ? "Kaydediliyor…" : "Kaydet ve sepete ekle"}
              </button>
              {error ? (
                <p className={styles.formError} role="alert">
                  {error}
                </p>
              ) : null}
            </div>
          ) : null}
        </form>
      </div>
    </section>
  );
}

function QrExperience({
  formats,
  selectedImage,
  onSelectImage,
}: {
  formats: QrFormat[];
  selectedImage: string;
  onSelectImage: (image: string) => void;
}) {
  return (
    <section className={styles.experience} id="urun-deneyimi">
      <ExperienceHead
        kicker="KULLANIM ALANI"
        title="Tek QR deneyimi, üç fiziksel format."
        text="Koleksiyonunuza uygun mevcut formatlar arasından kullanım alanınızı seçin."
      />
      <div className={styles.qrShowcase}>
        {formats.map((format) => (
          <button
            data-active={selectedImage === format.image || undefined}
            key={format.key}
            type="button"
            onClick={() => onSelectImage(format.image!)}
          >
            <span>
              <Image src={format.image!} alt="" fill sizes="240px" />
            </span>
            <strong>{format.label}</strong>
            <small>{format.detail}</small>
            <b>{selectedImage === format.image ? "Seçili" : "Görüntüle"}</b>
          </button>
        ))}
      </div>
    </section>
  );
}

function ExperienceHead({
  kicker,
  title,
  text,
}: {
  kicker: string;
  title: string;
  text: string;
}) {
  return (
    <div className={styles.experienceHead}>
      <p className={styles.kicker}>{kicker}</p>
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  );
}
function FormStep({
  number,
  title,
  children,
}: {
  number: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <span>{number}</span>
      <h3>{title}</h3>
      {children}
    </section>
  );
}
function TextField({
  label,
  placeholder,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "tel";
}) {
  return (
    <label>
      {label}
      <input
        type={type}
        placeholder={placeholder}
        value={value}
        onChange={(event) => onChange(event.target.value)}
      />
    </label>
  );
}
function SelectField({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: string[];
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label>
      {label}
      <select value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="" disabled>
          Seçim yapınız
        </option>
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    </label>
  );
}
