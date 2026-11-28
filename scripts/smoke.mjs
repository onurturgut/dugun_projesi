import assert from "node:assert/strict";

const base = process.env.TEST_BASE_URL || "http://localhost:3000";
const expectedSecurityHeaders = {
  "content-security-policy": /default-src 'self'.*frame-ancestors 'none'/,
  "referrer-policy": /^strict-origin-when-cross-origin$/,
  "x-content-type-options": /^nosniff$/,
  "x-frame-options": /^DENY$/,
  "permissions-policy": /microphone=\(\)/,
  "strict-transport-security": /max-age=31536000/,
};

for (const path of [
  "/",
  "/auth",
  "/covers/couple-1.jpg",
  "/covers/couple-2.jpg",
  "/covers/couple-3.jpg",
  "/covers/couple-4.jpg",
]) {
  const response = await fetch(base + path);
  assert.equal(response.status, 200, path);
}

const live = await fetch(`${base}/api/health/live`, {
  headers: { "x-shineqr-request-id": "smoke-live-1" },
});
assert.equal(live.status, 200);
assert.equal(live.headers.get("x-shineqr-request-id"), "smoke-live-1");
assert.deepEqual(await live.json(), {
  status: "ok",
  request_id: "smoke-live-1",
});
for (const [name, pattern] of Object.entries(expectedSecurityHeaders))
  assert.match(live.headers.get(name) || "", pattern, name);

const ready = await fetch(`${base}/api/health/ready`);
assert.equal(ready.status, 200);
assert.equal((await ready.json()).status, "ready");
assert.match(
  ready.headers.get("x-shineqr-request-id") || "",
  /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,99}$/,
);

const admin = await fetch(`${base}/admin`, { redirect: "manual" });
assert.equal(admin.status, 200);
assert.match(admin.headers.get("content-security-policy") || "", /frame-ancestors 'none'/);
for (const method of ["GET", "POST", "PATCH", "DELETE"]) {
  const response = await fetch(`${base}/api/admin/weddings`, { method });
  assert.equal(response.status, 401, method);
}
const crossOrigin = await fetch(`${base}/api/auth/login`, {
  method: "POST",
  headers: {
    origin: "https://other.example",
    "content-type": "application/json",
  },
  body: "{}",
});
assert.equal(crossOrigin.status, 403);
console.log(
  "PASS: pages, health/readiness, request IDs, security headers, authorization and origin protection.",
);
