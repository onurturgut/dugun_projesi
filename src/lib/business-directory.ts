import { z } from "zod";
import type { BusinessStorefront, BusinessType, Partner } from "./models";

export const BUSINESS_TYPES = [
  "venue",
  "planner",
  "photography",
  "print_vendor",
  "bridal",
  "florist",
  "invitation",
  "music_entertainment",
  "beauty",
  "transportation",
  "other",
] as const satisfies readonly BusinessType[];

export const BUSINESS_TYPE_LABELS: Record<BusinessType, string> = {
  venue: "Düğün salonu",
  planner: "Organizasyon firması",
  photography: "Fotoğraf ve video",
  print_vendor: "Baskı ve albüm",
  bridal: "Gelinlik",
  florist: "Çiçek ve dekorasyon",
  invitation: "Davetiye",
  music_entertainment: "Müzik ve eğlence",
  beauty: "Kuaför ve güzellik",
  transportation: "Ulaşım",
  other: "Diğer hizmetler",
};

const publicImage = z
  .string()
  .max(2048)
  .refine(
    (value) =>
      /^\/covers\/[a-zA-Z0-9._-]+$/.test(value) ||
      /^\/businesses\/[a-z0-9-]+\/[a-zA-Z0-9._-]+$/.test(value) ||
      /^\/api\/covers\/[0-9a-f-]{36}$/.test(value) ||
      /^https:\/\//.test(value),
  );

export const businessStorefrontInput = z
  .object({
    slug: z
      .string()
      .trim()
      .min(3)
      .max(100)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
    status: z.enum(["draft", "published", "suspended"]),
    short_description: z.string().trim().max(240),
    about: z.string().trim().max(4000),
    cover_images: z.array(publicImage).max(12),
    service_cities: z.array(z.string().trim().min(2).max(80)).max(20),
    featured_services: z.array(z.string().trim().min(2).max(100)).max(12),
    whatsapp_phone: z
      .string()
      .regex(/^0[0-9]{10}$/)
      .or(z.literal("")),
    public_address: z.string().trim().max(500).default(""),
    map_url: z
      .string()
      .trim()
      .max(1000)
      .refine(
        (value) =>
          !value ||
          (value.startsWith("https://") &&
            z.string().url().safeParse(value).success),
        "Harita bağlantısı HTTPS olmalı.",
      )
      .default(""),
    latitude: z.number().min(-90).max(90).nullable().default(null),
    longitude: z.number().min(-180).max(180).nullable().default(null),
    show_phone: z.boolean(),
    show_address: z.boolean(),
  })
  .strict();

export type PublicBusiness = {
  id: string;
  unverified?: boolean;
  slug: string;
  name: string;
  logo_url: string;
  business_types: BusinessType[];
  short_description: string;
  about: string;
  cover_images: string[];
  service_cities: string[];
  featured_services: string[];
  whatsapp_phone: string | null;
  phone: string | null;
  address: string | null;
  map_url: string | null;
  working_hours: string | null;
  social_links: {
    website: string | null;
    instagram: string | null;
    tiktok: string | null;
    facebook: string | null;
  };
};

export const BUILT_IN_PUBLIC_BUSINESSES: PublicBusiness[] = [
  {
    id: "botanik-kerem-garden",
    slug: "botanik-kerem-garden",
    name: "Botanik Kerem Garden Kır Düğün Ve Organizasyon Salonu",
    logo_url: "/businesses/botanik-kerem-garden/logo.svg",
    business_types: ["venue", "planner"],
    short_description:
      "Elazığ'da doğayla iç içe kır düğünü ve özel gün organizasyonları.",
    about:
      "Özel günlerinizi özel anılarla süsleyebileceğiniz, kendine özgü dekor, güler yüzlü personel ve ispatlanmış hizmet kalitesi ile düğün ve benzeri organizasyonlarınıza ev sahipliği yapıyoruz. Temiz havada, ağacın, yeşilin ve görselin bol olduğu mekanımızda, siz ve konuklarınızla birlikte en özel gününüzde birlikte olmayı diliyoruz.",
    cover_images: [
      "/businesses/botanik-kerem-garden/aerial.webp",
      "/businesses/botanik-kerem-garden/evening-event.webp",
      "/businesses/botanik-kerem-garden/pond.webp",
      "/businesses/botanik-kerem-garden/pond-table.webp",
      "/businesses/botanik-kerem-garden/garden-tables.jpg",
    ],
    service_cities: ["Elazığ"],
    featured_services: ["Kır düğünü", "Nişan", "Özel gün organizasyonu"],
    whatsapp_phone: "05388680250",
    phone: "05388680250",
    address: "Cumhuriyet, Saray Bosna Cd. no:2, 23270 Abdullahpaşa/Elazığ",
    map_url:
      "https://www.google.com/maps/place//data=!4m2!3m1!1s0x4076eb7d612741ff:0x31a8f417514b36c3?sa=X&ved=1t:8290&ictx=111",
    working_hours: "Pazartesi–Pazar 09:00–20:00",
    social_links: {
      website: null,
      instagram: "https://www.instagram.com/botanikkeremgarden/",
      tiktok: null,
      facebook: null,
    },
  },
];

