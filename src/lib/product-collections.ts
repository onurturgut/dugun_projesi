export type ProductCategory =
  | "tum-urunler"
  | "qr-wedding-paketleri"
  | "wedding-ekranlari"
  | "dijital-davetiyeler"
  | "loading-ekranlari"
  | "qr-kod-tasarimlari"
  | "fiziksel-davetiyeler"
  | "paketler";

export const DIGITAL_INVITATION_PRICE_CENTS = 250_000;
export const PHYSICAL_INVITATION_UNIT_PRICE_CENTS = 1_008;

export type CatalogItem = {
  productCode?: string;
  invitationThemeKey?: string;
  conceptQr?: boolean;
  loadingPreview?: { video: string; poster: string; width: number; height: number };
  unitPriceCents?: number;
  name: string;
  collection: string;
  image: string;
  gallery: string[];
  style: string;
  description: string;
  tags: string[];
  accent: string;
  surfaces: {
    wedding: string;
    invitation: string;
    loading: string;
    qrHorizontal?: string;
    qrVertical?: string;
    welcome?: string;
    physical?: string;
    presentation: string;
  };
};

type CollectionDefinition = {
  id: string;
  name: string;
  style: string;
  description: string;
  accent: string;
  wedding?: string;
  qr?: string | null;
  physical?: string;
  presentation?: string;
  productCode?: string;
  unitPriceCents?: number;
};

const asset = (id: string, file: string) => `/design-concepts/${id}/${file}`;

const collectionsWithoutVerticalQr = new Set([
  "aurora-lavender-v1",
  "black-editorial-v1",
  "botanical-sage-v1",
  "gazete-ozel-sayi-v1",
  "krem-bordo-v1",
  "lacivert-sampanya-v1",
  "shine-magazine-krem-bordo-v1",
  "velvet-flow-bordo-v1",
]);

const collectionsWithoutQr = new Set(["velvet-flow-bordo-v1"]);

