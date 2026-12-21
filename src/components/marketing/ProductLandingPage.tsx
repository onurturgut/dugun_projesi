import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ImageIcon,
  Layers3,
  Mail,
  Package,
  QrCode,
  Smartphone,
} from "lucide-react";
import {
  publicCatalogs as catalogs,
  productSlug,
  type ProductCategory,
} from "@/lib/product-collections";
import { notFound } from "next/navigation";
import { MarketingShell } from "./MarketingShell";
import styles from "./product-landing.module.css";

export const productLandingSlugs = [
  "wedding",
  "dijital-davetiye",
  "loading",
  "qr-kod",
  "fiziksel-davetiye",
  "paketler",
] as const;
export type ProductLandingSlug = (typeof productLandingSlugs)[number];

const landingPages = {
  wedding: {
    category: "wedding-ekranlari",
    icon: ImageIcon,
    nav: "Wedding",
    word: "WEDDING",
    eyebrow: "MİSAFİR ANI DENEYİMİ",
    title: "Gecenin bütün kareleri, tek bir Wedding ekranında.",
    lead: "Misafirler fotoğraf, video ve mesajlarını uygulama indirmeden paylaşsın; anılar size özel albümde bir araya gelsin.",
    statement: "Her misafirin gözünden başka bir an. Hepsi aynı hikâyede.",
    points: [
      "QR kodla kolay erişim",
      "Fotoğraf, video ve mesaj",
      "Kontrollü özel albüm",
    ],
    steps: [
      "Koleksiyonunuzu seçin",
      "Wedding ekranını kişiselleştirin",
      "QR kodla misafirlerinize açın",
    ],
  },
  "dijital-davetiye": {
    category: "dijital-davetiyeler",
    icon: Smartphone,
    nav: "Dijital Davetiye",
    word: "DAVET",
    eyebrow: "PAYLAŞILABİLİR DAVET",
    title: "İlk izlenim, davet telefonlarında açılırken başlar.",
    lead: "İsim, tarih, mekan ve davet metnini koleksiyonunuza uygun, paylaşılabilir bir mobil deneyimde sunun.",
    statement:
      "Davetiniz yalnızca bilgi vermesin; günün atmosferini daha başlamadan hissettirsin.",
    points: [
      "Mobil uyumlu tasarım",
      "Tarih ve mekan bilgisi",
      "Tek bağlantıyla paylaşım",
    ],
    steps: [
      "Tasarımı seçin",
      "Davet bilgilerini ekleyin",
      "Bağlantıyı sevdiklerinizle paylaşın",
    ],
  },
  loading: {
    category: "loading-ekranlari",
    icon: Layers3,
    nav: "Loading Ekranı",
    word: "AÇILIŞ",
    eyebrow: "İLK KARŞILAMA",
    title: "Wedding deneyimi, daha açılırken kendini göstersin.",
    lead: "İsimler, tarih ve koleksiyon atmosferiyle hazırlanan loading ekranı misafirleri ilk saniyeden karşılasın.",
    statement:
      "Birkaç saniyelik bekleme değil; hikâyenin zarif açılış sahnesi.",
    points: [
      "Koleksiyonla aynı tasarım",
      "İsim ve tarih alanı",
      "Akıcı ekran geçişi",
    ],
    steps: [
      "Wedding temasını eşleştirin",
      "Karşılama metnini belirleyin",
      "Akıcı geçişi önizleyin",
    ],
  },
  "qr-kod": {
    category: "qr-kod-tasarimlari",
    icon: QrCode,
    nav: "QR Kod Tasarımları",
    word: "QR",
    eyebrow: "FİZİKSEL QR KOLEKSİYONU",
    title: "Masadaki küçük bir kart, bütün anıların başlangıcı.",
    lead: "Yatay ve dikey mini QR kartlarıyla karşılama tabelasını aynı konseptte kullanın; misafiri doğru ekrana yönlendirin.",
    statement:
      "Masa kartından salon girişine kadar her temas noktası aynı hikâyeyi anlatsın.",
    points: [
      "Yatay ve dikey mini kart",
      "50 × 70 cm karşılama tabelası",
      "Wedding ekranına yönlendirme",
    ],
    steps: [
      "Kullanım formatını seçin",
      "Koleksiyonu kişiselleştirin",
      "Baskı alanlarına yerleştirin",
    ],
  },
  "fiziksel-davetiye": {
    category: "fiziksel-davetiyeler",
    icon: Mail,
    nav: "Fiziksel Davetiye",
    word: "DAVETİYE",
    eyebrow: "BASKILI DAVETİYE",
    title: "Düğününüzün hissi, ilk dokunuşta başlasın.",
    lead: "Davetiye, zarf ve baskı detaylarını dijital koleksiyonunuzla aynı görsel kimlik içinde tamamlayın.",
    statement:
      "Misafirin elinde kalan ilk hatıra, bütün koleksiyonun başlangıç parçası olsun.",
    points: ["Davetiye ve zarf", "Kişisel davet metni", "Baskı öncesi onay"],
    steps: [
      "Davetiye modelini seçin",
      "Organizasyon bilgilerini iletin",
      "Üretim öncesi tasarımı onaylayın",
    ],
  },
  paketler: {
    category: "paketler",
    icon: Package,
    nav: "Paketler",
    word: "BÜTÜN",
    eyebrow: "TAM SHINEQR DENEYİMİ",
    title: "Tek tek ürünler değil, baştan sona tasarlanmış bir deneyim.",
    lead: "Wedding, loading, davetiye ve QR temas noktalarını aynı koleksiyonda birlikte değerlendirin.",
    statement:
      "Dijital ve fiziksel bütün parçalar aynı tasarım dilinde buluşsun.",
    points: [
      "Uyumlu ürün koleksiyonu",
      "Fiziksel ve dijital yüzeyler",
      "Tek sunumda bütün deneyim",
    ],
    steps: [
      "Koleksiyonu keşfedin",
      "İhtiyacınız olan ürünleri belirleyin",
      "Size uygun kapsamı görüşün",
    ],
  },
} satisfies Record<
  ProductLandingSlug,
  {
    category: ProductCategory;
    icon: typeof Smartphone;
    nav: string;
    word: string;
    eyebrow: string;
    title: string;
    lead: string;
    statement: string;
    points: readonly [string, string, string];
    steps: readonly [string, string, string];
  }
