"use client";

import Image from "next/image";
import Link from "next/link";
import { useMemo, useState, type CSSProperties } from "react";
import { ArrowLeft, ArrowRight, CalendarDays, Check, ChevronRight, Clock3, FileCheck2, Heart, Images, LoaderCircle, LockKeyhole, Mail, MapPin, MessageSquare, MonitorSmartphone, Package, Palette, Play, Printer, QrCode, Share2, Smartphone, Type, UploadCloud } from "lucide-react";
import { productSlug, type CatalogItem, type ProductCategory } from "@/lib/product-collections";
import { InvitationRenderer } from "@/components/invitation/InvitationRenderer";
import { defaultDigitalInvitationContent } from "@/lib/digital-invitation";
import styles from "./product-detail.module.css";
import { UnifiedHeader } from "./UnifiedHeader";

const categoryLabels: Record<ProductCategory, string> = {
  "tum-urunler": "Tüm Ürünler", "wedding-ekranlari": "Wedding Ekranları", "dijital-davetiyeler": "Dijital Davetiyeler",
  "loading-ekranlari": "Loading Ekranları", "qr-kod-tasarimlari": "QR Kod Tasarımları", "fiziksel-davetiyeler": "Fiziksel Davetiyeler", paketler: "Paketler",
};

const categoryMeta = {
  "wedding-ekranlari": { eyebrow: "WEDDING EKRANI", description: "Misafirlerinizin fotoğraf ve videolarını, isimlerini ve size özel mesajlarını tek bir mobil deneyim üzerinden paylaşmasını sağlar.", primary: "Wedding ekranını önizle", secondary: "Bu tasarımı seç", features: [[UploadCloud, "Fotoğraf ve video", "Misafir yükleme alanı"], [MessageSquare, "İsim ve mesaj", "Size özel dilekler"], [Smartphone, "Mobil uyumlu", "Telefon odaklı deneyim"], [LockKeyhole, "Kontrollü erişim", "Organizasyona özel alan"]] },
  "dijital-davetiyeler": { eyebrow: "DİJİTAL DAVETİYE", description: "İsim, tarih, mekan ve davet metnini koleksiyonun tasarım dili içinde birleştiren, paylaşılabilir mobil davetiye.", primary: "Canlı düzenlemeyi aç", secondary: "Bu davetiyeyi seç", features: [[CalendarDays, "Tarih ve program", "Etkinlik akışı"], [MapPin, "Konum bilgisi", "Mekan ve yol tarifi"], [Clock3, "Geri sayım", "Davet gününe kalan süre"], [Mail, "Tek linkle paylaşım", "Mobil davet deneyimi"]] },
  "loading-ekranlari": { eyebrow: "LOADING PAGE", description: "Wedding deneyimi açılırken isimleri, tarihi ve koleksiyon atmosferini karşılayan kısa başlangıç ekranı.", primary: "Geçişi oynat", secondary: "Loading ekranını seç", features: [[LoaderCircle, "Akıcı açılış", "Wedding ekranına geçiş"], [Type, "İsim ve tarih", "Kişisel karşılama"], [Palette, "Koleksiyon uyumu", "Aynı renk ve tipografi"], [Smartphone, "Mobil öncelikli", "Farklı ekranlara uyum"]] },
  "qr-kod-tasarimlari": { eyebrow: "FİZİKSEL QR TASARIMI", description: "Misafirleri Wedding ekranına yönlendiren masa kartları ve karşılama tabelası, koleksiyonla aynı görsel dilde hazırlanır.", primary: "QR formatını seç", secondary: "Bu tasarımı seç", features: [[QrCode, "Okut ve yükle", "Wedding alanına hızlı erişim"], [Printer, "Baskıya uygun", "Fiziksel kullanım yüzeyleri"], [Palette, "Koleksiyon uyumu", "Tek ve tutarlı tasarım"], [MonitorSmartphone, "Mobil yönlendirme", "Telefonla kolay erişim"]] },
  "fiziksel-davetiyeler": { eyebrow: "FİZİKSEL DAVETİYE", description: "Davetiye ve zarf tasarımını, baskı tercihlerini ve etkinlik bilgilerini tek bir onay akışında birleştirir.", primary: "Davetiye bilgilerini gir", secondary: "Bu modeli seç", features: [[Printer, "Baskı seçimi", "İç ve zarf baskısı"], [FileCheck2, "Onay akışı", "Üretimden önce kontrol"], [Type, "Kişisel metin", "İsim ve davet bilgileri"], [Package, "Davetiye ve zarf", "Modele göre ürün içeriği"]] },
  paketler: { eyebrow: "TAM KOLEKSİYON", description: "Koleksiyonun fiziksel ve dijital parçalarını aynı tasarım dili içinde birlikte inceleyin.", primary: "Paketi incele", secondary: "Koleksiyonu seç", features: [[MonitorSmartphone, "Wedding", "Misafir yükleme ekranı"], [Mail, "Dijital davetiye", "Paylaşılabilir davet"], [QrCode, "QR ürünleri", "Masa ve karşılama alanı"], [Package, "Fiziksel ürün", "Davetiye ve zarf"]] },
  "tum-urunler": { eyebrow: "SHINEQR KOLEKSİYONU", description: "Fiziksel ve dijital ürünleri aynı görsel kimlik içinde tamamlayan koleksiyon.", primary: "Koleksiyonu incele", secondary: "Bu tasarımı seç", features: [[MonitorSmartphone, "Wedding", "Mobil deneyim"], [Mail, "Davetiye", "Fiziksel ve dijital"], [QrCode, "QR ürünleri", "Farklı kullanım alanları"], [Palette, "Tek tasarım dili", "Tutarlı koleksiyon"]] },
} satisfies Record<ProductCategory, { eyebrow: string; description: string; primary: string; secondary: string; features: readonly (readonly [typeof Smartphone, string, string])[] }>;

