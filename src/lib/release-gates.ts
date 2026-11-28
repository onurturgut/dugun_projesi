type ReleaseEnvironment = "staging" | "production";

export type ReleaseGateInput = {
  env: Record<string, string | undefined>;
  currentCommit: string;
};

export type ReleaseGateCheck = {
  id: string;
  passed: boolean;
  reason: string;
};

const commitPattern = /^[a-f0-9]{40}$/i;
const evidencePattern = /^[a-zA-Z0-9][a-zA-Z0-9._:/-]{7,199}$/;

function httpsUrl(value: string | undefined) {
  try {
    return new URL(value || "").protocol === "https:";
  } catch {
    return false;
  }
}

export function evaluateReleaseGate({ env, currentCommit }: ReleaseGateInput) {
  const environment = env.RELEASE_ENV as ReleaseEnvironment | undefined;
  const checks: ReleaseGateCheck[] = [];
  const add = (id: string, passed: boolean, reason: string) =>
    checks.push({ id, passed, reason });
  add(
    "release_environment",
    environment === "staging" || environment === "production",
    "RELEASE_ENV staging veya production olmalıdır.",
  );
  add("app_https", httpsUrl(env.APP_URL), "APP_URL HTTPS olmalıdır.");
  add(
    "public_app_https",
    httpsUrl(env.NEXT_PUBLIC_APP_URL),
    "NEXT_PUBLIC_APP_URL HTTPS olmalıdır.",
  );
  add(
    "smoke_target_https",
    httpsUrl(env.TEST_BASE_URL),
    "TEST_BASE_URL HTTPS olmalıdır.",
  );
  add(
    "origin_alignment",
    Boolean(
      env.APP_URL &&
        env.NEXT_PUBLIC_APP_URL &&
        env.TEST_BASE_URL &&
        env.APP_URL === env.NEXT_PUBLIC_APP_URL &&
        env.APP_URL === env.TEST_BASE_URL,
    ),
    "Uygulama, public ve smoke origin değerleri aynı olmalıdır.",
  );
  for (const key of [
    "MONGODB_URI",
    "R2_ACCOUNT_ID",
    "R2_ACCESS_KEY_ID",
    "R2_SECRET_ACCESS_KEY",
    "R2_BUCKET_NAME",
  ])
    add(
      `secret_${key.toLowerCase()}`,
      Boolean(env[key]?.trim()),
      `${key} tanımlı olmalıdır.`,
    );
  for (const key of ["CRON_SECRET", "MFA_ENCRYPTION_KEY"])
    add(
      `secret_strength_${key.toLowerCase()}`,
      (env[key]?.length || 0) >= 32,
      `${key} en az 32 karakter olmalıdır.`,
    );
  add(
    "release_commit",
    commitPattern.test(env.RELEASE_COMMIT_SHA || "") &&
      env.RELEASE_COMMIT_SHA === currentCommit,
    "RELEASE_COMMIT_SHA doğrulanan yerel commit ile aynı olmalıdır.",
  );
  add(
    "rollback_commit",
    commitPattern.test(env.ROLLBACK_COMMIT_SHA || "") &&
      env.ROLLBACK_COMMIT_SHA !== currentCommit,
    "Farklı ve geçerli bir ROLLBACK_COMMIT_SHA gereklidir.",
  );
  for (const key of [
    "MIGRATION_DRY_RUN_ID",
    "ROLLBACK_VERIFICATION_ID",
    "WCAG_ACCEPTANCE_ID",
    "SECURITY_REVIEW_ID",
    "SMOKE_TEST_ID",
    "PROVIDER_SANDBOX_ACCEPTANCE_ID",
  ])
    add(
      `evidence_${key.toLowerCase()}`,
      evidencePattern.test(env[key] || ""),
      `${key} için izlenebilir kanıt kimliği gereklidir.`,
    );
  if (environment === "production")
    for (const key of [
      "STAGING_ACCEPTANCE_ID",
      "PRODUCTION_DEPLOY_APPROVAL_ID",
      "CHANGE_WINDOW_ID",
    ])
      add(
        `production_${key.toLowerCase()}`,
        evidencePattern.test(env[key] || ""),
        `${key} production için zorunludur.`,
      );
  return {
    environment: environment || null,
    status: checks.every((check) => check.passed) ? "ready" : "blocked",
    checks,
    missing: checks.filter((check) => !check.passed).map((check) => check.id),
  } as const;
}