export function mergePublicBusinesses(
  stored: PublicBusiness[],
  builtIn = BUILT_IN_PUBLIC_BUSINESSES,
) {
  const storedSlugs = new Set(stored.map((business) => business.slug));
  return [
    ...stored,
    ...builtIn.filter((business) => !storedSlugs.has(business.slug)),
  ].sort((left, right) => left.name.localeCompare(right.name, "tr-TR"));
}

export function builtInPublicBusiness(slug: string) {
  return BUILT_IN_PUBLIC_BUSINESSES.find((business) => business.slug === slug);
}

export const publicStorefrontFilter = {
  $or: [
    { active: true, temporary: { $exists: false } },
    { temporary: { $exists: true }, "storefront.status": "published" },
  ],
};

export function publicBusiness(partner: Partner): PublicBusiness | null {
  const storefront = partner.storefront;
  if (partner.temporary) {
    if (storefront?.status !== "published") return null;
  } else if (!partner.active) return null;
  const legacyPublished = !storefront && Boolean(partner.logo_url);
  if (!legacyPublished && storefront?.status !== "published") return null;
  return {
    id: partner.id,
    ...(partner.temporary ? { unverified: true } : {}),
    slug: storefront?.slug || partner.id,
    name:
      partner.settings?.profile.public_name?.trim() ||
      partner.settings?.brand.customer_facing_name?.trim() ||
      partner.name,
    logo_url: partner.logo_url || "",
    business_types: partner.business_types?.filter((type) =>
      BUSINESS_TYPES.includes(type),
    ) || ["other"],
    short_description: storefront?.short_description || "",
    about: storefront?.about || "",
    cover_images: storefront?.cover_images || [],
    service_cities:
      storefront?.service_cities ||
      partner.settings?.profile.service_cities ||
      [],
    featured_services: storefront?.featured_services || [],
    whatsapp_phone: storefront?.whatsapp_phone || null,
    phone: storefront?.show_phone ? partner.phone || null : null,
    address: storefront?.show_address
      ? storefront.public_address || partner.address || null
      : null,
    map_url: storefront?.show_address ? storefront.map_url || null : null,
    working_hours: partner.settings?.profile.working_hours || null,
    social_links: {
      website: partner.settings?.profile.website_url || null,
      instagram: partner.settings?.profile.instagram_url || null,
      tiktok: partner.settings?.profile.tiktok_url || null,
      facebook: partner.settings?.profile.facebook_url || null,
    },
  };
}

export function defaultStorefront(
  partner: Pick<Partner, "id" | "name">,
): BusinessStorefront {
  return {
    slug: partner.id,
    status: "draft",
    short_description: "",
    about: "",
    cover_images: [],
    service_cities: [],
    featured_services: [],
    whatsapp_phone: "",
    public_address: "",
    map_url: "",
    latitude: null,
    longitude: null,
    show_phone: false,
    show_address: false,
  };
}

export function storefrontPublicationIssues(
  partner: Pick<Partner, "name" | "business_types">,
  storefront: BusinessStorefront,
) {
  const issues: string[] = [];
  if (!partner.name.trim()) issues.push("İşletme adı gerekli.");
  if (!partner.business_types?.length)
    issues.push("En az bir işletme kategorisi gerekli.");
  if (storefront.short_description.trim().length < 20)
    issues.push("Kısa açıklama en az 20 karakter olmalı.");
  if (!storefront.service_cities.length)
    issues.push("En az bir hizmet şehri gerekli.");
  return issues;
}
