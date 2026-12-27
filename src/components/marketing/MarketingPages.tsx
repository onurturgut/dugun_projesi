import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowRight,
  Building2,
  Camera,
  CheckCircle2,
  Download,
  Heart,
  ImageIcon,
  LayoutDashboard,
  QrCode,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
} from "lucide-react";
import {
  ContactForm,
  FaqList,
} from "./Interactive";
import {
  CtaBand,
  MarketingShell,
  PageHero,
  SectionHeading,
} from "./MarketingShell";
import { features, useCases } from "./data";
import styles from "./marketing.module.css";
import { HomePartnerStrip } from "./HomePartnerStrip";
import { HomeBusinessDiscovery } from "./HomeBusinessDiscovery";
import { HomeInvitationGallery, HomePhoneShowcase } from "./HomePhoneShowcase";
import { HomeSteps } from "./HomeSteps";
import { HomePhysicalInvitations } from "./HomePhysicalInvitations";
import {
  GIB,
  packageStorageLimit,
  type PackageCode,
} from "@/lib/commercial-policy";
import type { PackageConfiguration, PhotographerPackageConfiguration } from "@/lib/models";
import { db } from "@/lib/server/db";
import { currentPackages, currentPhotographerPackage } from "@/lib/server/pricing";
import uploadWedding from "../../../shineqr_planlama/düzenleme24_10/fotograf_ve_videolari_yukleyin.png";
import createEvent from "../../../shineqr_planlama/düzenleme24_10/organizasyonunu_olustur.png";

const featureIcons = [
  QrCode,
  Camera,
  ImageIcon,
  ShieldCheck,
  Sparkles,
  Download,
  Smartphone,
  Heart,
  ShieldCheck,
  LayoutDashboard,
];

function PhotographerPackageCard({ photographerPackage }: { photographerPackage: PhotographerPackageConfiguration }) {
  return (
    <section className={styles.photographerPackage}>
      <div className={styles.photographerPackageCopy}>
        <p className={styles.eyebrow}>PROFESYONEL ÇEKİM</p>
        <h3>{photographerPackage.name}</h3>
        <p className={styles.lead}>
          Özel gününüz profesyonelce çekilsin, fotoğraflarınız ShineQR
          üzerinden güvenle teslim edilsin.
        </p>
        <div className={styles.photographerPackagePrice}>
          {new Intl.NumberFormat("tr-TR", {
            style: "currency",
            currency: "TRY",
            maximumFractionDigits: 0,
          }).format(photographerPackage.grossPriceCents / 100)}
          <small>KDV dahil</small>
        </div>
        <Link className={styles.primary} href="/fotografci-paketi">
          Fotoğrafçı Paketini İncele <ArrowRight size={17} />
        </Link>
      </div>
      <ul className={styles.photographerPackageFeatures}>
        <li><Camera size={18} />Profesyonel fotoğrafçı</li>
        <li><Sparkles size={18} />Organizasyona özel çekim</li>
        <li><ImageIcon size={18} />Dijital teslim</li>
        <li><CheckCircle2 size={18} />Teslimat takibi</li>
        <li><Download size={18} />Toplu indirme</li>
        <li><ShieldCheck size={18} />12 ay saklama</li>
        <li className={styles.photographerPackageNote}>Bağımsız olarak satın alınır.</li>
      </ul>
    </section>
  );
}

export function HomePage() {
  return (
    <MarketingShell>
      <section className={styles.premiumHero}>
        <HomePhoneShowcase>
        <div className={styles.heroCopy}>
          <p className={styles.eyebrow}>
            DÜĞÜN VE ETKİNLİKLER İÇİN DİJİTAL ANI DENEYİMİ
          </p>
          <h1>
            Bir gün.
            <br />
            Binlerce anı.
          </h1>
          <p className={styles.lead}>
            Dijital davetiyenizi paylaşın. Misafirleriniz QR kodla fotoğraf
            ve videolarını size özel albüme yüklesin.
          </p>
          <div className={styles.heroActions}>
            <Link href="/auth" className={styles.primary}>
              Etkinliğim İçin Başla <ArrowRight size={17} />
            </Link>
            <Link href="/isletmeler-icin" className={styles.ghost}>
              İşletmem İçin İncele
            </Link>
          </div>
          <div className={styles.perks}>
            <span>
              <CheckCircle2 size={15} /> Uygulama gerekmez
            </span>
            <span>
              <CheckCircle2 size={15} /> Misafir hesabı gerekmez
            </span>
            <span>
              <CheckCircle2 size={15} /> Tüm anılar tek albümde
            </span>
          </div>
          <a className={styles.heroScrollCue} href="#telefonlar">
            <span>Kaydır</span><i aria-hidden="true" />
          </a>
        </div>
        </HomePhoneShowcase>
      </section>
      <HomePartnerStrip />
      <HomeBusinessDiscovery />
      <HomeSteps />
      <HomeInvitationGallery />
      <HomePhysicalInvitations />
      <CtaBand />
    </MarketingShell>
  );
}

