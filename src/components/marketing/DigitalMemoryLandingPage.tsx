import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  ImageUp,
  LoaderCircle,
  LockKeyhole,
  MessageSquare,
  MonitorSmartphone,
  Palette,
  Play,
  Printer,
  QrCode,
  Share2,
  Smartphone,
  Type,
  UploadCloud,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { productSlug, type CatalogItem } from "@/lib/product-collections";
import { MarketingShell } from "./MarketingShell";
import styles from "./digital-memory-landing.module.css";

export type DigitalMemoryLandingSlug = "loading" | "wedding" | "qr-kod";

const pages = {
  loading: {
    category: "loading-ekranlari" as const,
    label: "LOADING PAGE",
    title: "İlk saniyeden koleksiyonunuza ait.",
    lead: "Wedding deneyimi açılırken isimleri, tarihi ve koleksiyon atmosferini karşılayan kısa başlangıç ekranı.",
    imageKey: "loading" as const,
    features: [
      [LoaderCircle, "Akıcı açılış", "Wedding ekranına zarif geçiş"],
      [Type, "İsim ve tarih", "Kişisel karşılama"],
      [Palette, "Koleksiyon uyumu", "Aynı renk ve tipografi"],
      [Smartphone, "Mobil öncelikli", "Farklı ekranlara uyum"],
    ] satisfies readonly (readonly [LucideIcon, string, string])[],
  },
  wedding: {
    category: "wedding-ekranlari" as const,
    label: "WEDDING PAGE",
    title: "Her misafirin gözünden başka bir an.",
    lead: "Misafirlerinizin fotoğraf ve videolarını, isimlerini ve size özel mesajlarını tek bir mobil deneyim üzerinden paylaşmasını sağlar.",
    imageKey: "wedding" as const,
    features: [
      [UploadCloud, "Fotoğraf ve video", "Misafir yükleme alanı"],
      [MessageSquare, "İsim ve mesaj", "Size özel dilekler"],
      [Smartphone, "Mobil uyumlu", "Telefon odaklı deneyim"],
      [LockKeyhole, "Kontrollü erişim", "Organizasyona özel alan"],
    ] satisfies readonly (readonly [LucideIcon, string, string])[],
  },
  "qr-kod": {
    category: "qr-kod-tasarimlari" as const,
    label: "QR KOD",
    title: "Tek QR deneyimi, üç fiziksel format.",
    lead: "Misafirleri Wedding Page alanına yönlendiren masa kartları ve karşılama tabelası, koleksiyonla aynı görsel dilde hazırlanır.",
    imageKey: "qrHorizontal" as const,
    features: [
      [QrCode, "Okut ve yükle", "Wedding alanına hızlı erişim"],
      [Printer, "Baskıya uygun", "Fiziksel kullanım yüzeyleri"],
      [Palette, "Koleksiyon uyumu", "Tek ve tutarlı tasarım"],
      [MonitorSmartphone, "Mobil yönlendirme", "Telefonla kolay erişim"],
    ] satisfies readonly (readonly [LucideIcon, string, string])[],
  },
};

const experienceLinks = [
  ["loading", "Loading Page"],
  ["wedding", "Wedding Page"],
  ["qr-kod", "QR Kod"],
] as const;