const collections: CollectionDefinition[] = [
  {
    id: "altin-damask-v1",
    name: "Altın Damask",
    style: "Klasik",
    description:
      "Damask desenleri ve sıcak metalik ayrıntılarla hazırlanan görkemli koleksiyon.",
    accent: "#9b742d",
    physical: "physical-wedding-invitation-reference.jpg",
  },
  {
    id: "antrasit-muhur-v1",
    name: "Antrasit Mühür",
    style: "Modern",
    description:
      "Antrasit yüzeyler ve mühür etkili ayrıntılarla güçlü, seçkin bir görünüm.",
    accent: "#3c3b3a",
    physical: "physical-wedding-invitation-reference.jpg",
  },
  {
    id: "aurora-lavender-v1",
    name: "Aurora Lavender",
    style: "Romantik",
    description:
      "Lavanta, ametist ve ince altın damarların buluştuğu ışıklı koleksiyon.",
    accent: "#8d5ba7",
    qr: "existing-qr-tent-cards-reference.webp",
    physical: "physical-wedding-invitation-concept.png",
  },
  {
    id: "beyaz-rolyef-v1",
    name: "Beyaz Rölyef",
    style: "Minimal",
    description:
      "Beyazın tonları, kabartma hissi ve yalın tipografiyle zamansız bir tasarım.",
    accent: "#b7aa9e",
    physical: "physical-wedding-invitation-reference.jpg",
  },
  {
    id: "black-editorial-v1",
    name: "Siyah Editorial",
    style: "Editorial",
    description:
      "Siyah zemin ve yüksek kontrastlı tipografiyle çağdaş editoryal koleksiyon.",
    accent: "#1d1d1d",
    wedding: "existing-wedding-upload-screen-reference.png",
    physical: "physical-wedding-invitation-concept.png",
  },
  {
    id: "botanical-sage-v1",
    name: "Botanical Sage",
    style: "Botanik",
    description:
      "Adaçayı yeşili, beyaz çiçekler ve doğal yapraklarla dengeli bir koleksiyon.",
    accent: "#7f936c",
    qr: "existing-qr-tent-cards-reference.webp",
    physical: "physical-wedding-invitation-concept.png",
  },
  {
    id: "botanik-yesil-v1",
    name: "Botanik Yeşil",
    style: "Botanik",
    description:
      "Derin yeşil tonlar ve zarif botanik illüstrasyonlarla doğal bir görünüm.",
    accent: "#405e48",
    physical: "physical-wedding-invitation-reference.jpg",
  },
  {
    id: "erdem-9179-v1",
    name: "Zarif Çiçek",
    style: "Romantik",
    description:
      "Yumuşak çiçek dokuları ve klasik davetiye ayrıntılarıyla romantik koleksiyon.",
    accent: "#9d776a",
    physical: "physical-wedding-invitation-reference.jpg",
    presentation: "collection-presentation-concept-v2.png",
  },
  {
    id: "gazete-ozel-sayi-v1",
    name: "Gazete Özel Sayısı",
    style: "Editorial",
    description:
      "Klasik gazete manşetlerini düğün hikâyesine uyarlayan özgün koleksiyon.",
    accent: "#25211d",
    wedding: "existing-wedding-upload-screen-reference.png",
    physical: "physical-wedding-invitation-concept.png",
  },
  {
    id: "geometrik-okaliptus-v1",
    name: "Geometrik Okaliptus",
    style: "Botanik",
    description:
      "Geometrik çizgiler ve okaliptus yapraklarıyla modern doğal tasarım.",
    accent: "#738a72",
    physical: "physical-wedding-invitation-reference.jpg",
  },
  {
    id: "ince-cizgi-v1",
    name: "İnce Çizgi",
    style: "Minimal",
    description:
      "İnce çerçeveler, kontrollü boşluklar ve sade tipografiyle rafine koleksiyon.",
    accent: "#8a7770",
    physical: "physical-wedding-invitation-reference.jpg",
  },
  {
    id: "inci-kabartma-v1",
    name: "İnci Kabartma",
    style: "Klasik",
    description:
      "İnci beyazı yüzeyler ve kabartma etkisiyle zarif, törensel görünüm.",
    accent: "#aa9d91",
    physical: "physical-wedding-invitation-reference.jpg",
  },
  {
    id: "krem-bordo-v1",
    name: "Krem Bordo Editorial",
    style: "Editorial",
    description:
      "Krem zemin ve bordo tipografiyle sıcak, çağdaş editoryal koleksiyon.",
    accent: "#7f1428",
    wedding: "existing-wedding-upload-screen-reference.png",
    physical: "physical-wedding-invitation-concept.png",
  },
  {
    id: "lacivert-sampanya-v1",
    name: "Lacivert Şampanya",
    style: "Klasik",
    description:
      "Derin lacivert ve şampanya tonlarıyla dengeli, zamansız koleksiyon.",
    accent: "#102744",
    wedding: "existing-wedding-upload-screen-reference.png",
    physical: "physical-wedding-invitation-concept.png",
  },
  {
    id: "mavi-yaprak-v1",
    name: "Mavi Yaprak",
    style: "Botanik",
    description:
      "Mavi botanik çizimler ve aydınlık zeminlerle ferah bir tasarım dili.",
    accent: "#61788d",
    physical: "physical-wedding-invitation-reference.jpg",
  },
  {
    id: "mermer-isilti-v1",
    name: "Mermer Işıltı",
    style: "Modern",
    description:
      "Mermer dokusu ve ince ışıltılı damarlarla modern, parlak koleksiyon.",
    accent: "#9b7a47",
    physical: "physical-wedding-invitation-reference.jpg",
  },
  {
    id: "shine-magazine-krem-bordo-v1",
    name: "Shine Magazine",
    style: "Editorial",
    description:
      "Moda dergisi kapaklarından ilham alan krem ve bordo editoryal koleksiyon.",
    accent: "#8b0927",
    wedding: "existing-wedding-upload-screen-reference.png",
    physical: "physical-wedding-invitation-concept.png",
  },
  {
    id: "siyah-mermer-v1",
    name: "Siyah Mermer",
    style: "Modern",
    description:
      "Siyah mermer dokusu ve keskin tipografiyle güçlü, modern koleksiyon.",
    accent: "#202326",
    physical: "physical-wedding-invitation-reference.jpg",
  },
  {
    id: "velvet-flow-bordo-v1",
    name: "Velvet Flow Bordo",
    style: "Romantik",
    description:
      "Akışkan bordo kadife yüzeylerle sıcak ve dramatik bir düğün koleksiyonu.",
    accent: "#720f24",
    qr: null,
    physical: "physical-wedding-invitation-concept.png",
  },
  {
    id: "yirtik-altin-kenar-v1",
    name: "Yırtık Altın Kenar",
    style: "Sanatsal",
    description:
      "Organik yırtık kenarlar ve altın vurgularla el yapımı hissi veren koleksiyon.",
    accent: "#a57932",
    physical: "physical-wedding-invitation-reference.jpg",
  },
  {
    id: "zumrut-gece-v1",
    name: "Zümrüt Gece",
    style: "Klasik",
    description:
      "Zümrüt yeşili ve gece tonlarıyla zengin, davetkâr bir görünüm.",
    accent: "#164f43",
    physical: "physical-wedding-invitation-reference.jpg",
  },
];

