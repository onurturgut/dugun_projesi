import { cardPresets } from "@/lib/design";

export const navigation = [
  { href: "/urunlerimiz", label: "Ürünlerimiz" },
  { href: "/nasil-calisir", label: "Nasıl çalışır?" },
  { href: "/ozellikler", label: "Özellikler" },
  { href: "/isletmeler", label: "İşletmeler" },
  { href: "/paketler", label: "Paketler" },
  { href: "/kullanim-alanlari", label: "Kullanım alanları" },
  { href: "/isletmeler-icin", label: "İşletmeler için" },
] as const;

export const features = [
  [
    "QR kodla kolay erişim",
    "Misafirler kamera uygulamasıyla saniyeler içinde paylaşım ekranına ulaşır.",
  ],
  [
    "Fotoğraf ve video",
    "Tek akışta fotoğraf, video ve kişisel mesaj yüklenebilir.",
  ],
  [
    "Özel dijital albüm",
    "Tüm anılar yalnızca yetkili hesapların erişebildiği albümde toplanır.",
  ],
  [
    "3 aylık saklama",
    "İçerikler organizasyon tarihinden itibaren varsayılan olarak üç ay saklanır.",
  ],
  [
    "Yüksek kalite",
    "Fotoğraflar ve videolar arşivlenmeye uygun biçimde korunur.",
  ],
  [
    "Toplu indirme",
    "Organizasyon sahibi tüm anıları saklama süresi içinde indirebilir.",
  ],
  [
    "Mobil uyumlu",
    "Yükleme sayfası telefonda, tablette ve masaüstünde çalışır.",
  ],
  [
    "Tema seçenekleri",
    "QR kartı ve misafir ekranı organizasyonun görsel diline uyarlanır.",
  ],
  [
    "Kontrollü erişim",
    "Misafirler diğer yüklemeleri görmez; albümü yetkili kullanıcılar yönetir.",
  ],
  [
    "Panel yönetimi",
    "İşletmeler organizasyonlarını ve müşteri hesaplarını tek panelde yönetir.",
  ],
] as const;

const weddingThemeImages = [
  "/wedding-designs/01_Ivory_Editorial.png",
  "/wedding-designs/02_Velvet_Flow.png",
  "/wedding-designs/03_Botanical.png",
  "/wedding-designs/04_Modern_Arch.png",
  "/wedding-designs/05_Aurora.png",
  "/wedding-designs/06_Champagne.png",
  "/wedding-designs/07_Retro_Romance.png",
  "/wedding-designs/08_Mediterranean.png",
  "/wedding-designs/09_Cinematic.png",
  "/wedding-designs/10_Timeless.png",
] as const;

const qrThemeImages = [
  "/qr-templates/botanical/Botanical_Adacayi_On_Yuz.webp",
  "/qr-templates/velvet-flow/01_Bordo_On_Yuz.webp",
  "/qr-templates/botanical/Botanical_Krem_On_Yuz.webp",
  "/qr-templates/modern-arch/01_Krem_On_Yuz.webp",
  "/qr-templates/aurora/Aurora_01_Rose_On_Yuz.webp",
  "/qr-templates/modern-arch/01_Krem_On_Yuz.webp",
  "/qr-templates/aurora/Aurora_01_Rose_On_Yuz.webp",
  "/qr-templates/aurora/Aurora_02_Mavi_On_Yuz.webp",
  "/qr-templates/modern-arch/05_Siyah_On_Yuz.webp",
  "/qr-templates/botanical/Botanical_Krem_On_Yuz.webp",
] as const;

const collectionNames = [
  "Ivory Editorial",
  "Velvet Flow",
  "Botanical",
  "Modern Arch",
  "Aurora",
  "Champagne",
  "Retro Romance",
  "Mediterranean",
  "Cinematic",
  "Timeless",
] as const;

export const themes = cardPresets.map((preset, index) => ({
  ...preset,
  image: qrThemeImages[index],
  weddingImage: weddingThemeImages[index],
  category: ["Düğün", "Nişan", "Kurumsal", "Mezuniyet"][index % 4],
  displayName: collectionNames[index],
}));

export const useCases = [
  [
    "Düğün",
    "En özel gününüzü misafirlerinizin gözünden yeniden yaşayın.",
    "/marketing/seher-muhammed-wedding-composition-v2.png",
  ],
  [
    "Nişan",
    "Sözden kutlamaya, samimi anıları tek bir yerde biriktirin.",
    "/marketing/celebration.webp",
  ],
  [
    "Mezuniyet",
    "Kep atma heyecanını arkadaşlarınızın kareleriyle tamamlayın.",
    "/covers/couple-3.jpg",
  ],
  [
    "Doğum günü",
    "Pastadan dansa, kutlamanın doğal anlarını kaçırmayın.",
    "/marketing/printed-memories.webp",
  ],
  [
    "Kurumsal etkinlik",
    "Etkinliğinizi katılımcıların içerikleriyle yaşayan bir arşive dönüştürün.",
    "/marketing/guest-camera.webp",
  ],
  [
    "Diğer organizasyonlar",
    "Size özel tema ve akışla farklı etkinlikleri dijitalleştirin.",
    "/marketing/qr-card-options.webp",
  ],
] as const;

export const faqs = [
  [
    "ShineQR nasıl çalışır?",
    "Organizasyonunuza özel bir QR kod oluşturulur. Misafirler kodu okutup fotoğraf, video ve mesajlarını tarayıcıdan yükler; içerikler özel albümünüzde toplanır.",
  ],
  [
    "Misafirler uygulama indirmek zorunda mı?",
    "Hayır. Tüm deneyim mobil tarayıcıda çalışır; uygulama kurulumu gerekmez.",
  ],
  [
    "Hesap oluşturmak gerekiyor mu?",
    "Misafirlerin hesap oluşturması gerekmez. Albüm yönetimi için organizasyon sahibine yetkili hesap verilir.",
  ],
  [
    "Fotoğraf ve video yüklenebilir mi?",
    "Evet. Desteklenen fotoğraf biçimleriyle birlikte MP4, MOV ve WebM dahil yaygın video biçimleri yüklenebilir.",
  ],
  [
    "Albümü kimler görüntüleyebilir?",
    "Albüm yalnızca organizasyon sahibi, ilgili işletme ve yetkili platform yöneticileri tarafından görüntülenebilir.",
  ],
  [
    "Fotoğraflar ne kadar saklanır?",
    "Varsayılan saklama süresi organizasyon tarihinden itibaren üç aydır. Kesin süre satın alınan hizmet sözleşmesinde belirtilir.",
  ],
  [
    "QR kod tasarımı özelleştirilebilir mi?",
    "Evet. Mevcut renk paletleri ve kart şablonları kullanılabilir; özel tasarım talepleri ayrıca değerlendirilir.",
  ],
  [
    "Yükleme sayfası teması değiştirilebilir mi?",
    "Evet. Yönetim panelindeki desteklenen tema, renk ve metin seçenekleriyle düzenlenebilir.",
  ],
  [
    "Ödeme nasıl yapılır?",
    "Güncel paket ve ödeme koşulları teklif sırasında paylaşılır. Sitede doğrulanmamış fiyat yayınlamıyoruz.",
  ],
] as const;