export function DigitalMemoryLandingPage({
  slug,
  item,
}: {
  slug: DigitalMemoryLandingSlug;
  item: CatalogItem;
}) {
  const page = pages[slug];
  const categoryHref = "/urunlerimiz/qr-wedding-paketleri";
  const detailHref = `${categoryHref}/${productSlug(item.name)}`;
  const heroImage = item.surfaces[page.imageKey] ?? item.image;

  return (
    <MarketingShell>
      <main
        className={styles.page}
        style={{ "--memory-accent": item.accent } as React.CSSProperties}
      >
        <nav className={styles.productNav} aria-label="Dijital Anı ürünleri">
          <Link href={detailHref}>{item.name}</Link>
          <div>
            {experienceLinks.map(([href, label]) => (
              <Link
                data-active={href === slug || undefined}
                href={`${detailHref}/${href}`}
                key={href}
              >
                {label}
              </Link>
            ))}
          </div>
        </nav>

        <section className={styles.hero}>
          <div className={styles.heroVisual}>
            <span>{item.style}</span>
            <Image
              src={heroImage}
              alt={`${item.name} ${page.label} önizlemesi`}
              fill
              priority
              sizes="(max-width: 900px) 100vw, 48vw"
            />
            {slug === "loading" && !item.loadingPreview ? (
              <small>
                Canlı geçiş önizlemesi sonraki aşamada bu alanda çalışacak.
              </small>
            ) : null}
          </div>
          <div className={styles.heroCopy}>
            <p>{page.label}</p>
            <h1>{item.name}</h1>
            <h2>{page.title}</h2>
            <span>{item.description}</span>
            <p className={styles.lead}>{page.lead}</p>
            <div className={styles.featureStrip}>
              {page.features.map(([Icon, title, text]) => (
                <article key={title}>
                  <Icon aria-hidden="true" />
                  <strong>{title}</strong>
                  <small>{text}</small>
                </article>
              ))}
            </div>
            <div className={styles.actions}>
              <Link href="#urun-deneyimi">
                {slug === "loading"
                  ? (item.loadingPreview ? "Canlı önizlemeyi izle" : "Geçişi incele")
                  : slug === "wedding"
                    ? "Misafir deneyimi"
                    : "Kullanım alanları"}
                <ArrowRight />
              </Link>
              <Link href={detailHref}>
                <Play />
                Bu tasarımı incele
              </Link>
            </div>
            <small className={styles.policy}>
              Kesin kapsam ve kullanım hakları seçilen paketinizin onaylı
              içeriğine göre belirlenir.
            </small>
          </div>
        </section>

        {slug === "loading" ? <LoadingExperience image={heroImage} preview={item.loadingPreview} /> : null}
        {slug === "wedding" ? <WeddingExperience image={heroImage} /> : null}
        {slug === "qr-kod" ? (
          <QrExperience item={item} detailHref={detailHref} />
        ) : null}

        <section className={styles.collectionCta}>
          <p>DİJİTAL ANI KOLEKSİYONLARI</p>
          <h2>Aynı tasarım dili, bütün temas noktalarında.</h2>
          <div>
            <Link href={categoryHref}>
              Tüm tasarımları keşfet <ArrowRight />
            </Link>
            <Link href="/urunlerimiz">Paketleri karşılaştır</Link>
          </div>
        </section>
      </main>
    </MarketingShell>
  );
}

