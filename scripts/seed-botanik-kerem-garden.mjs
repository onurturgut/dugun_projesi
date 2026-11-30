import "./configure-dns.mjs";
import { MongoClient } from "mongodb";

const { MONGODB_URI } = process.env;
const apply = process.argv.includes("--apply");
if (!MONGODB_URI) throw new Error("MONGODB_URI gerekli.");
if (!apply) {
  console.log(
    "Önizleme: Botanik Kerem Garden kaydı hazırlanacak. Yazmak için --apply kullanın.",
  );
  process.exit(0);
}
if (
  process.env.NODE_ENV === "production" &&
  process.env.ALLOW_BUSINESS_SEED !== "true"
)
  throw new Error("Üretim ortamında işletme seed işlemi kapalıdır.");

const id = "botanik-kerem-garden";
const name = "Botanik Kerem Garden Kır Düğün Ve Organizasyon Salonu";
const address = "Cumhuriyet, Saray Bosna Cd. no:2, 23270 Abdullahpaşa/Elazığ";
const mapUrl =
  "https://www.google.com/maps/place//data=!4m2!3m1!1s0x4076eb7d612741ff:0x31a8f417514b36c3?sa=X&ved=1t:8290&ictx=111";
const workingHours = "Pazartesi–Pazar 09:00–20:00";
const now = new Date().toISOString();
const partner = {
  id,
  name,
  phone: "05388680250",
  address,
  logo_url: "/businesses/botanik-kerem-garden/logo.svg",
  business_types: ["venue", "planner"],
  active: true,
  storefront: {
    slug: id,
    status: "published",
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
    public_address: address,
    map_url: mapUrl,
    show_phone: true,
    show_address: true,
    published_at: now,
    updated_at: now,
    updated_by: "seed:botanik-kerem-garden",
  },
  settings: {
    version: 1,
    profile: {
      public_name: name,
      website_url: "",
      instagram_url: "https://www.instagram.com/botanikkeremgarden/",
      tiktok_url: "",
      facebook_url: "",
      service_cities: ["Elazığ"],
      working_hours: workingHours,
      operations_contact_name: "",
      operations_contact_email: "",
    },
    brand: {
      customer_facing_name: "Botanik Kerem Garden",
      support_phone: "05388680250",
      support_email: "",
      primary_color: "#173F2A",
      welcome_text: "Özel günlerinize doğanın içinde ev sahipliği yapıyoruz.",
      completion_text: "İlginiz için teşekkür ederiz.",
      show_partner_brand: true,
    },
    locations: [
      {
        id: "a938fbc7-a7a9-4daf-9464-202fc4c2ab07",
        name: "Botanik Kerem Garden",
        address,
        map_url: mapUrl,
        capacity: null,
        working_hours: workingHours,
        closed_weekdays: [],
        active: true,
      },
    ],
    organization_defaults: {
      event_type: "Düğün",
      venue: "Botanik Kerem Garden",
      hero_message: "Özel günlerinize doğanın içinde ev sahipliği yapıyoruz.",
      thank_you_message:
        "Bu özel gününüzde bizi tercih ettiğiniz için teşekkür ederiz.",
    },
    notifications: {
      approval_updates: true,
      photographer_delivery: true,
      quota_warning: true,
      retention_warning: true,
      print_updates: true,
      finance_updates: true,
      weekly_summary: false,
    },
    privacy: { customer_data_contact_email: "", security_alerts: true },
  },
};

const client = new MongoClient(MONGODB_URI);
try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || "wedding_memories");
  await db
    .collection("partners")
    .updateOne(
      { id },
      { $set: partner, $setOnInsert: { created_at: now } },
      { upsert: true },
    );
  console.log(`İşletme kaydı hazır: ${id}`);
} finally {
  await client.close();
}
