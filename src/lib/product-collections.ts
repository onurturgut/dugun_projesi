export type ProductCategory =
  | "tum-urunler"
  | "wedding-ekranlari"
  | "dijital-davetiyeler"
  | "loading-ekranlari"
  | "qr-kod-tasarimlari"
  | "fiziksel-davetiyeler"
  | "paketler";

export type CatalogItem = {
  name: string;
  collection: string;
  image: string;
  gallery: string[];
  style: string;
  description: string;
  tags: string[];
  accent: string;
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
};

const asset = (id: string, file: string) => `/design-concepts/${id}/${file}`;

const collections: CollectionDefinition[] = [
  { id: "altin-damask-v1", name: "Altın Damask", style: "Klasik", description: "Damask desenleri ve sıcak metalik ayrıntılarla hazırlanan görkemli koleksiyon.", accent: "#9b742d", physical: "physical-wedding-invitation-reference.jpg" },
  { id: "antrasit-muhur-v1", name: "Antrasit Mühür", style: "Modern", description: "Antrasit yüzeyler ve mühür etkili ayrıntılarla güçlü, seçkin bir görünüm.", accent: "#3c3b3a", physical: "physical-wedding-invitation-reference.jpg" },
  { id: "aurora-lavender-v1", name: "Aurora Lavender", style: "Romantik", description: "Lavanta, ametist ve ince altın damarların buluştuğu ışıklı koleksiyon.", accent: "#8d5ba7", qr: "existing-qr-tent-cards-reference.webp", physical: "physical-wedding-invitation-concept.png" },
  { id: "beyaz-rolyef-v1", name: "Beyaz Rölyef", style: "Minimal", description: "Beyazın tonları, kabartma hissi ve yalın tipografiyle zamansız bir tasarım.", accent: "#b7aa9e", physical: "physical-wedding-invitation-reference.jpg" },
  { id: "black-editorial-v1", name: "Siyah Editorial", style: "Editorial", description: "Siyah zemin ve yüksek kontrastlı tipografiyle çağdaş editoryal koleksiyon.", accent: "#1d1d1d", wedding: "existing-wedding-upload-screen-reference.png", physical: "physical-wedding-invitation-concept.png" },
  { id: "botanical-sage-v1", name: "Botanical Sage", style: "Botanik", description: "Adaçayı yeşili, beyaz çiçekler ve doğal yapraklarla dengeli bir koleksiyon.", accent: "#7f936c", qr: "existing-qr-tent-cards-reference.webp", physical: "physical-wedding-invitation-concept.png" },
  { id: "botanik-yesil-v1", name: "Botanik Yeşil", style: "Botanik", description: "Derin yeşil tonlar ve zarif botanik illüstrasyonlarla doğal bir görünüm.", accent: "#405e48", physical: "physical-wedding-invitation-reference.jpg" },
  { id: "erdem-9179-v1", name: "Zarif Çiçek", style: "Romantik", description: "Yumuşak çiçek dokuları ve klasik davetiye ayrıntılarıyla romantik koleksiyon.", accent: "#9d776a", physical: "physical-wedding-invitation-reference.jpg", presentation: "collection-presentation-concept-v2.png" },
  { id: "gazete-ozel-sayi-v1", name: "Gazete Özel Sayısı", style: "Editorial", description: "Klasik gazete manşetlerini düğün hikâyesine uyarlayan özgün koleksiyon.", accent: "#25211d", wedding: "existing-wedding-upload-screen-reference.png", physical: "physical-wedding-invitation-concept.png" },
  { id: "geometrik-okaliptus-v1", name: "Geometrik Okaliptus", style: "Botanik", description: "Geometrik çizgiler ve okaliptus yapraklarıyla modern doğal tasarım.", accent: "#738a72", physical: "physical-wedding-invitation-reference.jpg" },
  { id: "ince-cizgi-v1", name: "İnce Çizgi", style: "Minimal", description: "İnce çerçeveler, kontrollü boşluklar ve sade tipografiyle rafine koleksiyon.", accent: "#8a7770", physical: "physical-wedding-invitation-reference.jpg" },
  { id: "inci-kabartma-v1", name: "İnci Kabartma", style: "Klasik", description: "İnci beyazı yüzeyler ve kabartma etkisiyle zarif, törensel görünüm.", accent: "#aa9d91", physical: "physical-wedding-invitation-reference.jpg" },
  { id: "krem-bordo-v1", name: "Krem Bordo Editorial", style: "Editorial", description: "Krem zemin ve bordo tipografiyle sıcak, çağdaş editoryal koleksiyon.", accent: "#7f1428", wedding: "existing-wedding-upload-screen-reference.png", physical: "physical-wedding-invitation-concept.png" },
  { id: "lacivert-sampanya-v1", name: "Lacivert Şampanya", style: "Klasik", description: "Derin lacivert ve şampanya tonlarıyla dengeli, zamansız koleksiyon.", accent: "#102744", wedding: "existing-wedding-upload-screen-reference.png", physical: "physical-wedding-invitation-concept.png" },
  { id: "mavi-yaprak-v1", name: "Mavi Yaprak", style: "Botanik", description: "Mavi botanik çizimler ve aydınlık zeminlerle ferah bir tasarım dili.", accent: "#61788d", physical: "physical-wedding-invitation-reference.jpg" },
  { id: "mermer-isilti-v1", name: "Mermer Işıltı", style: "Modern", description: "Mermer dokusu ve ince ışıltılı damarlarla modern, parlak koleksiyon.", accent: "#9b7a47", physical: "physical-wedding-invitation-reference.jpg" },
  { id: "shine-magazine-krem-bordo-v1", name: "Shine Magazine", style: "Editorial", description: "Moda dergisi kapaklarından ilham alan krem ve bordo editoryal koleksiyon.", accent: "#8b0927", wedding: "existing-wedding-upload-screen-reference.png", physical: "physical-wedding-invitation-concept.png" },
  { id: "siyah-mermer-v1", name: "Siyah Mermer", style: "Modern", description: "Siyah mermer dokusu ve keskin tipografiyle güçlü, modern koleksiyon.", accent: "#202326", physical: "physical-wedding-invitation-reference.jpg" },
  { id: "velvet-flow-bordo-v1", name: "Velvet Flow Bordo", style: "Romantik", description: "Akışkan bordo kadife yüzeylerle sıcak ve dramatik bir düğün koleksiyonu.", accent: "#720f24", qr: null, physical: "physical-wedding-invitation-concept.png" },
  { id: "yirtik-altin-kenar-v1", name: "Yırtık Altın Kenar", style: "Sanatsal", description: "Organik yırtık kenarlar ve altın vurgularla el yapımı hissi veren koleksiyon.", accent: "#a57932", physical: "physical-wedding-invitation-reference.jpg" },
  { id: "zumrut-gece-v1", name: "Zümrüt Gece", style: "Klasik", description: "Zümrüt yeşili ve gece tonlarıyla zengin, davetkâr bir görünüm.", accent: "#164f43", physical: "physical-wedding-invitation-reference.jpg" },
];

