import type { PhysicalQuoteEstimate } from "./physical-catalog";
import type { WeddingDesign } from "./design";
import type { QrProductId } from "./qr-products";
import type { DigitalInvitationContent } from "./digital-invitation";
import type {
  AddOnSelection,
  PackageCode,
  PackagePolicy,
  PriceSnapshot,
  PhotographerPackagePolicy,
  PhotographerSettlementSnapshot,
} from "./commercial-policy";
export type Role = "platform" | "partner" | "owner" | "customer";
export type BusinessType =
  | "venue"
  | "planner"
  | "photography"
  | "print_vendor"
  | "bridal"
  | "florist"
  | "invitation"
  | "music_entertainment"
  | "beauty"
  | "transportation"
  | "other";

export interface BusinessStorefront {
  slug: string;
  status: "draft" | "published" | "suspended";
  short_description: string;
  about: string;
  cover_images: string[];
  service_cities: string[];
  featured_services: string[];
  whatsapp_phone: string;
  public_address: string;
  map_url: string;
  latitude: number | null;
  longitude: number | null;
  show_phone: boolean;
  show_address: boolean;
  published_at?: string | null;
  updated_at?: string;
  updated_by?: string;
}

export interface BusinessCatalogItem {
  id: string;
  partner_id: string;
  kind: "product" | "service" | "package";
  name: string;
  description: string;
  category: string;
  image_url: string;
  price_display: "fixed" | "from" | "quote_only";
  gross_price_cents: number | null;
  currency: "TRY";
  unit_label: string;
  active: boolean;
  display_order: number;
  created_at: string;
  created_by: string;
  updated_at: string;
  updated_by: string;
}

export type BusinessLeadStatus =
  | "new"
  | "contacted"
  | "meeting"
  | "quote_preparing"
  | "quote_sent"
  | "won"
  | "lost";

export type BusinessLeadSource =
  | "storefront"
  | "manual_phone"
  | "manual_whatsapp"
  | "manual_instagram"
  | "manual_other";

export type BusinessLeadLostReason =
  | "price_high"
  | "date_unavailable"
  | "competitor"
  | "customer_cancelled"
  | "unreachable"
  | "other";

export interface BusinessLead {
  id: string;
  idempotency_key: string;
  partner_id: string;
  catalog_item_id: string | null;
  source: BusinessLeadSource;
  status: BusinessLeadStatus;
  customer_name: string;
  customer_email: string;
  customer_phone: string;
  event_type: string;
  event_date: string | null;
  city: string;
  message: string;
  contact_preference: "phone" | "email" | "whatsapp";
  privacy_notice_accepted_at: string;
  marketing_consent: boolean;
  marketing_consent_at: string | null;
  assigned_to: string | null;
  lost_reason?: BusinessLeadLostReason | null;
  lost_reason_note?: string;
  created_at: string;
  updated_at: string;
  updated_by: string | null;
}

export type BusinessCrmJobStatus =
  | "draft"
  | "proposal"
  | "confirmed"
  | "scheduled"
  | "in_progress"
  | "delivery_pending"
  | "completed"
  | "postponed"
  | "cancelled";
export interface BusinessCrmPayment {
  id: string;
  amount_cents: number;
  due_at: string;
  paid_at: string | null;
  method: "cash" | "bank_transfer" | "card" | "other";
  note: string;
  created_at: string;
  created_by: string;
}
export interface BusinessCrmExpense {
  id: string;
  name: string;
  category: string;
  amount_cents: number;
  paid_at: string;
  vendor: string;
  note: string;
  created_at: string;
  created_by: string;
}
export interface BusinessCrmDocument {
  id: string;
  type:
    | "receipt"
    | "invoice"
    | "expense_receipt"
    | "proposal"
    | "delivery"
    | "other";
  file_name: string;
  mime_type: string;
  size_bytes: number;
  storage_path: string;
  created_at: string;
  created_by: string;
}
export interface BusinessCrmJob {
  id: string;
  partner_id: string;
  business_type: "photography" | "venue" | "planner" | "bridal";
  status: BusinessCrmJobStatus;
  title: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  event_type: string;
  event_date: string;
  start_time: string;
  end_time: string;
  venue: string;
  address: string;
  gross_total_cents: number;
  notes: string;
  details: Record<string, string | number | boolean | null>;
  payments: BusinessCrmPayment[];
  expenses: BusinessCrmExpense[];
  documents: BusinessCrmDocument[];
  created_at: string;
  created_by: string;
  updated_at: string;
  updated_by: string;
}
export type CrmActivityType = "note" | "call" | "email" | "meeting" | "system";
export interface CrmActivity {
  id: string;
  partner_id: string;
  lead_id: string;
  type: CrmActivityType;
  content: string;
  occurred_at: string;
  created_at: string;
  created_by: string;
}
export type CrmTaskStatus = "todo" | "in_progress" | "done" | "cancelled";
export interface CrmTask {
  id: string;
  partner_id: string;
  lead_id: string;
  title: string;
  description: string;
  status: CrmTaskStatus;
  priority: "low" | "normal" | "high";
  due_at: string | null;
  assigned_to: string | null;
  completed_at: string | null;
  created_at: string;
  created_by: string;
  updated_at: string;
  updated_by: string;
}
export type CrmQuoteStatus =
  | "draft"
  | "sent"
  | "viewed"
  | "accepted"
  | "rejected"
  | "expired"
  | "superseded";