>;

export function HomeProductLandingGrid() {
  const availableCards = productLandingSlugs.flatMap((slug) => {
    const page = landingPages[slug];
    const item = catalogs[page.category].items[0];
    return item ? [{ slug, page, item }] : [];
  });
  if (availableCards.length === 0) return null;
  return (
    <section className={styles.homeGridSection}>
      <div className={styles.homeGridHeading}>
        <p>SHINEQR ÜRÜN DENEYİMLERİ</p>
        <h2>
          Her ürünün ayrı bir hikâyesi, hepsinin ortak bir tasarım dili var.
        </h2>
        <span>
          Ürünün nasıl çalıştığını keşfedin, tasarım koleksiyonlarını inceleyin
          ve size uygun deneyime ilerleyin.
        </span>
      </div>
      <div className={styles.homeGrid}>
        {availableCards.map(({ slug, page, item }, index) => {
          const Icon = page.icon;
          const href =
            slug === "loading" || slug === "wedding" || slug === "qr-kod"
              ? "/urunlerimiz"
              : `/deneyimler/${slug}`;
          return (
            <Link href={href} className={styles.homeCard} key={slug}>
              <span className={styles.homeCardIndex}>0{index + 1}</span>
              <div className={styles.homeCardVisual}>
                <Image
                  src={item.image}
                  alt=""
                  fill
                  sizes="(max-width: 760px) 80vw, 30vw"
                />
              </div>
              <div className={styles.homeCardCopy}>
                <Icon aria-hidden="true" />
                <h3>{page.nav}</h3>
                <p>{page.eyebrow}</p>
                <ArrowRight aria-hidden="true" />
              </div>
            </Link>
          );
        })}
      </div>
    </section>
  );
}