function filesFor(collection: CollectionDefinition) {
  const wedding = collection.wedding || "wedding-upload-screen-concept.png";
  const presentation = collection.presentation || "collection-presentation-concept.png";
  return {
    wedding: asset(collection.id, wedding),
    invitation: asset(collection.id, "digital-invitation-screen-concept.png"),
    loading: asset(collection.id, "loading-screen-concept.png"),
    qr: collection.qr === null ? undefined : asset(collection.id, collection.qr || "qr-horizontal-9x16-concept.png"),
    physical: collection.physical ? asset(collection.id, collection.physical) : undefined,
    presentation: asset(collection.id, presentation),
  };
}

const categoryCopy: Record<Exclude<ProductCategory, "tum-urunler">, { tags: string[] }> = {
  "wedding-ekranlari": { tags: ["Fotoğraf ve Video", "Mobil Uyumlu", "Kişiselleştirilebilir"] },
  "dijital-davetiyeler": { tags: ["Davet Bilgileri", "Mobil Uyumlu", "Takvime Ekle"] },
  "loading-ekranlari": { tags: ["Açılış Ekranı", "Mobil Uyumlu", "Koleksiyonla Uyumlu"] },
  "qr-kod-tasarimlari": { tags: ["Yatay Mini QR", "Karşılama Alanı", "Koleksiyonla Uyumlu"] },
  "fiziksel-davetiyeler": { tags: ["Fiziksel Davetiye", "Zarf Tasarımı", "Kişiselleştirilebilir"] },
  paketler: { tags: ["Tam Koleksiyon", "Fiziksel ve Dijital", "Tek Tasarım Dili"] },
};

