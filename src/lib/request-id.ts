const requestIdPattern = /^[a-zA-Z0-9][a-zA-Z0-9._:-]{0,99}$/;

export function resolveRequestId(
  value: string | null | undefined,
  create: () => string,
) {
  const normalized = value?.trim() || "";
  return requestIdPattern.test(normalized) ? normalized : create();
}