export function HowPage() {
  const rows = [
    { title: "Etkinliğini oluştur", text: "İşletme ya da organizasyon sahibi panelden etkinlik tarihini, çift adlarını ve erişim süresini belirler.", image: createEvent },
    { title: "QR kodunu paylaş", text: "Oluşturulan QR kod, seçtiğiniz mini kart tasarımıyla basılır veya dijital davetlerde paylaşılır.", image: "/marketing/qr-scan-wedding-cards.png" },
    { title: "Fotoğraf ve videoları yükleyin", text: "Misafirler tarayıcıdan içeriklerini gönderir; siz albümden görüntüler ve topluca indirirsiniz.", image: uploadWedding },
  ];
  return (
    <MarketingShell>
      <PageHero
        eyebrow="SADECE ÜÇ ADIM"
        title="Nasıl çalışır?"
        description="QR koddan özel albüme uzanan zahmetsiz ve güvenli bir anı akışı."
        image="/marketing/qr-scan-wedding-cards.png"
      />
      <section className={styles.section}>
        <div className={styles.editorialSteps}>
          {rows.map(({ title, text, image }, i) => (
            <article className={styles.editorialStep} key={title}>
              <div>
                <span className={styles.stepNumber}>0{i + 1}</span>
                <h2>{title}</h2>
                <p>{text}</p>
              </div>
              <div className={styles.editorialPhoto}>
                <Image className={styles.editorialPhotoDesktop} src={image} alt={`${title} adımı`} fill sizes="(max-width: 760px) 1px, 52vw" />
                <Image className={styles.editorialPhotoMobile} src={image} alt={`${title} mobil görünümü`} fill sizes="(max-width: 760px) 92vw, 1px" />
              </div>
            </article>
          ))}
        </div>
      </section>
      <section className={`${styles.section} ${styles.soft}`}>
        <SectionHeading
          title="Misafir deneyimi"
          text="Uygulama indirmeden, hesap oluşturmadan, saniyeler içinde."
        />
        <div className={styles.featureGrid}>
          {features.slice(0, 5).map(([t, d], i) => {
            const Icon = featureIcons[i];
            return (
              <article className={styles.featureCard} key={t}>
                <div className={styles.featureIcon}>
                  <Icon size={20} />
                </div>
                <h3>{t}</h3>
                <p>{d}</p>
              </article>
            );
          })}
        </div>
      </section>
      <CtaBand />
    </MarketingShell>
  );
}

export function FeaturesPage() {
  return (
    <MarketingShell>
      <PageHero
        eyebrow="HER ANI İÇİN TASARLANDI"
        title="Özellikler"
        description="Kullanımı kolay, teması size özel ve yönetimi tek panelde olan bir dijital anı deneyimi."
      />
      <section className={styles.section}>
        <div className={styles.featureGrid}>
          {features.map(([title, text], i) => {
            const Icon = featureIcons[i];
            return (
              <article className={styles.featureCard} key={title}>
                <div className={styles.featureIcon}>
                  <Icon size={21} />
                </div>
                <h3>{title}</h3>
                <p>{text}</p>
              </article>
            );
          })}
        </div>
      </section>
      <section className={`${styles.section} ${styles.soft}`}>
        <div className={styles.split}>
          <div>
            <SectionHeading
              eyebrow="NEDEN SHINEQR?"
              title="Güvenli, zarif ve zahmetsiz."
            />
            <div className={styles.checkList}>
              {features.slice(2, 7).map(([t, d]) => (
                <div key={t}>
                  <CheckCircle2 />
                  <span>
                    <strong>{t}</strong>
                    <p>{d}</p>
                  </span>
                </div>
              ))}
            </div>
          </div>
          <div className={styles.splitImage}>
            <Image
              src="/marketing/seher-muhammed-wedding-composition.png"
              alt="ShineQR mobil albüm ekranı"
              fill
              sizes="50vw"
            />
          </div>
        </div>
      </section>
      <CtaBand />
    </MarketingShell>
  );
}

