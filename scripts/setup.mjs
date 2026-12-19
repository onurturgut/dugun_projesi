import "./configure-dns.mjs";
import { MongoClient } from "mongodb";
import { randomBytes, randomUUID, scryptSync } from "node:crypto";
import { rebuildMediaCounters } from "./media-counters.mjs";
const { MONGODB_URI, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env;
const databaseOnly = process.argv.includes("--database-only");
if (
  !MONGODB_URI ||
  (!databaseOnly &&
    (!ADMIN_EMAIL || !ADMIN_PASSWORD || ADMIN_PASSWORD.length < 12))
)
  throw new Error(
    "MONGODB_URI, ADMIN_EMAIL ve en az 12 karakter ADMIN_PASSWORD gerekli.",
  );
const client = new MongoClient(MONGODB_URI);
try {
  await client.connect();
  const db = client.db(process.env.MONGODB_DB || "wedding_memories");
  await Promise.all([
    db.collection("partners").createIndex({ id: 1 }, { unique: true }),
    db.collection("users").createIndex({ id: 1 }, { unique: true }),
    db
      .collection("users")
      .createIndex(
        { owner_event_id: 1 },
        { unique: true, partialFilterExpression: { role: "owner" } },
      ),
    db.collection("weddings").createIndex({ partner_id: 1, owner_id: 1 }),
    db.collection("weddings").createIndex({ expires_at: 1 }),
    db.collection("media").createIndex({ id: 1 }, { unique: true }),
    db.collection("media").createIndex({ purge_at: 1 }),
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db
      .collection("product_favorites")
      .createIndex({ user_id: 1, product_key: 1 }, { unique: true }),
    db
      .collection("checkout_orders")
      .createIndex(
        { user_id: 1, idempotency_key: 1 },
        { name: "checkout_orders_user_idempotency_uq", unique: true },
      ),
    db
      .collection("checkout_orders")
      .createIndex(
        { order_number: 1 },
        { name: "checkout_orders_order_number_uq", unique: true },
      ),
    db
      .collection("checkout_orders")
      .createIndex(
        { user_id: 1, created_at: -1 },
        { name: "checkout_orders_user_created" },
      ),
    db
      .collection("registration_attempts")
      .createIndex({ created_at: 1 }, { expireAfterSeconds: 3600 }),
    db.collection("weddings").createIndex({ slug: 1 }, { unique: true }),
    db.collection("weddings").createIndex({ id: 1 }, { unique: true }),
    db.collection("design_snapshots").createIndex({ id: 1 }, { unique: true }),
    db
      .collection("design_snapshots")
      .createIndex({ wedding_id: 1, revision: -1 }, { unique: true }),
    db
      .collection("organization_approval_requests")
      .createIndex({ wedding_id: 1 }, { unique: true }),
    db
      .collection("organization_approval_requests")
      .createIndex({ partner_id: 1, submitted_at: -1 }),
    db.collection("sales").createIndex({ id: 1 }, { unique: true }),
    db
      .collection("sales")
      .createIndex({ idempotency_key: 1 }, { unique: true }),
    db.collection("sales").createIndex({ wedding_id: 1 }, { unique: true }),
    db.collection("sales").createIndex(
      { payment_reference: 1 },
      {
        unique: true,
        partialFilterExpression: { payment_reference: { $type: "string" } },
      },
    ),
    db.collection("payments").createIndex({ id: 1 }, { unique: true }),
    db
      .collection("payments")
      .createIndex({ idempotency_key: 1 }, { unique: true }),
    db.collection("payments").createIndex({ reference: 1 }, { unique: true }),
    db
      .collection("payments")
      .createIndex({ sale_id: 1, status: 1, paid_at: -1 }),
    db.collection("payments").createIndex(
      { bank_transaction_id: 1 },
      {
        name: "payments_bank_transaction_uq",
        unique: true,
        partialFilterExpression: { bank_transaction_id: { $type: "string" } },
      },
    ),
    db
      .collection("accounting_documents")
      .createIndex({ id: 1 }, { unique: true }),
    db
      .collection("accounting_documents")
      .createIndex({ sale_id: 1, type: 1 }, { unique: true }),
    db.collection("bank_transactions").createIndex({ id: 1 }, { unique: true }),
    db
      .collection("bank_transactions")
      .createIndex(
        { reference: 1, amount_cents: 1, occurred_at: 1 },
        { unique: true },
      ),
    db
      .collection("bank_transactions")
      .createIndex({ status: 1, occurred_at: -1 }),
    db
      .collection("sales")
      .createIndex({ partner_id: 1, period: 1, occurred_at: -1 }),
    db
      .collection("photographer_sales")
      .createIndex({ id: 1 }, { unique: true }),
    db
      .collection("photographer_sales")
      .createIndex({ idempotency_key: 1 }, { unique: true }),
    db
      .collection("photographer_sales")
      .createIndex({ originating_partner_id: 1, occurred_at: -1 }),
    db
      .collection("photographer_sales")
      .createIndex({ photographer_partner_id: 1, occurred_at: -1 }),
    db
      .collection("photographer_sales")
      .createIndex(
        { wedding_id: 1 },
        { unique: true, partialFilterExpression: { status: "paid" } },
      ),
    db.collection("photographer_sales").createIndex(
      { wedding_id: 1, status: 1 },
      {
        unique: true,
        partialFilterExpression: { status: "pending_customer_consent" },
      },
    ),
    db
      .collection("service_payout_ledger")
      .createIndex({ id: 1 }, { unique: true }),
    db
      .collection("service_payout_ledger")
      .createIndex(
        { sale_id: 1, beneficiary_type: 1, type: 1 },
        { unique: true },
      ),
    db
      .collection("service_payout_ledger")
      .createIndex({ beneficiary_id: 1, status: 1, created_at: -1 }),
    db.collection("service_payout_ledger").createIndex(
      { payment_reference: 1 },
      {
        unique: true,
        partialFilterExpression: { payment_reference: { $type: "string" } },
      },
    ),
    db
      .collection("monthly_sales_counters")
      .createIndex({ partner_id: 1, period: 1 }, { unique: true }),
    db.collection("commission_ledger").createIndex({ id: 1 }, { unique: true }),
    db
      .collection("commission_ledger")
      .createIndex({ partner_id: 1, period: 1, created_at: -1 }),
    db.collection("add_on_products").createIndex({ id: 1 }, { unique: true }),
    db
      .collection("add_on_products")
      .createIndex({ code: 1 }, { unique: true, sparse: true }),
    db.collection("add_on_products").createIndex({ active: 1, name: 1 }),
    db
      .collection("business_leads")
      .createIndex({ id: 1 }, { name: "business_leads_id_uq", unique: true }),
    db
      .collection("business_leads")
      .createIndex(
        { partner_id: 1, idempotency_key: 1 },
        { name: "business_leads_partner_idempotency_uq", unique: true },
      ),
    db
      .collection("business_leads")
      .createIndex(
        { partner_id: 1, status: 1, updated_at: -1 },
        { name: "business_leads_partner_status_updated" },
      ),
    db
      .collection("business_leads")
      .createIndex(
        { partner_id: 1, customer_phone: 1, created_at: -1 },
        { name: "business_leads_partner_phone_created" },
      ),
    db
      .collection("business_catalog_items")
      .createIndex(
        { partner_id: 1, active: 1, display_order: 1, updated_at: -1 },
        { name: "business_catalog_partner_active_order" },
      ),
    db
      .collection("crm_activities")
      .createIndex({ id: 1 }, { name: "crm_activities_id_uq", unique: true }),
    db
      .collection("crm_activities")
      .createIndex(
        { partner_id: 1, lead_id: 1, occurred_at: -1, created_at: -1 },
        { name: "crm_activities_partner_lead_timeline" },
      ),
    db
      .collection("crm_tasks")
      .createIndex({ id: 1 }, { name: "crm_tasks_id_uq", unique: true }),
    db
      .collection("crm_tasks")
      .createIndex(
        { partner_id: 1, lead_id: 1, status: 1, due_at: 1 },
        { name: "crm_tasks_partner_lead_status_due" },
      ),
    db
      .collection("crm_tasks")
      .createIndex(
        { partner_id: 1, assigned_to: 1, status: 1, due_at: 1 },
        { name: "crm_tasks_partner_assignee_status_due" },
      ),
    db
      .collection("crm_quotes")
      .createIndex({ id: 1 }, { name: "crm_quotes_id_uq", unique: true }),
    db
      .collection("crm_quotes")
      .createIndex(
        { partner_id: 1, lead_id: 1, version: -1 },
        { name: "crm_quotes_partner_lead_version_uq", unique: true },
      ),
    db
      .collection("crm_quotes")
      .createIndex(
        { partner_id: 1, status: 1, valid_until: 1 },
        { name: "crm_quotes_partner_status_validity" },
      ),
    db
      .collection("customer_accounts")
      .createIndex(
        { id: 1 },
        { name: "customer_accounts_id_uq", unique: true },
      ),
    db
      .collection("customer_accounts")
      .createIndex(
        { partner_id: 1, identity_key: 1 },
        { name: "customer_accounts_partner_identity_uq", unique: true },
      ),
    db
      .collection("crm_quote_conversions")
      .createIndex(
        { quote_id: 1 },
        { name: "crm_quote_conversions_quote_uq", unique: true },
      ),
    db
      .collection("crm_quote_conversions")
      .createIndex(
        { partner_id: 1, lead_id: 1, created_at: -1 },
        { name: "crm_quote_conversions_partner_lead_created" },
      ),
    db.collection("partners").createIndex(
      { "storefront.slug": 1 },
      {
        name: "partners_storefront_slug_uq",
        unique: true,
        partialFilterExpression: { "storefront.slug": { $type: "string" } },
      },
    ),
    db.collection("agent_reports").createIndex({ id: 1 }, { unique: true }),
    db
      .collection("agent_reports")
      .createIndex({ run_id: 1, agent_name: 1 }, { unique: true }),
    db.collection("agent_reports").createIndex({ created_at: -1 }),
    db
      .collection("agent_reports")
      .createIndex({ review_status: 1, status: 1, created_at: -1 }),
    db.collection("media").createIndex({ storage_path: 1 }, { unique: true }),
    db
      .collection("media")
      .createIndex({ wedding_id: 1, deleted_at: 1, uploaded_at: -1, id: -1 }),
    db.collection("media").createIndex({
      wedding_id: 1,
      deleted_at: 1,
      type: 1,
      uploaded_at: -1,
      id: -1,
    }),
    db
      .collection("media")
      .createIndex({ wedding_id: 1, deleted_at: 1, size_bytes: -1, id: -1 }),
    db.collection("media").createIndex({
      processing_status: 1,
      processing_attempts: 1,
      uploaded_at: 1,
    }),
    db.collection("sessions").createIndex({ token: 1 }, { unique: true }),
    db
      .collection("sessions")
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    db.collection("sessions").createIndex({ userId: 1, createdAt: -1 }),
    db.collection("upload_tickets").createIndex({ token: 1 }, { unique: true }),
    db.collection("upload_tickets").createIndex({ expiresAt: 1 }),
    db.collection("upload_tickets").createIndex({ weddingId: 1, createdAt: 1 }),
    db
      .collection("upload_tickets")
      .createIndex({ weddingId: 1, reservation_released: 1, expiresAt: 1 }),
    db
      .collection("login_attempts")
      .createIndex({ createdAt: 1 }, { expireAfterSeconds: 900 }),
    db.collection("login_attempts").createIndex({ key: 1, createdAt: 1 }),
    db.collection("login_attempts").createIndex({ ipKey: 1, createdAt: 1 }),
    db.collection("audit_logs").createIndex({ at: -1 }),
    db.collection("audit_logs").createIndex({ actor_id: 1, at: -1 }),
    db.collection("audit_logs").createIndex({ partner_id: 1, at: -1 }),
    db.collection("users").createIndex(
      { partner_id: 1, staff_role: 1 },
      {
        name: "users_partner_active_owner_uq",
        unique: true,
        partialFilterExpression: {
          role: "partner",
          staff_role: "partner_owner",
          disabled: false,
        },
      },
    ),
    db.collection("print_jobs").createIndex({ id: 1 }, { unique: true }),
    db.collection("print_jobs").createIndex({ wedding_id: 1, created_at: -1 }),
    db
      .collection("print_jobs")
      .createIndex({ printer_account_id: 1, status: 1, created_at: -1 }),
    db
      .collection("organization_participants")
      .createIndex({ wedding_id: 1, account_id: 1 }, { unique: true }),
    db
      .collection("organization_participants")
      .createIndex({ account_id: 1, active: 1, wedding_id: 1 }),
    db.collection("organization_participants").createIndex(
      { wedding_id: 1, participant_role: 1 },
      {
        unique: true,
        partialFilterExpression: {
          participant_role: "photographer",
          active: true,
        },
      },
    ),
    db
      .collection("photographer_invitations")
      .createIndex({ token_hash: 1 }, { unique: true }),
    db.collection("photographer_invitations").createIndex({ expires_at: 1 }),
    db.collection("archive_jobs").createIndex({ id: 1 }, { unique: true }),
    db.collection("archive_jobs").createIndex({ status: 1, created_at: 1 }),
    db.collection("archive_jobs").createIndex({ expires_at: 1 }),
    db
      .collection("payment_intents")
      .createIndex({ id: 1 }, { unique: true, name: "payment_intents_id_uq" }),
    db
      .collection("payment_intents")
      .createIndex(
        { idempotency_key: 1 },
        { unique: true, name: "payment_intents_idempotency_uq" },
      ),
    db
      .collection("payment_intents")
      .createIndex(
        { provider: 1, provider_intent_id: 1 },
        { unique: true, sparse: true, name: "payment_intents_provider_uq" },
      ),
    db
      .collection("payment_intents")
      .createIndex(
        { sale_id: 1, status: 1, created_at: -1 },
        { name: "payment_intents_sale_status" },
      ),
    db
      .collection("integration_outbox")
      .createIndex(
        { id: 1 },
        { unique: true, name: "integration_outbox_id_uq" },
      ),
    db
      .collection("integration_outbox")
      .createIndex(
        { idempotency_key: 1 },
        { unique: true, name: "integration_outbox_idempotency_uq" },
      ),
    db
      .collection("integration_outbox")
      .createIndex(
        { status: 1, available_at: 1, created_at: 1 },
        { name: "integration_outbox_delivery_queue" },
      ),
    db.collection("integration_outbox").createIndex(
      {
        capability: 1,
        provider: 1,
        status: 1,
        available_at: 1,
        created_at: 1,
      },
      { name: "integration_outbox_provider_queue_v2" },
    ),
    db
      .collection("integration_webhook_events")
      .createIndex(
        { provider: 1, provider_event_id: 1 },
        { unique: true, name: "integration_webhooks_provider_event_uq" },
      ),
    db
      .collection("integration_webhook_events")
      .createIndex(
        { received_at: -1, status: 1 },
        { name: "integration_webhooks_received" },
      ),
    db.collection("integration_webhook_events").createIndex(
      {
        capability: 1,
        provider: 1,
        status: 1,
        available_at: 1,
        received_at: 1,
      },
      { name: "integration_webhooks_provider_queue_v2" },
    ),
    db
      .collection("maintenance_runs")
      .createIndex({ at: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 }),
  ]);
  if (!databaseOnly) {
    const salt = randomBytes(16).toString("hex");
    await db.collection("users").updateOne(
      { email: ADMIN_EMAIL.toLowerCase().trim() },
      {
        $set: { display_name: "Süperadmin" },
        $setOnInsert: {
          id: randomUUID(),
          salt,
          passwordHash: scryptSync(ADMIN_PASSWORD, salt, 64).toString("hex"),
          role: "platform",
          staff_role: "platform_admin",
          partner_id: null,
          display_name: "Süperadmin",
          disabled: false,
          must_change_password: false,
        },
      },
      { upsert: true },
    );
  }
  await db
    .collection("users")
    .updateMany({ role: "platform" }, { $set: { display_name: "Süperadmin" } });
  await db.collection("weddings").updateOne(
    { slug: "oguz-hilal" },
    {
      $set: { name: "ShineQR Platform" },
      $setOnInsert: {
        id: randomUUID(),
        slug: "oguz-hilal",
        bride_name: "HİLAL",
        groom_name: "OĞUZ",
        wedding_date: null,
        cover_images: [1, 2, 3, 4].map((i) => `/covers/couple-${i}.jpg`),
        hero_message: "Anılarımızla bu özel günü birlikte ölümsüzleştirelim",
        thank_you_message:
          "Bu mutlu günümüze anılarınızla eşlik ettiğiniz için teşekkür ederiz.",
        auto_approve: false,
        created_at: new Date().toISOString(),
        partner_id: "platform",
        owner_id: null,
        title: "Oğuz & Hilal",
        event_type: "Düğün",
        logo_url: "",
        upload_days: 7,
        trash_days: 7,
        uploads_open_at: new Date().toISOString(),
        uploads_close_at: null,
        expires_at: null,
        upload_enabled: true,
        purged_at: null,
      },
    },
    { upsert: true },
  );
  await db.collection("partners").updateOne(
    { id: "platform" },
    {
      $setOnInsert: {
        id: "platform",
        name: "ShineQR Platform",
        logo_url: "",
        active: true,
        created_at: new Date().toISOString(),
      },
    },
    { upsert: true },
  );
  const counterCount = await rebuildMediaCounters(db);
  console.log(
    databaseOnly
      ? "İndeksler ve Oğuz & Hilal düğünü hazır. Yönetici hesabı değiştirilmedi."
      : "İndeksler, yönetici hesabı ve Oğuz & Hilal düğünü hazır. Mevcut kayıtlar değiştirilmedi.",
  );
  console.log(`${counterCount} organizasyonun medya sayaÃ§larÄ± yenilendi.`);
} finally {
  await client.close();
}
