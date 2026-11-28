import assert from "node:assert/strict";
import { test } from "node:test";
import config from "../next.config";
import { resolveRequestId } from "../src/lib/request-id";

test("request IDs accept bounded trace-safe values and replace untrusted input", () => {
  assert.equal(resolveRequestId("trace-123:iad1", () => "generated"), "trace-123:iad1");
  assert.equal(resolveRequestId("line\nbreak", () => "generated"), "generated");
  assert.equal(resolveRequestId("x".repeat(101), () => "generated"), "generated");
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