function LoadingExperience({
  image,
  preview,
}: {
  image: string;
  preview?: CatalogItem["loadingPreview"];
}) {
  const steps = [
    [
      "01",
      "Koleksiyon açılır",
      "Misafir QR koddan Wedding Page alanına ulaşır.",
    ],
    [
      "02",
      "Kişisel karşılama görünür",
      "İsimler, tarih ve seçilen kısa mesaj ekrana gelir.",
    ],
    [
      "03",
      "Geçiş tamamlanır",
      "Loading Page yerini misafir yükleme deneyimine bırakır.",
    ],
  ] as const;
  return (
    <section className={styles.experience} id="urun-deneyimi">
      <header>
        <p>GEÇİŞ DENEYİMİ</p>
        <h2>Kısa, kişisel ve koleksiyonla tamamen uyumlu.</h2>
        <span>
          {preview
            ? "Yükleme animasyonunu ve Wedding ekranına geçişi videoda izleyin."
            : "Şimdilik koleksiyon görseli kullanılan bu alan, canlı önizleme hazır olduğunda geçişi doğrudan oynatacak."}
        </span>
      </header>
      <div className={styles.loadingGrid}>
        {preview ? (
          <div className={styles.videoPreview}>
            <video
              aria-label="Loading Page açılış videosu"
              controls
              playsInline
              muted
              preload="none"
              poster={preview.poster}
              width={preview.width}
              height={preview.height}
            >
              <source src={preview.video} type="video/mp4" />
              <a href={preview.video}>Açılış videosunu aç</a>
            </video>
          </div>
        ) : (
          <div className={styles.previewCard}>
            <Image
              src={image}
              alt="Loading Page geçiş önizlemesi"
              fill
              sizes="(max-width: 800px) 90vw, 42vw"
            />
            <span>
              <LoaderCircle />
              Canlı önizleme yakında
            </span>
          </div>
        )}
        <div className={styles.stepList}>
          {steps.map(([number, title, text]) => (
            <article key={number}>
              <b>{number}</b>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function WeddingExperience({ image }: { image: string }) {
  const steps = [
    [
      QrCode,
      "QR kodu okutur",
      "Organizasyona özel Wedding Page alanına ulaşır.",
    ],
    [
      MessageSquare,
      "İsim ve mesajını ekler",
      "Gelin ve damada özel dileğini bırakır.",
    ],
    [
      ImageUp,
      "Fotoğraf veya videosunu seçer",
      "Telefonundaki anıları yükleme alanına ekler.",
    ],
    [
      CheckCircle2,
      "Yüklemeyi tamamlar",
      "Başarılı gönderim ekranıyla işlemi tamamlar.",
    ],
  ] as const;
  return (
    <section className={styles.experience} id="urun-deneyimi">
      <header>
        <p>MİSAFİR DENEYİMİ</p>
        <h2>Dört adımda anılar ortak albümde.</h2>
        <span>
          Uygulama indirmeden, telefon tarayıcısı üzerinden anlaşılır ve hızlı
          bir paylaşım akışı.
        </span>
      </header>
      <div className={styles.weddingGrid}>
        <div className={styles.phoneStage}>
          <Image
            src={image}
            alt="Wedding Page misafir yükleme ekranı"
            fill
            sizes="(max-width: 800px) 90vw, 38vw"
          />
        </div>
        <div className={styles.stepList}>
          {steps.map(([Icon, title, text], index) => (
            <article key={title}>
              <b>0{index + 1}</b>
              <Icon aria-hidden="true" />
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

function QrExperience({
  item,
  detailHref,
}: {
  item: CatalogItem;
  detailHref: string;
}) {
  const formats = [
    [
      item.surfaces.qrHorizontal,
      "Yatay Mini QR",
      "9 × 16 cm",
      "Masa üstünde geniş kompozisyon ve kolay tarama için kullanılır.",
    ],
    [
      item.surfaces.qrVertical,
      "Dikey Mini QR",
      "10 × 16 cm",
      "Dar masa düzenlerinde güçlü, dikey bir bilgilendirme yüzeyi sunar.",
    ],
    [
      item.surfaces.welcome,
      "Karşılama Tabelası",
      "50 × 70 cm",
      "Salon girişinde misafirleri karşılar ve Wedding Page alanına yönlendirir.",
    ],
  ].filter((format): format is [string, string, string, string] =>
    Boolean(format[0]),
  );
  return (
    <section className={styles.experience} id="urun-deneyimi">
      <header>
        <p>KULLANIM ALANLARI</p>
        <h2>Tek QR deneyimi, üç fiziksel format.</h2>
        <span>
          Koleksiyonunuza ve mekândaki kullanım noktasına uygun formatı seçin.
        </span>
        {item.conceptQr ? (
          <span>Görsellerdeki QR kodları örnektir. Baskıda etkinliğe özel yükleme adresinin QR kodu kullanılır.</span>
        ) : null}
      </header>
      <div className={styles.formatGrid}>
        {formats.map(([image, title, size, text]) => (
          <article key={title}>
            <div>
              <Image
                src={image}
                alt={`${item.name} ${title}`}
                fill
                sizes="(max-width: 700px) 90vw, 30vw"
              />
            </div>
            <h3>{title}</h3>
            <small>{size}</small>
            <p>{text}</p>
            <Link href={detailHref}>
              Ürün detayına dön <Share2 />
            </Link>
          </article>
        ))}
      </div>
    </section>
  );
}