const surfaceNav = [
  ["wedding-ekranlari", "Wedding", "wedding"], ["dijital-davetiyeler", "Dijital Davetiye", "invitation"],
  ["loading-ekranlari", "Loading Page", "loading"], ["qr-kod-tasarimlari", "QR Tasarımları", "qrHorizontal"],
  ["fiziksel-davetiyeler", "Fiziksel Davetiye", "physical"], ["paketler", "Paket Sunumu", "presentation"],
] as const;

type QrFormat = { key: string; label: string; detail: string; image: string | undefined };

export function ProductDetail({ category, item }: { category: ProductCategory; item: CatalogItem }) {
  const [favorite, setFavorite] = useState(false);
  const [selectedImage, setSelectedImage] = useState(item.image);
  const meta = categoryMeta[category];
  const slug = productSlug(item.name);
  const categoryHref = category === "wedding-ekranlari" ? "/urunlerimiz" : `/urunlerimiz/${category}`;
  const availableSurfaces = surfaceNav.filter(([, , key]) => Boolean(item.surfaces[key]));
  const qrFormats = useMemo(() => [
    { key: "qrHorizontal", label: "Yatay Mini QR", detail: "9 × 16 cm", image: item.surfaces.qrHorizontal },
    { key: "qrVertical", label: "Dikey Mini QR", detail: "10 × 16 cm", image: item.surfaces.qrVertical },
    { key: "welcome", label: "Karşılama Tabelası", detail: "50 × 70 cm", image: item.surfaces.welcome },
  ].filter((format) => Boolean(format.image)), [item.surfaces]);

  return <div className={styles.page} style={{ "--product-accent": item.accent } as CSSProperties}>
    <UnifiedHeader />
    <main>
      <nav className={styles.breadcrumb} aria-label="Sayfa yolu"><Link href="/urunlerimiz">Ürünler</Link><ChevronRight /><Link href={categoryHref}>{categoryLabels[category]}</Link><ChevronRight /><strong>{item.name}</strong></nav>
      <nav className={styles.surfaceNav} aria-label={`${item.name} ürün seçenekleri`}><div><span>KOLEKSİYON PARÇALARI</span><strong>{item.name}</strong></div><div className={styles.surfaceLinks}>{availableSurfaces.map(([surfaceCategory, label]) => <Link data-active={category === surfaceCategory || undefined} href={`/urunlerimiz/${surfaceCategory}/${slug}`} key={surfaceCategory}>{label}</Link>)}</div></nav>
      {category === "qr-kod-tasarimlari" && <section className={styles.qrChooser} aria-labelledby="qr-format-title"><div><p className={styles.kicker}>FİZİKSEL QR FORMATLARI</p><h2 id="qr-format-title">Kullanım alanını seçin.</h2></div><div className={styles.qrFormatGrid}>{qrFormats.map((format) => <button data-active={selectedImage === format.image || undefined} key={format.key} type="button" onClick={() => setSelectedImage(format.image!)}><span><QrCode /></span><strong>{format.label}</strong><small>{format.detail}</small></button>)}</div></section>}
      <section className={styles.productHero}><div className={styles.gallery}><div className={styles.thumbRail} aria-label="Ürün görünümleri">{item.gallery.slice(0, 7).map((image, index) => <button data-active={image === selectedImage || undefined} key={image} type="button" onClick={() => setSelectedImage(image)} aria-label={`${item.name} görünüm ${index + 1}`}><Image src={image} alt="" fill sizes="72px" /></button>)}</div><div className={styles.stage}><Image src={selectedImage} alt={`${item.name} ${categoryLabels[category]} önizlemesi`} fill priority sizes="(max-width: 900px) 100vw, 48vw" /><span className={styles.stageBadge}>{item.style}</span></div></div><div className={styles.summary}><div className={styles.summaryTop}><span>{meta.eyebrow}</span><div><button type="button" onClick={() => setFavorite((value) => !value)} aria-pressed={favorite} aria-label="Favorilere ekle"><Heart fill={favorite ? "currentColor" : "none"} /></button><button type="button" aria-label="Paylaş"><Share2 /></button></div></div><h1>{item.name}</h1><p className={styles.lead}>{item.description}</p><p className={styles.description}>{meta.description}</p><div className={styles.featureGrid}>{meta.features.map(([Icon, title, text]) => <div key={title}><Icon /><strong>{title}</strong><span>{text}</span></div>)}</div><div className={styles.actions}><a href="#urun-deneyimi">{meta.primary} <ArrowRight /></a><Link href="/auth"><Play /> {meta.secondary}</Link></div><p className={styles.policyNote}>Kesin kapsam ve kullanım hakları seçilen paketinizin onaylı içeriğine göre belirlenir.</p></div></section>
      <CategoryExperience category={category} item={item} selectedImage={selectedImage} onSelectImage={setSelectedImage} qrFormats={qrFormats} />
      <section className={styles.detailPanel}><div className={styles.about}><p className={styles.kicker}>TASARIM HAKKINDA</p><h2>Tek koleksiyon, bütünlüklü bir davet deneyimi.</h2><p>{item.description} Tasarım; fiziksel ve dijital temas noktalarında aynı renk, tipografi ve kompozisyon dilini korur.</p><ul><li><Check />Düğün, nişan ve özel davetlere uyarlanabilir</li><li><Check />İsim, tarih ve içerik alanları kişiselleştirilebilir</li><li><Check />ShineQR koleksiyon parçalarıyla eşleşir</li></ul></div><div className={styles.collectionGrid}>{availableSurfaces.slice(0, 3).map(([surfaceCategory, label, key]) => <Link href={`/urunlerimiz/${surfaceCategory}/${slug}`} key={surfaceCategory}><span><Image src={item.surfaces[key]!} alt="" fill sizes="220px" /></span><strong>{label}</strong><small>Bu koleksiyonda incele <ArrowRight /></small></Link>)}</div></section>
      <section className={styles.process}><div><p className={styles.kicker}>NASIL ÇALIŞIR?</p><h2>Üç adımda size özel.</h2></div><ol><li><span>01</span><strong>Tasarımı seçin</strong><p>Etkinliğinizin stiline uyan koleksiyonu belirleyin.</p></li><li><span>02</span><strong>Bilgileri tamamlayın</strong><p>Ürün tipine göre gerekli metin, tarih ve seçenekleri girin.</p></li><li><span>03</span><strong>Onaylayın</strong><p>Hazırlanan önizlemeyi kontrol ederek sipariş veya yayın adımına geçin.</p></li></ol></section>
      <Link className={styles.back} href={categoryHref}><ArrowLeft /> Koleksiyona dön</Link>
    </main>
  </div>;
}

