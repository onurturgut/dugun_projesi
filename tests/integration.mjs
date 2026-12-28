import "../scripts/configure-dns.mjs";
import assert from "node:assert/strict";
import { createServer } from "node:http";
import { spawn } from "node:child_process";
import { createHash, randomUUID, randomBytes, scryptSync } from "node:crypto";
import { MongoClient } from "mongodb";
import { PDFDocument } from "pdf-lib";
import { once } from "node:events";
import dns from "node:dns";
async function directMongoUri(uri) {
  if (!uri.startsWith("mongodb+srv://")) return uri;
  const parsed = new URL(uri);
  const records = await dns.promises.resolveSrv(
    `_mongodb._tcp.${parsed.hostname}`,
  );
  const txt = (await dns.promises.resolveTxt(parsed.hostname)).flat().join("");
  const options = new URLSearchParams(txt);
  for (const [key, value] of parsed.searchParams) options.set(key, value);
  options.set("tls", "true");
  const auth = `${parsed.username}${parsed.password ? `:${parsed.password}` : ""}@`;
  return `mongodb://${auth}${records.map((record) => `${record.name}:${record.port}`).join(",")}${parsed.pathname}?${options}`;
}
const dbName = `test_platform_${Date.now()}`;
const mongoUri = await directMongoUri(
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017",
);
const mongo = new MongoClient(mongoUri);
const port = Number(process.env.TEST_PORT || 3100),
  base = `http://localhost:${port}`;
const objects = new Map();
let next;
let output = "";
const s3 = createServer(async (req, res) => {
  try {
    const key = decodeURIComponent(
      new URL(req.url, "http://localhost").pathname,
    );
    if (req.method === "PUT") {
      const chunks = [];
      for await (const chunk of req) chunks.push(chunk);
      objects.set(key, {
        body: Buffer.concat(chunks),
        type: req.headers["content-type"],
      });
      res.writeHead(200, { ETag: '"test"' });
      res.end();
      return;
    }
    if (req.method === "DELETE") {
      objects.delete(key);
      res.writeHead(204);
      res.end();
      return;
    }
    const object = objects.get(key);
    if (!object) {
      res.writeHead(404, { "content-type": "application/xml" });
      res.end("<Error><Code>NoSuchKey</Code></Error>");
      return;
    }
    let body = object.body,
      status = 200;
    const headers = {
      "content-type": object.type,
      ETag: '"test"',
      "accept-ranges": "bytes",
    };
    if (req.headers.range) {
      const match = /bytes=(\d+)-(\d*)/.exec(req.headers.range);
      const start = Number(match[1]),
        end = match[2] ? Number(match[2]) : body.length - 1;
      headers["content-range"] = `bytes ${start}-${end}/${body.length}`;
      body = body.subarray(start, end + 1);
      status = 206;
    }
    res.writeHead(status, { ...headers, "content-length": body.length });
    res.end(req.method === "HEAD" ? undefined : body);
  } catch {
    res.writeHead(500);
    res.end();
  }
});
const initial = "Temporary-test-password-123!",
  changed = "Changed-test-password-456!";
async function verifyReferralFinance(db, admin, customer, checkout) {
  for (const path of ["/admin/agent-reports", "/admin/qr-copy-options"]) {
    await call(path, "GET", undefined, admin, 404);
    await call(path, "POST", {}, admin, 404);
  }
  assert.ok((await call("/qr-copy-options")).data.length > 0);
  const finance = await login("finance-test");
  const businesses = await Promise.all(["a", "b"].map(async (key) => {
    const username = `referral-${key}@example.com`;
    const { data } = await call("/admin/partners", "POST", {
      username, name: "Test " + key, display_name: "Test " + key, phone: "05320000001",
      address: "Elazığ", password: initial,
    }, admin, 201);
    return { id: data.id, cookie: await activate(username), path: `/admin/partners/${data.id}/referral-code` };
  }));
  const [first, second] = businesses;
  await call(first.path, "PATCH", { code: "FIRST" }, first.cookie, 403);
  await call(first.path, "PATCH", { code: "FIRST" }, finance, 403);
  await call("/admin/weddings/draft", "POST", { title: "Test" }, first.cookie, 403);
  await call("/admin/weddings/draft", "POST", { payment_plan: "deferred" }, admin, 400);
  await call("/admin/weddings/draft", "POST", { preferred_payment_method: "cash" }, admin, 400);
  await call("/admin/weddings/draft", "POST", { payment_plan_template_id: randomUUID() }, admin, 400);
  await call("/admin/payment-intents", "POST", {}, first.cookie, 403);
  await call("/admin/business-crm/jobs/test/payments", "POST", {}, first.cookie, 403);
  await call("/admin/finance/expenses", "GET", undefined, first.cookie, 403);
  const assign = (business, code) => fetch(base + "/api" + business.path, {
    method: "PATCH", headers: { cookie: admin, "content-type": "application/json" }, body: JSON.stringify({ code }),
  });
  const responses = await Promise.all([assign(first, "elazig-1"), assign(second, "ELAZIG-1")]);
  assert.deepEqual(responses.map((r) => r.status).sort(), [200, 409]);
  const winner = businesses[responses.findIndex((r) => r.ok)];
  const other = businesses.find((item) => item !== winner);
  const { data: reference } = await call("/checkout/partner-reference", "POST", { code: " elazig-1 " }, customer);
  assert.equal(reference.partner_id, winner.id);
  const payload = { ...checkout, payment_method: "online_link", partner_reference: {
    code: reference.code, partner_id: winner.id,
  } };
  await call("/checkout/orders", "POST", { ...payload, partner_reference: { code: reference.code, partner_id: other.id } }, customer, 409);
  const { data: { order, online_payment_url } } = await call("/checkout/orders", "POST", payload, customer, 201);
  assert.equal(order.status, "awaiting_online");
  assert.equal(new URL(online_payment_url).searchParams.get("amount"), String(order.gross_cents));
  await call(winner.path, "PATCH", { code: "NEW-1" }, admin);
  await call("/checkout/partner-reference", "POST", { code: "ELAZIG-1" }, customer, 400);
  const path = "/admin/checkout-orders/" + order.id;
  const payment = { reference: "TEST-REF-01", amount_cents: order.gross_cents };
  await call(path, "POST", payment, winner.cookie, 403);
  await call(path, "POST", { ...payment, amount_cents: 1 }, admin, 409);
  await Promise.all([call(path, "POST", payment, admin), call(path, "POST", payment, admin)]);
  const { data: paid } = await call(path, "GET", undefined, admin);
  assert.equal(paid.partner_reference.code, "ELAZIG-1");
  assert.equal(paid.referral_commission.rate_bps, 1500);
  assert.equal(paid.referral_commission.amount_cents, Math.round(order.net_cents * 0.15));
  const report = "/admin/finance/orders?partner=" + winner.id;
  const { data: own } = await call(report, "GET", undefined, winner.cookie);
  assert.equal(own.code, "NEW-1");
  assert.equal(own.items.length, 1);
  assert.equal(own.items[0].customer, undefined);
  assert.equal(own.totals[0].commission, paid.referral_commission.amount_cents);
  assert.equal((await call(report, "GET", undefined, other.cookie)).data.items.length, 0);
  const saleId = randomUUID();
  const eventId = randomUUID();
  await db.collection("weddings").insertOne({
    id: eventId, partner_id: other.id, approval_status: "approved", lifecycle_status: "draft",
  });
  await db.collection("sales").insertOne({
    id: saleId, wedding_id: eventId, partner_id: other.id, status: "draft",
    package_code: "plan-2", gross_cents: 120000, net_cents: 100000, vat_rate_bps: 2000,
    paid_cents: 0, price_snapshot: { commissionable_net_cents: 80000, add_ons: [] },
  });
  const salePayment = "/admin/sales/" + saleId + "/confirm-payment";
  const details = { payment_method: "bank_transfer", payment_reference: "TEST-SALE-1", paid_at: new Date().toISOString() };
  await call(salePayment, "POST", details, winner.cookie, 403);
  await call(salePayment, "POST", { ...details, payment_method: "cash" }, admin, 400);
  await call(salePayment, "POST", { ...details, kind: "deposit" }, admin, 400);
  await call(salePayment, "POST", { ...details, amount_cents: 20000 }, admin, 409);
  assert.equal(await db.collection("payments").countDocuments({ sale_id: saleId }), 0);
  const owner = await db.collection("users").findOne({ role: "owner" });
  assert.ok(owner);
  const choices = "/admin/finance/commission-partners";
  const { data: businessesOnly } = await call(choices, "GET", undefined, admin);
  assert.deepEqual(businessesOnly.map((item) => item.id).sort(), [winner.id, other.id].sort());
  await call(choices, "GET", undefined, winner.cookie, 403);
  for (const id of [owner.id, "platform", randomUUID()]) {
    await call(salePayment, "POST", { ...details, commission_partner_id: id }, admin, 400);
  }
  const { data: sale } = await call(salePayment, "POST", { ...details, commission_partner_id: winner.id }, admin);
  assert.equal(sale.commission_partner_id, winner.id);
  assert.equal(sale.partner_id, other.id);
  assert.equal((await db.collection("commission_ledger").findOne({ sale_id: saleId })).partner_id, winner.id);
  const { data: commissionReport } = await call(report, "GET", undefined, winner.cookie);
  assert.equal(commissionReport.organizationSales[0].commission_cents, 12000);
  assert.equal(commissionReport.organizationSales[0].wedding_id, undefined);
  assert.equal((await call(report, "GET", undefined, other.cookie)).data.organizationSales.length, 0);
  assert.equal(sale.commission_cents, 12000);
  assert.equal(sale.paid_cents, 120000);
  assert.equal((await call("/admin/finance/sales", "GET", undefined, admin)).data[0].commission_cents, 12000);
  await call("/admin/finance/sales", "GET", undefined, winner.cookie, 403);
  const expenses = "/admin/finance/expenses";
  const dashboard = "/admin/finance/dashboard";
  await call(dashboard, "GET", undefined, winner.cookie, 403);
  const { data: expense } = await call(expenses, "POST", {
    name: "Test gideri", category: "Test", amount_cents: 12345, payment_status: "planned",
    payment_account: "Banka",
    kind: "variable", recurrence: "once", payment_date: "2026-12-27",
  }, admin, 201);
  await call(expenses + "/" + expense.id, "PATCH", { payment_status: "paid" }, admin);
  const documentPath = expenses + "/" + expense.id + "/attachment";
  const upload = async (content, type, filename) => {
    const form = new FormData();
    form.set("fields", JSON.stringify({ payment_account: "Kasa" }));
    form.set("file", new Blob([content], { type }), filename);
    return fetch(base + "/api" + expenses + "/" + expense.id, {
      method: "PATCH", headers: { cookie: admin }, body: form,
    });
  };
  assert.equal((await upload("invalid", "application/pdf", "test.pdf")).status, 400);
  const pdf = "%PDF-1.4\n%%EOF";
  assert.equal((await upload(pdf, "application/pdf", "test.pdf")).status, 200);
  const download = (cookie) => fetch(base + "/api" + documentPath, { headers: { cookie } });
  assert.equal((await download(winner.cookie)).status, 403);
  assert.equal(await (await download(admin)).text(), pdf);
  const png = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 1, 2]);
  assert.equal((await upload(png, "image/png", "test.png")).status, 200);
  assert.deepEqual(Buffer.from(await (await download(admin)).arrayBuffer()), png);
  const summary = (await call(dashboard, "GET", undefined, admin)).data;
  assert.equal(summary.sales, order.gross_cents + sale.gross_cents);
  assert.equal(summary.commission, paid.referral_commission.amount_cents + sale.commission_cents);
  const directId = randomUUID();
  const directEvent = randomUUID();
  await db.collection("weddings").insertOne({
    id: directEvent, slug: "direct-sale", owner_id: owner.id, partner_id: other.id, approval_status: "approved", lifecycle_status: "draft",
  });
  await db.collection("sales").insertOne({
    id: directId, idempotency_key: directId, wedding_id: directEvent, partner_id: other.id, status: "draft",
    package_code: "plan-2", gross_cents: 120000, net_cents: 100000, vat_rate_bps: 2000,
  });
  const { data: direct } = await call("/admin/sales/" + directId + "/confirm-payment", "POST", {
    ...details, payment_reference: "TEST-DIRECT-1",
  }, admin);
  assert.equal(direct.commission_cents, 0);
  assert.equal(direct.commission_partner_id, null);
  assert.equal(await db.collection("commission_ledger").countDocuments({ sale_id: directId }), 0);
  const oldSale = {
    id: randomUUID(), idempotency_key: randomUUID(), wedding_id: randomUUID(),
    status: "paid", occurred_at: new Date().toISOString(), gross_cents: 750000,
    net_cents: 625000, commission_cents: 187500, commission_rate_bps: 3000,
  };
  await db.collection("sales").insertMany([
    { ...oldSale, partner_id: "platform" },
    { ...oldSale, id: randomUUID(), idempotency_key: randomUUID(), wedding_id: randomUUID(), partner_id: owner.id },
    { ...oldSale, id: randomUUID(), idempotency_key: randomUUID(), wedding_id: randomUUID(), partner_id: winner.id },
  ]);
  const listed = (await call("/admin/finance/sales", "GET", undefined, admin)).data;
  const excluded = listed.find((item) => item.id === oldSale.id);
  assert.equal(excluded.commission_cents, 0);
  assert.equal(excluded.commission_rate_bps, 0);
  assert.equal(excluded.commission_partner_id, null);
  assert.equal(listed.find((item) => item.partner_id === owner.id).commission_cents, 0);
  assert.equal(listed.find((item) => item.partner_id === winner.id).commission_cents, 187500);
  assert.equal((await call(dashboard, "GET", undefined, admin)).data.commission, summary.commission + 187500);
  assert.equal((await db.collection("sales").findOne({ id: oldSale.id })).commission_cents, 187500);
  assert.equal(summary.paid, 12345);
  assert.deepEqual(summary.accounts, [{ name: "Kasa", paid: 12345, planned: 0 }]);
  assert.equal((await call(dashboard + "?to=2026-12-26", "GET", undefined, admin)).data.paid, 0);
  assert.equal((await call(expenses, "GET", undefined, admin)).data[0].payment_status, "paid");
  await call(expenses + "/" + expense.id, "DELETE", undefined, admin);
  assert.equal((await download(admin)).status, 404);
  assert.equal((await call(dashboard, "GET", undefined, admin)).data.paid, 0);
  assert.equal((await call(expenses, "GET", undefined, admin)).data.length, 0);
  console.log("PASS: referral uniqueness, tenant scope, online payment, fixed commission and expenses.");
}