function itemFor(collection: CollectionDefinition, category: Exclude<ProductCategory, "tum-urunler">): CatalogItem | undefined {
  const files = filesFor(collection);
  const image = category === "wedding-ekranlari" ? files.wedding
    : category === "dijital-davetiyeler" ? files.invitation
      : category === "loading-ekranlari" ? files.loading
        : category === "qr-kod-tasarimlari" ? files.qr
          : category === "fiziksel-davetiyeler" ? files.physical
            : files.presentation;
  if (!image) return undefined;
  const gallery = [image, files.presentation, files.wedding, files.invitation, files.loading, files.qr, files.physical]
    .filter((value): value is string => Boolean(value))
    .filter((value, index, all) => all.indexOf(value) === index);
  return { name: collection.name, collection: collection.id, image, gallery, style: collection.style, description: collection.description, tags: categoryCopy[category].tags, accent: collection.accent };
}

const categoryItems = (category: Exclude<ProductCategory, "tum-urunler">) =>
  collections.map((collection) => itemFor(collection, category)).filter((item): item is CatalogItem => Boolean(item));

const packageItems = categoryItems("paketler");

export const catalogs: Record<ProductCategory, { label: string; title: string; description: string; items: CatalogItem[] }> = {
  "tum-urunler": { label: "Tüm Ürünler", title: "ShineQR Koleksiyonları", description: "Fiziksel ve dijital parçaları aynı tasarım diliyle buluşturan yeni ShineQR koleksiyonlarını keşfedin.", items: packageItems },
  "wedding-ekranlari": { label: "Wedding Ekranları", title: "Wedding Ekranı Tasarımları", description: "Misafirlerin fotoğraf ve videolarını yüklediği Wedding ekranı için hazırlanan koleksiyonlar.", items: categoryItems("wedding-ekranlari") },
  "dijital-davetiyeler": { label: "Dijital Davetiyeler", title: "Dijital Davetiye Tasarımları", description: "Davet bilgilerini koleksiyonun görsel diliyle sunan mobil dijital davetiyeler.", items: categoryItems("dijital-davetiyeler") },
  "loading-ekranlari": { label: "Loading Ekranları", title: "Loading Ekranı Tasarımları", description: "Wedding deneyimini karşılayan, koleksiyonlarla uyumlu mobil açılış ekranları.", items: categoryItems("loading-ekranlari") },
  "qr-kod-tasarimlari": { label: "QR Kod Tasarımları", title: "Fiziksel QR Tasarımları", description: "Masa kartı ve karşılama alanı için hazırlanan koleksiyon uyumlu QR tasarımları.", items: categoryItems("qr-kod-tasarimlari") },
  "fiziksel-davetiyeler": { label: "Fiziksel Davetiyeler", title: "Fiziksel Davetiye Tasarımları", description: "Dijital deneyimle aynı görsel kimliği taşıyan davetiye ve zarf tasarımları.", items: categoryItems("fiziksel-davetiyeler") },
  paketler: { label: "Paketler", title: "ShineQR Tasarım Paketleri", description: "Her koleksiyonun fiziksel ve dijital ürünlerini birlikte gösteren tam sunumlar.", items: packageItems },
};

export function productSlug(name: string) {
  return name.toLocaleLowerCase("tr-TR").normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ı/g, "i").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}