export interface CrmQuoteLineSnapshot {
  id: string;
  source: "catalog" | "custom";
  catalog_item_id: string | null;
  catalog_item_updated_at: string | null;
  name: string;
  description: string;
  quantity: number;
  unit_gross_cents: number;
  vat_rate_bps: number;
  line_gross_cents: number;
  line_net_cents: number;
  line_vat_cents: number;
}
export interface CrmQuote {
  id: string;
  series_id: string;
  partner_id: string;
  lead_id: string;
  version: number;
  status: CrmQuoteStatus;
  currency: "TRY";
  lines: CrmQuoteLineSnapshot[];
  gross_cents: number;
  net_cents: number;
  vat_cents: number;
  note: string;
  valid_until: string | null;
  sent_at: string | null;
  viewed_at: string | null;
  accepted_at: string | null;
  rejected_at: string | null;
  expired_at: string | null;
  superseded_at: string | null;
  decision_evidence: {
    source: "manual_record";
    note: string;
    recorded_at: string;
    recorded_by: string;
  } | null;
  created_at: string;
  created_by: string;
  updated_at: string;
  updated_by: string;
}
export interface CustomerAccountRecord {
  id: string;
  partner_id: string;
  identity_key: string;
  name: string;
  email: string;
  phone: string;
  created_at: string;
  created_by: string;
  updated_at: string;
  updated_by: string;
}
export interface CrmQuoteConversion {
  id: string;
  quote_id: string;
  quote_version: number;
  partner_id: string;
  lead_id: string;
  customer_account_id: string;
  wedding_id: string;
  sale_id: string;
  created_at: string;
  created_by: string;
}
export type StaffRole =
  | "platform_admin"
  | "finance_manager"
  | "operations_manager"
  | "design_manager"
  | "partner_owner"
  | "partner_sales"
  | "partner_operations_design"
  | "photographer"
  | "print_vendor"
  | "organization_owner"
  | "organization_editor"
  | "album_viewer";
export type Permission =
  | "partner.manage"
  | "partner.manage_staff"
  | "crm.view_own"
  | "crm.manage_own"
  | "organization.create"
  | "organization.update"
  | "organization.submit"
  | "organization.approve"
  | "organization.activate"
  | "organization.cancel"
  | "album.view"
  | "album.download"
  | "album.manage"
  | "media.upload_professional"
  | "print_job.view_assigned"
  | "print_job.manage"
  | "print_job.update_status"
  | "design.select"
  | "design.request_revision"
  | "design.approve_for_print"
  | "finance.view_own"
  | "finance.view_all"
  | "commission.view_own"
  | "commission.manage"
  | "payout.approve"
  | "payout.mark_paid"
  | "agent.report.view"
  | "agent.report.manage"
  | "account.impersonate_readonly";
