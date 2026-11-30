import "./configure-dns.mjs";
import { MongoClient } from "mongodb";

const { MONGODB_URI } = process.env;
if (!MONGODB_URI) throw new Error("MONGODB_URI gerekli.");
if (process.env.NODE_ENV === "production" && process.env.ALLOW_DEMO_SEED !== "true")
  throw new Error("Üretim ortamında CRM demo verisi oluşturma kapalıdır.");

const client = new MongoClient(MONGODB_URI);
const ids = {
  lead: "c2a4d0bb-96f9-4f1d-9168-7b3736db8011",
  job: "e3566fe1-647d-46dc-a8d9-9dc857de1401",
  activityCall: "8d58fb89-62e8-420d-aa2a-ddb166951501",
  activityMeeting: "cf75be66-5c06-4748-a555-d6e64aa63702",
  activitySystem: "f5a9ca24-2e7f-4f02-b775-e981ed285503",
  taskProposal: "09f5284e-a4f8-4af8-93f2-f9f766865601",
  taskSupplier: "be51a329-2884-4ecf-92a9-f969fed95702",
  quote: "ddf577cd-879c-45a0-a7ba-51ee64978301",
  quoteSeries: "5c1ab369-557d-48bb-bccf-cf38f7bc8301",
};

try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || "wedding_memories");
  const user = await db.collection("users").findOne({ email: "organizasyon@gmail.com" });
  if (!user?.partner_id || user.role !== "partner" || user.staff_role !== "partner_owner")
    throw new Error("organizasyon@gmail.com için işletme sahibi bağlantısı bulunamadı.");
  const partner = await db.collection("partners").findOne({ id: user.partner_id, active: true });
  if (!partner || !(partner.business_types || []).includes("planner"))
    throw new Error("Hedef işletmede planner türü etkin değil.");

  const createdAt = "2026-11-30T09:00:00.000Z";
  const updatedAt = new Date().toISOString();
  const common = { partner_id: user.partner_id, updated_at: updatedAt, updated_by: user.id };

  await db.collection("business_leads").updateOne(
    { id: ids.lead, partner_id: user.partner_id },
    {
      $set: {
        ...common,
        idempotency_key: "985f3452-1e25-486d-a61c-a89bd8c70401",
        catalog_item_id: null,
        source: "manual_whatsapp",
        status: "quote_sent",
        customer_name: "Ayşe Yılmaz",
        customer_email: "ayse.demo@example.com",
        customer_phone: "05321234567",
        event_type: "Kır düğünü organizasyonu",
        event_date: "2027-06-12",
        city: "Elazığ",
        message: "250 kişilik kır düğünü; rustik konsept, masa süsleme, karşılama alanı ve koordinasyon talebi.",
        contact_preference: "whatsapp",
        privacy_notice_accepted_at: createdAt,
        marketing_consent: false,
        marketing_consent_at: null,
        assigned_to: user.id,
        lost_reason: null,
        lost_reason_note: "",
      },
      $setOnInsert: { id: ids.lead, created_at: createdAt },
    },
    { upsert: true },
  );

  const payments = [
    { id: "235956ae-2483-4d7d-ac8c-f65b74121101", amount_cents: 30_000_00, due_at: "2026-12-05", paid_at: "2026-12-05", method: "bank_transfer", note: "Kapora", created_at: createdAt, created_by: user.id },
    { id: "cc06d88d-d87e-442e-ac7a-23875c231102", amount_cents: 40_000_00, due_at: "2027-04-15", paid_at: null, method: "bank_transfer", note: "Ara ödeme", created_at: createdAt, created_by: user.id },
    { id: "42b8e38a-00a0-43f6-877f-e149f3081103", amount_cents: 50_000_00, due_at: "2027-06-10", paid_at: null, method: "cash", note: "Organizasyon öncesi bakiye", created_at: createdAt, created_by: user.id },
  ];
  const expenses = [
    { id: "17bcb3cf-dc70-4e19-946a-c6ea60121201", name: "Masa ve sandalye dekorasyonu", category: "supplier", amount_cents: 18_500_00, paid_at: "2027-05-10", vendor: "Elazığ Dekor", note: "250 kişilik kurulum", created_at: createdAt, created_by: user.id },
    { id: "6f31a282-182a-4806-9228-92d102a41202", name: "Çiçek ve sarf malzemeleri", category: "material", amount_cents: 9_750_00, paid_at: "2027-05-20", vendor: "Bahar Çiçekçilik", note: "Rustik konsept", created_at: createdAt, created_by: user.id },
    { id: "36e4d187-f116-491f-8015-1fe72d8d1203", name: "Kurulum ekibi", category: "personnel", amount_cents: 12_000_00, paid_at: "2027-06-12", vendor: "", note: "6 kişilik saha ekibi", created_at: createdAt, created_by: user.id },
  ];
  await db.collection("business_crm_jobs").updateOne(
    { id: ids.job, partner_id: user.partner_id },
    {
      $set: {
        ...common,
        business_type: "planner",
        status: "scheduled",
        title: "Ayşe & Mehmet Kır Düğünü",
        customer_name: "Ayşe Yılmaz",
        customer_phone: "05321234567",
        customer_email: "ayse.demo@example.com",
        event_type: "Kır düğünü",
        event_date: "2027-06-12",
        start_time: "18:00",
        end_time: "23:30",
        venue: "Botanik Kerem Garden",
        address: "Cumhuriyet, Saray Bosna Cd. No:2, Elazığ",
        gross_total_cents: 120_000_00,
        notes: "Demo kayıt — gerçek müşteri veya finansal işlem değildir.",
        details: { concept: "Rustik bahçe", setup_time: "10:00", suppliers: "Dekor, çiçek, ses sistemi ve karşılama ekibi", guest_count: 250, lead_id: ids.lead },
        payments,
        expenses,
        documents: [],
      },
      $setOnInsert: { id: ids.job, created_at: createdAt, created_by: user.id },
    },
    { upsert: true },
  );

  const activities = [
    { id: ids.activityCall, type: "call", content: "Müşteriyle davetli sayısı, konsept ve bütçe aralığı görüşüldü.", occurred_at: "2026-11-30T10:00:00.000Z" },
    { id: ids.activityMeeting, type: "meeting", content: "Mekân keşfi yapıldı; karşılama alanı ve masa planı netleştirildi.", occurred_at: "2026-12-01T11:30:00.000Z" },
    { id: ids.activitySystem, type: "system", content: "KDV dâhil teklif v1 müşteriye WhatsApp üzerinden iletildi.", occurred_at: "2026-12-01T14:00:00.000Z" },
  ];
  for (const activity of activities)
    await db.collection("crm_activities").updateOne(
      { id: activity.id, partner_id: user.partner_id },
      { $set: { ...activity, partner_id: user.partner_id, lead_id: ids.lead, created_at: createdAt, created_by: user.id } },
      { upsert: true },
    );

  const tasks = [
    { id: ids.taskProposal, title: "Teklif dönüşü için müşteriyi ara", description: "Paket kapsamı ve ödeme planı onayını al.", status: "todo", priority: "high", due_at: "2026-12-03T09:00:00.000Z" },
    { id: ids.taskSupplier, title: "Dekor tedarikçisi ön rezervasyonu", description: "Tarih uygunluğunu teyit et.", status: "in_progress", priority: "normal", due_at: "2026-12-04T12:00:00.000Z" },
  ];
  for (const task of tasks)
    await db.collection("crm_tasks").updateOne(
      { id: task.id, partner_id: user.partner_id },
      { $set: { ...task, partner_id: user.partner_id, lead_id: ids.lead, assigned_to: user.id, completed_at: null, created_at: createdAt, created_by: user.id, updated_at: updatedAt, updated_by: user.id } },
      { upsert: true },
    );

  const quoteLines = [
    { id: "45e8d290-81f9-43a9-a914-88e170a01301", source: "custom", catalog_item_id: null, catalog_item_updated_at: null, name: "Düğün organizasyon ve koordinasyon paketi", description: "Konsept, saha koordinasyonu ve karşılama", quantity: 1, unit_gross_cents: 120_000_00, vat_rate_bps: 2000, line_gross_cents: 120_000_00, line_net_cents: 100_000_00, line_vat_cents: 20_000_00 },
  ];
  await db.collection("crm_quotes").updateOne(
    { id: ids.quote, partner_id: user.partner_id },
    { $set: { id: ids.quote, series_id: ids.quoteSeries, partner_id: user.partner_id, lead_id: ids.lead, version: 1, status: "sent", currency: "TRY", lines: quoteLines, gross_cents: 120_000_00, net_cents: 100_000_00, vat_cents: 20_000_00, note: "Fiyatlara KDV dâhildir. Demo teklifidir.", valid_until: "2026-12-15", sent_at: "2026-12-01T14:00:00.000Z", viewed_at: null, accepted_at: null, rejected_at: null, expired_at: null, superseded_at: null, decision_evidence: null, created_at: createdAt, created_by: user.id, updated_at: updatedAt, updated_by: user.id } },
    { upsert: true },
  );

  console.log(JSON.stringify({ account: user.email, business: partner.name, lead_id: ids.lead, job_id: ids.job, title: "Ayşe & Mehmet Kır Düğünü", status: "seeded" }, null, 2));
} finally {
  await client.close();
}