function filesFor(collection: CollectionDefinition) {
  const wedding = collection.wedding || "wedding-upload-screen-concept.png";
  const presentation =
    collection.presentation || "collection-presentation-concept.png";
  const hasQr =
    !collectionsWithoutQr.has(collection.id) && collection.qr !== null;
  const specialQr = collection.qr || "qr-horizontal-9x16-concept.png";
  const specialWelcome =
    collection.id === "aurora-lavender-v1"
      ? "existing-welcome-sign-50x70-reference.webp"
      : collection.id === "botanical-sage-v1"
        ? "existing-welcome-sign-50x70-reference.webp"
        : "welcome-board-50x70-concept.png";
  return {
    productCode: collection.productCode,
    unitPriceCents: collection.unitPriceCents,
    wedding: asset(collection.id, wedding),
    invitation: asset(collection.id, "digital-invitation-screen-concept.png"),
    loading: asset(collection.id, "loading-screen-concept.png"),
    qr: hasQr ? asset(collection.id, specialQr) : undefined,
    qrVertical:
      hasQr && !collectionsWithoutVerticalQr.has(collection.id)
        ? asset(collection.id, "qr-vertical-10x16-concept.png")
        : undefined,
    welcome: hasQr ? asset(collection.id, specialWelcome) : undefined,
    physical: collection.physical
      ? asset(collection.id, collection.physical)
      : undefined,
    presentation: asset(collection.id, presentation),
  };
}

const categoryCopy: Record<
  Exclude<ProductCategory, "tum-urunler" | "qr-wedding-paketleri">,
  { tags: string[] }
> = {
  "wedding-ekranlari": {
    tags: ["Fotoğraf ve Video", "Mobil Uyumlu", "Kişiselleştirilebilir"],
  },
  "dijital-davetiyeler": {
    tags: ["Davet Bilgileri", "Mobil Uyumlu", "Takvime Ekle"],
  },
  "loading-ekranlari": {
    tags: ["Açılış Ekranı", "Mobil Uyumlu", "Koleksiyonla Uyumlu"],
  },
  "qr-kod-tasarimlari": {
    tags: ["Yatay Mini QR", "Karşılama Alanı", "Koleksiyonla Uyumlu"],
  },
  "fiziksel-davetiyeler": {
    tags: ["Fiziksel Davetiye", "Zarf Tasarımı", "Kişiselleştirilebilir"],
  },
  paketler: {
    tags: ["Tam Koleksiyon", "Fiziksel ve Dijital", "Tek Tasarım Dili"],
  },
};

function itemFor(
  collection: CollectionDefinition,
  category: Exclude<ProductCategory, "tum-urunler" | "qr-wedding-paketleri">,
): CatalogItem | undefined {
  const files = filesFor(collection);
  const image =
    category === "wedding-ekranlari"
      ? files.wedding
      : category === "dijital-davetiyeler"
        ? files.invitation
        : category === "loading-ekranlari"
          ? files.loading
          : category === "qr-kod-tasarimlari"
            ? files.qr
            : category === "fiziksel-davetiyeler"
              ? files.physical
              : files.presentation;
  if (!image) return undefined;
  const gallery = [
    image,
    files.presentation,
    files.wedding,
    files.invitation,
    files.loading,
    files.qr,
    files.qrVertical,
    files.welcome,
    files.physical,
  ]
    .filter((value): value is string => Boolean(value))
    .filter((value, index, all) => all.indexOf(value) === index);
  return {
    name: collection.name,
    productCode: collection.productCode,
    unitPriceCents: collection.unitPriceCents,
    collection: collection.id,
    image,
    gallery,
    style: collection.style,
    description: collection.description,
    tags: categoryCopy[category].tags,
    accent: collection.accent,
    surfaces: {
      wedding: files.wedding,
      invitation: files.invitation,
      loading: files.loading,
      qrHorizontal: files.qr,
      qrVertical: files.qrVertical,
      welcome: files.welcome,
      physical: files.physical,
      presentation: files.presentation,
    },
  };
}

