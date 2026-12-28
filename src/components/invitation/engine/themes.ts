import { approvedThemeData } from "./approved-themes";
import { z } from "zod";
import { digitalInvitationThemes as legacyThemes, defaultDigitalInvitationContent } from "@/lib/digital-invitation";

const crop = z.object({
  x: z.number().min(0).max(100),
  y: z.number().min(0).max(100),
  zoom: z.number().min(100).max(2400),
  ratio: z.number().positive().max(10),
});

const asset = z.string().regex(/^\/digital-invitation\/[a-z0-9-]+-v[1-9]\d*\/[a-z0-9-]+\.(png|webp|jpg)$/);
const fontAsset = z.string().regex(/^\/digital-invitation\/[a-z0-9-]+-v[1-9]\d*\/[a-z0-9-]+\.(woff2|ttf)$/);
const fonts = z.enum(["serif", "sans", "script"]);

export const invitationThemeManifest = z.object({
  id: z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  version: z.number().int().positive(),
  physicalCode: z.string().regex(/^\d{4,6}$/).optional(),
  name: z.string().min(1),
  collection: z.string().min(1),
  source: z.string().regex(/^\/digital-invitation\/[a-z0-9-]+\/physical-reference\.jpg$/),
  cover: z.enum(["folio", "watercolor", "fold", "editorial", "ivory", "pearl", "pocket"]),
  opening: z.enum(["lift", "dissolve", "unfold"]),
  paper: z.string().regex(/^#[0-9a-f]{6}$/i),
  ink: z.string().regex(/^#[0-9a-f]{6}$/i),
  accent: z.string().regex(/^#[0-9a-f]{6}$/i),
  description: z.string().min(1),
  design: z.object({
    displayFont: fonts.optional(),
    bodyFont: fonts.optional(),
    displayFontAsset: fontAsset.optional(),
    bodyFontAsset: fontAsset.optional(),
    nameScale: z.number().min(.7).max(1.3).optional(),
    paperTexture: asset.optional(),
    envelopeTexture: asset.optional(),
    topMotif: asset.optional(),
    bottomMotif: asset.optional(),
    monogram: z.enum(["initials", "stacked", "hidden"]).optional(),
    sectionLayout: z.enum(["centered", "left"]).optional(),
    reveal: z.enum(["none", "fade", "rise"]).optional(),
    footer: z.enum(["classic", "compact"]).optional(),
    shareImage: asset.optional(),
    sealTexture: asset.optional(),
    relief: asset.optional(),
    sampleVenue: asset.optional(),
    sampleGallery: z.array(asset).max(4).optional(),
    silverEdition: z.literal(true).optional(),
    eucalyptusEdition: z.literal(true).optional(),
  }).optional(),
  decor: z.object({ top: crop.optional(), bottom: crop.optional() }),
  artwork: z.object({
    direction: z.literal("engraving"),
    landscape: z.string().regex(/^\/digital-invitation\/[a-z0-9/-]+\.webp$/),
    emboss: z.string().regex(/^\/digital-invitation\/[a-z0-9/-]+\.webp$/),
  }).optional(),
});

const approved = z.array(z.object({
  sku: z.string().regex(/^[a-z0-9-]+-\d{4,6}$/),
  status: z.literal("approved"),
  active: z.boolean().default(true),
  manifest: invitationThemeManifest,
})).parse(approvedThemeData);

export type InvitationTheme = z.infer<typeof invitationThemeManifest>;

export const invitationThemes = z.array(invitationThemeManifest).parse([
  {
    id: "eko-40302", version: 2, physicalCode: "40302", name: "Gümüş Zambak",
    collection: "Eko Polen", source: "/digital-invitation/eko-40302-v1/physical-reference.jpg",
    cover: "pocket", opening: "lift", paper: "#efe9e7", ink: "#362630", accent: "#604451",
    description: "Mürdüm cep zarfı, gümüş zambak varakları ve kabartma çerçeveli açık kart.",
    decor: {},
    design: {
      silverEdition: true,
      paperTexture: "/digital-invitation/eko-40302-v2/pearl-stock.webp",
      envelopeTexture: "/digital-invitation/eko-40302-v2/plum-stock.webp",
      topMotif: "/digital-invitation/eko-40302-v2/silver-wreath.webp",
      bottomMotif: "/digital-invitation/eko-40302-v2/silver-lily-edge.webp",
      relief: "/digital-invitation/eko-40302-v2/silver-lily-corner.webp",
      sampleVenue: "/digital-invitation/eko-40302-v2/venue-sample.webp",
      sampleGallery: [
        "/digital-invitation/eko-40302-v2/gallery-courtyard.webp",
        "/digital-invitation/eko-40302-v2/gallery-lilies.webp",
      ],
    },
  },
  {
    id: "eko-40302", version: 1, physicalCode: "40302", name: "Gümüş Zambak",
    collection: "Eko Polen", source: "/digital-invitation/eko-40302-v1/physical-reference.jpg",
    cover: "pocket", opening: "lift", paper: "#eee9eb", ink: "#493d47", accent: "#5a4354",
    description: "Koyu mürdüm cep zarfı, gümüş zambak gravürü ve ince çerçeveli açık iç kart.",
    decor: {},
    design: {
      paperTexture: "/digital-invitation/eko-40302-v1/pearl-paper.webp",
      envelopeTexture: "/digital-invitation/eko-40302-v1/plum-paper.webp",
      topMotif: "/digital-invitation/eko-40302-v1/silver-lilies.webp",
      sampleVenue: "/digital-invitation/eko-40302-v1/venue-sample.webp",
    },
  },
  {
    id: "eko-40301", version: 2, physicalCode: "40301", name: "Fildişi Mühür",
    collection: "Eko Polen", source: "/digital-invitation/eko-40301-v1/physical-reference.jpg",
    cover: "pearl", opening: "unfold", paper: "#f6f0e7", ink: "#624a36", accent: "#84622f",
    description: "Sedefli kâğıt, altın botanik ve antik tarih mührü.",
    decor: {},
    design: {
      displayFontAsset: "/digital-invitation/eko-40301-v2/jost.ttf",
      bodyFontAsset: "/digital-invitation/eko-40301-v2/jost.ttf",
      paperTexture: "/digital-invitation/eko-40301-v2/pearl-paper.webp",
      topMotif: "/digital-invitation/eko-40301-v2/gold-sprig.webp",
      sealTexture: "/digital-invitation/eko-40301-v2/antique-seal.webp",
      relief: "/digital-invitation/eko-40301-v2/paper-relief.webp",
      sampleVenue: "/digital-invitation/eko-40301-v2/venue-sample.webp",
    },
  },
  {
    id: "eko-40301", version: 1, physicalCode: "40301", name: "Fildişi Mühür",
    collection: "Eko Polen", source: "/digital-invitation/eko-40301-v1/physical-reference.jpg",
    cover: "ivory", opening: "unfold", paper: "#f8f5ed", ink: "#3d352c", accent: "#80633a",
    description: "Kirık beyaz kâğıt, ince kabartma ve antik altın tarih mührü.",
    decor: {}, design: {
      displayFontAsset: "/digital-invitation/eko-40301-v1/jost.ttf",
      bodyFontAsset: "/digital-invitation/eko-40301-v1/jost.ttf",
      footer: "compact",
    },
  },
  {
    id: "ince-botanik", version: 1, physicalCode: "22506", name: "İnce Botanik", collection: "Polen Sade",
    source: "/digital-invitation/ince-botanik-v1/physical-reference.jpg",
    cover: "folio", opening: "lift", paper: "#eef0ef", ink: "#222827", accent: "#475651",
    description: "Soğuk beyaz kâğıt, ince mürekkep çizgileri ve üst üste dizilen serif isimler.",
    decor: {
      top: { zoom: 1608, x: 56.5, y: 30.1, ratio: .5 },
      bottom: { zoom: 1608, x: 56.5, y: 30.1, ratio: .5 },
    },
  },
  {
    id: "pembe-suluboya", version: 1, physicalCode: "22591", name: "Pembe Suluboya", collection: "Polen Sade",
    source: "/digital-invitation/pembe-suluboya-v1/physical-reference.jpg",
    cover: "watercolor", opening: "dissolve", paper: "#f7eef1", ink: "#392a32", accent: "#853f60",
    description: "Pudra kâğıt, karşılıklı suluboya çiçekler ve ince sıcak tonlu çerçeve.",
    decor: {
      top: { zoom: 651, x: 55, y: 31.1, ratio: 126 / 85 },
      bottom: { zoom: 646, x: 81.1, y: 73.2, ratio: 127 / 117 },
    },
  },
  {
    id: "kraft-muhur", version: 1, physicalCode: "22600", name: "Kraft Mühür", collection: "Polen Sade",
    source: "/digital-invitation/kraft-muhur-v1/physical-reference.jpg",
    cover: "fold", opening: "unfold", paper: "#d4b38a", ink: "#382719", accent: "#644326",
    description: "Kavisli kraft kart, mürekkepli botanik bordür ve altın mühür.",
    decor: { bottom: { zoom: 213, x: 24.7, y: 81.3, ratio: 385 / 104 } },
  },
  {
    id: "kraft-muhur", version: 2, physicalCode: "22600", name: "Kraft Mühür", collection: "Polen Sade",
    source: "/digital-invitation/kraft-muhur-v1/physical-reference.jpg",
    cover: "fold", opening: "unfold", paper: "#e9cfaa", ink: "#3d2618", accent: "#715132",
    description: "Kabartmalı kraft zarf, antik altın mühür ve gravürle devam eden kâğıt sahneleri.",
    decor: {},
    artwork: {
      direction: "engraving",
      landscape: "/digital-invitation/kraft-muhur-v2/botanical-engraving.webp",
      emboss: "/digital-invitation/kraft-muhur-v2/embossed-kraft.webp",
    },
  },
  {
    id: "eko-40303", version: 1, physicalCode: "40303", name: "Okaliptüs",
    collection: "Eko Polen", source: "/digital-invitation/eko-40303-v1/physical-reference.jpg",
    cover: "folio", opening: "dissolve", paper: "#f7f5ee", ink: "#30382e", accent: "#52624c",
    description: "Kırık beyaz kâğıt, suluboya okaliptüs ve ince serif tipografi.",
    decor: {},
    design: {
      reveal: "fade",
      topMotif: "/digital-invitation/eko-40303-v1/decorative-eucalyptus.webp",
    },
  },
  {
    id: "eko-40303", version: 2, physicalCode: "40303", name: "Okaliptüs",
    collection: "Eko Polen", source: "/digital-invitation/eko-40303-v1/physical-reference.jpg",
    cover: "folio", opening: "unfold", paper: "#f8f5ec", ink: "#29332d", accent: "#526359",
    description: "Suluboya okaliptüs, dokulu fildişi kâğıt ve katmanlı zarf açılışı.",
    decor: {},
    design: {
      eucalyptusEdition: true,
      paperTexture: "/digital-invitation/eko-40303-v2/cotton-paper.webp",
      envelopeTexture: "/digital-invitation/eko-40303-v2/rounded-flap.webp",
      topMotif: "/digital-invitation/eko-40303-v1/decorative-eucalyptus.webp",
      sampleVenue: "/digital-invitation/eko-40303-v2/sample-venue.webp",
      sampleGallery: [
        "/digital-invitation/eko-40303-v2/sample-couple.webp",
        "/digital-invitation/eko-40303-v2/sample-arch.webp",
        "/digital-invitation/eko-40303-v2/sample-stationery.webp",
      ],
    },
  },
  ...approved.map(({ manifest }) => manifest),
]);

export function themeKey(theme: Pick<InvitationTheme, "id" | "version">) {
  return `${theme.id}-v${theme.version}`;
}

const themesByKey = new Map(invitationThemes.map((theme) => [themeKey(theme), theme]));
if (themesByKey.size !== invitationThemes.length) throw new Error("Duplicate invitation theme version");

const currentThemes = new Map<string, InvitationTheme>();
for (const theme of invitationThemes) {
  const existing = currentThemes.get(theme.id);
  if (!existing || existing.version < theme.version) currentThemes.set(theme.id, theme);
}
export const currentInvitationThemes = [...currentThemes.values()];

export function resolveInvitationTheme(key: string) {
  return themesByKey.get(key);
}

// Legacy renderers use the same cover assets and palette as the share renderer.
export const legacyCoverArt = {
  botanical: {
    paper: "#fffaf8", ink: "#9e5268", accent: "#73806d",
    displayFont: "script", image: "/digital-invitation/botanical/floral-oval.png",
    motif: "/digital-invitation/botanical/rose-garland.png",
  },
  "bluebell-timeless": {
    paper: "#f7f5ef", ink: "#263f63", accent: "#526c94",
    displayFont: "script", image: "/digital-invitation/bluebell/bluebell-watercolor.png",
  },
  "altin-damask": {
    paper: "#f7f0e5", ink: "#2f2018", accent: "#9b742d",
    displayFont: "serif", image: "/digital-invitation/altin-damask/invitation-background.png",
  },
} as const;

export function resolvePhysicalInvitationTheme(product: {
  collection: string;
  code: string;
  digitalTemplate?: { id: string; version: number };
}) {
  if (product.digitalTemplate) {
    return resolveInvitationTheme(themeKey(product.digitalTemplate));
  }
  return resolveInvitationTheme(verifiedPhysicalThemes.get(`${product.collection}:${product.code}`) ?? "");
}

const verifiedPhysicalThemes = new Map([
  ["eko-polen:40301", "eko-40301-v2"],
  ["eko-polen:40302", "eko-40302-v2"],
  ["eko-polen:40303", "eko-40303-v2"],
  ["polen-sade:22506", "ince-botanik-v1"],
  ["polen-sade:22591", "pembe-suluboya-v1"],
  ["polen-sade:22600", "kraft-muhur-v2"],
]);
const approvedPhysicalKeys = new Set<string>();
for (const entry of approved) {
  const key = entry.sku.replace(/-(\d+)$/, ":$1");
  const theme = resolveInvitationTheme(themeKey(entry.manifest));
  if (!theme || (entry.active && approvedPhysicalKeys.has(key)) ||
    !entry.sku.endsWith(`-${theme.physicalCode}`)) {
    throw new Error(`Invalid approved invitation mapping: ${entry.sku}`);
  }
  if (entry.active) {
    approvedPhysicalKeys.add(key);
    verifiedPhysicalThemes.set(key, themeKey(theme));
  }
}

export const invitationThemeCatalog = [
  ...legacyThemes,
  ...currentInvitationThemes.map((theme) => ({
    id: themeKey(theme),
    name: theme.name,
    category: theme.collection,
    description: theme.description,
    image: theme.source,
    features: ["Digital", "GSAP"],
  })),
];

export function isInvitationThemeKey(key: string) {
  return themesByKey.has(key) || legacyThemes.some((theme) => theme.id === key);
}

export const previewInvitationContent = {
  ...defaultDigitalInvitationContent,
  bride_name: "Defne",
  groom_name: "Deniz",
  event_date: "2027-09-18",
  event_time: "18:30",
  venue: "Günbatımı Bahçesi",
  venue_address: "İstanbul",
  map_url: "",
  bride_family: "Aylin & Cem Aksoy",
  groom_family: "Selin & Can Yalçın",
  timeline: [
    { time: "18:30", title: "Karşılama", description: "Bahçede buluşma" },
    { time: "19:00", title: "Nikâh", description: "Birlikte ilk adım" },
    { time: "20:00", title: "Yemek ve kutlama", description: "Aynı masada, sevdiklerimizle" },
  ],
  loading_message: "Davetiyemizi aç",
};


export function invitationThemePreview(theme: InvitationTheme) {
  if (theme.id === "eko-40303") return {
    ...previewInvitationContent,
    event_date: "2027-05-22",
    event_time: "19:00",
    venue: "Bahçe Salonu",
    venue_address: "",
    message: "Bu özel günü birlikte kutlamak için sizi düğünümüze bekliyoruz.",
    timeline: theme.design?.eucalyptusEdition ? [
      { time: "18:30", title: "Karşılama", description: "" },
      { time: "19:00", title: "Nikâh", description: "" },
      { time: "20:00", title: "Kutlama", description: "" },
    ] : [],
    ...(theme.design?.eucalyptusEdition ? {
      cover_name_size: undefined,
      loading_message: "Davetiyeyi aç",
      message: "Bu günü birlikte kutlamak dileğiyle.",
      invitation_copy: {
        countdown_title: "Buluşmaya doğru",
        venue_title: "Buluşma yeri",
        reply_title: "Katılımınızı bildirir misiniz?",
        reply_action: "Katılacağım",
        closing_message: "Görüşmek üzere",
      },
      show_gallery: true,
    } : {}),
  };
  if (theme.cover === "pocket") return {
    ...previewInvitationContent,
    cover_name_size: theme.design?.silverEdition ? undefined : previewInvitationContent.cover_name_size,
    bride_name: "Simay",
    groom_name: "Emirhan",
    event_date: "2027-07-13",
    event_time: "19:30",
    venue: "Düğün mekânı",
    venue_address: "",
    map_url: "",
    message: "Mutluluğumuzu paylaşmak için düğünümüze davetlisiniz.",
    loading_message: "Açmak için dokun",
    timeline: theme.design?.silverEdition ? [
      { time: "18:30", title: "Karşılama", description: "" },
      { time: "19:30", title: "Nikâh", description: "" },
      { time: "20:00", title: "Kutlama", description: "" },
    ] : [],
    menu: [],
    bride_family: theme.design?.silverEdition ? "Bahar ve Serkan Yıldırım" : "",
    groom_family: theme.design?.silverEdition ? "Elif ve Mehmet Tüzün" : "",
    show_gallery: true,
    story_title: "",
    story_text: "",
    dress_code_title: "",
    dress_code_note: "",
    special_note: "",
  };
  return theme.cover === "pearl" ? {
    ...previewInvitationContent,
    bride_name: "Begüm",
    groom_name: "Atilla",
    event_date: "2027-07-30",
    event_time: "20:45",
    venue: "Canikli Otel Düğün Salonu",
    message: "Düğün törenimizde sizlerle birlikte olmaktan onur duyarız.",
    venue_address: "",
    timeline: [],
    menu: [],
    story_title: "",
    story_text: "",
    dress_code_title: "",
    dress_code_note: "",
    special_note: "",
    map_url: "https://www.google.com/maps/search/?api=1&query=Canikli+Otel",
    bride_family: "",
    groom_family: "",
    loading_message: "Açmak için dokun",
  } : previewInvitationContent;
}