function CategoryExperience({ category, item, selectedImage, onSelectImage, qrFormats }: { category: ProductCategory; item: CatalogItem; selectedImage: string; onSelectImage: (image: string) => void; qrFormats: QrFormat[] }) {
  if (category === "dijital-davetiyeler") return <DigitalInvitationExperience item={item} />;
  if (category === "fiziksel-davetiyeler") return <PhysicalInvitationExperience />;
  if (category === "qr-kod-tasarimlari") return <QrExperience formats={qrFormats} selectedImage={selectedImage} onSelectImage={onSelectImage} />;
  if (category === "wedding-ekranlari") return <WeddingExperience item={item} />;
  if (category === "loading-ekranlari") return <LoadingExperience item={item} />;
  return null;
}

function WeddingExperience({ item }: { item: CatalogItem }) {
  return <section className={styles.experience} id="urun-deneyimi"><ExperienceHead kicker="MİSAFİR DENEYİMİ" title="QR’ı okutur, anısını sizinle paylaşır." text="Wedding ekranı misafirin fotoğraf ve video yükleme yolunu kısa, anlaşılır ve mobil odaklı tutar." /><div className={styles.phoneDemo}><div className={styles.phone}><Image src={item.surfaces.wedding} alt={`${item.name} Wedding ekranı`} fill sizes="320px" /></div><ol><li><span>01</span><div><strong>QR kodu okutur</strong><p>Organizasyona özel Wedding alanına ulaşır.</p></div></li><li><span>02</span><div><strong>İsim ve mesajını ekler</strong><p>Gelin ve damada özel dileğini bırakır.</p></div></li><li><span>03</span><div><strong>Fotoğraf veya videosunu seçer</strong><p>Telefonundaki anıları yükleme alanına ekler.</p></div></li><li><span>04</span><div><strong>Yüklemeyi tamamlar</strong><p>Başarılı gönderim ekranıyla işlemi tamamlar.</p></div></li></ol></div></section>;
}

