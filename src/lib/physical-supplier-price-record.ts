import type { PhysicalCollection } from "./physical-catalog";

export interface PhysicalSupplierPriceRecord {
  collection: PhysicalCollection;
  code: string;
  currency: "TRY";
  supplierPackQuantity: 100;
  supplierPackCents: number;
  supplierUnitCostTryExact: string;
  markup: "1.5";
  saleUnitCents: number;
  source: { path: string; sha256: string; listDate: string };
  supplierVatIncluded: boolean | null;
  saleVatIncluded: boolean | null;
  validUntil: string | null;
  verification: "source_matched" | "approved";
  envelopeDescriptor: string;
  envelopePrintSupported: boolean;
}