export interface Account {
  id: string;
  owner_event_id?: string;
  email: string;
  role: Role;
  partner_id: string | null;
  display_name: string;
  phone?: string;
  must_change_password: boolean;
  disabled: boolean;
  mfa_enabled?: boolean;
  partner_name?: string;
  partner_logo_url?: string;
  business_types?: BusinessType[];
  theme?: "light" | "dark" | "system";
  media_permissions?: MediaPermissions;
  staff_role?: StaffRole;
  permission_overrides?: Partial<Record<Permission, boolean>>;
  assigned_event_ids?: string[];
  preview_read_only?: boolean;
  impersonated_by?: { id: string; display_name: string };
}
export interface ProductFavorite {
  id: string;
  user_id: string;
  product_key: string;
  category: string;
  product_slug: string;
  created_at: string;
}
export interface QrCopyOption {
  id: string;
  text: string;
  active: boolean;
  sort_order: number;
  created_at: string;
  updated_at: string;
  updated_by: string;
}
export interface QrWeddingCartItem {
  id: string;
  user_id: string;
  quantity: 1;
  product_category: "qr-wedding-paketleri";
  product_slug: string;
  collection_id: string;
  product_name?: string;
  package_snapshot: {
    catalog_version: number;
    code: string;
    name: string;
    currency: "TRY";
    gross_cents: number;
    vat_rate_bps: number;
    qr_quantity: number;
    welcome_sign_quantity: number;
    upload_days: number;
    retention_months: number;
    bulk_download: true;
    loading_page: true;
    wedding_page: true;
  };
  personalization: {
    qr_orientation: "horizontal" | "vertical";
    event_type: "nişan" | "düğün" | "kına" | "sünnet" | "özel etkinlik";
    bride_name?: string;
    groom_name?: string;
    participant_name?: string;
    event_date: string;
    copy_option_id?: string;
    custom_copy?: string;
    resolved_copy: string;
  };
  created_at: string;
  updated_at: string;
}
export interface PhysicalInvitationCartItem {
  id: string;
  user_id: string;
  quantity: 1;
  product_category: "fiziksel-davetiyeler";
  product_slug: string;
  collection_id: string;
  product_snapshot: {
    version: 1;
    name: string;
    image: string;
    price_mode: "quote_only";
    estimate?: PhysicalQuoteEstimate;
  };
  personalization: {
    invitation_print: string;
    envelope_print: string;
    event_type: "Düğün" | "Nişan" | "Sünnet" | "Diğer";
    bride_name: string;
    bride_surname: string;
    groom_name: string;
    groom_surname: string;
    bride_father_name: string;
    bride_mother_name: string;
    groom_father_name: string;
    groom_mother_name: string;
    event_date: string;
    event_time: string;
    venue: string;
    venue_phone: string;
    address: string;
    henna_date: string;
    henna_time: string;
    henna_venue: string;
    henna_phone: string;
    henna_address: string;
    child_name: string;
    child_mother_name: string;
    child_father_name: string;
    invitation_text: string;
    invitation_quantity: number | null;
    order_note: string;
  };
  created_at: string;
  updated_at: string;
}
export type CartItem = QrWeddingCartItem | PhysicalInvitationCartItem;
export interface CheckoutPartnerReference {
  code: string;
  partner_id: string;
  partner_name: string;
}

export interface CheckoutOrder {
  id: string;
  order_number: string;
  user_id: string;
  idempotency_key: string;
  status: "awaiting_transfer" | "awaiting_3d" | "paid" | "cancelled";
  payment_method: "bank_transfer" | "credit_card_3ds";
  payment_status: "pending" | "requires_action" | "paid" | "failed";
  currency: "TRY";
  gross_cents: number;
  vat_cents: number;
  net_cents: number;
  cart_snapshot: CartItem[];
  partner_reference?: CheckoutPartnerReference;
  invitation_draft_id?: string;
  invitation_organization_id?: string;
  digital_memory_organization_id?: string;
  transfer_confirmation?: {
    reference: string;
    confirmed_at: string;
    confirmed_by: string;
  };
  customer: {
    full_name: string;
    email: string;
    phone: string;
    billing_type: "individual" | "business";
    billing_address: string;
    company_name?: string;
    tax_number?: string;
    tax_office?: string;
  };
  organization: {
    title: string;
    event_type: string;
    event_date: string;
    venue: string;
    city: string;
    note: string;
  };
  consents: {
    preliminary_information: true;
    distance_sales: true;
    privacy_notice: true;
    accepted_at: string;
    legal_document_version: string;
  };
  created_at: string;
  updated_at: string;
}
export type MediaPermissions = {
  view: boolean;
  download: boolean;
  manage: boolean;
  archive: boolean;
};
export interface Partner {
  id: string;
  name: string;
  phone?: string;
  address?: string;
  logo_url: string;
  active: boolean;
  created_at: string;
  business_types?: BusinessType[];
  storefront?: BusinessStorefront;
  settings?: PartnerSettings;
}
export interface PartnerSettings {
  version: 1;
  profile: {
    public_name: string;
    website_url: string;
    instagram_url: string;
    tiktok_url: string;
    facebook_url: string;
    service_cities: string[];
    working_hours: string;
    operations_contact_name: string;
    operations_contact_email: string;
  };
  brand: {
    customer_facing_name: string;
    support_phone: string;
    support_email: string;
    primary_color: string;
    welcome_text: string;
    completion_text: string;
    show_partner_brand: boolean;
  };
  locations: Array<{
    id: string;
    name: string;
    address: string;
    map_url: string;
    capacity: number | null;
    working_hours: string;
    closed_weekdays: number[];
    active: boolean;
  }>;
  organization_defaults: {
    event_type: string;
    venue: string;
    hero_message: string;
    thank_you_message: string;
  };
  notifications: {
    approval_updates: boolean;
    photographer_delivery: boolean;
    quota_warning: boolean;
    retention_warning: boolean;
    print_updates: boolean;
    finance_updates: boolean;
    weekly_summary: boolean;
  };
  privacy: {
    customer_data_contact_email: string;
    security_alerts: boolean;
  };
  operations: {
    photography: {
      default_delivery_days: number;
      default_expected_file_count: number | null;
      assignment_notifications: boolean;
      delivery_delay_alerts: boolean;
    };
    venue: {
      default_location_id: string | null;
      default_guest_count: number | null;
      simultaneous_event_capacity: number;
      schedule_conflict_warning: boolean;
      photographer_assignment_notifications: boolean;
    };
    bridal: {
      default_fitting_minutes: number;
      delivery_reminder_days: number;
      rental_return_reminders: boolean;
      deposit_notifications: boolean;
      photographer_assignment_notifications: boolean;
    };
    planner: {
      default_concept: string;
      default_setup_time: string;
      default_operation_start_time: string;
      supplier_reminders: boolean;
      field_team_reminders: boolean;
      schedule_conflict_warning: boolean;
      photographer_assignment_notifications: boolean;
    };
  };
  updated_at?: string;
  updated_by?: string;
}
export type AgentName =
  | "accounting-analyst"
  | "architecture-guardian"
  | "business-analyst"
  | "code-reviewer"
  | "frontend-developer"
  | "marketing-strategist"
  | "orchestrator"
  | "qa-engineer"
  | "security-reviewer"
  | "senior-backend"
  | "system-operator"
  | "ui-ux-designer";
