import assert from "node:assert/strict";
import { test } from "node:test";
import { evaluateReleaseGate } from "../src/lib/release-gates";

const commit = "a".repeat(40);
const base = {
  RELEASE_ENV: "staging",
  APP_URL: "https://staging.shineqr.example",
  NEXT_PUBLIC_APP_URL: "https://staging.shineqr.example",
  TEST_BASE_URL: "https://staging.shineqr.example",
  MONGODB_URI: "secret-present",
  R2_ACCOUNT_ID: "secret-present",
  R2_ACCESS_KEY_ID: "secret-present",
  R2_SECRET_ACCESS_KEY: "secret-present",
  R2_BUCKET_NAME: "secret-present",
  CRON_SECRET: "c".repeat(32),
  MFA_ENCRYPTION_KEY: "m".repeat(32),
  RELEASE_COMMIT_SHA: commit,
  ROLLBACK_COMMIT_SHA: "b".repeat(40),
  MIGRATION_DRY_RUN_ID: "evidence/migration-001",
  ROLLBACK_VERIFICATION_ID: "evidence/rollback-001",
  WCAG_ACCEPTANCE_ID: "evidence/wcag-001",
  SECURITY_REVIEW_ID: "evidence/security-001",
  SMOKE_TEST_ID: "evidence/smoke-001",
  PROVIDER_SANDBOX_ACCEPTANCE_ID: "evidence/provider-001",
};

test("staging preflight passes only with complete non-secret evidence references", () => {
  const result = evaluateReleaseGate({ env: base, currentCommit: commit });
  assert.equal(result.status, "ready");
  assert.deepEqual(result.missing, []);
  assert.equal(JSON.stringify(result).includes("secret-present"), false);
});

test("production requires explicit staging, deploy and change-window approval", () => {
  const blocked = evaluateReleaseGate({
    env: { ...base, RELEASE_ENV: "production" },
    currentCommit: commit,
  });
  assert.equal(blocked.status, "blocked");
  assert.ok(blocked.missing.includes("production_production_deploy_approval_id"));
  const ready = evaluateReleaseGate({
    env: {
      ...base,
      RELEASE_ENV: "production",
      STAGING_ACCEPTANCE_ID: "evidence/staging-001",
      PRODUCTION_DEPLOY_APPROVAL_ID: "approval/deploy-001",
      CHANGE_WINDOW_ID: "window/change-001",
    },
    currentCommit: commit,
  });
  assert.equal(ready.status, "ready");
});

test("preflight rejects HTTP, weak secrets and an unverified commit", () => {
  const result = evaluateReleaseGate({
    env: {
      ...base,
      APP_URL: "http://staging.shineqr.example",
      CRON_SECRET: "short",
      RELEASE_COMMIT_SHA: "c".repeat(40),
    },
    currentCommit: commit,
  });
  assert.equal(result.status, "blocked");
  assert.ok(result.missing.includes("app_https"));
  assert.ok(result.missing.includes("secret_strength_cron_secret"));
  assert.ok(result.missing.includes("release_commit"));
});