async function call(path, method = "GET", body, cookie, status = 200) {
  const r = await fetch(base + "/api" + path, {
    method,
    headers: {
      "content-type": "application/json",
      ...(cookie ? { cookie } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  const data = await r.json();
  assert.equal(r.status, status, `${method} ${path}: ${JSON.stringify(data)}`);
  return { data, cookie: r.headers.get("set-cookie")?.split(";")[0] };
}
async function login(email, password = initial) {
  return (await call("/auth/login", "POST", { email, password })).cookie;
}
async function activate(email) {
  const cookie = await login(email);
  await call("/admin/weddings", "GET", undefined, cookie, 403);
  await call(
    "/auth/password",
    "POST",
    { current_password: initial, password: changed },
    cookie,
  );
  return cookie;
}
try {
  integration: {
  await mongo.connect();
  const db = mongo.db(dbName);
  await Promise.all([
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db
      .collection("users")
      .createIndex(
        { owner_event_id: 1 },
        { unique: true, partialFilterExpression: { role: "owner" } },
      ),
    db.collection("weddings").createIndex({ slug: 1 }, { unique: true }),
    db.collection("media").createIndex({ storage_path: 1 }, { unique: true }),
    db.collection("print_jobs").createIndex({ id: 1 }, { unique: true }),
    db.collection("sales").createIndex({ wedding_id: 1 }, { unique: true }),
    db.collection("sales").createIndex(
      { payment_reference: 1 },
      {
        unique: true,
        partialFilterExpression: { payment_reference: { $type: "string" } },
      },
    ),
    db
      .collection("photographer_sales")
      .createIndex({ idempotency_key: 1 }, { unique: true }),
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
      .createIndex(
        { sale_id: 1, beneficiary_type: 1, type: 1 },
        { unique: true },
      ),
    db.collection("service_payout_ledger").createIndex(
      { payment_reference: 1 },
      {
        unique: true,
        partialFilterExpression: { payment_reference: { $type: "string" } },
      },
    ),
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
  ]);
  const salt = randomBytes(16).toString("hex");
  await db.collection("users").insertOne({
    id: randomUUID(),
    email: "platform-test",
    salt,
    passwordHash: scryptSync(initial, salt, 64).toString("hex"),
    role: "platform",
    partner_id: null,
    display_name: "Test Platform",
    disabled: false,
    must_change_password: false,
  });
  await db.collection("users").insertOne({
    id: randomUUID(),
    email: "finance-test",
    salt,
    passwordHash: scryptSync(initial, salt, 64).toString("hex"),
    role: "platform",
    staff_role: "finance_manager",
    partner_id: null,
    display_name: "Test Finans",
    disabled: false,
    must_change_password: false,
  });
  await db.collection("partners").insertOne({
    id: "platform",
    name: "Platform",
    active: true,
    logo_url: "",
    created_at: new Date().toISOString(),
  });
  s3.listen(0, "127.0.0.1");
  await once(s3, "listening");
  const secret = randomBytes(32).toString("hex");
  next = spawn(
    process.execPath,
    [
      "node_modules/next/dist/bin/next",
      "dev",
      "--webpack",
      "--port",
      String(port),
    ],
    {
      windowsHide: true,
      env: {
        ...process.env,
        NODE_ENV: "development",
        MONGODB_URI: mongoUri,
        MONGODB_DB: dbName,
        NEXT_DIST_DIR: ".next-test",
        ...(process.argv.includes("--invitation-share-only") ? { NEXT_PUBLIC_APP_URL: base } : {}),
        SHINEQR_ONLINE_PAYMENT_URL: "https://pay.example.test/?order={order_number}&amount={gross_cents}",
        R2_ACCOUNT_ID: "test",
        R2_ACCESS_KEY_ID: "test",
        R2_SECRET_ACCESS_KEY: "test",
        R2_BUCKET_NAME: "test-media",
        R2_TEST_ENDPOINT: `http://127.0.0.1:${s3.address().port}`,
        CRON_SECRET: secret,
      },
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  for (const pipe of [next.stdout, next.stderr])
    pipe.on("data", (chunk) => {
      output = (output + chunk.toString()).slice(-12000);
    });
  let ready = false;
  for (let i = 0; i < 120; i++) {
    try {
      if ((await fetch(base + "/auth")).ok) {
        ready = true;
        break;
      }
    } catch {}
    if (next.exitCode !== null) throw new Error(output);
    await new Promise((r) => setTimeout(r, 500));
  }
  assert.ok(ready, "Test server did not start");
  console.log(`Test server ready: ${base}`);

  if (process.argv.includes("--invitation-share-only")) {
    const platform = await login("platform-test");
    const id = randomUUID();
    const slug = `davet-${id}`;
    const studio = `/admin/weddings/${id}/digital-invitation`;
    await db.collection("weddings").insertOne({
      id, slug, lifecycle_status: "upcoming", digital_invitation_access: { granted: true },
      bride_name: "İpek Su", groom_name: "Çağrı", event_type: "Düğün",
      upload_enabled: false, partner_id: "platform", cover_images: [],
    });
    const content = {
      theme_id: "eko-40301-v2", event_date: "2030-06-14", event_time: "19:30",
      venue: "Test", map_url: "", message: "Sizi bekliyoruz.",
    };
    const draft = (await call(studio, "PUT", content, platform)).data;
    assert.equal(draft.share.published, false);
    assert.equal((await fetch(base + draft.share.image)).status, 401);
    assert.equal((await fetch(base + draft.share.image, { headers: { cookie: platform } })).status, 200);
    assert.equal(objects.size, 0);
    const publish = async () => (await call(studio + "/publish", "POST", {}, platform)).data.share;
    const share = await publish();
    assert.equal(share.title, "İpek Su & Çağrı | Düğün Davetiyesi");
    assert.equal(share.description, content.message);
    assert.equal(objects.size, 1);
    assert.equal((await publish()).image, share.image);
    assert.equal(objects.size, 1);
    const { default: sharp } = await import("sharp");
    const image = await fetch(share.image);
    assert.equal(image.status, 200);
    assert.equal(image.headers.get("content-type"), "image/png");
    assert.match(image.headers.get("cache-control"), /immutable/);
    const bytes = Buffer.from(await image.arrayBuffer());
    const { width, height } = await sharp(bytes).metadata();
    assert.deepEqual([width, height], [1200, 630]);
    assert.deepEqual([...objects.values()][0].body, bytes);
    const fields = {
      "og:title": share.title, "og:description": share.description,
      "og:image": share.image, "og:image:width": "1200", "og:image:height": "630",
      "og:image:alt": share.alt, "og:url": share.url, "og:site_name": "ShineQR",
      "og:type": "website", "og:locale": "tr_TR", "twitter:card": "summary_large_image",
      "twitter:title": share.title, "twitter:description": share.description, "twitter:image": share.image,
    };
    for (const agent of ["WhatsApp/2.24", "TelegramBot (like TwitterBot)", "facebookexternalhit/1.1", "Twitterbot/1.0"]) {
      for (const path of [new URL(share.url).pathname, `/invitation/${slug}`]) {
        const response = await fetch(base + path, { headers: { "User-Agent": agent } });
        assert.equal(response.status, 200);
        const head = (await response.text()).split("</head>")[0].replaceAll("&amp;", "&");
        for (const [field, value] of Object.entries(fields)) {
          const tag = head.match(new RegExp(`<meta (?:property|name)="${field}" content="([^"]*)"`));
          assert.equal(tag?.[1], value, `${agent} ${path} ${field}`);
        }
      }
    }
    console.log("PASS: anonymous PNG, R2 and all metadata for four crawlers on both routes");
    const legacy = await fetch(`${base}/invitation/${slug}/opengraph-image`);
    assert.deepEqual(Buffer.from(await legacy.arrayBuffer()), bytes);
    const changed = (await call(studio, "PUT", { ...content, bride_name: "Zerrin", event_date: "2030-07-01" }, platform)).data;
    assert.equal(changed.share.image, share.image);
    const updated = await publish();
    assert.notEqual(updated.image, share.image);
    assert.equal(objects.size, 2);
    const regenerated = (await call(studio + "/share", "POST", {}, platform)).data.share;
    assert.notEqual(regenerated.image, updated.image);
    assert.equal(objects.size, 2);
    assert.equal((await fetch(updated.image, { redirect: "manual" })).headers.get("location"), regenerated.image);
    const { chromium } = await import("@playwright/test");
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 1440, height: 960 } });
      await page.context().addCookies([{ name: "wm_session", value: platform.split("=")[1], url: base }]);
      await page.context().grantPermissions(["clipboard-read", "clipboard-write"]);
      await page.goto(`${base}/admin/${id}/invitation`, { timeout: 60_000 });
      const consent = page.getByRole("button", { name: "Yalnızca zorunlu", exact: true });
      if (await consent.isVisible()) await consent.click();
      const button = page.getByRole("button", { name: "Bağlantı Paylaşım Önizlemesi" });
      await button.click({ timeout: 30_000 });
      const dialog = page.getByRole("dialog", { name: "Bağlantı Paylaşım Önizlemesi" });
      await dialog.waitFor();
      const preview = dialog.locator("img");
      await page.waitForFunction(() => document.querySelector("dialog[open] img")?.naturalWidth === 1200);
      assert.equal(await preview.getAttribute("alt"), regenerated.alt);
      assert.ok((await dialog.textContent()).includes(regenerated.title));
      await dialog.getByRole("button", { name: "Bağlantıyı kopyala" }).click();
      await page.waitForFunction(async url => (await navigator.clipboard.readText()) === url, regenerated.url);
      await dialog.getByRole("button", { name: "Telegram" }).click();
      await dialog.getByRole("button", { name: "Open Graph" }).click();
      for (const width of [1440, 1024, 768, 430, 390, 360, 320]) {
        await page.setViewportSize({ width, height: 900 });
        assert.ok(await dialog.evaluate(el => el.scrollWidth <= el.clientWidth), `Overflow at ${width}`);
        if ([1440, 390, 320].includes(width))
          await page.screenshot({ path: `output/design-qa/invitation-share/${width}-preview.png` });
      }
      await page.keyboard.press("Escape");
      await page.getByLabel("Diğer işlemler").click();
      await button.click();
      await dialog.getByRole("button", { name: "Görseli yeniden oluştur" }).click();
      await page.waitForFunction(url => document.querySelector("dialog[open] img")?.src !== url, regenerated.image);
      console.log("PASS: editor previews, copy and regeneration at desktop and mobile widths");
    } finally {
      await browser.close();
    }
    await db.collection("weddings").updateOne({ id }, { $set: { lifecycle_status: "archived" } });
    assert.equal((await fetch(regenerated.image)).status, 404);
    console.log("PASS: private drafts, stable cache, republishing, manual refresh and archive");
    break integration;
  }

  if (process.argv.includes("--temporary-business-only")) {
    await verifyTemporaryBusiness(db);
    break integration;
  }

  await db.collection("users").insertOne({
    id: randomUUID(),
    email: "memory-cart@example.com",
    salt,
    passwordHash: scryptSync(initial, salt, 64).toString("hex"),
    role: "customer",
    partner_id: null,
    display_name: "Dijital Anı Sepet Testi",
    disabled: false,
    must_change_password: false,
  });
  const cartCustomer = await login("memory-cart@example.com");
  const favorite = { category: "qr-wedding-paketleri", product_slug: "fildisi-muhur" };
  await call("/favorites", "POST", favorite, undefined, 401);
  await call("/favorites", "POST", { ...favorite, product_slug: "unknown-product" }, cartCustomer, 404);
  const { data: savedFavorite } = await call("/favorites", "POST", favorite, cartCustomer, 201);
  const { data: repeatedFavorite } = await call("/favorites", "POST", favorite, cartCustomer);
  assert.deepEqual(repeatedFavorite, savedFavorite);
  const otherAccount = await login("platform-test");
  assert.deepEqual((await call("/favorites", "GET", undefined, otherAccount)).data, []);
  const removeFavorite = { product_key: savedFavorite.product_key };
  await call("/favorites", "DELETE", removeFavorite, otherAccount);
  assert.deepEqual((await call("/favorites", "GET", undefined, cartCustomer)).data, [savedFavorite]);
  await call("/favorites", "DELETE", removeFavorite, cartCustomer);
  assert.deepEqual((await call("/favorites", "GET", undefined, cartCustomer)).data, []);
  console.log("PASS: Favorites are unique, account scoped and removable.");
  const personalization = {
    package_code: "celebration",
    qr_orientation: "horizontal",
    event_type: "düğün",
    bride_name: "Deniz",
    groom_name: "Eren",
    event_date: "2030-06-15",
  };
  const memoryCollections = ["gumus-zambak-sunum-v2", "fildisi-muhur-sunum-v1"];
  const cartPayload = (collectionId) => ({
    ...personalization,
    product_slug: collectionId,
    collection_id: collectionId,
  });
  await call("/cart", "POST", cartPayload(memoryCollections[0]), undefined, 401);
  await call("/cart", "POST", cartPayload("altin-damask-v1"), cartCustomer, 404);
  await call("/cart", "POST", {
    ...cartPayload(memoryCollections[0]),
    product_slug: memoryCollections[1],
  }, cartCustomer, 404);
  for (const collectionId of memoryCollections) {
    const payload = { ...cartPayload(collectionId), request_id: randomUUID() };
    const responses = await Promise.all([0, 1].map(() =>
      fetch(base + "/api/cart", {
        method: "POST",
        headers: { "content-type": "application/json", cookie: cartCustomer },
        body: JSON.stringify(payload),
      }),
    ));
    assert.deepEqual(responses.map((response) => response.status).sort(), [200, 201]);
    const [data, retry] = await Promise.all(responses.map((response) => response.json()));
    assert.deepEqual(retry, data);
    assert.equal(data.collection_id, collectionId);
    assert.equal(data.package_snapshot.code, personalization.package_code);
    assert.equal(data.personalization.bride_name, personalization.bride_name);
    assert.equal(data.personalization.event_date, personalization.event_date);
  }
  const { data: cartItems } = await call("/cart", "GET", undefined, cartCustomer);
  assert.deepEqual(cartItems.map((item) => item.collection_id).sort(), memoryCollections.toSorted());
  console.log("PASS: published Digital Memory collections can be personalized and added to the customer cart.");
  if (process.argv.includes("--digital-memory-cart-only")) break integration;

  if (process.argv.includes("--digital-memory-checkout-only") || process.argv.includes("--referral-only")) {
    const admin = await login("platform-test");
    const checkout = {
      idempotency_key: randomUUID(),
      payment_method: "bank_transfer",
      organization: {
        title: "Deniz&Eren", event_type: "Düğün", event_date: personalization.event_date,
        venue: "Test Mekânı", city: "İstanbul", note: "",
      },
      customer: {
        full_name: "Test Müşteri", email: "memory-cart@example.com", phone: "05551234567",
        billing_type: "individual", billing_address: "Test Mahallesi İstanbul",
      },
      consents: { preliminary_information: true, distance_sales: true, privacy_notice: true },
    };
    if (process.argv.includes("--referral-only")) {
      await verifyReferralFinance(db, admin, cartCustomer, checkout);
      break integration;
    }
    const { data: { order } } = await call("/checkout/orders", "POST", checkout, cartCustomer, 201);
    const payment = `/admin/checkout-orders/${order.id}`;
    const repair = `${payment}/organization`;
    await call(repair, "POST", {}, cartCustomer, 403);
    await call(repair, "POST", {}, admin, 409);
    const confirmation = { reference: "BANKA-TEST-1" };
    await call(payment, "POST", confirmation, admin);
    const retry = await call(payment, "POST", { reference: " banka-test-1 " }, admin);
    assert.equal(retry.data.already_confirmed, true);
    await call(payment, "POST", { reference: "BANKA-TEST-2" }, admin, 409);
    const otherOrder = { ...order, id: randomUUID(), order_number: "TEST-OTHER", idempotency_key: randomUUID() };
    await db.collection("checkout_orders").insertOne(otherOrder);
    const otherPath = `/admin/checkout-orders/${otherOrder.id}`;
    const duplicate = await call(otherPath, "POST", confirmation, admin, 409);
    assert.ok(duplicate.data.error.includes(order.order_number));
    assert.equal((await call(otherPath, "GET", undefined, admin)).data.status, "awaiting_transfer");
    assert.equal(await db.collection("weddings").countDocuments({ id: otherOrder.id }), 0);
    const { data: paid } = await call(payment, "GET", undefined, admin);
    assert.equal(paid.digital_memory_organization_id, order.id);
    const { data: customer } = await call("/auth/me", "GET", undefined, cartCustomer);
    assert.equal(customer.role, "owner");
    assert.equal((await db.collection("users").findOne({ id: order.user_id })).owner_event_id, order.id);
    const { data: event } = await call(`/admin/weddings/${order.id}`, "GET", undefined, cartCustomer);
    assert.equal(event.owner_id, order.user_id);
    assert.equal(event.partner_id, "platform");
    assert.equal(event.title, "Deniz&Eren");
    assert.equal(event.digital_memory.items.length, 2);
    assert.equal(event.upload_days, 7);
    assert.equal(event.uploads_open_at, "2030-06-14T21:00:00.000Z");
    assert.equal(event.expires_at, "2031-06-14T21:00:00.000Z");
    const { data: album } = await call(`/weddings/slug/${event.slug}`);
    assert.equal(album.id, order.id);
    const selected = event.digital_memory.items.find((item) => item.id === event.digital_memory.primary_item_id);
    assert.equal(album.digital_memory_collection, selected.collection_id);
    assert.equal("digital_memory" in album, false);
    assert.equal("customer_email" in album, false);
    await db.collection("weddings").createIndex({ slug: 1 }, { unique: true });
    const secondCustomerId = randomUUID();
    await db.collection("users").insertOne({
      id: secondCustomerId, role: "customer", partner_id: null, disabled: false,
      email: "second-memory@example.com", display_name: "İkinci Müşteri",
      salt, passwordHash: scryptSync(initial, salt, 64).toString("hex"),
    });
    await db.collection("checkout_orders").updateOne({ id: otherOrder.id }, {
      $set: {
        user_id: secondCustomerId,
        "customer.email": "second-memory@example.com",
        "cart_snapshot.$[].user_id": secondCustomerId,
      },
    });
    const occupiedId = randomUUID();
    await db.collection("weddings").insertOne({ id: occupiedId, slug: `ani-${otherOrder.id}` });
    await call(otherPath, "POST", { reference: "BANKA-TEST-2" }, admin);
    const second = (await call(otherPath, "GET", undefined, admin)).data;
    assert.equal(second.status, "paid");
    assert.notEqual(second.digital_memory_organization_id, occupiedId);
    assert.notEqual(second.digital_memory_organization_id, otherOrder.id);
    assert.equal((await db.collection("users").findOne({ id: secondCustomerId })).owner_event_id, second.digital_memory_organization_id);
    const secondCustomer = await login("second-memory@example.com");
    const secondEvent = (await call(`/admin/weddings/${second.digital_memory_organization_id}`, "GET", undefined, secondCustomer)).data;
    assert.equal(secondEvent.owner_id, secondCustomerId);
    assert.equal(secondEvent.digital_memory.order_id, otherOrder.id);
    await call(`/admin/weddings/${secondEvent.id}`, "GET", undefined, cartCustomer, 404);
    await db.collection("checkout_orders").updateOne({ id: otherOrder.id }, { $unset: { digital_memory_organization_id: "" } });
    const linked = await call(`${otherPath}/organization`, "POST", {}, admin);
    assert.equal(linked.data.organization_id, secondEvent.id);
    assert.equal(await db.collection("weddings").countDocuments({ "digital_memory.order_id": otherOrder.id }), 1);
    const legacyId = randomUUID();
    const legacy = { ...paid, id: legacyId, idempotency_key: randomUUID() };
    delete legacy.digital_memory_organization_id;
    await db.collection("checkout_orders").insertOne(legacy);
    const legacyPath = `/admin/checkout-orders/${legacyId}/organization`;
    const results = await Promise.all([call(legacyPath, "POST", {}, admin), call(legacyPath, "POST", {}, admin)]);
    assert.ok(results.every(({ data }) => data.organization_id === order.id));
    const repaired = await db.collection("weddings").findOne({ id: order.id });
    assert.deepEqual(repaired.digital_memory.additional_order_ids, [legacyId]);
    assert.equal(await db.collection("invitation_transfer_references").countDocuments(), 2);
    assert.equal((await db.collection("users").findOne({ id: order.user_id })).owner_event_id, order.id);
    console.log("PASS: two Digital Memory owners, occupied slug, tenant isolation, re-linking and concurrent legacy repair.");
    const invitationEmail = "invitation-customer@example.com";
    await db.collection("users").insertOne({
      id: randomUUID(), role: "customer", partner_id: null, disabled: false,
      email: invitationEmail, display_name: "Davetiye Müşterisi",
      salt, passwordHash: scryptSync(initial, salt, 64).toString("hex"),
    });
    const invitationCustomer = await login(invitationEmail);
    const draftId = randomUUID();
    const invitation = {
      bride_name: "Deniz", groom_name: "Eren", event_date: "2030-06-15",
      event_time: "19:30", venue: "Test Salonu",
    };
    const { data: originalDraft } = await call("/admin/invitation-drafts", "PUT", {
      id: draftId, content: { ...invitation, theme_id: "eko-40301-v2", map_url: "" },
    }, invitationCustomer);
    const draftPath = "/admin/invitation-drafts";
    const readDraft = async (cookie) =>
      (await call(`${draftPath}?id=${draftId}`, "GET", undefined, cookie)).data.items;
    assert.deepEqual(await readDraft(secondCustomer), []);
    assert.deepEqual(await readDraft(invitationCustomer), [originalDraft]);
    const edit = {
      id: draftId,
      expected_updated_at: originalDraft.updated_at,
      section: "families",
      content: { ...originalDraft.content, bride_family: "Test Ailesi" },
    };
    await call(draftPath, "PUT", edit, secondCustomer, 409);
    await call(draftPath, "PUT", edit, invitationCustomer);
    await call(draftPath, "PUT", edit, invitationCustomer, 409);
    const [editedDraft] = await readDraft(invitationCustomer);
    assert.equal(editedDraft.section, "families");
    assert.equal(editedDraft.content.bride_family, "Test Ailesi");
    const invitationCheckout = {
      ...checkout, idempotency_key: randomUUID(), invitation_draft_id: draftId,
      customer: { ...checkout.customer, email: invitationEmail },
    };
    delete invitationCheckout.organization;
    const { data: { order: invitationOrder } } = await call("/checkout/orders", "POST", invitationCheckout, invitationCustomer, 201);
    await call(draftPath, "PUT", { ...edit, expected_updated_at: editedDraft.updated_at }, invitationCustomer, 409);
    await call(`/admin/checkout-orders/${invitationOrder.id}`, "POST", { reference: "BANKA-TEST-3" }, admin);
    const { data: invitationEvent } = await call("/checkout/invitation-organization", "POST", {
      draft_id: draftId, title: "Deniz&Eren", ...invitation,
    }, invitationCustomer);
    assert.equal((await db.collection("users").findOne({ email: invitationEmail })).owner_event_id, invitationEvent.id);
    const studio = `/admin/weddings/${invitationEvent.id}/digital-invitation`;
    assert.equal((await call(studio, "GET", undefined, await login(invitationEmail))).data.status, "draft");
    assert.equal((await call(`${studio}/publish`, "POST", {}, invitationCustomer)).data.status, "published");
    const published = (await call(studio, "GET", undefined, invitationCustomer)).data;
    const namedSlug = `deniz-eren-${invitationEvent.id.slice(0, 13).replace("-", "")}`;
    const guest = (await call(`/weddings/slug/${namedSlug}`)).data;
    assert.equal(guest.id, invitationEvent.id);
    assert.equal(guest.invitation_only, true);
    assert.deepEqual((await call(`/weddings/slug/davet-${invitationEvent.id}`)).data, guest);
    const qr = await fetch(`${base}/q/${invitationEvent.id}`, { redirect: "manual" });
    assert.equal(new URL(qr.headers.get("location")).pathname, `/wedding/${namedSlug}`);
    const invitationOwner = await db.collection("users").findOne({ email: invitationEmail });
    assert.equal(invitationEvent.id, invitationOrder.id);
    const memoryPurchase = async (cookie, email) => {
      await call("/cart", "POST", cartPayload(memoryCollections[0]), cookie, 201);
      const { data: { order: purchase } } = await call("/checkout/orders", "POST", {
        ...checkout, idempotency_key: randomUUID(), customer: { ...checkout.customer, email },
      }, cookie, 201);
      return purchase;
    };
    const afterInvitation = await memoryPurchase(invitationCustomer, invitationEmail);
    await call(`/admin/checkout-orders/${afterInvitation.id}`, "POST", { reference: "BANKA-TEST-6" }, admin);
    const merged = await db.collection("weddings").findOne({ id: invitationEvent.id });
    assert.equal(merged.digital_memory.order_id, afterInvitation.id);
    assert.equal(merged.upload_enabled, true);
    assert.equal(merged.slug, `davet-${invitationEvent.id}`);
    assert.equal(await db.collection("weddings").countDocuments({ owner_id: invitationOwner.id }), 1);
    assert.deepEqual((await call(studio, "GET", undefined, invitationCustomer)).data, published);
    console.log("PASS: invitation first, Digital Memory second, published invitation preserved.");
    const memoryDraftId = randomUUID();
    const memoryInvitation = { ...invitation, event_date: secondEvent.wedding_date };
    await call("/admin/invitation-drafts", "PUT", {
      id: memoryDraftId, content: { ...memoryInvitation, theme_id: "eko-40301-v2", map_url: "" },
    }, secondCustomer);
    const { data: { order: combinedOrder } } = await call("/checkout/orders", "POST", {
      ...invitationCheckout, idempotency_key: randomUUID(), invitation_draft_id: memoryDraftId,
      customer: { ...checkout.customer, email: "second-memory@example.com" },
    }, secondCustomer, 201);
    const linkInput = { draft_id: memoryDraftId, title: "Deniz&Eren", ...memoryInvitation };
    await call("/checkout/invitation-organization", "POST", linkInput, secondCustomer, 409);
    const confirmInvitation = () => call(`/admin/checkout-orders/${combinedOrder.id}`, "POST", { reference: "BANKA-TEST-4" }, admin);
    await Promise.all([confirmInvitation(), confirmInvitation()]);
    const drafts = (await call("/admin/invitation-drafts", "GET", undefined, secondCustomer)).data.items;
    assert.equal(drafts.find(draft => draft.id === memoryDraftId).order.organization_id, secondEvent.id);
    await call("/checkout/invitation-organization", "POST", linkInput, invitationCustomer, 409);
    const repeated = await call("/checkout/invitation-organization", "POST", linkInput, secondCustomer);
    assert.equal(repeated.data.id, secondEvent.id);
    assert.equal(await db.collection("weddings").countDocuments({ owner_id: secondCustomerId }), 1);
    const combined = await db.collection("weddings").findOne({ id: secondEvent.id });
    assert.deepEqual(combined.digital_memory, secondEvent.digital_memory);
    assert.equal(combined.upload_enabled, true);
    assert.equal(combined.slug, secondEvent.slug);
    assert.equal(combined.digital_invitation_access.reason, `checkout_invitation:${combinedOrder.id}`);
    const combinedStudio = `/admin/weddings/${secondEvent.id}/digital-invitation`;
    const saved = (await call(combinedStudio, "GET", undefined, await login("second-memory@example.com"))).data;
    assert.equal(saved.content.venue, memoryInvitation.venue);
    assert.equal((await call(`${combinedStudio}/publish`, "POST", {}, secondCustomer)).data.status, "published");
    console.log("PASS: Digital Memory and paid invitation share one organization after concurrent confirmations.");
    const otherEventId = randomUUID();
    const { _id, ...existingEvent } = repaired;
    await db.collection("weddings").insertOne({
      ...existingEvent, id: otherEventId, slug: `ani-${otherEventId}`,
      digital_memory: { ...existingEvent.digital_memory, order_id: randomUUID(), additional_order_ids: [] },
    });
    const ambiguousDraftId = randomUUID();
    await call("/admin/invitation-drafts", "PUT", {
      id: ambiguousDraftId, content: { ...memoryInvitation, theme_id: "eko-40301-v2", map_url: "" },
    }, cartCustomer);
    const { data: { order: ambiguousOrder } } = await call("/checkout/orders", "POST", {
      ...invitationCheckout, customer: checkout.customer, idempotency_key: randomUUID(), invitation_draft_id: ambiguousDraftId,
    }, cartCustomer, 201);
    await call(`/admin/checkout-orders/${ambiguousOrder.id}`, "POST", { reference: "BANKA-TEST-5" }, admin);
    const ambiguousInput = { ...linkInput, draft_id: ambiguousDraftId };
    await call("/checkout/invitation-organization", "POST", ambiguousInput, cartCustomer, 409);
    assert.equal(await db.collection("weddings").countDocuments({ owner_id: order.user_id }), 2);
    await db.collection("weddings").updateOne({ id: otherEventId }, { $set: { wedding_date: "2031-08-01" } });
    const attach = () => call("/checkout/invitation-organization", "POST", ambiguousInput, cartCustomer);
    const attachments = await Promise.all([attach(), attach()]);
    assert.ok(attachments.every(({ data }) => data.id === order.id));
    assert.equal(await db.collection("weddings").countDocuments({ owner_id: order.user_id }), 2);
    console.log("PASS: ambiguous dates are rejected and a unique match links a paid draft exactly once.");
    const physicalEmail = "physical-customer@example.com";
    const physicalOwnerId = randomUUID();
    await db.collection("users").insertOne({
      id: physicalOwnerId, role: "customer", partner_id: null, disabled: false,
      email: physicalEmail, display_name: "Fiziksel Davetiye Müşterisi",
      salt, passwordHash: scryptSync(initial, salt, 64).toString("hex"),
    });
    const physicalCustomer = await login(physicalEmail);
    const physicalPayload = {
      ...invitation, product_category: "fiziksel-davetiyeler", product_slug: "altin-damask-v1",
      collection_id: "altin-damask-v1", event_type: "Düğün", invitation_quantity: 100,
      invitation_print: "", envelope_print: "", bride_surname: "", groom_surname: "",
      bride_father_name: "", bride_mother_name: "", groom_father_name: "", groom_mother_name: "",
      venue_phone: "", address: "", henna_date: "", henna_time: "", henna_venue: "",
      henna_phone: "", henna_address: "", child_name: "", child_mother_name: "", child_father_name: "",
      invitation_text: "", order_note: "",
    };
    async function quotePhysical(cookie, email, reference) {
      const { data: item } = await call("/cart", "POST", physicalPayload, cookie, 201);
      const summary = (await call(`/checkout/summary?physical=${item.id}`, "GET", undefined, cookie)).data;
      assert.equal(summary.items.length, 1);
      assert.equal(summary.blockers.quote_only_items, false);
      const request = { ...checkout, idempotency_key: randomUUID(), physical_item_id: item.id,
        customer: { ...checkout.customer, email }, privacy_notice: true };
      delete request.consents;
      const { data: { order: quote } } = await call("/checkout/orders", "POST", request, cookie, 201);
      assert.equal(quote.status, "awaiting_quote");
      const path = `/admin/checkout-orders/${quote.id}`;
      await call(path, "POST", { reference }, admin, 409);
      const price = { gross_cents: 120000, vat_rate_bps: 2000 };
      await call(`${path}/quote`, "POST", price, cookie, 403);
      await call(`${path}/quote`, "POST", price, admin);
      await call(`${path}/quote`, "POST", price, admin, 409);
      const accept = `/checkout/orders/${quote.id}/accept-quote`;
      const terms = { gross_cents: price.gross_cents, consents: checkout.consents };
      await call(accept, "POST", terms, cartCustomer, 409);
      await call(accept, "POST", { ...terms, gross_cents: 1 }, cookie, 409);
      const { data: accepted } = await call(accept, "POST", terms, cookie);
      assert.equal(accepted.order.status, "awaiting_transfer");
      assert.equal(accepted.order.net_cents, 100000);
      await call(path, "POST", { reference, amount_cents: price.gross_cents }, admin);
      return (await call(path, "GET", undefined, admin)).data;
    }
    const firstPhysical = await quotePhysical(physicalCustomer, physicalEmail, "BANKA-TEST-7");
    assert.equal(firstPhysical.physical_invitation_organization_id, firstPhysical.id);
    const subsequentMemory = await memoryPurchase(physicalCustomer, physicalEmail);
    const subsequentDraft = randomUUID();
    await call("/admin/invitation-drafts", "PUT", {
      id: subsequentDraft, content: { ...invitation, theme_id: "eko-40301-v2", map_url: "" },
    }, physicalCustomer);
    const { data: { order: subsequentInvitation } } = await call("/checkout/orders", "POST", {
      ...invitationCheckout, idempotency_key: randomUUID(), invitation_draft_id: subsequentDraft,
      customer: { ...checkout.customer, email: physicalEmail },
    }, physicalCustomer, 201);
    await Promise.all([subsequentMemory, subsequentInvitation].map((purchase, index) =>
      call(`/admin/checkout-orders/${purchase.id}`, "POST", { reference: `BANKA-TEST-${8 + index}` }, admin)));
    const combinedPhysical = await db.collection("weddings").findOne({ id: firstPhysical.id });
    assert.equal(combinedPhysical.digital_memory.order_id, subsequentMemory.id);
    assert.equal(combinedPhysical.digital_invitation_access.reason, `checkout_invitation:${subsequentInvitation.id}`);
    assert.equal(await db.collection("weddings").countDocuments({ owner_id: physicalOwnerId }), 1);
    const afterDigital = await quotePhysical(invitationCustomer, invitationEmail, "BANKA-TEST-10");
    assert.equal(afterDigital.physical_invitation_organization_id, invitationEvent.id);
    assert.equal(await db.collection("weddings").countDocuments({ owner_id: invitationOwner.id }), 1);
    console.log("PASS: physical quote authorization, price acceptance and three products in one organization.");
    const concurrentEmail = "concurrent-checkout@example.com";
    const concurrentOwner = randomUUID();
    await db.collection("users").insertOne({
      id: concurrentOwner, role: "customer", partner_id: null, disabled: false,
      email: concurrentEmail, display_name: "Test Müşteri",
      salt, passwordHash: scryptSync(initial, salt, 64).toString("hex"),
    });
    const concurrentCustomer = await login(concurrentEmail);
    const firstMemory = await memoryPurchase(concurrentCustomer, concurrentEmail);
    const firstDraftId = randomUUID();
    await call("/admin/invitation-drafts", "PUT", {
      id: firstDraftId, content: { ...invitation, theme_id: "eko-40301-v2", map_url: "" },
    }, concurrentCustomer);
    const { data: { order: firstInvitation } } = await call("/checkout/orders", "POST", {
      ...invitationCheckout, idempotency_key: randomUUID(), invitation_draft_id: firstDraftId,
      customer: { ...checkout.customer, email: concurrentEmail },
    }, concurrentCustomer, 201);
    await Promise.all([firstMemory, firstInvitation].map((purchase, index) =>
      call(`/admin/checkout-orders/${purchase.id}`, "POST", { reference: `BANKA-TEST-${11 + index}` }, admin)));
    const firstEvents = await db.collection("weddings").find({ owner_id: concurrentOwner }).toArray();
    assert.equal(firstEvents.length, 1);
    assert.equal(firstEvents[0].digital_memory.order_id, firstMemory.id);
    assert.equal(firstEvents[0].digital_invitation_access.reason, `checkout_invitation:${firstInvitation.id}`);
    assert.equal((await db.collection("users").findOne({ id: concurrentOwner })).owner_event_id, firstEvents[0].id);
    console.log("PASS: simultaneous first payments create only one organization.");
    break integration;
  }

  // Allow the browser verification to inspect the running server as well.
  await new Promise((r) => setTimeout(r, 15000));
  const platform = await login("platform-test");
  const finance = await login("finance-test");
  const contact = {
    id: randomUUID(), name: "Test Kullanıcı", email: "test@example.com",
    phone: "0530 123 45 67", subject: "Teknik destek", message: "İletişim testi",
  };
  await call("/contact", "POST", { ...contact, phone: "" }, undefined, 400);
  await call("/contact", "POST", { ...contact, message: "  " }, undefined, 400);
  await call("/contact", "POST", contact, undefined, 201);
  await call("/contact", "POST", contact, undefined, 200);
  await call("/admin/messages", "GET", undefined, undefined, 401);
  await call("/admin/messages", "GET", undefined, finance, 403);
  await call("/admin/messages", "GET", undefined, cartCustomer, 403);
  const inbox = (await call("/admin/messages", "GET", undefined, platform)).data;
  assert.equal(inbox.items.length, 1);
  assert.equal(inbox.items[0].phone, "905301234567");
  assert.equal(inbox.items[0].message, contact.message);
  assert.equal("ip_key" in inbox.items[0], false);
  assert.equal(await db.collection("audit_logs").countDocuments({ action: "contact.received" }), 1);
  // Full business onboarding: draft assets, storefront, profile and catalog
  // must be created together without leaving partial tenant records.
  const onboardingPartnerId = randomUUID();
  const onboardingCoverUrls = [];
  for (let index = 0; index < 5; index++) {
    const form = new FormData();
    const pngBytes = Buffer.from([
      137, 80, 78, 71, 13, 10, 26, 10, index, 0, 0, 0,
    ]);
    form.append("file", new Blob([pngBytes], { type: "image/png" }), `business-${index + 1}.png`);
    form.append("partner_id", onboardingPartnerId);
    form.append("draft_partner", "1");
    const upload = await fetch(base + "/api/admin/covers", {
      method: "POST",
      headers: { cookie: platform },
      body: form,
    });
    assert.equal(upload.status, 201, `draft storefront image ${index + 1}`);
    onboardingCoverUrls.push((await upload.json()).url);
  }
  const onboardingPayload = {
    id: onboardingPartnerId,
    name: "Entegrasyon Organizasyon",
    display_name: "Entegrasyon Yetkilisi",
    username: "onboarding-business@example.com",
    phone: "05320000991",
    address: "Cumhuriyet Mahallesi, Fethiye, Muğla",
    password: initial,
    logo_url: "",
    business_types: ["planner", "venue"],
    storefront: {
      slug: "entegrasyon-organizasyon",
      status: "published",
      short_description: "Fethiye ve Muğla genelinde profesyonel organizasyon hizmetleri.",
      about: "Düğün ve özel etkinlikler için planlama, kurulum ve koordinasyon hizmeti sunuyoruz.",
      cover_images: onboardingCoverUrls,
      service_cities: ["Muğla", "Antalya"],
      featured_services: ["Tam Organizasyon Paketi", "Mekân Kurulumu"],
      whatsapp_phone: "05320000991",
      public_address: "Cumhuriyet Mahallesi, Fethiye, Muğla",
      map_url: "https://maps.google.com/?q=36.6213,29.1164",
      latitude: 36.6213,
      longitude: 29.1164,
      show_phone: true,
      show_address: true,
    },
    profile: {
      public_name: "Entegrasyon Organizasyon",
      website_url: "https://example.com",
      instagram_url: "https://instagram.com/example",
      tiktok_url: "",
      facebook_url: "",
      working_hours: "Pazartesi|open|09:00|18:00;Salı|open|09:00|18:00",
    },
    initial_catalog: [
      {
        kind: "package",
        name: "Tam Organizasyon Paketi",
        description: "Planlama, saha kurulumu ve etkinlik günü koordinasyonu.",
        category: "Organizasyon Paketleri",
        image_url: "",
        price_display: "quote_only",
        gross_price_cents: null,
        unit_label: "organizasyon",
        active: true,
        display_order: 0,
      },
      {
        kind: "service",
        name: "Mekân Kurulumu",
        description: "Masa, sahne ve karşılama alanı için kurulum hizmeti.",
        category: "Kurulum Hizmetleri",
        image_url: "",
        price_display: "fixed",
        gross_price_cents: 1500000,
        unit_label: "organizasyon",
        active: true,
        display_order: 1,
      },
    ],
  };
  const createdOnboarding = await call(
    "/admin/partners",
    "POST",
    onboardingPayload,
    platform,
    201,
  );
  assert.equal(createdOnboarding.data.id, onboardingPartnerId);
  const [onboardingPartner, onboardingUser, onboardingCatalog] = await Promise.all([
    db.collection("partners").findOne({ id: onboardingPartnerId }),
    db.collection("users").findOne({ email: onboardingPayload.username }),
    db.collection("business_catalog_items").find({ partner_id: onboardingPartnerId }).sort({ display_order: 1 }).toArray(),
  ]);
  assert.equal(onboardingPartner.storefront.status, "published");
  assert.equal(onboardingPartner.storefront.cover_images.length, 5);
  assert.deepEqual(onboardingPartner.storefront.service_cities, ["Muğla", "Antalya"]);
  assert.equal(onboardingPartner.storefront.latitude, 36.6213);
  assert.equal(onboardingPartner.storefront.longitude, 29.1164);
  assert.equal(onboardingPartner.settings.profile.working_hours, onboardingPayload.profile.working_hours);
  assert.equal(onboardingUser.partner_id, onboardingPartnerId);
  assert.equal(onboardingUser.must_change_password, true);
  assert.deepEqual(onboardingCatalog.map((item) => item.name), ["Tam Organizasyon Paketi", "Mekân Kurulumu"]);
  assert.equal(onboardingCatalog[1].gross_price_cents, 1500000);
  assert.equal((await call("/businesses")).data.some((item) => item.slug === "entegrasyon-organizasyon"), true);
  assert.equal((await fetch(base + onboardingCoverUrls[0])).status, 200);

  const rejectedPartnerId = randomUUID();
  await call(
    "/admin/partners",
    "POST",
    {
      ...onboardingPayload,
      id: rejectedPartnerId,
      username: "rejected-onboarding@example.com",
      storefront: { ...onboardingPayload.storefront, slug: "eksik-gorselli-isletme", cover_images: onboardingCoverUrls.slice(0, 4) },
    },
    platform,
    400,
  );
  assert.equal(await db.collection("partners").countDocuments({ id: rejectedPartnerId }), 0);
  assert.equal(await db.collection("users").countDocuments({ email: "rejected-onboarding@example.com" }), 0);
  assert.equal(await db.collection("business_catalog_items").countDocuments({ partner_id: rejectedPartnerId }), 0);

  await Promise.all([
    db.collection("business_catalog_items").deleteMany({ partner_id: onboardingPartnerId }),
    db.collection("users").deleteMany({ partner_id: onboardingPartnerId }),
    db.collection("partners").deleteOne({ id: onboardingPartnerId }),
  ]);
  if (process.argv.includes("--business-onboarding-only")) {
    console.log("PASS: complete business onboarding, storefront publication, catalog persistence and rollback safety");
    break integration;
  }
  const partnerA = (
    await call(
      "/admin/partners",
      "POST",
      {
        name: "A İşletmesi",
        display_name: "A Yetkili",
        username: "partner-a@example.com",
        phone: "05320000001",
        address: "Fethiye, Muğla",
        password: initial,
      },
      platform,
      201,
    )
  ).data.id;
  const partnerB = (
    await call(
      "/admin/partners",
      "POST",
      {
        name: "B İşletmesi",
        display_name: "B Yetkili",
        username: "partner-b@example.com",
        phone: "05320000002",
        address: "Fethiye, Muğla",
        password: initial,
        business_types: ["photography", "print_vendor"],
      },
      platform,
      201,
    )
  ).data.id;
  const printerId = randomUUID();
  const otherPrinterId = randomUUID();
  const printerSalt = randomBytes(16).toString("hex");
  await db.collection("users").insertMany([
    {
      id: printerId,
      email: "printer@example.com",
      salt: printerSalt,
      passwordHash: scryptSync(changed, printerSalt, 64).toString("hex"),
      role: "partner",
      staff_role: "print_vendor",
      partner_id: partnerB,
      display_name: "Test Baskıcı",
      disabled: false,
      must_change_password: false,
    },
    {
      id: otherPrinterId,
      email: "other-printer@example.com",
      salt: printerSalt,
      passwordHash: scryptSync(changed, printerSalt, 64).toString("hex"),
      role: "partner",
      staff_role: "print_vendor",
      partner_id: partnerA,
      display_name: "Diğer Baskıcı",
      disabled: false,
      must_change_password: false,
    },
  ]);
  const printerCookie = await login("printer@example.com", changed);
  const otherPrinterCookie = await login("other-printer@example.com", changed);
  await call(
    `/admin/partners/${partnerA}`,
    "PATCH",
    {
      phone: "05320000003",
      address: "Fethiye, Muğla",
      business_types: ["venue", "planner"],
    },
    platform,
  );
  const updatedPartner = (
    await call(`/admin/partners/${partnerA}`, "GET", undefined, platform)
  ).data.partner;
  assert.equal(updatedPartner.phone, "05320000003");
  assert.equal(updatedPartner.address, "Fethiye, Muğla");
  assert.deepEqual(updatedPartner.business_types, ["venue", "planner"]);
  const logoForm = new FormData();
  const logoBytes = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]);
  logoForm.append(
    "file",
    new Blob([logoBytes], { type: "image/png" }),
    "logo.png",
  );
  logoForm.append("partner_id", partnerA);
  const logoUpload = await fetch(base + "/api/admin/covers", {
    method: "POST",
    headers: { cookie: platform },
    body: logoForm,
  });
  assert.equal(logoUpload.status, 201);
  const logoUrl = (await logoUpload.json()).url;
  await call(
    "/admin/partners/" + partnerA,
    "PATCH",
    { logo_url: logoUrl },
    platform,
  );
  assert.equal(
    (await call("/admin/partners", "GET", undefined, platform)).data.find(
      (partner) => partner.id === partnerA,
    ).logo_url,
    logoUrl,
  );
  assert.equal((await fetch(base + logoUrl)).status, 200);
  const publicPartners = (await call("/partners")).data;
  assert.deepEqual(publicPartners, [
    { id: partnerA, name: "A İşletmesi" },
    { id: partnerB, name: "B İşletmesi" },
  ]);
  assert.equal("phone" in publicPartners[0], false);
  assert.equal("address" in publicPartners[0], false);
  const temporaryPartner = await db
    .collection("users")
    .findOne({ email: "partner-a@example.com" });
  const temporaryCookie = await login("partner-a@example.com");
  await call("/auth/preferences", "PATCH", { theme: "dark" }, temporaryCookie);
  await call("/admin/weddings", "GET", undefined, temporaryCookie, 403);
  const previewCookie = (
    await call(
      `/admin/accounts/${temporaryPartner.id}/preview`,
      "POST",
      undefined,
      platform,
    )
  ).cookie;
  const previewSession = `${platform}; ${previewCookie}`;
  assert.equal(
    (await call("/auth/me", "GET", undefined, previewSession)).data
      .must_change_password,
    true,
  );
  await call("/admin/weddings", "GET", undefined, previewSession);
  await call(
    "/auth/preferences",
    "PATCH",
    { theme: "dark" },
    previewSession,
    403,
  );
  await call("/auth/preview-stop", "POST", undefined, previewSession);
  const previewStopAudit = await db
    .collection("audit_logs")
    .findOne({ action: "account.preview_stopped" });
  assert.equal(previewStopAudit.actor_role, "platform");
  assert.equal(previewStopAudit.target.target_user_id, temporaryPartner.id);
  const a = await activate("partner-a@example.com"),
    b = await activate("partner-b@example.com");
  await call("/admin/partners", "GET", undefined, a, 403);
  const today = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  const input = (slug) => ({
    slug,
    title: slug,
    event_type: "Düğün",
    bride_name: "Gelin",
    groom_name: "Damat",
    wedding_date: today,
    cover_images: ["/covers/couple-1.jpg"],
    hero_message: "Hoş geldiniz",
    thank_you_message: "Teşekkürler",
  });
  async function approvedEvent(
    slug,
    businessId,
    ownerEmail,
    packageCode = "plan-2",
  ) {
    const draft = (
      await call(
        "/admin/weddings/draft",
        "POST",
        {
          ...input(slug),
          partner_id: businessId,
          seller_partner_id: businessId,
          wizard_step: 7,
          customer_name: `${slug} müşterisi`,
          customer_email: ownerEmail,
          customer_phone: "05321234567",
          package_code: packageCode,
        },
        platform,
        201,
      )
    ).data;
    await call(
      `/admin/weddings/${draft.id}/publish`,
      "POST",
      { password: initial },
      platform,
      202,
    );
    return (await call(`/admin/weddings/${draft.id}`, "GET", undefined, platform)).data;
  }
  await call(
    "/admin/weddings",
    "POST",
    { ...input("legacy-bypass"), partner_id: partnerB },
    a,
    403,
  );
  await call("/admin/weddings/draft", "POST", input("partner-draft"), a, 403);
  const eventA = await approvedEvent("event-a", partnerA, "owner-a");
  assert.equal(
    eventA.partner_id,
    partnerA,
    "Partner must not choose another tenant",
  );
  const eventB = await approvedEvent("event-b", partnerB, "owner-b");
  const eventA2 = await approvedEvent("event-a-2", partnerA, "owner-a2", "plan-1");
  const premiumInvitationEvent = await approvedEvent(
    "premium-invitation",
    partnerA,
    "owner-premium",
    "plan-3",
  );
  await call(
    `/admin/weddings/${eventA.id}/digital-invitation`,
    "PUT",
    {
      event_date: today,
      event_time: "19:30",
      venue: "Test Davet Alanı",
      map_url: "https://maps.example.com/test",
      message: "Davetlisiniz.",
    },
    platform,
    403,
  );
  const invitationDraft = (
    await call(
      `/admin/weddings/${premiumInvitationEvent.id}/digital-invitation`,
      "PUT",
      {
        theme_id: "kraft-muhur-v1",
        event_date: today,
        event_time: "19:30",
        venue: "Test Davet Alanı",
        map_url: "https://maps.example.com/test",
        message: "Davetlisiniz.",
      },
      platform,
    )
  ).data;
  assert.equal(invitationDraft.status, "draft");
  assert.equal(invitationDraft.template_version, 1);
  const publishedInvitation = (
    await call(
      `/admin/weddings/${premiumInvitationEvent.id}/digital-invitation/publish`,
      "POST",
      {},
      platform,
    )
  ).data;
  assert.equal(publishedInvitation.status, "published");
  const premiumSale = await db
    .collection("sales")
    .findOne({ wedding_id: premiumInvitationEvent.id });
  await call(
    `/admin/sales/${premiumSale.id}/confirm-payment`,
    "POST",
    {
      payment_method: "bank_transfer",
      payment_reference: "BANKA-PREMIUM-1",
      paid_at: new Date().toISOString(),
    },
    platform,
  );
  await call(
    `/admin/weddings/${premiumInvitationEvent.id}/publish`,
    "POST",
    {},
    platform,
  );
  assert.equal(
    (await call(`/weddings/slug/${premiumInvitationEvent.slug}`, "GET")).data.digital_invitation.status,
    "published",
  );
  assert.equal(
    (await call(`/weddings/slug/${premiumInvitationEvent.slug}`, "GET")).data.digital_invitation.content.message,
    "Davetlisiniz.",
  );
  assert.equal(
    "published_content" in (await call(`/weddings/slug/${premiumInvitationEvent.slug}`, "GET")).data.digital_invitation,
    false,
    "Herkese açık davetiye dahili yayın kopyasını göstermemeli",
  );
  const changedDraft = (
    await call(
      `/admin/weddings/${premiumInvitationEvent.id}/digital-invitation`,
      "PUT",
      {
        theme_id: "kraft-muhur-v2",
        event_date: today,
        event_time: "19:30",
        venue: "Test Davet Alanı",
        map_url: "https://maps.example.com/test",
        message: "Yayınlanmamış yeni metin.",
      },
      platform,
    )
  ).data;
  assert.equal(changedDraft.template_version, 2);
  const pinned = (await call(`/weddings/slug/${premiumInvitationEvent.slug}`, "GET")).data.digital_invitation;
  assert.equal(pinned.content.theme_id, "kraft-muhur-v1");
  assert.equal(pinned.template_version, 1);
  assert.equal(changedDraft.status, "published");
  assert.equal(changedDraft.has_unpublished_changes, true);
  assert.equal(
    (await call(`/weddings/slug/${premiumInvitationEvent.slug}`, "GET")).data.digital_invitation.content.message,
    "Davetlisiniz.",
    "Taslak değişikliği yeniden yayınlanmadan canlı davetiyeyi değiştirmemeli",
  );
  if (process.argv.includes("--digital-invitation-only")) {
    const url = `${base}/invitation/${premiumInvitationEvent.slug}`;
    const { chromium } = await import("@playwright/test");
    const browser = await chromium.launch();
    try {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
      await page.goto(url);
      const theme = page.locator('[data-theme="kraft-muhur-v1"]');
      await theme.waitFor({ state: "visible" });
      assert.equal(await theme.getAttribute("data-art-direction"), null);
      const openGraph = await page.request.get(`${url}/opengraph-image`);
      assert.equal(openGraph.status(), 200);
      assert.match(openGraph.headers()["content-type"], /^image\/png/);
    } finally {
      await browser.close();
    }
  }
  await db
    .collection("weddings")
    .updateOne(
      { id: premiumInvitationEvent.id },
      { $unset: { package_snapshot: "" } },
    );
  const retainedInvitationPreview = await call(
    `/admin/weddings/${premiumInvitationEvent.id}/digital-invitation`,
    "GET",
    undefined,
    platform,
  );
  assert.equal(retainedInvitationPreview.data.status, "published");
  await call(
    `/admin/weddings/${premiumInvitationEvent.id}/digital-invitation`,
    "PUT",
    {
      event_date: today,
      event_time: "20:00",
      venue: "Yetkisiz değişiklik",
      map_url: "",
      message: "Kaydedilmemeli.",
    },
    platform,
    403,
  );
  assert.equal(
    "digital_invitation" in
      (await call(`/weddings/slug/${premiumInvitationEvent.slug}`, "GET")).data,
    false,
  );
  if (process.argv.includes("--digital-invitation-only")) {
    console.log("PASS: versioned invitation draft, local publication and pinned public snapshot");
    break integration;
  }
  const automaticSaleDraft = await db
    .collection("sales")
    .findOne({ wedding_id: eventA.id });
  assert.equal(automaticSaleDraft?.status, "draft");
  const recordedSale = (
    await call(
      "/admin/sales",
      "POST",
      {
        wedding_id: eventA.id,
      },
      platform,
      201,
    )
  ).data;
  assert.equal(recordedSale.status, "draft");
  assert.equal(recordedSale.net_cents, 416_667);
  assert.equal(recordedSale.gross_cents, 500_000);
  assert.equal(recordedSale.commission_cents, 0);
  assert.equal(
    await db
      .collection("commission_ledger")
      .countDocuments({ sale_id: recordedSale.id }),
    0,
  );
  await call(`/admin/weddings/${eventA.id}/publish`, "POST", {}, platform, 409);
  const paidSale = (
    await call(
      `/admin/sales/${recordedSale.id}/confirm-payment`,
      "POST",
      {
        payment_method: "bank_transfer",
        payment_reference: "BANKA-INTEGRATION-1",
        paid_at: new Date().toISOString(),
      },
      platform,
    )
  ).data;
  assert.equal(paidSale.status, "paid");
  assert.equal(paidSale.commission_cents, 62_500);
  assert.equal(paidSale.qualifying_ordinal, null);
  assert.equal(
    (await call(`/admin/weddings/${eventA.id}`, "GET", undefined, platform))
      .data.commercial_status,
    "payment_verified",
  );
  await call(`/admin/weddings/${eventA.id}/publish`, "POST", {}, platform);
  assert.equal(
    (
      await call(
        "/admin/sales",
        "POST",
        {
          wedding_id: eventA.id,
        },
        platform,
        201,
      )
    ).data.id,
    paidSale.id,
    "one organization must return the original sale record",
  );
  const partnerSales = (await call("/admin/sales", "GET", undefined, a)).data;
  assert.equal(partnerSales.totals.paid_sales, 2);
  assert.equal(
    partnerSales.items.find((item) => item.wedding_id === eventA.id)?.status,
    "paid",
  );
  for (const [pendingEvent, reference] of [
    [eventB, "BANKA-EVENT-B"],
    [eventA2, "BANKA-EVENT-A2"],
  ]) {
    const pendingSale = await db
      .collection("sales")
      .findOne({ wedding_id: pendingEvent.id });
    await call(
      `/admin/sales/${pendingSale.id}/confirm-payment`,
      "POST",
      {
        payment_method: "bank_transfer",
        payment_reference: reference,
        paid_at: new Date().toISOString(),
      },
      platform,
    );
    await call(
      `/admin/weddings/${pendingEvent.id}/publish`,
      "POST",
      {},
      platform,
    );
  }
  await call(
    `/admin/weddings/${eventA.id}/storage-limit`,
    "PATCH",
    { additional_gib: 5 },
    a,
    403,
  );
  const capacity = (
    await call(
      `/admin/weddings/${eventA.id}/storage-limit`,
      "PATCH",
      { additional_gib: 5 },
      platform,
    )
  ).data;
  assert.equal(capacity.effective_limit_bytes, 55 * 1024 ** 3);
  assert.equal(
    (await db.collection("weddings").findOne({ id: eventA.id }))
      .storage_limit_override_bytes,
    55 * 1024 ** 3,
  );
  await call(
    `/admin/weddings/${eventA.id}/storage-limit`,
    "PATCH",
    { additional_gib: 0 },
    platform,
  );
  assert.equal(
    (await db.collection("weddings").findOne({ id: eventA.id }))
      .storage_limit_override_bytes,
    undefined,
  );
  await call(
    "/admin/sales",
    "POST",
    {
      wedding_id: eventA.id,
    },
    a,
    403,
  );
  const draft = (
    await call(
      "/admin/weddings/draft",
      "POST",
      {
        partner_id: partnerA,
        title: "Güvenli taslak",
        wizard_step: 6,
        customer_name: "Taslak Müşteri",
        customer_email: "draft-owner@example.com",
        customer_phone: "05321234568",
        password: "taslakta-asla-kalmamali",
      },
      platform,
      201,
    )
  ).data;
  const storedDraft = await db.collection("weddings").findOne({ id: draft.id });
  assert.equal(storedDraft.lifecycle_status, "draft");
  assert.equal("password" in storedDraft, false);
  await call(
    "/admin/weddings/draft",
    "POST",
    { id: draft.id, wizard_step: 7 },
    b,
    404,
  );
  await call("/admin/operations", "GET", undefined, a, 403);
  await call(`/admin/weddings/${eventB.id}`, "GET", undefined, a, 404);
  await call(
    `/admin/weddings/${eventB.id}`,
    "PATCH",
    { title: "Hijack" },
    a,
    404,
  );
  await call(
    `/admin/weddings/${eventA.id}`,
    "PATCH",
    { upload_days: 20 },
    a,
    403,
  );
  await call(
    `/admin/weddings/${eventA.id}/owner`,
    "POST",
    { username: "owner-a2", display_name: "Duplicate", password: initial },
    platform,
    409,
  );
  let owner = await activate("owner-a");
  await call("/admin/partner-overview", "GET", undefined, owner, 403);
  await call("/admin/accounts", "GET", undefined, owner, 403);
  const design = {
    version: 2,
    theme: "ivory",
    intro: "curtain",
    speed: 1.5,
    cardTemplate: "floral",
    linked: true,
    cardTheme: "burgundy",
    customColors: false,
    primary: "#42090F",
    accent: "#E6C38B",
    names: "İpek & Özgür",
    monogram: "İ · Ö",
    message: "Birlikte nice anılara.",
  };
  await call(
    `/admin/weddings/${eventA.id}/design`,
    "PUT",
    design,
    undefined,
    401,
  );
  await call(`/admin/weddings/${eventB.id}/design`, "PUT", design, owner, 404);
  await call(`/admin/weddings/${eventA2.id}/design`, "PUT", design, owner, 404);
  await call(`/admin/weddings/${eventB.id}/design`, "PUT", design, a, 404);
  await call(
    `/admin/weddings/${eventA.id}/design`,
    "PUT",
    { ...design, partner_id: partnerB },
    owner,
    400,
  );
  await call(
    `/admin/weddings/${eventA.id}/design`,
    "PUT",
    { ...design, speed: 0 },
    owner,
    400,
  );
  await call(`/admin/weddings/${eventA.id}/design`, "PUT", design, owner);
  assert.equal(
    await db
      .collection("design_snapshots")
      .countDocuments({ wedding_id: eventA.id }),
    1,
  );
  const savedDesign = (
    await call(`/admin/weddings/${eventA.id}`, "GET", undefined, owner)
  ).data.design;
  const publicDesign = (await call("/weddings/slug/event-a")).data.design;
  for (const [key, value] of Object.entries(design)) {
    assert.deepEqual(savedDesign[key], value);
    assert.deepEqual(publicDesign[key], value);
  }
  await call(
    `/admin/weddings/${eventA.id}/design`,
    "PUT",
    { ...design, theme: "emerald" },
    a,
  );
  await call(
    `/admin/weddings/${eventA.id}/design`,
    "PUT",
    { ...design, theme: "navy" },
    platform,
  );
  assert.equal(
    (await call("/weddings/slug/event-a")).data.design.theme,
    "navy",
  );
  await call(
    `/admin/weddings/${eventA.id}/design/approve`,
    "POST",
    undefined,
    owner,
  );
  await call(
    `/admin/weddings/${eventA.id}/design`,
    "PUT",
    { ...design, theme: "emerald" },
    owner,
    409,
  );
  let revision = (
    await call(
      `/admin/weddings/${eventA.id}/design/request-revision`,
      "POST",
      { reason: "Renk paleti değiştirilsin." },
      owner,
    )
  ).data;
  assert.equal(revision.design_revisions_used, 1);
  assert.equal(revision.design_revision_limit, null);
  await call(
    `/admin/weddings/${eventA.id}/design`,
    "PUT",
    { ...design, theme: "emerald" },
    owner,
  );
  await call(
    `/admin/weddings/${eventA.id}/design/approve`,
    "POST",
    undefined,
    owner,
  );
  revision = (
    await call(
      `/admin/weddings/${eventA.id}/design/request-revision`,
      "POST",
      { reason: "Son tipografi düzenlemesi yapılsın." },
      owner,
    )
  ).data;
  assert.equal(revision.design_revisions_used, 2);
  await call(
    `/admin/weddings/${eventA.id}/design`,
    "PUT",
    { ...design, theme: "burgundy" },
    owner,
  );
  await call(
    `/admin/weddings/${eventA.id}/design/approve`,
    "POST",
    undefined,
    owner,
  );
  revision = (
    await call(
      `/admin/weddings/${eventA.id}/design/request-revision`,
      "POST",
      { reason: "Üçüncü tasarım güncellemesi yapılsın." },
      owner,
    )
  ).data;
  assert.equal(revision.design_revisions_used, 3);
  assert.equal(revision.design_revision_limit, null);
  await call(
    `/admin/weddings/${eventA.id}/design`,
    "PUT",
    { ...design, theme: "ivory" },
    owner,
  );
  await call(
    `/admin/weddings/${eventA.id}/design/approve`,
    "POST",
    undefined,
    owner,
  );
  const revisionEvent = (
    await call(`/admin/weddings/${eventA.id}`, "GET", undefined, owner)
  ).data;
  assert.equal(revisionEvent.design_status, "approved_for_print");
  assert.equal(revisionEvent.design_revisions_used, 3);
  const invitation = (
    await call(
      `/admin/weddings/${eventA.id}/photographer-invitations`,
      "POST",
      {
        email: "invited-photographer@example.com",
        business_name: "Davetli Fotoğraf",
        phone: "05320000004",
        address: "Fethiye, Muğla",
        expires_at: new Date(Date.now() + 86400_000).toISOString(),
        delivery_due_at: new Date(Date.now() + 7 * 86400_000).toISOString(),
        expected_file_count: 250,
      },
      platform,
      201,
    )
  ).data;
  const invitationToken = invitation.invite_url.split("/").at(-1);
  await call(
    `/photographer-invitations/${invitationToken}/accept`,
    "POST",
    { display_name: "Davetli Fotoğrafçı", password: changed },
    undefined,
    201,
  );
  const invitedPhotographer = await login(
    "invited-photographer@example.com",
    changed,
  );
  const secondPhotographerId = randomUUID();
  await db.collection("users").insertOne({
    id: secondPhotographerId,
    email: "second-photographer@example.com",
    salt: printerSalt,
    passwordHash: scryptSync(changed, printerSalt, 64).toString("hex"),
    role: "partner",
    staff_role: "partner_owner",
    partner_id: partnerB,
    display_name: "İkinci Fotoğrafçı",
    disabled: false,
    must_change_password: false,
  });
  const photographerDirectory = (
    await call("/admin/photographers", "GET", undefined, platform)
  ).data;
  const secondPhotographerDirectoryEntry = photographerDirectory.find(
    (item) => item.id === secondPhotographerId,
  );
  assert.equal(secondPhotographerDirectoryEntry.partner_name, "B İşletmesi");
  assert.equal(secondPhotographerDirectoryEntry.logo_url, "");
  await call(
    `/admin/weddings/${eventA.id}/photographers`,
    "POST",
    { account_id: secondPhotographerId },
    platform,
    409,
  );
  const photographerEvent = (
    await call(
      `/admin/weddings/${eventA.id}`,
      "GET",
      undefined,
      invitedPhotographer,
    )
  ).data;
  assert.equal(
    photographerEvent.assigned_photographers[0].expected_file_count,
    250,
  );
  const photographerAccountId = photographerEvent.assigned_photographers[0].id;
  const photographerSale = (
    await call(
      "/admin/photographer-sales",
      "POST",
      {
        wedding_id: eventA.id,
        photographer_account_id: photographerAccountId,
        idempotency_key: `photographer-${eventA.id}`,
      },
      platform,
      201,
    )
  ).data;
  assert.equal(photographerSale.settlement_snapshot.grossCents, 400_000);
  assert.equal(
    photographerSale.settlement_snapshot.photographerGrossCents,
    300_000,
  );
  assert.equal(
    photographerSale.settlement_snapshot.originatingPartnerGrossCents,
    50_000,
  );
  assert.equal(photographerSale.settlement_snapshot.platformGrossCents, 50_000);
  assert.equal(photographerSale.originating_partner_id, partnerA);
  assert.equal(photographerSale.status, "pending_customer_consent");
  await call(
    "/uploads/sign",
    "POST",
    {
      weddingId: eventA.id,
      file_name: "odeme-oncesi.png",
      mime_type: "image/png",
      size_bytes: 10,
      uploader_session_id: randomUUID(),
      guest_name: "",
      guest_message: "",
    },
    invitedPhotographer,
    402,
  );
  assert.equal(
    (
      await call(
        "/admin/photographer-sales",
        "POST",
        {
          wedding_id: eventA.id,
          photographer_account_id: photographerAccountId,
          idempotency_key: `photographer-${eventA.id}`,
        },
        platform,
      )
    ).data.id,
    photographerSale.id,
  );
  await call(
    "/admin/photographer-sales",
    "POST",
    {
      wedding_id: eventA.id,
      photographer_account_id: photographerAccountId,
      idempotency_key: `photographer-duplicate-${eventA.id}`,
    },
    platform,
    409,
  );
  assert.equal(
    await db
      .collection("service_payout_ledger")
      .countDocuments({ sale_id: photographerSale.id }),
    0,
  );
  await call(
    `/admin/weddings/${eventA.id}/photographer-sale/accept`,
    "POST",
    {},
    a,
    403,
  );
  const consentedPhotographerSale = (
    await call(
      `/admin/weddings/${eventA.id}/photographer-sale/accept`,
      "POST",
      {},
      owner,
    )
  ).data;
  assert.equal(consentedPhotographerSale.status, "pending_payment");
  assert.equal(consentedPhotographerSale.commercial_consent_version, 1);
  assert.equal(
    await db
      .collection("service_payout_ledger")
      .countDocuments({ sale_id: photographerSale.id }),
    0,
  );
  const paidPhotographerSale = (
    await call(
      `/admin/photographer-sales/${photographerSale.id}/confirm-payment`,
      "POST",
      {
        payment_method: "bank_transfer",
        payment_reference: "PHOTO-PACKAGE-1",
        paid_at: new Date().toISOString(),
      },
      platform,
    )
  ).data;
  assert.equal(paidPhotographerSale.status, "paid");
  assert.equal(
    await db
      .collection("service_payout_ledger")
      .countDocuments({ sale_id: photographerSale.id }),
    3,
  );
  const initialPayouts = await db
    .collection("service_payout_ledger")
    .find({ sale_id: photographerSale.id, type: "accrual" })
    .toArray();
  assert.equal(initialPayouts.length, 3);
  assert.equal(
    initialPayouts.filter((entry) => entry.status === "pending_delivery")
      .length,
    2,
  );
  assert.equal(
    initialPayouts.filter((entry) => entry.status === "recognized").length,
    1,
  );
  assert.equal(
    (await call("/admin/photographer-sales", "GET", undefined, a)).data.length,
    1,
  );
  await call(
    `/admin/weddings/${eventA.id}/media`,
    "GET",
    undefined,
    invitedPhotographer,
    403,
  );
  await call(
    `/admin/weddings/${eventA.id}/photographer-delivery`,
    "POST",
    undefined,
    invitedPhotographer,
    409,
  );
  const professionalBytes = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    "base64",
  );
  const professionalTicket = (
    await call(
      "/uploads/sign",
      "POST",
      {
        weddingId: eventA.id,
        file_name: "profesyonel.png",
        mime_type: "image/png",
        size_bytes: professionalBytes.length,
        uploader_session_id: randomUUID(),
        guest_name: "",
        guest_message: "",
      },
      invitedPhotographer,
    )
  ).data;
  assert.equal(
    (
      await fetch(professionalTicket.url, {
        method: "PUT",
        headers: { "content-type": "image/png" },
        body: professionalBytes,
      })
    ).status,
    200,
  );
  await call(
    "/uploads/complete",
    "POST",
    { ticket: professionalTicket.ticket },
    invitedPhotographer,
  );
  const completedPhotography = (
    await call(
      `/admin/weddings/${eventA.id}/photographer-delivery`,
      "POST",
      undefined,
      invitedPhotographer,
    )
  ).data;
  assert.equal(completedPhotography.delivered_file_count, 1);
  const pendingApprovalPayouts = await db
    .collection("service_payout_ledger")
    .find({ sale_id: photographerSale.id, type: "accrual" })
    .toArray();
  assert.equal(
    pendingApprovalPayouts.filter(
      (entry) => entry.status === "pending_customer_approval",
    ).length,
    2,
  );
  assert.equal(
    pendingApprovalPayouts.filter((entry) => entry.status === "recognized")
      .length,
    1,
  );
  assert.equal(
    (
      await call(
        `/admin/weddings/${eventA.id}/photographer-sale`,
        "GET",
        undefined,
        owner,
      )
    ).data.customer_approval_status,
    "pending",
  );
  await call(
    `/admin/weddings/${eventA.id}/photographer-sale/approve-delivery`,
    "POST",
    {},
    a,
    403,
  );
  const customerApprovedSale = (
    await call(
      `/admin/weddings/${eventA.id}/photographer-sale/approve-delivery`,
      "POST",
      {},
      owner,
    )
  ).data;
  assert.equal(customerApprovedSale.customer_approval_status, "approved");
  const payablePayouts = await db
    .collection("service_payout_ledger")
    .find({
      sale_id: photographerSale.id,
      type: "accrual",
      status: "payable",
    })
    .toArray();
  assert.equal(payablePayouts.length, 2);
  await call(
    `/admin/photographer-sales/${photographerSale.id}/payouts/${payablePayouts[0].id}/approve`,
    "POST",
    {},
    a,
    403,
  );
  const approvedPayout = (
    await call(
      `/admin/photographer-sales/${photographerSale.id}/payouts/${payablePayouts[0].id}/approve`,
      "POST",
      {},
      finance,
    )
  ).data;
  assert.equal(approvedPayout.status, "approved");
  const paymentProof = new FormData();
  paymentProof.append(
    "file",
    new Blob([Buffer.from("%PDF-1.4\nShineQR test proof")], {
      type: "application/pdf",
    }),
    "odeme-belgesi.pdf",
  );
  const paymentProofUpload = await fetch(
    `${base}/api/admin/photographer-sales/${photographerSale.id}/payouts/${payablePayouts[0].id}/proof`,
    { method: "POST", headers: { cookie: platform }, body: paymentProof },
  );
  assert.equal(paymentProofUpload.status, 201);
  await call(
    `/admin/photographer-sales/${photographerSale.id}/payouts/${payablePayouts[0].id}/mark-paid`,
    "POST",
    { payment_reference: "AYNI-KISI-ENGELI" },
    finance,
    409,
  );
  const paidPayout = (
    await call(
      `/admin/photographer-sales/${photographerSale.id}/payouts/${payablePayouts[0].id}/mark-paid`,
      "POST",
      { payment_reference: "BANKA-TEST-0001" },
      platform,
    )
  ).data;
  assert.equal(paidPayout.status, "paid");
  assert.equal(paidPayout.payment_reference, "BANKA-TEST-0001");
  const financeApprovedPayout = (
    await call(
      `/admin/photographer-sales/${photographerSale.id}/payouts/${payablePayouts[1].id}/approve`,
      "POST",
      {},
      finance,
    )
  ).data;
  assert.equal(financeApprovedPayout.status, "approved");
  const recognizedPayout = (
    await call(
      `/admin/photographer-sales/${photographerSale.id}/payouts/${payablePayouts[1].id}/approve`,
      "POST",
      {},
      platform,
    )
  ).data;
  assert.equal(recognizedPayout.status, "recognized");
  await call(
    `/admin/photographer-sales/${photographerSale.id}/payouts/${payablePayouts[1].id}/mark-paid`,
    "POST",
    { payment_reference: "BANKA-TEST-0001" },
    finance,
    409,
  );
  const reconciliation = (
    await call(
      "/admin/photographer-payout-reconciliation",
      "GET",
      undefined,
      finance,
    )
  ).data;
  assert.equal(reconciliation.paid.count, 1);
  assert.equal(reconciliation.paid.gross_cents, paidPayout.gross_cents);
  assert.equal(reconciliation.anomalies.length, 0);
  const proofView = await call(
    `/admin/photographer-sales/${photographerSale.id}/payouts/${payablePayouts[0].id}/proof`,
    "GET",
    undefined,
    finance,
  );
  assert.match(proofView.data.url, /^http:/);
  await call(
    `/admin/photographer-sales/${photographerSale.id}/payouts/${payablePayouts[0].id}/proof`,
    "GET",
    undefined,
    a,
    403,
  );
  const csvExport = await fetch(
    `${base}/api/admin/photographer-payout-export.csv`,
    { headers: { cookie: finance } },
  );
  assert.equal(csvExport.status, 200);
  assert.match(csvExport.headers.get("content-type"), /^text\/csv/);
  const csvText = await csvExport.text();
  assert.match(csvText, /Hakediş ID/);
  assert.match(csvText, /BANKA-TEST-0001/);
  const paidCsv = await fetch(
    `${base}/api/admin/photographer-payout-export.csv?status=paid&beneficiary_type=${paidPayout.beneficiary_type}`,
    { headers: { cookie: finance } },
  );
  assert.equal(paidCsv.status, 200);
  const paidCsvText = await paidCsv.text();
  assert.match(paidCsvText, /BANKA-TEST-0001/);
  assert.match(paidCsvText, new RegExp(paidPayout.beneficiary_type));
  assert.equal(
    (
      await fetch(
        `${base}/api/admin/photographer-payout-export.csv?from=2026-12-31&to=2026-01-01`,
        { headers: { cookie: finance } },
      )
    ).status,
    400,
  );
  assert.equal(
    (
      await call(
        "/admin/photographer-sales?sale_status=paid&payout_status=paid",
        "GET",
        undefined,
        finance,
      )
    ).data.length,
    1,
  );
  assert.equal(
    (
      await fetch(`${base}/api/admin/photographer-payout-export.csv`, {
        headers: { cookie: a },
      })
    ).status,
    403,
  );
  assert.ok(
    (
      await call("/admin/notifications", "GET", undefined, owner)
    ).data.items.some((item) => item.id === "photography-delivered"),
  );
  const refundedPhotographerSale = (
    await call(
      `/admin/photographer-sales/${photographerSale.id}/refund`,
      "POST",
      { reason: "Entegrasyon iade kontrolü" },
      platform,
      409,
    )
  ).data;
  assert.equal(refundedPhotographerSale.error !== undefined, true);
  const printJob = (
    await call(
      "/admin/print-jobs",
      "POST",
      {
        wedding_id: eventA.id,
        printer_account_id: printerId,
        product_description: "Masa üstü QR kartı",
        quantity: 120,
        due_date: null,
        production_notes: "Onaylı tasarım kullanılacak.",
      },
      platform,
      201,
    )
  ).data;
  assert.equal(
    (await call("/admin/print-jobs", "GET", undefined, printerCookie)).data
      .length,
    1,
  );
  await call(
    `/admin/print-jobs/${printJob.id}`,
    "GET",
    undefined,
    otherPrinterCookie,
    404,
  );
  const productionPackage = (
    await call(
      `/admin/print-jobs/${printJob.id}/production-package`,
      "GET",
      undefined,
      printerCookie,
    )
  ).data;
  assert.equal(productionPackage.id, revisionEvent.design_snapshot_id);
  assert.equal(productionPackage.configuration.commercial, undefined);
  const wrongPdf = await PDFDocument.create();
  wrongPdf.addPage([100, 100]);
  const wrongPdfForm = new FormData();
  wrongPdfForm.set(
    "file",
    new Blob([await wrongPdf.save()], { type: "application/pdf" }),
    "yanlis-olcu.pdf",
  );
  const acceptedPdf = await fetch(
    `${base}/api/admin/print-jobs/${printJob.id}/production-pdf`,
    { method: "POST", headers: { cookie: platform }, body: wrongPdfForm },
  );
  assert.equal(acceptedPdf.status, 200);
  const printPdf = await PDFDocument.create();
  const mmToPoints = (value) => (value * 72) / 25.4;
  printPdf.addPage([mmToPoints(81), mmToPoints(106)]);
  printPdf.addPage([mmToPoints(81), mmToPoints(106)]);
  const pdfBytes = Buffer.from(await printPdf.save());
  const pdfForm = new FormData();
  pdfForm.set(
    "file",
    new Blob([pdfBytes], { type: "application/pdf" }),
    "event-a-baski.pdf",
  );
  const pdfUploadResponse = await fetch(
    `${base}/api/admin/print-jobs/${printJob.id}/production-pdf`,
    { method: "POST", headers: { cookie: platform }, body: pdfForm },
  );
  assert.equal(pdfUploadResponse.status, 200);
  const printJobWithPdf = await pdfUploadResponse.json();
  const forbiddenPdf = await fetch(
    `${base}/api/admin/print-jobs/${printJob.id}/production-pdf`,
    { headers: { cookie: otherPrinterCookie } },
  );
  assert.equal(forbiddenPdf.status, 404);
  const downloadedPdf = await fetch(
    `${base}/api/admin/print-jobs/${printJob.id}/production-pdf`,
    { headers: { cookie: printerCookie } },
  );
  assert.equal(downloadedPdf.status, 200);
  assert.equal(downloadedPdf.headers.get("content-type"), "application/pdf");
  assert.deepEqual(Buffer.from(await downloadedPdf.arrayBuffer()), pdfBytes);
  const downloaded = (
    await call(
      `/admin/print-jobs/${printJob.id}/status`,
      "PATCH",
      { status: "downloaded", version: printJobWithPdf.status_version },
      printerCookie,
    )
  ).data;
  await call(
    `/admin/print-jobs/${printJob.id}/status`,
    "PATCH",
    { status: "printing", version: downloaded.status_version },
    printerCookie,
    409,
  );
  assert.ok(
    (
      await call("/admin/notifications", "GET", undefined, printerCookie)
    ).data.items.some((item) => item.id === "print-action-required"),
  );
  const printerPreflight = (
    await call(
      `/admin/print-jobs/${printJob.id}/printer-preflight`,
      "POST",
      {
        color_profile_confirmed: true,
        fonts_confirmed: true,
        resolution_confirmed: true,
        bleed_and_trim_confirmed: true,
        note: "Matbaa teknik kontrolü tamamlandı.",
        version: downloaded.status_version,
      },
      printerCookie,
    )
  ).data;
  await call(
    `/admin/print-jobs/${printJob.id}/status`,
    "PATCH",
    { status: "printing", version: 1 },
    printerCookie,
    409,
  );
  const printing = (
    await call(
      `/admin/print-jobs/${printJob.id}/status`,
      "PATCH",
      { status: "printing", version: printerPreflight.status_version },
      printerCookie,
    )
  ).data;
  await call(
    `/admin/print-jobs/${printJob.id}/status`,
    "PATCH",
    { status: "delivered_to_partner", version: printing.status_version },
    printerCookie,
    409,
  );
  const readyJob = (
    await call(
      `/admin/print-jobs/${printJob.id}/status`,
      "PATCH",
      {
        status: "ready",
        version: printing.status_version,
        note: "Baskı tamamlandı.",
      },
      printerCookie,
    )
  ).data;
  assert.ok(
    (
      await call("/admin/notifications", "GET", undefined, platform)
    ).data.items.some((item) => item.id === "print-action-required"),
  );
  await call(
    `/admin/print-jobs/${printJob.id}/status`,
    "PATCH",
    { status: "received_by_shineqr", version: readyJob.status_version },
    platform,
    400,
  );
  const receivedJob = (
    await call(
      `/admin/print-jobs/${printJob.id}/status`,
      "PATCH",
      {
        status: "received_by_shineqr",
        version: readyJob.status_version,
        note: "ShineQR fiziksel teslim aldı.",
      },
      platform,
    )
  ).data;
  const qualityCheckedJob = (
    await call(
      `/admin/print-jobs/${printJob.id}/status`,
      "PATCH",
      {
        status: "quality_checked",
        version: receivedJob.status_version,
        note: "Kesim, renk ve QR okuma kontrolü tamamlandı.",
      },
      platform,
    )
  ).data;
  const deliveredJob = (
    await call(
      `/admin/print-jobs/${printJob.id}/status`,
      "PATCH",
      {
        status: "delivered_to_partner",
        version: qualityCheckedJob.status_version,
        note: "Partner yetkilisine teslim edildi.",
        carrier: "Elden teslim",
        tracking_code: "TESLIM-001",
      },
      platform,
    )
  ).data;
  assert.equal(deliveredJob.fulfillment_records.length, 4);
  assert.equal(
    deliveredJob.fulfillment_records.at(-1).tracking_code,
    "TESLIM-001",
  );
  const proofBytes = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]);
  const proofForm = new FormData();
  proofForm.set(
    "file",
    new Blob([proofBytes], { type: "image/png" }),
    "teslim.png",
  );
  proofForm.set("recipient_name", "Partner Yetkilisi");
  const proofUpload = await fetch(
    `${base}/api/admin/print-jobs/${printJob.id}/delivery-proof`,
    { method: "POST", headers: { cookie: platform }, body: proofForm },
  );
  assert.equal(proofUpload.status, 200);
  const proofDownload = await fetch(
    `${base}/api/admin/print-jobs/${printJob.id}/delivery-proof`,
    { headers: { cookie: platform } },
  );
  assert.equal(proofDownload.status, 200);
  assert.deepEqual(Buffer.from(await proofDownload.arrayBuffer()), proofBytes);
  await call(
    `/admin/print-jobs/${printJob.id}/delivery-proof`,
    "GET",
    undefined,
    printerCookie,
    403,
  );
  console.log(
    "PASS: print job approval gate, assigned-printer isolation, safe production projection and optimistic status locking",
  );
  const stableQr = await fetch(`${base}/q/${eventA.id}`, {
    redirect: "manual",
  });
  assert.equal(stableQr.status, 307);
  assert.equal(
    new URL(stableQr.headers.get("location")).pathname,
    "/wedding/event-a",
  );
  await call(
    `/admin/weddings/${eventA.id}`,
    "PATCH",
    { slug: "event-a-yeni" },
    a,
  );
  const stableQrAfterSlug = await fetch(`${base}/q/${eventA.id}`, {
    redirect: "manual",
  });
  assert.equal(
    new URL(stableQrAfterSlug.headers.get("location")).pathname,
    "/wedding/event-a-yeni",
  );
  await call(`/admin/weddings/${eventA.id}`, "PATCH", { slug: "event-a" }, a);
  assert.equal(
    (await db.collection("weddings").findOne({ id: eventA.id })).partner_id,
    partnerA,
  );
  console.log(
    "PASS: design persistence, public projection, platform/partner/owner access, tenant isolation and strict validation",
  );
  assert.equal(
    (await call("/admin/weddings", "GET", undefined, owner)).data.items.length,
    1,
  );
  await call(`/admin/weddings/${eventA2.id}`, "GET", undefined, owner, 404);
  await call("/admin/weddings", "POST", input("forbidden"), owner, 403);
  await call(
    `/admin/weddings/${eventA.id}`,
    "PATCH",
    { title: "Müşteri tarafından güncellendi" },
    owner,
    403,
  );
  const publicData = (await call("/weddings/slug/event-a")).data;
  assert.equal(publicData.can_upload, true);
  assert.equal(publicData.owner_id, undefined);
  assert.equal(publicData.partner_id, undefined);
  console.log(
    "PASS: partner creation, password change, tenant/owner isolation, public data projection",
  );
  const payload = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
    "base64",
  );
  const upload = {
    weddingId: eventA.id,
    file_name: "test.png",
    mime_type: "image/png",
    size_bytes: payload.length,
    uploader_session_id: randomUUID(),
    guest_name: "Misafir",
    guest_message: "Mutluluklar!",
  };
  await call(
    "/uploads/sign",
    "POST",
    { ...upload, size_bytes: 25 * 1024 ** 2 + 1 },
    undefined,
    413,
  );
  await call(
    "/uploads/sign",
    "POST",
    {
      ...upload,
      file_name: "test.mp4",
      mime_type: "video/mp4",
    },
    undefined,
    400,
  );
  await db.collection("weddings").updateOne(
    { id: eventA2.id },
    {
      $set: {
        media_bytes: 30 * 1024 ** 3 - 10,
        trashed_bytes: 0,
        reserved_upload_bytes: 0,
      },
    },
  );
  await call(
    "/uploads/sign",
    "POST",
    { ...upload, weddingId: eventA2.id },
    undefined,
    413,
  );
  await db
    .collection("weddings")
    .updateOne({ id: eventA2.id }, { $set: { media_bytes: 0 } });
  const proxyTicket = (await call("/uploads/sign", "POST", upload)).data;
  const proxyResponse = await fetch(base + "/api/uploads/proxy", {
    method: "PUT",
    headers: {
      "content-type": "image/png",
      "content-length": String(payload.length),
      "x-upload-ticket": proxyTicket.ticket,
    },
    body: payload,
  });
  assert.equal(proxyResponse.status, 200);
  const proxyRecord = await db.collection("upload_tickets").findOne({
    token: createHash("sha256").update(proxyTicket.ticket).digest("hex"),
  });
  assert.ok(objects.has("/test-media/" + proxyRecord.storage_path));
  objects.delete("/test-media/" + proxyRecord.storage_path);
  await db.collection("upload_tickets").deleteOne({ _id: proxyRecord._id });
  await db.collection("weddings").updateOne(
    { id: eventA.id },
    { $inc: { reserved_upload_bytes: -payload.length } },
  );
  const ticket = (await call("/uploads/sign", "POST", upload)).data;
  assert.equal(
    (await db.collection("weddings").findOne({ id: eventA.id }))
      .reserved_upload_bytes,
    payload.length,
  );
  assert.equal(
    (
      await fetch(ticket.url, {
        method: "PUT",
        headers: { "content-type": "image/png" },
        body: payload,
      })
    ).status,
    200,
  );
  await call("/uploads/complete", "POST", { ticket: ticket.ticket });
  await call("/uploads/complete", "POST", { ticket: ticket.ticket });
  assert.equal(
    (
      await call(
        `/admin/weddings/${eventA.id}/media?source=guest`,
        "GET",
        undefined,
        owner,
      )
    ).data.total,
    1,
  );
  assert.equal(
    (
      await call(
        `/admin/weddings/${eventA.id}/media?source=photographer`,
        "GET",
        undefined,
        owner,
      )
    ).data.total,
    1,
  );
  assert.equal(
    (await db.collection("weddings").findOne({ id: eventA.id }))
      .reserved_upload_bytes,
    0,
  );
  const previewRun = await fetch(base + "/api/maintenance", {
    method: "POST",
    headers: { authorization: `Bearer ${secret}` },
  });
  assert.equal(previewRun.status, 200);
  assert.equal((await previewRun.json()).processed, 2);
  const mediaPage = (
    await call(`/admin/weddings/${eventA.id}/media`, "GET", undefined, owner)
  ).data;
  await call(`/admin/weddings/${eventA.id}/media`, "GET", undefined, a, 403);
  const ownerRecord = await db
    .collection("users")
    .findOne({ email: "owner-a" });
  await call(
    `/admin/accounts/${ownerRecord.id}`,
    "PATCH",
    {
      media_permissions: {
        view: false,
        download: false,
        manage: false,
        archive: false,
      },
    },
    a,
  );
  await call(
    `/admin/weddings/${eventA.id}/media`,
    "GET",
    undefined,
    owner,
    403,
  );
  await call(
    `/admin/accounts/${ownerRecord.id}`,
    "PATCH",
    {
      media_permissions: {
        view: true,
        download: true,
        manage: true,
        archive: true,
      },
    },
    a,
  );
  owner = await login("owner-a", changed);
  await call(
    `/admin/weddings/${eventB.id}/media`,
    "GET",
    undefined,
    owner,
    404,
  );
  const rows = mediaPage.items;
  assert.equal(mediaPage.total, 2);
  assert.equal(mediaPage.summary.photos, 2);
  assert.equal(rows.length, 2);
  assert.equal(rows[0].guest_message, "Mutluluklar!");
  assert.equal(rows[0].storage_path, undefined);
  assert.ok(rows[0].preview_url.startsWith("http"));
  assert.ok(rows[0].url.startsWith("http"));
  const row = rows[0];
  const thumbnail = await fetch(rows[0].preview_url);
  assert.equal(thumbnail.status, 200);
  assert.equal(thumbnail.headers.get("content-type"), "image/webp");
  await call(
    `/admin/weddings/${eventA.id}/media/${row.id}`,
    "GET",
    undefined,
    undefined,
    401,
  );
  await call(
    `/admin/weddings/${eventA.id}/media/${row.id}`,
    "GET",
    undefined,
    b,
    404,
  );
  const image = await fetch(row.url);
  assert.equal(image.status, 200);
  assert.deepEqual(Buffer.from(await image.arrayBuffer()), payload);
  const range = await fetch(row.url, {
    headers: { range: "bytes=0-6" },
  });
  assert.equal(range.status, 206);
  assert.deepEqual(
    Buffer.from(await range.arrayBuffer()),
    payload.subarray(0, 7),
  );
  const zip = await fetch(base + `/api/admin/weddings/${eventA.id}/archive`, {
    headers: { cookie: owner },
  });
  assert.equal(zip.status, 200);
  const bytes = Buffer.from(await zip.arrayBuffer());
  assert.equal(bytes.subarray(0, 2).toString(), "PK");
  assert.ok(bytes.includes(payload));
  assert.ok(bytes.includes(Buffer.from("misafir-mesajlari.json")));
  await call(`/admin/weddings/${eventA.id}/archive`, "GET", undefined, b, 404);
  await call(
    `/admin/weddings/${eventA.id}/media`,
    "DELETE",
    { ids: [row.id] },
    owner,
  );
  assert.equal(
    (await call(`/admin/weddings/${eventA.id}/media`, "GET", undefined, owner))
      .data.items.length,
    1,
  );
  assert.equal(
    (
      await call(
        `/admin/weddings/${eventA.id}/media?trash=1`,
        "GET",
        undefined,
        owner,
      )
    ).data.items.length,
    1,
  );
  await call(
    `/admin/weddings/${eventA.id}/media/${row.id}`,
    "GET",
    undefined,
    owner,
    404,
  );
  const trashPreview = `/admin/weddings/${eventA.id}/media/${row.id}?trash_preview=1`;
  const preview = await fetch(base + "/api" + trashPreview, {
    headers: { cookie: owner },
  });
  assert.equal(preview.status, 200);
  assert.deepEqual(Buffer.from(await preview.arrayBuffer()), payload);
  await call(trashPreview, "GET", undefined, b, 404);
  await call(trashPreview, "GET", undefined, undefined, 401);
  await call(trashPreview + "&download=1", "GET", undefined, owner, 400);
  await call(
    `/admin/weddings/${eventA.id}/media`,
    "PATCH",
    { ids: [row.id], action: "restore" },
    owner,
  );
  console.log(
    "PASS: direct upload, idempotent completion, private download/video ranges, ZIP, trash and restore",
  );
  const permanentId = randomUUID();
  const permanentPath = "integration/permanent-delete.png";
  objects.set("/test-media/" + permanentPath, {
    body: payload,
    type: "image/png",
  });
  await db.collection("media").insertOne({
    id: permanentId,
    wedding_id: eventA.id,
    type: "photo",
    storage_path: permanentPath,
    file_name: "permanent-delete.png",
    mime_type: "image/png",
    size_bytes: payload.length,
    guest_name: "Kalıcı",
    guest_message: "",
    uploaded_at: new Date().toISOString(),
    deleted_at: new Date().toISOString(),
    purge_at: new Date(Date.now() + 86400000).toISOString(),
  });
  await db.collection("weddings").updateOne(
    { id: eventA.id },
    {
      $inc: {
        trashed_photo_count: 1,
        trashed_count: 1,
        trashed_bytes: payload.length,
      },
    },
  );
  await call(
    "/admin/weddings/" + eventA.id + "/media",
    "PATCH",
    { ids: [permanentId], action: "purge" },
    owner,
  );
  assert.equal(
    await db.collection("media").countDocuments({ id: permanentId }),
    0,
  );
  assert.equal(objects.has("/test-media/" + permanentPath), false);
  console.log(
    "PASS: immediate permanent deletion removes MongoDB and R2 objects",
  );
  await db
    .collection("weddings")
    .updateOne(
      { id: eventA.id },
      { $set: { uploads_close_at: new Date(Date.now() - 1000).toISOString() } },
    );
  await call("/uploads/sign", "POST", upload, undefined, 410);
  await db
    .collection("weddings")
    .updateOne(
      { id: eventA.id },
      { $set: { uploads_close_at: eventA.uploads_close_at } },
    );
  const wrong = (await call("/uploads/sign", "POST", upload)).data;
  await fetch(wrong.url, {
    method: "PUT",
    headers: { "content-type": "image/png" },
    body: Buffer.from("bad"),
  });
  await call(
    "/uploads/complete",
    "POST",
    { ticket: wrong.ticket },
    undefined,
    400,
  );
  assert.equal(
    (await db.collection("weddings").findOne({ id: eventA.id }))
      .reserved_upload_bytes,
    0,
  );
  await call(
    `/admin/weddings/${eventA.id}/media`,
    "DELETE",
    { ids: [row.id] },
    owner,
  );
  await db
    .collection("media")
    .updateOne(
      { id: row.id },
      { $set: { purge_at: new Date(Date.now() - 1000).toISOString() } },
    );
  await call(trashPreview, "GET", undefined, owner, 404);
  await call(
    `/admin/weddings/${eventA.id}/media`,
    "PATCH",
    { ids: [row.id], action: "restore" },
    owner,
  );
  assert.notEqual(
    (await db.collection("media").findOne({ id: row.id })).deleted_at,
    null,
  );
  await call("/maintenance", "POST", {}, undefined, 401);
  const cleanup = async () => {
    const r = await fetch(base + "/api/maintenance", {
      method: "POST",
      headers: { authorization: `Bearer ${secret}` },
    });
    assert.equal(r.status, 200);
    return r.json();
  };
  await cleanup();
  assert.equal(await db.collection("media").countDocuments({ id: row.id }), 0);
  await db
    .collection("upload_tickets")
    .updateMany(
      { weddingId: eventA.id },
      { $set: { expiresAt: new Date(Date.now() - 1000) } },
    );
  await db
    .collection("weddings")
    .updateOne(
      { id: eventA.id },
      { $set: { expires_at: new Date(Date.now() - 1000).toISOString() } },
    );
  await cleanup();
  await cleanup();
  assert.ok(
    (await db.collection("weddings").findOne({ id: eventA.id })).purged_at,
  );
  assert.equal(
    await db
      .collection("upload_tickets")
      .countDocuments({ weddingId: eventA.id }),
    0,
  );
  assert.equal(
    objects.size,
    5,
    "The partner logo, assigned print PDF, delivery proof and two payment proofs must remain in R2",
  );
  await call(
    `/admin/weddings/${eventA.id}/media`,
    "GET",
    undefined,
    owner,
    410,
  );
  await call(
    `/admin/partners/${partnerA}`,
    "PATCH",
    { active: false },
    platform,
  );
  await call("/admin/weddings", "GET", undefined, a, 401);
  await call("/admin/weddings", "GET", undefined, owner, 401);
  console.log(
    "PASS: upload cutoff, mismatch rejection, expired trash, permanent purge, retry safety and disabled partners",
  );
  console.log(
    "ALL INTEGRATION CHECKS PASSED (MongoDB + local S3 emulator, not live R2).",
  );
  }
} catch (error) {
  console.error(error);
  console.error(output);
  process.exitCode = 1;
} finally {
  if (next) {
    next.kill();
  }
  s3.closeAllConnections();
  s3.close();
  if (dbName.startsWith("test_platform_"))
    await mongo.db(dbName).dropDatabase();
  await mongo.close();
}