function LoadingExperience({ item }: { item: CatalogItem }) {
  return <section className={styles.experience} id="urun-deneyimi"><ExperienceHead kicker="AÇILIŞ DENEYİMİ" title="Wedding ekranından önce koleksiyonun atmosferi." text="İsim, tarih, monogram ve geçiş hissi Wedding tasarımıyla aynı görsel dilde hazırlanır." /><div className={styles.phoneDemo}><div className={styles.phone}><Image src={item.surfaces.loading} alt={`${item.name} loading ekranı`} fill sizes="320px" /></div><div className={styles.settingCards}><article><LoaderCircle /><strong>Geçiş</strong><p>Açılıştan Wedding ekranına kontrollü akış.</p></article><article><Type /><strong>Kişisel içerik</strong><p>İsim, tarih ve karşılama metni.</p></article><article><Palette /><strong>Koleksiyon uyumu</strong><p>Renk, tipografi ve süsleme bütünlüğü.</p></article></div></div></section>;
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
  const [message, setMessage] = useState("Bu özel günümüzde sizleri de aramızda görmekten mutluluk duyarız.");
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

  return <section className={styles.editorExperience} id="urun-deneyimi"><ExperienceHead kicker="CANLI KİŞİSELLEŞTİRME" title="Bilgileri girin, davetiyeyi aynı anda görün." text="Düzenleme alanı ve telefon önizlemesi aynı ekranda tutularak seçimlerin sonucu anında görünür." /><div className={styles.editorShell}><div className={styles.editorFields}><div className={styles.editorSectionTitle}><span>01</span><div><strong>Çift bilgileri</strong><small>Davetiyede görünecek çift, aile ve etkinlik bilgileri</small></div></div><div className={styles.twoFields}><label>Gelin adı<input value={brideName} onChange={(event) => setBrideName(event.target.value)} /></label><label>Damat adı<input value={groomName} onChange={(event) => setGroomName(event.target.value)} /></label></div><div className={styles.twoFields}><label>Gelin ailesi<input value={brideFamily} onChange={(event) => setBrideFamily(event.target.value)} /></label><label>Damat ailesi<input value={groomFamily} onChange={(event) => setGroomFamily(event.target.value)} /></label></div><label>Davet türü<select value={eventType} onChange={(event) => setEventType(event.target.value)}><option>Düğün</option><option>Nikâh</option><option>Nişan</option><option>Kına gecesi</option><option>Sünnet</option><option>Diğer</option></select></label><div className={styles.twoFields}><label>Tarih<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label><label>Saat<input type="time" value={time} onChange={(event) => setTime(event.target.value)} /></label></div><label>Mekân adı<input value={venue} onChange={(event) => setVenue(event.target.value)} /></label><label>Mekân adresi<textarea value={venueAddress} onChange={(event) => setVenueAddress(event.target.value)} /></label><label>Yol tarifi bağlantısı <small>(isteğe bağlı)</small><input type="url" inputMode="url" placeholder="https://maps.google.com/..." value={mapUrl} onChange={(event) => setMapUrl(event.target.value)} /></label><label>Davet metni<textarea value={message} onChange={(event) => setMessage(event.target.value)} /></label><div className={styles.editorToggles}><span><CalendarDays /> Takvime ekle <b>Açık</b></span><span><MapPin /> Yol tarifi <b>{mapUrl ? "Açık" : "Bağlantı bekliyor"}</b></span><span><Images /> Galeri <b>Açık</b></span></div></div><div className={styles.livePreview}><span>CANLI ÖNİZLEME</span><div className={styles.previewPhone}>{isAltinDamask ? <div className={styles.previewLive}><InvitationRenderer content={liveContent} preview /></div> : <Image src={item.surfaces.invitation} alt={`${item.name} dijital davetiye`} fill sizes="300px" />}</div><div className={styles.previewCaption}><strong>{[brideName, groomName].filter(Boolean).join(" & ") || "İsimleriniz"}</strong><span>{date || "Etkinlik tarihi"} · {venue || "Mekân"}</span></div></div></div></section>;
}

