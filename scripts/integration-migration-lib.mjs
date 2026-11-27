export const INTEGRATION_MIGRATION = "integration-runtime-v2";

export const INTEGRATION_INDEXES = Object.freeze([
  ["payment_intents", "payment_intents_id_uq", { id: 1 }, { unique: true }],
  ["payment_intents", "payment_intents_idempotency_uq", { idempotency_key: 1 }, { unique: true }],
  ["payment_intents", "payment_intents_provider_uq", { provider: 1, provider_intent_id: 1 }, { unique: true, sparse: true }],
  ["payment_intents", "payment_intents_sale_status", { sale_id: 1, status: 1, created_at: -1 }, {}],
  ["integration_outbox", "integration_outbox_id_uq", { id: 1 }, { unique: true }],
  ["integration_outbox", "integration_outbox_idempotency_uq", { idempotency_key: 1 }, { unique: true }],
  ["integration_outbox", "integration_outbox_delivery_queue", { status: 1, available_at: 1, created_at: 1 }, {}],
  ["integration_outbox", "integration_outbox_provider_queue_v2", { capability: 1, provider: 1, status: 1, available_at: 1, created_at: 1 }, {}],
  ["integration_webhook_events", "integration_webhooks_provider_event_uq", { provider: 1, provider_event_id: 1 }, { unique: true }],
  ["integration_webhook_events", "integration_webhooks_received", { received_at: -1, status: 1 }, {}],
  ["integration_webhook_events", "integration_webhooks_provider_queue_v2", { capability: 1, provider: 1, status: 1, available_at: 1, received_at: 1 }, {}],
].map(([collection, name, keys, options]) => ({
  collection,
  keys,
  options: { ...options, name },
})));