export type AgentReportStatus = "complete" | "needs-review" | "blocked";
export type AgentReportReviewStatus =
  "pending" | "approved" | "changes_requested" | "rejected";
export interface AgentReportReview {
  id: string;
  decision: Exclude<AgentReportReviewStatus, "pending">;
  note: string;
  reviewed_at: string;
  reviewed_by: string;
}
export interface AgentReport {
  id: string;
  run_id: string;
  agent_name: AgentName;
  task_title: string;
  status: AgentReportStatus;
  scope: string[];
  findings: Array<{
    severity: "critical" | "warning" | "info";
    title: string;
    evidence: string;
  }>;
  verification: Array<{
    check: string;
    result: "passed" | "failed" | "not_run";
    evidence: string;
  }>;
  risks: string[];
  recommendation: "approve" | "revise" | "reject";
  handoff: { role: AgentName | "human-owner"; action: string };
  change_ref?: string;
  review_status: AgentReportReviewStatus;
  reviews: AgentReportReview[];
  created_at: string;
  created_by: string;
  updated_at: string;
}
export interface SaleRecord {
  id: string;
  idempotency_key: string;
  partner_id: string;
  wedding_id: string;
  package_code: PackageCode | "custom-quote";
  source?: "organization" | "crm_quote";
  quote_id?: string;
  quote_version?: number;
  status: "draft" | "paid" | "cancelled" | "refunded";
  period: string;
  occurred_at: string;
  recorded_at: string;
  recorded_by: string;
  net_cents: number;
  vat_rate_bps: number | null;
  vat_cents: number;
  gross_cents: number;
  qualifying_ordinal: number | null;
  commission_rate_bps: number;
  commission_cents: number;
  commission_policy_snapshot?: import("./finance").CommissionPolicySnapshot;
  package_snapshot?: PackagePolicy;
  platform_cents: number;
  variable_cost_cents?: number;
  payment_method?: "bank_transfer" | "cash" | "card" | "other";
  payment_reference?: string | null;
  paid_at?: string | null;
  paid_by?: string | null;
  cancelled_at?: string | null;
  cancelled_by?: string | null;
  cancellation_reason?: string | null;
  price_snapshot?: PriceSnapshot;
  refunded_at?: string | null;
  refunded_by?: string | null;
  refund_reason?: string | null;
  customer_account_id?: string;
  due_at?: string | null;
  paid_cents?: number;
  payment_status?: "unpaid" | "partial" | "paid" | "refunded";
  tax_mode?: "single_rate" | "line_snapshot";
  quote_snapshot?: CrmQuote;
  quote_finance_snapshot?: {
    version: 1;
    eligible_line_ids: string[];
    eligible_net_cents: number;
    partner_rate_bps: number;
    partner_commission_cents: number;
    platform_net_cents: number;
    variable_cost_cents: number;
    approved_at: string;
    approved_by: string;
  };
}
export interface PaymentRecord {
  id: string;
  idempotency_key: string;
  partner_id: string;
  wedding_id: string;
  sale_id: string;
  customer_account_id: string;
  kind: "deposit" | "installment" | "settlement";
  status: "verified" | "cancelled" | "refunded";
  amount_cents: number;
  currency: "TRY";
  method: "bank_transfer" | "cash" | "card" | "other";
  reference: string;
  paid_at: string;
  recorded_at: string;
  recorded_by: string;
  bank_transaction_id?: string | null;
  reconciled_at?: string | null;
  reconciled_by?: string | null;
}
export interface PaymentPlanTemplate {
  id: string;
  name: string;
  description: string;
  version: number;
  active: boolean;
  installments: Array<{
    id: string;
    label: string;
    percentage_bps: number;
    due_rule: "on_approval" | "days_before_event";
    days_before_event: number | null;
  }>;
  created_at: string;
  created_by: string;
  updated_at: string;
  updated_by: string;
}
export interface PaymentPlanSnapshot {
  template_id: string;
  template_version: number;
  name: string;
  installments: PaymentPlanTemplate["installments"];
  selected_at: string;
  selected_by: string;
  override_reason: string | null;
}
export interface PaymentIntentRecord {
  id: string;
  idempotency_key: string;
  partner_id: string;
  wedding_id: string;
  sale_id: string;
  customer_account_id: string;
  provider: string;
  provider_intent_id?: string | null;
  status:
    | "created"
    | "requires_action"
    | "processing"
    | "succeeded"
    | "failed"
    | "cancelled";
  amount_cents: number;
  currency: "TRY";
  return_url: string;
  failure_code?: string | null;
  created_at: string;
  updated_at: string;
  expires_at: string;
}
export interface IntegrationOutboxEvent {
  id: string;
  idempotency_key: string;
  capability:
    | "payment"
    | "banking"
    | "sms"
    | "whatsapp"
    | "email"
    | "calendar"
    | "accounting";
  provider: string;
  event_type: string;
  tenant_id: string | null;
  aggregate_id: string;
  payload: Record<string, unknown>;
  status:
    "pending" | "processing" | "delivered" | "retry_scheduled" | "dead_letter";
  attempt_count: number;
  max_attempts: number;
  available_at: string;
  expires_at?: string | null;
  locked_at?: string | null;
  locked_by?: string | null;
  delivered_at?: string | null;
  last_error_code?: string | null;
  provider_reference?: string | null;
  provider_accepted_at?: string | null;
  created_at: string;
  updated_at: string;
}
export interface ProviderWebhookEvent {
  id: string;
  provider: string;
  provider_event_id: string;
  capability:
    | "payment"
    | "banking"
    | "sms"
    | "whatsapp"
    | "email"
    | "calendar"
    | "accounting";
  event_type: string;
  signature_verified: boolean;
  status:
    | "received"
    | "processing"
    | "processed"
    | "ignored"
    | "retry_scheduled"
    | "dead_letter";
  payload_sha256: string;
  normalized_payload: Record<string, unknown>;
  attempt_count: number;
  max_attempts: number;
  available_at: string;
  locked_at?: string | null;
  locked_by?: string | null;
  received_at: string;
  processed_at?: string | null;
  error_code?: string | null;
}
export interface AccountingDocument {
  id: string;
  partner_id: string;
  sale_id: string;
  wedding_id: string;
  type:
    | "sales_invoice"
    | "refund_document"
    | "expense_document"
    | "payout_document";
  status: import("./accounting-documents").AccountingDocumentStatus;
  document_number?: string;
  external_id?: string;
  issue_date: string;
  net_cents: number;
  vat_cents: number;
  gross_cents: number;
  created_at: string;
  created_by: string;
  updated_at: string;
  updated_by: string;
}
export interface BankTransaction {
  id: string;
  partner_id: string | null;
  account_name: string;
  occurred_at: string;
  amount_cents: number;
  currency: "TRY";
  direction: "in" | "out";
  description: string;
  reference: string;
  status: "unmatched" | "matched" | "ignored";
  payment_id?: string | null;
  matched_at?: string | null;
  matched_by?: string | null;
  created_at: string;
  created_by: string;
}
export interface PhotographerSaleRecord {
  id: string;
  idempotency_key: string;
  wedding_id: string;
  photographer_account_id: string;
  photographer_partner_id: string;
  originating_partner_id: string;
  status: "pending_customer_consent" | "pending_payment" | "paid" | "refunded";
  occurred_at: string;
  recorded_at: string;
  recorded_by: string;
  settlement_snapshot: PhotographerSettlementSnapshot;
  refunded_at?: string | null;
  refunded_by?: string | null;
  refund_reason?: string | null;
  delivery_completed_at?: string | null;
  customer_approval_status: "pending_delivery" | "pending" | "approved";
  customer_approved_at?: string | null;
  customer_approved_by?: string | null;
  commercial_consent_version: 1;
  commercial_consent_at?: string | null;
  commercial_consent_by?: string | null;
  payment_method?: "bank_transfer" | "cash" | "card" | "other";
  payment_reference?: string | null;
  paid_at?: string | null;
  paid_by?: string | null;
}
export interface ServicePayoutLedgerEntry {
  id: string;
  sale_id: string;
  wedding_id: string;
  beneficiary_type: "photographer" | "originating_partner" | "platform";
  beneficiary_id: string;
  type: "accrual" | "reversal";
  gross_cents: number;
  status:
    | "pending_delivery"
    | "pending_customer_approval"
    | "payable"
    | "approved"
    | "paid"
    | "recognized"
    | "reversed";
  created_at: string;
  created_by: string;
  reason?: string;
  approved_at?: string | null;
  approved_by?: string | null;
  paid_at?: string | null;
  paid_by?: string | null;
  payment_reference?: string | null;
  payment_proof_id?: string | null;
  payment_proof_file_name?: string | null;
  payment_proof_mime_type?: string | null;
  payment_proof_storage_path?: string | null;
  payment_proof_uploaded_at?: string | null;
  payment_proof_uploaded_by?: string | null;
}
export interface Wedding {
  digital_memory?: {
    order_id: string;
    items: QrWeddingCartItem[];
    primary_item_id: string;
    storage_limit_bytes: number;
  };
  customer_account_id?: string;
  payment_plan?: "full" | "deferred";
  payment_plan_template_id?: string | null;
  payment_plan_snapshot?: PaymentPlanSnapshot | null;
  preferred_payment_method?: "card" | "cash" | "bank_transfer";
  deposit_rate_bps?: 2000;
  deposit_expected_cents?: number | null;
  payment_due_at?: string | null;
  digital_invitation_access?: {
    granted: true;
    granted_at: string;
    granted_by: string;
    reason: string;
  };
  design_request?: DesignRequest;
  custom_design_request?: {
    description: string;
    colors: string;
    text_content: string;
    main_image_url: string;
    reference_image_urls: string[];
    surfaces: Array<
      "qr_card" | "loading_page" | "wedding_page" | "welcome_sign"
    >;
    due_date: string;
    notes: string;
  };
  digital_invitation?: {
    template_version: number;
    status: "draft" | "published";
    theme_id?: DigitalInvitationContent["theme_id"];
    content?: DigitalInvitationContent;
    published_content?: DigitalInvitationContent | null;
    has_unpublished_changes?: boolean;
    event_date: string;
    event_time: string;
    venue: string;
    map_url: string;
    message: string;
    updated_at: string;
    updated_by: string;
    published_at?: string | null;
    published_by?: string | null;
  };
  assigned_photographers?: Array<{
    id: string;
    display_name: string;
    email?: string;
    disabled: boolean;
    delivery_due_at?: string | null;
    expected_file_count?: number | null;
    delivery_status?: "assigned" | "uploading" | "completed";
    delivered_file_count?: number;
    completed_at?: string | null;
  }>;
  design?: WeddingDesign;
  design_revision?: number;
  design_snapshot_id?: string;
  design_status?: "draft" | "revision_requested" | "approved_for_print";
  design_revisions_used?: number;
  design_revision_reason?: string | null;
  design_revision_requested_at?: string | null;
  design_revision_requested_by?: string | null;
  design_approved_at?: string | null;
  design_approved_by?: string | null;
  package_snapshot?: PackagePolicy;
  package_code?: PackageCode;
  add_on_selections?: AddOnSelection[];
  qr_quantity_selections?: QrQuantitySelection[];
  price_snapshot?: PriceSnapshot;
  approval_status?:
    "draft" | "submitted" | "changes_requested" | "approved" | "rejected";
  submitted_at?: string | null;
  approved_at?: string | null;
  approved_by?: string | null;
  rejection_reason?: string | null;
  id: string;
  slug: string;
  partner_id: string;
  lead_partner_id?: string;
  seller_partner_id?: string;
  venue_partner_id?: string | null;
  planner_partner_id?: string | null;
  participant_partner_ids?: string[];
  owner_id: string | null;
  title: string;
  event_type: string;
  venue?: string;
  description?: string;
  lifecycle_status?: "draft" | "upcoming" | "active" | "completed" | "archived";
  wizard_step?: number;
  customer_name?: string;
  customer_email?: string;
  customer_phone?: string;
  photographer_package_requested?: boolean;
  published_at?: string | null;
  published_by?: string | null;
  commercial_status?:
    "not_ready" | "awaiting_payment" | "payment_verified" | "published";
  archived_at?: string | null;
  bride_name: string;
  groom_name: string;
  bride_email?: string;
  groom_email?: string;
  wedding_date: string | null;
  cover_images: string[];
  logo_url: string;
  hero_message: string;
  thank_you_message: string;
  created_at: string;
  upload_days: number;
  trash_days: number;
  uploads_open_at: string;
  uploads_close_at: string | null;
  expires_at: string | null;
  upload_enabled: boolean;
  purged_at: string | null;
  photo_count?: number;
  video_count?: number;
  media_bytes?: number;
  reserved_upload_bytes?: number;
  storage_limit_override_bytes?: number;
  storage_limit_approved_at?: string;
  storage_limit_approved_by?: string;
  trashed_photo_count?: number;
  trashed_video_count?: number;
  trashed_count?: number;
  trashed_bytes?: number;
  total?: number;
  trashed?: number;
  size_bytes?: number;
  can_upload?: boolean;
}

