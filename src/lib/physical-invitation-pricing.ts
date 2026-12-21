export const supplierPackQuantity = 100;
export const physicalMarkup = { numerator: 3, denominator: 2 } as const;

export function physicalSaleUnitCents(supplierPackCents: number) {
  if (!Number.isSafeInteger(supplierPackCents) || supplierPackCents <= 0) {
    throw new Error("Invalid supplier package amount");
  }
  const divisor = BigInt(supplierPackQuantity * physicalMarkup.denominator);
  const rounded =
    (BigInt(supplierPackCents) * BigInt(physicalMarkup.numerator) +
      divisor / 2n) /
    divisor;
  return Number(rounded);
}

const lira = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatPhysicalCents(cents: number) {
  return lira.format(cents / 100);
}