const categoryItems = (
  category: Exclude<ProductCategory, "tum-urunler" | "qr-wedding-paketleri">,
) =>
  collections
    .map((collection) => itemFor(collection, category))
    .filter((item): item is CatalogItem => Boolean(item));

const packageItems = categoryItems("paketler");

export const catalogs: Record<
  ProductCategory,
  { label: string; title: string; description: string; items: CatalogItem[] }
> = {
  "tum-urunler": {
    label: "Tüm Ürünler",
    title: "ShineQR Koleksiyonları",
    description:
      "Fiziksel ve dijital parçaları aynı tasarım diliyle buluşturan yeni ShineQR koleksiyonlarını keşfedin.",
    items: packageItems,
  },
  "qr-wedding-paketleri": {
    label: "Dijital Anı",
    title: "Dijital Anı Koleksiyonları",
    description:
      "QR kartları, Loading Page ve Wedding Page deneyimini tek bir Dijital Anı koleksiyonunda keşfedin.",
    items: packageItems,
  },
  "wedding-ekranlari": {
    label: "Wedding Ekranları",
    title: "Wedding Ekranı Tasarımları",
    description:
      "Misafirlerin fotoğraf ve videolarını yüklediği Wedding ekranı için hazırlanan koleksiyonlar.",
    items: categoryItems("wedding-ekranlari"),
  },
  "dijital-davetiyeler": {
    label: "Dijital Davetiyeler",
    title: "Dijital Davetiye Tasarımları",
    description:
      "Davet bilgilerini koleksiyonun görsel diliyle sunan mobil dijital davetiyeler.",
    items: categoryItems("dijital-davetiyeler"),
  },
  "loading-ekranlari": {
    label: "Loading Ekranları",
    title: "Loading Ekranı Tasarımları",
    description:
      "Wedding deneyimini karşılayan, koleksiyonlarla uyumlu mobil açılış ekranları.",
    items: categoryItems("loading-ekranlari"),
  },
  "qr-kod-tasarimlari": {
    label: "QR Kod Tasarımları",
    title: "Fiziksel QR Tasarımları",
    description:
      "Masa kartı ve karşılama alanı için hazırlanan koleksiyon uyumlu QR tasarımları.",
    items: categoryItems("qr-kod-tasarimlari"),
  },
  "fiziksel-davetiyeler": {
    label: "Fiziksel Davetiyeler",
    title: "Fiziksel Davetiye Tasarımları",
    description:
      "Dijital deneyimle aynı görsel kimliği taşıyan davetiye ve zarf tasarımları.",
    items: categoryItems("fiziksel-davetiyeler"),
  },
  paketler: {
    label: "Paketler",
    title: "ShineQR Tasarım Paketleri",
    description:
      "Her koleksiyonun fiziksel ve dijital ürünlerini birlikte gösteren tam sunumlar.",
    items: packageItems,
  },
};

/**
 * Mevcut ürünler silinmeden arşivde tutulur. Yönetim, veri taşıma ve ileride
 * yeniden yayınlama işlemleri için `catalogs` kullanılmaya devam eder.
 * Ziyaretçiye açık mağaza yüzeyleri yalnızca `publicCatalogs` okumalıdır.
 */
export const archivedCatalogs = catalogs;

const fildisiMuhurImage = "/digital-invitation/eko-40301-v2/product-phone.png";

export const fildisiMuhurProduct: CatalogItem = {
  name: "Fildişi Mühür",
  collection: "eko-40301-v2",
  invitationThemeKey: "eko-40301-v2",
  image: fildisiMuhurImage,
  gallery: [fildisiMuhurImage],
  style: "Minimal",
  description: "Sedefli kâğıt, altın botanik detaylar ve tarih mühürlü zarf açılışı.",
  tags: ["Canlı önizleme", "Mobil uyumlu"],
  accent: "#84622f",
  surfaces: { invitation: fildisiMuhurImage, wedding: "", loading: "", presentation: "" },
};

const gumusZambakImage = "/digital-invitation/eko-40302-v2/product-phone-cover.png";