export type DesignRequestSurfaceId = "qr" | "loading" | "wedding";
export type DesignRequestStatus =
  | "draft"
  | "submitted"
  | "in_design"
  | "awaiting_approval"
  | "revision_requested"
  | "completed";
export interface DesignRequestSurface {
  mode: "catalog" | "custom";
  template_id?: string;
  template_name?: string;
  template_asset?: string;
  color: string;
  heading: string;
  title: string;
  description: string;
  cta: string;
  footer: string;
  back_title: string;
  back_description: string;
  back_names: string;
  back_date: string;
  style: string;
  format: string;
  typography: string;
  layout: string;
  notes: string;
  reference_image_urls: string[];
  status: DesignRequestStatus;
  delivery?: {
    preview_url: string;
    notes: string;
    version: number;
    uploaded_at: string;
    uploaded_by: string;
  };
  revision_reason?: string | null;
  approved_at?: string | null;
  approved_by?: string | null;
}
export interface DesignRequest {
  version: 1;
  status: DesignRequestStatus;
  surfaces: Record<DesignRequestSurfaceId, DesignRequestSurface>;
  updated_at: string;
  updated_by: string;
  submitted_at?: string | null;
  submitted_by?: string | null;
  sent_at?: string | null;
  sent_by?: string | null;
  approval_message?: string;
}
export interface PhotographerAssignment {
  id: string;
  wedding_id: string;
  photographer_account_id: string;
  photographer_partner_id: string;
  delivery_due_at: string | null;
  expected_file_count: number | null;
  delivery_status: "assigned" | "uploading" | "completed";
  delivered_file_count: number;
  assigned_at: string;
  assigned_by: string;
  completed_at: string | null;
  completed_by: string | null;
}
export interface AddOnProduct {
  id: string;
  code?: string;
  name: string;
  description: string;
  gross_price_cents: number;
  unit_cost_cents?: number;
  vat_rate_bps?: number;
  quantity?: number;
  /** @deprecated Historical catalog compatibility. New writes use quantity. */
  minimum_quantity?: number;
  /** @deprecated Historical catalog compatibility. New writes use quantity. */
  maximum_quantity?: number;
  eligible_package_codes?: PackageCode[];
  image_url?: string;
  commissionable: boolean;
  category?:
    "qr_print" | "storage_retention" | "digital" | "design" | "organization";
  unit?: "item" | "gib" | "month" | "service" | "organization";
  effect_type?:
    | "print_quantity"
    | "welcome_sign"
    | "storage_gib"
    | "retention_months"
    | "digital_invitation"
    | "custom_design"
    | "second_event";
  effect_value?: number;
  print_format?: "vertical_mini" | "table_card";
  pricing_type?: "fixed" | "package_percentage_discount";
  percentage_bps?: number;
  active: boolean;
  created_at: string;
  updated_at: string;
}

