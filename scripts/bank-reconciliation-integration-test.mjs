import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { MongoClient } from "mongodb";

let temporaryMongo = null;
let temporaryDatabasePath = null;
let uri = process.env.BANK_RECONCILIATION_TEST_MONGODB_URI;
if (!uri) {
  const executable = "C:\\Program Files\\MongoDB\\Server\\8.3\\bin\\mongod.exe";
  if (!existsSync(executable))
    throw new Error(
      "Yerel MongoDB replica-set testi için mongod bulunamadı. BANK_RECONCILIATION_TEST_MONGODB_URI tanımlayın.",
    );
  temporaryDatabasePath = await mkdtemp(
    join(tmpdir(), "shineqr-bank-reconciliation-"),
  );
  const port = 37_000 + Math.floor(Math.random() * 1_000);
  const replicaSet = `shineqrBank${Date.now()}`;
  temporaryMongo = spawn(
    executable,
    [
      "--dbpath",
      temporaryDatabasePath,
      "--port",
      String(port),
      "--bind_ip",
      "127.0.0.1",
      "--replSet",
      replicaSet,
      "--quiet",
    ],
    { stdio: "ignore", windowsHide: true },
  );
  const directUri = `mongodb://127.0.0.1:${port}/?directConnection=true`;
  let bootstrap = null;
  for (let attempt = 0; attempt < 50; attempt += 1) {
    try {
      bootstrap = new MongoClient(directUri, { serverSelectionTimeoutMS: 250 });
      await bootstrap.connect();
      break;
    } catch {
      await bootstrap?.close().catch(() => undefined);
      bootstrap = null;
      await new Promise((resolveWait) => setTimeout(resolveWait, 100));
    }
  }
  if (!bootstrap) throw new Error("Geçici MongoDB başlatılamadı.");
  await bootstrap.db("admin").command({
    replSetInitiate: {
      _id: replicaSet,
      members: [{ _id: 0, host: `127.0.0.1:${port}` }],
    },
  });
  await bootstrap.close();
  uri = `mongodb://127.0.0.1:${port}/?replicaSet=${replicaSet}`;
}
const parsed = new URL(uri);
if (!["127.0.0.1", "localhost", "::1"].includes(parsed.hostname))
  throw new Error("Banka mutabakat testi yalnızca yerel MongoDB ile çalışır.");

const databaseName = `test_bank_reconciliation_${Date.now()}`;
const client = new MongoClient(uri, {
  appName: "shineqr-bank-reconciliation-integration-test",
});

async function reconcile(database, bankTransactionId, paymentId) {
  const session = client.startSession();
  try {
    return await session.withTransaction(async () => {
      const payments = database.collection("payments");
      const bankTransactions = database.collection("bank_transactions");
      const payment = await payments.findOne(
        { id: paymentId, status: "verified" },
        { session },
      );
      assert.ok(payment, "verified payment is required");
      const bank = await bankTransactions.findOne(
        { id: bankTransactionId },
        { session },
      );
      assert.ok(bank, "bank transaction is required");
      assert.equal(bank.status, "unmatched");
      assert.equal(bank.direction, "in");
      assert.equal(bank.amount_cents, payment.amount_cents);
      assert.ok(!bank.partner_id || bank.partner_id === payment.partner_id);
      const now = new Date().toISOString();
      const paymentLock = await payments.updateOne(
        {
          id: payment.id,
          status: "verified",
          $or: [
            { bank_transaction_id: { $exists: false } },
            { bank_transaction_id: null },
          ],
        },
        {
          $set: {
            bank_transaction_id: bank.id,
            reconciled_at: now,
            reconciled_by: "test-finance-user",
          },
        },
        { session },
      );
      assert.equal(paymentLock.modifiedCount, 1, "payment must lock once");
      const matched = await bankTransactions.findOneAndUpdate(
        { id: bank.id, status: "unmatched" },
        {
          $set: {
            status: "matched",
            payment_id: payment.id,
            matched_at: now,
            matched_by: "test-finance-user",
          },
        },
        { returnDocument: "after", session },
      );
      assert.ok(matched, "bank transaction must lock once");
      return matched;
    });
  } finally {
    await session.endSession();
  }
}

try {
  await client.connect();
  const database = client.db(databaseName);
  await Promise.all([
    database.collection("payments").createIndex({ id: 1 }, { unique: true }),
    database.collection("payments").createIndex(
      { bank_transaction_id: 1 },
      {
        unique: true,
        partialFilterExpression: { bank_transaction_id: { $type: "string" } },
      },
    ),
    database
      .collection("bank_transactions")
      .createIndex({ id: 1 }, { unique: true }),
  ]);
  await database.collection("payments").insertMany([
    {
      id: "payment-a",
      partner_id: "partner-a",
      status: "verified",
      amount_cents: 200_000,
    },
    {
      id: "payment-b",
      partner_id: "partner-a",
      status: "verified",
      amount_cents: 200_000,
    },
  ]);
  await database.collection("bank_transactions").insertMany([
    {
      id: "bank-a",
      partner_id: "partner-a",
      status: "unmatched",
      direction: "in",
      amount_cents: 200_000,
    },
    {
      id: "bank-b",
      partner_id: "partner-a",
      status: "unmatched",
      direction: "in",
      amount_cents: 200_000,
    },
    {
      id: "bank-other-tenant",
      partner_id: "partner-b",
      status: "unmatched",
      direction: "in",
      amount_cents: 200_000,
    },
  ]);

  const samePaymentRace = await Promise.allSettled([
    reconcile(database, "bank-a", "payment-a"),
    reconcile(database, "bank-b", "payment-a"),
  ]);
  assert.equal(
    samePaymentRace.filter((result) => result.status === "fulfilled").length,
    1,
    samePaymentRace
      .map((result) =>
        result.status === "rejected" ? String(result.reason) : "fulfilled",
      )
      .join(" | "),
  );
  assert.equal(
    await database
      .collection("bank_transactions")
      .countDocuments({ status: "matched", payment_id: "payment-a" }),
    1,
  );
  const paymentA = await database
    .collection("payments")
    .findOne({ id: "payment-a" });
  assert.ok(["bank-a", "bank-b"].includes(paymentA.bank_transaction_id));

  await assert.rejects(
    reconcile(database, "bank-other-tenant", "payment-b"),
  );
  assert.equal(
    (
      await database
        .collection("payments")
        .findOne({ id: "payment-b" })
    ).bank_transaction_id,
    undefined,
  );
  assert.equal(
    (
      await database
        .collection("bank_transactions")
        .findOne({ id: "bank-other-tenant" })
    ).status,
    "unmatched",
  );
  console.log(
    "PASS: bank reconciliation is atomic, one-to-one and tenant-consistent under concurrency.",
  );
} finally {
  if (databaseName.startsWith("test_bank_reconciliation_"))
    await client.db(databaseName).dropDatabase().catch(() => undefined);
  await client.close();
  if (temporaryMongo) {
    temporaryMongo.kill();
    await new Promise((resolveExit) => temporaryMongo.once("exit", resolveExit));
  }
  if (temporaryDatabasePath) {
    const resolved = resolve(temporaryDatabasePath);
    const safeRoot = resolve(tmpdir());
    if (
      resolved.startsWith(`${safeRoot}\\`) &&
      resolved.split("\\").at(-1)?.startsWith("shineqr-bank-reconciliation-")
    )
      await rm(resolved, { recursive: true, force: true });
  }
}
