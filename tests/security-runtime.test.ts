import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import config from "../next.config";
import { resolveRequestId } from "../src/lib/request-id";

const source = (path: string) => readFileSync(path, "utf8");

test("request IDs accept bounded trace-safe values and replace untrusted input", () => {
  assert.equal(
    resolveRequestId("trace-123:iad1", () => "generated"),
    "trace-123:iad1",
  );
  assert.equal(
    resolveRequestId("line\nbreak", () => "generated"),
    "generated",
  );
  assert.equal(
    resolveRequestId("x".repeat(101), () => "generated"),
    "generated",
  );
});

test("global response headers enforce the P4 browser security baseline", async () => {
  const rows = await config.headers?.();
  const global = rows?.find((row) => row.source === "/(.*)");
  assert.ok(global);
  const headers = Object.fromEntries(
    global.headers.map((header) => [header.key.toLowerCase(), header.value]),
  );
  assert.match(headers["content-security-policy"], /frame-ancestors 'none'/);
  assert.match(headers["content-security-policy"], /object-src 'none'/);
  assert.doesNotMatch(headers["content-security-policy"], /default-src \*/);
  if (process.env.NODE_ENV !== "development")
    assert.doesNotMatch(headers["content-security-policy"], /'unsafe-eval'/);
  assert.equal(headers["x-content-type-options"], "nosniff");
  assert.equal(headers["x-frame-options"], "DENY");
  assert.match(headers["strict-transport-security"], /includeSubDomains/);
});

test("commerce customers resolve the same protected server session as organization owners", () => {
  const auth = source("src/lib/server/auth.ts");
  assert.match(
    auth,
    /\["platform", "partner", "owner", "customer"\]\.includes\(user\.role\)/,
  );
  assert.match(auth, /user\.role === "customer"\s*\? null/);
  assert.match(auth, /\["platform", "customer"\]\.includes\(user\.role\)/);
});

test("auth UI keeps return navigation internal and exposes one login-registration flow", () => {
  const page = source("src/app/auth/page.tsx");
  assert.match(page, /value\?\.startsWith\("\/"\)/);
  assert.match(page, /!value\.startsWith\("\/\/"\)/);
  assert.match(page, /type AuthTab = "login" \| "register"/);
  assert.match(page, /account_type: "individual"/);
  assert.match(page, /href=\{resetHref\}/);
  assert.match(page, /href="\/auth\/register\?type=business"/);
  assert.match(page, /disabled/);
});

test("checkout freezes server-priced cart snapshots and requires a configured payment link", () => {
  const handler = source("src/lib/server/handler.ts");
  const checkout = source("src/app/checkout/page.tsx");
  assert.match(handler, /route === "checkout\/summary"/);
  assert.match(handler, /route === "checkout\/orders"/);
  assert.match(handler, /\{ user_id: user\.id \}/);
  assert.match(handler, /\.sort\(\{ created_at: -1 \}\)/);
  assert.match(handler, /netFromVatIncluded/);
  assert.match(handler, /cart_snapshot: snapshots/);
  assert.match(handler, /LEGAL_DOCUMENT_VERSION/);
  assert.match(
    handler,
    /Online ödeme bağlantısı henüz etkinleştirilmedi/,
  );
  assert.match(handler, /idempotency_key: input\.idempotency_key/);
  const setup = source("scripts/setup.mjs");
  assert.match(setup, /checkout_orders_user_idempotency_uq/);
  assert.match(setup, /\{ user_id: 1, idempotency_key: 1 \}/);
  assert.match(checkout, /payment_method: method/);
  assert.match(checkout, /value="online_link"/);
  assert.match(checkout, /disabled/);
});