export interface QrQuantitySelection {
  product_id: string;
  total_quantity: number;
}

export interface PackageConfiguration extends PackagePolicy {
  active: boolean;
  description: string;
  category: string;
  display_order: number;
  featured: boolean;
  campaign_starts_at?: string | null;
  campaign_ends_at?: string | null;
  compare_at_gross_cents?: number | null;
  vat_rate_bps: number;
  target_margin_bps: number;
  variable_cost_cents: number;
  updated_at: string;
  updated_by: string;
}

export interface PhotographerPackageConfiguration extends PhotographerPackagePolicy {
  active: boolean;
  description: string;
  updated_at: string;
  updated_by: string;
}

export interface PartnerCommissionPolicy {
  id: string;
  partner_id: string;
  version: number;
  base_rate_bps: number;
  threshold: number;
  elevated_rate_bps: number;
  tiered: boolean;
  qualifying_package_codes: PackageCode[];
  effective_from: string;
  active: boolean;
  created_at: string;
  created_by: string;
  updated_at: string;
  updated_by: string;
}

export interface ExpenseRecord {
  id: string;
  name: string;
  category: string;
  amount_cents: number;
  currency: "TRY";
  vat_rate_bps: number;
  deductible_vat: boolean;
  kind: "fixed" | "variable";
  recurrence: "once" | "monthly" | "yearly";
  payment_status: "planned" | "paid";
  payment_date: string;
  order_id?: string;
  estimated: boolean;
  created_at: string;
  created_by: string;
  updated_at: string;
  updated_by: string;
  archived_at?: string | null;
  archived_by?: string | null;
}