export async function PricingPage() {
  const database = await db();
  const [current, photographerPackage] = await Promise.all([currentPackages(database), currentPhotographerPackage(database, true)]);
  const PACKAGE_CATALOG = Object.fromEntries(current.items.filter((item) => item.active).map((item) => [item.code, item])) as Record<PackageCode, PackageConfiguration>;
  return (
    <MarketingShell>
      <PageHero
        eyebrow="PAKETLER"
        title="İhtiyacınıza göre doğru paket"
        description="KDV dahil paket fiyatlarını ve kayıt altına alınan kullanım haklarını tek bakışta karşılaştırın."
        hideVisual
      />
      <section className={`${styles.section} ${styles.pricingPageSection}`}>
        <div className={`${styles.pricing} ${styles.pricingPageGrid}`}>
          {(Object.keys(PACKAGE_CATALOG) as PackageCode[]).map((code, i) => {
            const plan = PACKAGE_CATALOG[code];
            const packageFeatures = [
              ...(plan.welcomeSignCount ? [`${plan.welcomeSignCount} karşılama panosu`] : []),
              plan.uploadWindow === "event-day" ? "Etkinlik günü yükleme" : "7 gün yükleme süresi",
              `${plan.includedEventCount} organizasyon kullanımı`,
              ...(plan.secondEventPrintingIncluded ? ["İkinci organizasyon baskıları dahil"] : []),
              ...(plan.digitalInvitationIncluded ? ["Dijital davetiye dahil"] : []),
              "Uygulamasız misafir yüklemesi",
              "Fotoğraf, video ve kişisel mesaj",
              "Özel dijital albüm ve toplu indirme",
            ];
            return (
            <article className={`${styles.priceCard} ${styles.pricingPageCard}`} key={code}>
              <p className={styles.eyebrow}>
                {i === 1 ? "EN ÇOK TERCİH EDİLEN" : `PLAN ${i + 1}`}
              </p>
              <h3>{plan.name}</h3>
              <div className={styles.price}>
                {new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(plan.grossPriceCents / 100)}
                <small>KDV dahil</small>
              </div>
              <div className={styles.packageHighlights} aria-label={`${plan.name} öne çıkan özellikler`}>
                <span><strong>{plan.miniQrCount}</strong> Mini QR</span>
                <span><strong>{(packageStorageLimit(plan) || 0) / GIB} GB</strong> Depolama</span>
                <span><strong>{plan.digitalRetentionMonths} ay</strong> Saklama</span>
              </div>
              <p className={styles.packageIncludesLabel}>Pakete dahil</p>
              <ul className={styles.packageFeatureList}>
                {packageFeatures.map((feature) => <li key={feature}>{feature}</li>)}
              </ul>
              <Link
                className={i === 1 ? styles.primary : styles.ghost}
                href="/iletisim"
              >
                Güncel teklif iste
              </Link>
            </article>
            );
          })}
        </div>
        <div className={styles.packageComparisonWrap}>
          <table className={styles.packageComparison}>
            <caption>Paket hakları karşılaştırması</caption>
            <thead>
              <tr>
                <th scope="col">Hak</th>
                {(Object.keys(PACKAGE_CATALOG) as PackageCode[]).map((code) => (
                  <th scope="col" key={code}>{PACKAGE_CATALOG[code].name}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {[
                ["Mini QR", (plan: (typeof PACKAGE_CATALOG)[PackageCode]) => `${plan.miniQrCount} adet`],
                ["Karşılama tabelası", (plan: (typeof PACKAGE_CATALOG)[PackageCode]) => plan.welcomeSignCount ? `${plan.welcomeSignCount} adet` : "Dahil değil"],
                ["Depolama", (plan: (typeof PACKAGE_CATALOG)[PackageCode]) => `${(packageStorageLimit(plan) || 0) / GIB} GB`],
                ["Yükleme süresi", (plan: (typeof PACKAGE_CATALOG)[PackageCode]) => plan.uploadWindow === "event-day" ? "Etkinlik günü" : "7 gün"],
                ["Dijital saklama", (plan: (typeof PACKAGE_CATALOG)[PackageCode]) => `${plan.digitalRetentionMonths} ay`],
                ["Organizasyon", (plan: (typeof PACKAGE_CATALOG)[PackageCode]) => `${plan.includedEventCount} adet`],
                ["İkinci organizasyon baskısı", (plan: (typeof PACKAGE_CATALOG)[PackageCode]) => plan.secondEventPrintingIncluded ? "Dahil" : "Dahil değil"],
                ["Dijital davetiye", (plan: (typeof PACKAGE_CATALOG)[PackageCode]) => plan.digitalInvitationIncluded ? "Dahil" : "Dahil değil"],
                ["Profesyonel çekim", () => "Dahil değil - bağımsız paket"],
              ].map(([label, value]) => (
                <tr key={String(label)}>
                  <th scope="row">{String(label)}</th>
                  {(Object.keys(PACKAGE_CATALOG) as PackageCode[]).map((code) => (
                    <td key={code}>{(value as (plan: (typeof PACKAGE_CATALOG)[PackageCode]) => string)(PACKAGE_CATALOG[code])}</td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {photographerPackage.active ? <PhotographerPackageCard photographerPackage={photographerPackage} /> : null}
        <div className={styles.notice}>
          <strong>Not:</strong> Gösterilen fiyatlar KDV dahildir. Satış anındaki
          paket ve fiyat bilgileri organizasyon kaydında saklanır.
        </div>
      </section>
      <section className={`${styles.section} ${styles.soft}`}>
        <div className={styles.pricingEditorial}>
          <div className={styles.pricingStatement}>
            <p className={styles.eyebrow}>KURUMSAL ETKİNLİKLER</p>
            <h2 className={styles.pricingCorporateTitle}>
              Size özel fiyatlandırma
            </h2>
            <p className={styles.lead}>
              Çoklu etkinlik, marka teması ve ekip erişimi gerektiren projeler
              için kapsamı birlikte oluşturalım.
            </p>
            <Link className={styles.primary} href="/iletisim">
              Kurumsal teklif al
            </Link>
          </div>
          <div className={styles.pricingNotes}>
            <span>Çoklu etkinlik kapsamı</span>
            <span>Markaya uyarlanan görünüm</span>
            <span>Ekip erişimi planlaması</span>
          </div>
        </div>
      </section>
    </MarketingShell>
  );
}

export async function PhotographerPackagePage() {
  const photographerPackage = await currentPhotographerPackage(await db(), true);
  if (!photographerPackage.active) notFound();
  return (
    <MarketingShell>
      <PageHero
        eyebrow="BAĞIMSIZ HİZMET"
        title={photographerPackage.name}
        description="Ana QR paketlerinden bağımsız profesyonel çekim ve kontrollü dijital teslimat akışı."
        hideVisual
      />
      <section className={styles.section}>
        <PhotographerPackageCard photographerPackage={photographerPackage} />
        <div className={styles.photographerScopeGrid}>
          <article>
            <h2>Pakete dahil</h2>
            <ul>
              <li>Organizasyona atanmış profesyonel fotoğrafçı</li>
              <li>Müşteri satın alma onayı</li>
              <li>Profesyonel dosyaların kontrollü yüklenmesi</li>
              <li>Müşteri teslimat onayı</li>
              <li>ShineQR üzerinden dijital teslim</li>
            </ul>
          </article>
          <article>
            <h2>Pakete dahil değil</h2>
            <ul>
              <li>Dikey veya yatay mini QR baskısı</li>
              <li>Karşılama tabelası</li>
              <li>Dijital davetiye</li>
              <li>Ana QR paketlerinin depolama kapasitesini artırma</li>
              <li>Onaylanmamış ek çekim veya baskı hizmetleri</li>
            </ul>
          </article>
        </div>
        <div className={styles.notice}>
          <strong>{new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY", maximumFractionDigits: 0 }).format(photographerPackage.grossPriceCents / 100)} KDV dahil.</strong>{" "}
          Paket bağımsız satın alınır ve müşteri onayı verilmeden profesyonel yükleme açılmaz.
        </div>
        <div className={styles.centerAction}>
          <Link className={styles.primary} href="/iletisim">Fotoğrafçı Paketi hakkında görüşelim</Link>
        </div>
      </section>
      <CtaBand />
    </MarketingShell>
  );
}

export function BusinessPage() {
  return (
    <MarketingShell>
      <PageHero
        eyebrow="İŞLETMELER İÇİN"
        title="Dijital mağazanızdan müşteri yönetimine kadar tek platform"
        description="Hizmetlerinizi yayınlayın, talepleri takip edin ve organizasyon operasyonlarınızı ShineQR işletme panelinde yönetin."
        hideVisual
      />
      <section className={styles.section}>
        <div className={styles.businessIntro}>
          <div>
            <SectionHeading
              eyebrow="PARTNER PANELİ"
              title="İşletmenizi dijitalde görünür ve yönetilebilir hale getirin."
            />
            <div className={styles.checkList}>
              {[
                [
                  Building2,
                  "Dijital mağaza",
                  "Profilinizi, hizmet şehirlerinizi, galerinizi ve iletişim kanallarınızı yayınlayın.",
                ],
                [
                  Users,
                  "Ürün ve hizmet kataloğu",
                  "Hizmetlerinizi, ürünlerinizi ve paketlerinizi açıklamalarıyla sergileyin.",
                ],
                [
                  Sparkles,
                  "CRM ve teklif takibi",
                  "Müşteri taleplerini, görüşmeleri ve teklif adımlarını işletmenize bağlı takip edin.",
                ],
                [
                  LayoutDashboard,
                  "Operasyon ve finans",
                  "Organizasyonları, ekip akışını, cari hesapları ve finans görünümünü tek panelde izleyin.",
                ],
              ].map(([Icon, t, d]) => (
                <div key={String(t)}>
                  <Icon size={22} />
                  <span>
                    <strong>{String(t)}</strong>
                    <p>{String(d)}</p>
                  </span>
                </div>
              ))}
            </div>
            <Link className={styles.primary} href="/iletisim">
              Partner olmak istiyorum
            </Link>
          </div>
        </div>
      </section>
      <section className={`${styles.section} ${styles.roleEditorial}`}>
        <div className={styles.roleLead}>
          <p className={styles.eyebrow}>TALEPTEN ORGANİZASYONA</p>
          <h2>Müşteri yolculuğunu parçalı araçlar yerine tek akışta yönetin.</h2>
          <p>
            Dijital mağazanızdan gelen talebi CRM kaydına, onaylanan teklifi
            organizasyon ve cari hesap sürecine dönüştürün.
          </p>
        </div>
        <div className={styles.roleSteps}>
          {[
            ["01", "Mağazanızı yayınlayın", "Profil, galeri, hizmet bölgeleri ve kataloğunuzla dijital vitrininizi oluşturun."],
            ["02", "Talep ve teklifi yönetin", "Müşteri iletişimini, notları ve teklif adımlarını CRM akışında takip edin."],
            ["03", "Operasyonu tamamlayın", "Onaylanan işi organizasyona dönüştürün; teslimat ve finans durumunu izleyin."],
          ].map(([number, title, text]) => (
            <article className={styles.roleStep} key={number}>
              <span>{number}</span>
              <h3>{title}</h3>
              <p>{text}</p>
            </article>
          ))}
        </div>
      </section>
      <section className={`${styles.section} ${styles.soft}`}>
        <SectionHeading title="Kimler için?" />
        <div className={styles.partnerGrid}>
          {[
            "Düğün organizasyon firmaları",
            "Wedding planner ekipleri",
            "Fotoğrafçılar",
            "Etkinlik ajansları",
            "Davetiye ve baskı işletmeleri",
            "Üniversite organizatörleri",
          ].map((x) => (
            <article className={styles.partnerCard} key={x}>
              <Building2 />
              <h3>{x}</h3>
              <p>
                Müşteri deneyimine dijital anı albümü eklemek isteyen ekipler
                için.
              </p>
            </article>
          ))}
        </div>
      </section>
      <CtaBand />
    </MarketingShell>
  );
}

export function UseCasesPage() {
  return (
    <MarketingShell>
      <PageHero
        eyebrow="YILIN HER ANINA"
        title="Kullanım alanları"
        description="Düğünden kurumsal etkinliğe, paylaşılan her anı tek bir albümde buluşturun."
        hideVisual
      />
      <section className={styles.section}>
        <div className={styles.useEditorialGrid}>
          {useCases.map(([title, text], index) => (
            <article className={styles.useEditorialCard} key={title}>
              <span>{String(index + 1).padStart(2, "0")}</span>
              <div>
                <h3>{title}</h3>
                <p>{text}</p>
                <Link href="/iletisim">Detayları konuşalım →</Link>
              </div>
            </article>
          ))}
        </div>
      </section>
      <CtaBand />
    </MarketingShell>
  );
}

export function PartnersPage() {
  return (
    <MarketingShell>
      <PageHero
        eyebrow="GÜÇLÜ İŞ BİRLİKLERİ"
        title="İş ortaklarımız"
        description="ShineQR deneyimini müşterilerine sunan doğrulanmış işletmeler için merkezi partner alanı."
        image="/marketing/printed-memories.webp"
      />
      <section className={styles.section}>
        <div className={styles.emptyState}>
          <Users size={34} />
          <h2>Doğrulanmış partnerler hazırlanıyor</h2>
          <p>
            Referans görseldeki markaları gerçek iş ortağı olarak
            yayınlamıyoruz. Onaylanan partnerler; logo, kategori, açıklama ve
            web sitesi bilgileriyle burada listelenecek.
          </p>
          <Link className={styles.primary} href="/iletisim">
            Partner olmak istiyorum
          </Link>
        </div>
      </section>
      <section className={`${styles.section} ${styles.soft}`}>
        <SectionHeading title="Partner kategorileri" />
        <div className={styles.partnerGrid}>
          {[
            "Organizasyon firmaları",
            "Düğün salonları",
            "Fotoğrafçılar",
            "Etkinlik ajansları",
            "Diğer işletmeler",
          ].map((x) => (
            <article className={styles.partnerCard} key={x}>
              <Building2 />
              <h3>{x}</h3>
              <p>Doğrulanmış iş ortakları için ayrılmış kategori.</p>
            </article>
          ))}
        </div>
      </section>
      <CtaBand />
    </MarketingShell>
  );
}

export function FaqPage() {
  return (
    <MarketingShell>
      <PageHero
        eyebrow="MERAK ETTİKLERİNİZ"
        title="Sık sorulan sorular"
        description="ShineQR’ın çalışma biçimi, güvenliği ve etkinlik akışı hakkında net cevaplar."
        hideVisual
      />
      <section className={styles.section}>
        <FaqList />
      </section>
      <CtaBand />
    </MarketingShell>
  );
}

export function ContactPage() {
  return (
    <MarketingShell>
      <PageHero
        eyebrow="BİRLİKTE TASARLAYALIM"
        title="İletişime geçin"
        description="Etkinliğiniz, kurumsal iş birliği veya ShineQR hakkında merak ettikleriniz için bize yazın."
        image="/brand/shineqr-lockup.png"
      />
      <section className={styles.section}>
        <div className={styles.contactLayout}>
          <ContactForm />
          <aside className={styles.contactAside}>
            <p className={styles.eyebrow}>SHINEQR</p>
            <h2>En özel anlarınız için buradayız.</h2>
            <p>
              E-posta: <a href="mailto:info@shineqr.com">info@shineqr.com</a>
            </p>
            <p>
              Kurumsal iş birliği taleplerinizde konu alanından “Kurumsal iş
              birliği” seçeneğini kullanın.
            </p>
            <p>
              Telefon ve adres bilgisi projede doğrulanmadığı için
              yayınlanmamıştır.
            </p>
          </aside>
        </div>
      </section>
    </MarketingShell>
  );
}