async function verifyTemporaryBusiness(db) {
  const platform = await login("platform-test");
  const finance = await login("finance-test");
  const id = randomUUID();
  const slug = "elazig-gecici-isletme";
  const partnerPath = `/admin/partners/${id}`;
  const claimPath = `${partnerPath}/claim`;
  const payload = {
    id, temporary: true, name: "Elazığ Test Salonu", phone: "05320000991",
    address: "Merkez, Elazığ", business_types: ["venue"],
    storefront: {
      slug, status: "draft", short_description: "Elazığ merkezde düğün ve organizasyon hizmetleri.",
      about: "", cover_images: [], service_cities: ["Elazığ"], featured_services: [],
      whatsapp_phone: "", show_phone: true, show_address: true,
    },
  };
  const publicPath = `/businesses/${slug}`;
  const register = (code, email) => ({
    account_type: "business", display_name: "Yetkili Test", email, password: initial, claim_code: code,
  });
  await call("/admin/partners", "POST", payload, undefined, 401);
  await call("/admin/partners", "POST", payload, finance, 403);
  await call("/admin/partners", "POST", { ...payload, username: "test@example.com" }, platform, 400);
  await call("/admin/partners", "POST", payload, platform, 201);
  assert.equal(await db.collection("users").countDocuments({ partner_id: id }), 0);
  await call(publicPath, "GET", undefined, undefined, 404);
  await call(partnerPath, "PATCH", { active: true }, platform, 409);
  const form = new FormData();
  form.append("file", new Blob([Buffer.from([137,80,78,71,13,10,26,10,0,0,0,0])], { type: "image/png" }), "test.png");
  form.append("partner_id", id);
  form.append("draft_partner", "1");
  const upload = await fetch(base + "/api/admin/covers", { method: "POST", headers: { cookie: platform }, body: form });
  assert.equal(upload.status, 201);
  const { url } = await upload.json();
  payload.storefront.cover_images = [url];
  await call(`${partnerPath}/temporary`, "PATCH", payload, platform);
  assert.equal((await fetch(base + url)).status, 401);
  payload.storefront.status = "published";
  await call(`${partnerPath}/temporary`, "PATCH", payload, platform);
  assert.equal((await fetch(base + url)).status, 200);
  const published = (await call(publicPath)).data;
  assert.equal(published.unverified, true);
  assert.equal(published.phone, payload.phone);
  assert.equal((await call("/businesses")).data.find(item => item.id === id).unverified, true);
  assert.equal((await call("/partners")).data.some(item => item.id === id), false);
  await call(claimPath, "POST", { action: "issue" }, undefined, 401);
  await call(claimPath, "POST", { action: "issue" }, finance, 403);
  const first = (await call(claimPath, "POST", { action: "issue" }, platform)).data;
  await call("/auth/register", "POST", register(first.code, "declined@example.com"), undefined, 201);
  const rejected = (await call(partnerPath, "GET", undefined, platform)).data.partner.temporary.pending;
  await call(claimPath, "POST", { action: "reject", account_id: rejected.account_id }, platform);
  assert.equal(await db.collection("users").countDocuments({ id: rejected.account_id }), 0);
  assert.equal((await call(publicPath)).data.unverified, true);
  const { code } = (await call(claimPath, "POST", { action: "issue" }, platform)).data;
  await call("/auth/business-claim", "POST", { code: first.code }, undefined, 404);
  assert.equal((await call("/auth/business-claim", "POST", { code })).data.name, payload.name);
  assert.equal((await call(partnerPath, "GET", undefined, platform)).data.partner.temporary.invite_hash, undefined);
  const attempts = await Promise.all(["first@example.com", "second@example.com"].map(email =>
    fetch(base + "/api/auth/register", { method: "POST", headers: { "content-type": "application/json" },
      body: JSON.stringify(register(code, email)) })));
  assert.deepEqual(attempts.map(response => response.status).sort(), [201, 409]);
  await call("/auth/business-claim", "POST", { code }, undefined, 404);
  const { pending } = (await call(partnerPath, "GET", undefined, platform)).data.partner.temporary;
  assert.equal(await db.collection("users").countDocuments({ pending_partner_id: id }), 1);
  await call("/auth/login", "POST", { email: pending.email, password: initial }, undefined, 401);
  await call(`/admin/accounts/${pending.account_id}`, "PATCH", { disabled: false }, platform, 404);
  await call(claimPath, "POST", { action: "approve", account_id: randomUUID() }, platform, 409);
  await call(claimPath, "POST", { action: "approve", account_id: pending.account_id }, finance, 403);
  await call(`${partnerPath}/temporary`, "PATCH", payload, platform, 409);
  await call(claimPath, "POST", { action: "approve", account_id: pending.account_id }, platform);
  await call(claimPath, "POST", { action: "approve", account_id: pending.account_id }, platform, 409);
  const owner = await login(pending.email);
  assert.equal((await call("/auth/me", "GET", undefined, owner)).data.partner_id, id);
  assert.equal((await call("/admin/storefront", "GET", undefined, owner)).data.storefront.slug, slug);
  assert.equal((await call(publicPath)).data.unverified, undefined);
  assert.equal((await call("/partners")).data.some(item => item.id === id), true);
  assert.equal(await db.collection("partners").countDocuments({ "storefront.slug": slug }), 1);
  console.log("PASS: temporary storefront, publication, invitation race and owner approval");
}