export interface TaxConfiguration {
  id: "default";
  version: number;
  default_vat_rate_bps: number;
  category_vat_rate_bps: Record<string, number>;
  carried_vat_cents: number;
  effective_from: string;
  updated_at: string;
  updated_by: string;
}
export interface Media {
  id: string;
  wedding_id: string;
  type: "photo" | "video";
  storage_path: string;
  file_name: string;
  mime_type: string;
  size_bytes: number;
  duration_seconds?: number;
  uploader_session_id: string;
  source?: "guest" | "photographer";
  uploader_account_id?: string | null;
  photographer_partner_id?: string | null;
  guest_name: string;
  guest_message: string;
  uploaded_at: string;
  deleted_at: string | null;
  purge_at: string | null;
  purging?: boolean;
  processing_status?: "pending" | "processing" | "ready" | "failed";
  processing_attempts?: number;
  processing_started_at?: string;
  preview_path?: string;
  preview_mime_type?: string;
  preview_url?: string;
  url: string;
  download_url: string;
}

export interface MediaSummary {
  photos: number;
  videos: number;
  totalBytes: number;
}

export interface MediaPage {
  items: Media[];
  nextCursor: string | null;
  total: number;
  summary: MediaSummary;
}

export type PrintJobStatus =
  | "assigned"
  | "downloaded"
  | "printing"
  | "ready"
  | "received_by_shineqr"
  | "quality_checked"
  | "delivered_to_partner"
  | "cancelled";