const gumusZambakProduct: CatalogItem = {
  name: "Gümüş Zambak",
  collection: "eko-40302-v2",
  invitationThemeKey: "eko-40302-v2",
  image: gumusZambakImage,
  gallery: [gumusZambakImage],
  style: "Botanik",
  description: "Mürdüm cep zarfı, gümüş zambak gravürü ve zarftan yükselen sedefli kart.",
  tags: ["Canlı önizleme", "Mobil uyumlu"],
  accent: "#5a4354",
  surfaces: { invitation: gumusZambakImage, wedding: "", loading: "", presentation: "" },
};

const eucalyptusImage = "/digital-invitation/eko-40303-v2/product-phone-cover.png";
const eucalyptusProduct: CatalogItem = {
  name: "Okaliptüs",
  collection: "eko-40303-v2",
  invitationThemeKey: "eko-40303-v2",
  image: eucalyptusImage,
  gallery: [eucalyptusImage],
  style: "Botanik",
  description: "Kırık beyaz zemin, suluboya okaliptüs dalı ve zarif serif tipografisi.",
  tags: ["Canlı önizleme", "Mobil uyumlu"],
  accent: "#52624c",
  surfaces: { invitation: eucalyptusImage, wedding: "", loading: "", presentation: "" },
};

export const digitalInvitationProducts = [fildisiMuhurProduct, gumusZambakProduct, eucalyptusProduct];

function digitalMemoryConcept(
  invitation: CatalogItem,
  collection: string,
  description: string,
  loadingPreview?: CatalogItem["loadingPreview"],
): CatalogItem {
  const directory = `/design-concepts/${collection}`;
  const surfaces = {
    presentation: `${directory}/collection-presentation-concept.png`,
    invitation: `${directory}/digital-invitation-screen-concept.png`,
    wedding: `${directory}/wedding-upload-screen-concept.png`,
    loading: `${directory}/loading-screen-concept.png`,
    qrHorizontal: `${directory}/qr-horizontal-9x16-concept.png`,
    qrVertical: `${directory}/qr-vertical-10x16-concept.png`,
    welcome: `${directory}/welcome-board-50x70-concept.png`,
  };

  return {
    name: invitation.name,
    collection,
    conceptQr: true,
    loadingPreview,
    image: surfaces.presentation,
    gallery: Object.values(surfaces),
    style: invitation.style,
    accent: invitation.accent,
    description,
    tags: ["QR kartları", "Wedding Page", "Loading Page"],
    surfaces,
  };
}

const publicItems: Partial<Record<ProductCategory, CatalogItem[]>> = {
  "dijital-davetiyeler": digitalInvitationProducts,
  "qr-wedding-paketleri": [
    digitalMemoryConcept(
      gumusZambakProduct,
      "gumus-zambak-sunum-v2",
      "Mürdüm, sedef ve gümüş zambak motifleriyle tasarlanan QR kartları, karşılama tabelası ve misafir ekranları.",
      {
        video: "/design-concepts/gumus-zambak-sunum-v2/loading-opening.mp4",
        poster: "/design-concepts/gumus-zambak-sunum-v2/loading-screen-concept.png",
        width: 1024,
        height: 1536,
      },
    ),
    digitalMemoryConcept(
      fildisiMuhurProduct,
      "fildisi-muhur-sunum-v1",
      "Fildişi kâğıt ve altın tomurcuklu monogramla tasarlanan QR kartları, karşılama tabelası ve misafir ekranları.",
      {
        video: "/design-concepts/fildisi-muhur-sunum-v1/loading-opening-v2.mp4",
        poster: "/design-concepts/fildisi-muhur-sunum-v1/loading-screen-concept.png",
        width: 1254,
        height: 1254,
      },
    ),
    digitalMemoryConcept(
      eucalyptusProduct,
      "okaliptus-sunum-v1",
      "Kırık beyaz kâğıt ve tek suluboya okaliptüs dalıyla tasarlanan QR kartları, karşılama tabelası ve misafir ekranları.",
      {
        video: "/design-concepts/okaliptus-sunum-v1/loading-opening.mp4",
        poster: "/design-concepts/okaliptus-sunum-v1/loading-screen-concept.png",
        width: 768,
        height: 1152,
      },
    ),
  ],
};

export const publicCatalogs: typeof catalogs = Object.fromEntries(
  Object.entries(catalogs).map(([category, catalog]) => [
    category,
    { ...catalog, items: publicItems[category as ProductCategory] ?? [] },
  ]),
) as unknown as typeof catalogs;

export function productSlug(name: string) {
  return name
    .toLocaleLowerCase("tr-TR")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/ı/g, "i")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");
}