function PhysicalInvitationExperience() {
  return <section className={styles.invitationForm} id="urun-deneyimi"><ExperienceHead kicker="DAVETİYE BİLGİLERİ" title="Baskı ve davet bilgilerini tek yerde tamamlayın." text="Kapsamlı davetiye bilgileri, daha sade ve adım adım ilerleyen bir ShineQR formunda birleştirildi." /><div className={styles.formSteps}><FormStep number="01" title="Baskı tercihleri"><div className={styles.formGrid}><SelectField label="Davetiye iç baskı" options={["Tek renk ofset baskı", "İki renk ofset baskı", "Varak yaldız baskı"]} /><SelectField label="Zarf isim baskısı" options={["İsim baskısız zarf", "Tek renk ofset baskı", "Varak yaldız baskı", "Kabartma baskı"]} /></div></FormStep><FormStep number="02" title="Davet türü ve çift bilgileri"><div className={styles.choiceRow}><button type="button" data-active>Düğün</button><button type="button">Nişan</button><button type="button">Sünnet</button><button type="button">Diğer</button></div><div className={styles.formGrid}><TextField label="Gelin adı" placeholder="Adı" /><TextField label="Damat adı" placeholder="Adı" /><TextField label="Gelin ailesi" placeholder="Aile adı" /><TextField label="Damat ailesi" placeholder="Aile adı" /></div></FormStep><FormStep number="03" title="Davet ve mekan bilgileri"><div className={styles.formGrid}><label>Tarih<input type="date" /></label><label>Saat<input type="time" /></label><TextField label="Mekan adı" placeholder="Davet mekanı" /><TextField label="Mekan telefonu" placeholder="Telefon" /><label className={styles.fullField}>Adres<textarea placeholder="Davet adresi" /></label><label className={styles.fullField}>Davetiye metni<textarea placeholder="Davet metninizi yazın" /></label></div></FormStep><FormStep number="04" title="Adet ve notlar"><div className={styles.formGrid}><label>Davetiye adedi<input type="number" min="1" placeholder="Adet" /></label><TextField label="Sipariş notu" placeholder="Eklemek istediğiniz bilgiler" /></div><p className={styles.approvalNote}><FileCheck2 /> Tasarım, üretim öncesinde onayınıza sunulacak şekilde hazırlanır. Kesin üretim koşulları onaylı sipariş içeriğinde gösterilir.</p></FormStep></div></section>;
}

function QrExperience({ formats, selectedImage, onSelectImage }: { formats: QrFormat[]; selectedImage: string; onSelectImage: (image: string) => void }) {
  return <section className={styles.experience} id="urun-deneyimi"><ExperienceHead kicker="KULLANIM ALANI" title="Tek QR deneyimi, üç fiziksel format." text="Koleksiyonunuza uygun mevcut formatlar arasından kullanım alanınızı seçin." /><div className={styles.qrShowcase}>{formats.map((format) => <button data-active={selectedImage === format.image || undefined} key={format.key} type="button" onClick={() => onSelectImage(format.image!)}><span><Image src={format.image!} alt="" fill sizes="240px" /></span><strong>{format.label}</strong><small>{format.detail}</small><b>{selectedImage === format.image ? "Seçili" : "Görüntüle"}</b></button>)}</div></section>;
}

function ExperienceHead({ kicker, title, text }: { kicker: string; title: string; text: string }) { return <div className={styles.experienceHead}><p className={styles.kicker}>{kicker}</p><h2>{title}</h2><p>{text}</p></div>; }
function FormStep({ number, title, children }: { number: string; title: string; children: React.ReactNode }) { return <section><span>{number}</span><h3>{title}</h3>{children}</section>; }
function TextField({ label, placeholder }: { label: string; placeholder: string }) { return <label>{label}<input placeholder={placeholder} /></label>; }
function SelectField({ label, options }: { label: string; options: string[] }) { return <label>{label}<select defaultValue=""><option value="" disabled>Seçim yapınız</option>{options.map((option) => <option key={option}>{option}</option>)}</select></label>; }