export interface PrintJob {
  id: string;
  wedding_id: string;
  wedding_title: string;
  design_snapshot_id: string;
  design_revision: number;
  qr_product_id: QrProductId;
  printer_account_id: string;
  printer_partner_id: string;
  printer_name: string;
  product_description: string;
  quantity: number;
  due_date: string | null;
  production_notes: string;
  production_pdf?: {
    storage_path: string;
    file_name: string;
    size_bytes: number;
    uploaded_at: string;
    uploaded_by: string;
  };
  printer_preflight?: {
    color_profile_confirmed: boolean;
    fonts_confirmed: boolean;
    resolution_confirmed: boolean;
    bleed_and_trim_confirmed: boolean;
    note: string;
    confirmed_at: string;
    confirmed_by: string;
  };
  fulfillment_records?: Array<{
    status: PrintJobStatus;
    note: string;
    carrier?: string;
    tracking_code?: string;
    at: string;
    by: string;
  }>;
  delivery_proof?: {
    recipient_name: string;
    file_name: string;
    mime_type: "application/pdf" | "image/jpeg" | "image/png";
    storage_path: string;
    size_bytes: number;
    uploaded_at: string;
    uploaded_by: string;
  };
  status: PrintJobStatus;
  status_version: number;
  created_at: string;
  created_by: string;
  updated_at: string;
  updated_by: string;
  status_history: Array<{
    status: PrintJobStatus;
    at: string;
    by: string;
  }>;
}