export function ProductLandingPage({ slug }: { slug: ProductLandingSlug }) {
  const page = landingPages[slug];
  const catalog = catalogs[page.category];
  const [featured, ...supporting] = catalog.items;
  if (!featured) notFound();
  const categoryHref = `/urunlerimiz/${page.category}`;
  return (
    <MarketingShell>
      <main
        className={styles.page}
        style={
          {
            "--landing-accent": featured.accent || "#a67b38",
          } as React.CSSProperties
        }
      >
        <section className={styles.hero}>
          <span className={styles.heroWord} aria-hidden="true">
            {page.word}
          </span>
          <div className={styles.heroCopy}>
            <p>{page.eyebrow}</p>
            <h1>{page.title}</h1>
            <span>{page.lead}</span>
            <div>
              <Link href={categoryHref}>
                Tasarımları keşfet <ArrowRight />
              </Link>
              <a href="#nasil-calisir">Nasıl çalışır?</a>
            </div>
          </div>
          <div className={styles.scene}>
            <div className={styles.mainObject}>
              <Image
                src={featured.image}
                alt={`${featured.name} ${page.nav} tasarımı`}
                fill
                priority
                sizes="(max-width: 800px) 78vw, 42vw"
              />
              <strong>{featured.name}</strong>
            </div>
            {supporting.slice(0, 2).map((item, index) => (
              <div
                className={styles.floatingObject}
                data-position={index + 1}
                key={item.name}
              >
                <Image src={item.image} alt="" fill sizes="150px" />
                <span>{item.name}</span>
              </div>
            ))}
          </div>
        </section>
        <nav className={styles.landingNav} aria-label="Ürün deneyimleri">
          {productLandingSlugs.map((item) => (
            <Link
              data-active={item === slug || undefined}
              href={`/deneyimler/${item}`}
              key={item}
            >
              {landingPages[item].nav}
            </Link>
          ))}
        </nav>
        <section className={styles.statement}>
          <p>{page.eyebrow}</p>
          <h2>{page.statement}</h2>
          <div>
            {page.points.map((point) => (
              <span key={point}>
                <Check />
                {point}
              </span>
            ))}
          </div>
        </section>
        <section className={styles.process} id="nasil-calisir">
          <header>
            <p>ÜÇ ADIMDA</p>
            <h2>Fikirden hazır deneyime.</h2>
          </header>
          <div>
            {page.steps.map((step, index) => (
              <article key={step}>
                <span>0{index + 1}</span>
                <h3>{step}</h3>
              </article>
            ))}
          </div>
        </section>
        <section className={styles.collection}>
          <header>
            <p>KOLEKSİYONLAR</p>
            <h2>Tarzınıza uygun tasarımı bulun.</h2>
            <Link href={categoryHref}>
              Tüm tasarımları görün <ArrowRight />
            </Link>
          </header>
          <div>
            {catalog.items.slice(0, 3).map((item) => (
              <Link
                href={`${categoryHref}/${productSlug(item.name)}`}
                key={item.name}
              >
                <div>
                  <Image
                    src={item.image}
                    alt={`${item.name} önizlemesi`}
                    fill
                    sizes="(max-width: 760px) 85vw, 30vw"
                  />
                </div>
                <span>{item.style}</span>
                <h3>{item.name}</h3>
              </Link>
            ))}
          </div>
        </section>
        <section className={styles.finalCta}>
          <p>{page.eyebrow}</p>
          <h2>Hikâyenize uygun koleksiyonu birlikte seçelim.</h2>
          <div>
            <Link href={categoryHref}>
              Koleksiyonu keşfet <ArrowRight />
            </Link>
            <Link href="/iletisim">Bize ulaşın</Link>
          </div>
        </section>
      </main>
    </MarketingShell>
  );
}
