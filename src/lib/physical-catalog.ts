export const physicalCollections = {
  "eko-polen": "Eko Polen",
  "polen-sade": "Polen Sade",
  stylish: "Stylish Collection",
  sunnet: "Sünnet Davetiyeleri",
} as const;

export type PhysicalCollection = keyof typeof physicalCollections;

export interface PhysicalCatalogProduct {
  id: string;
  slug: string;
  collection: PhysicalCollection;
  code: string;
  name: string;
  description: string;
  cover: string;
  gallery: string[];
  quantityOptions: number[];
  printingOptions: string[];
  envelopeOptions: string[];
  digitalTemplate?: { id: string; version: number };
  salePriceCents: number | null;
  saleVatIncluded?: boolean | null;
  envelopePrintSupported?: boolean;
  approvedFixedSurchargesCents?: {
    printing?: Record<string, number>;
    envelope?: Record<string, number>;
  };
  status: "draft" | "published";
}

export type PhysicalCatalogCard = Pick<
  PhysicalCatalogProduct,
  | "id"
  | "slug"
  | "collection"
  | "code"
  | "name"
  | "cover"
  | "salePriceCents"
  | "saleVatIncluded"
>;

export const physicalPageSize = 25;
export const physicalCatalogPath = "/urunlerimiz/fiziksel-davetiyeler";
export const physicalPreviewApi = "/api/physical-invitation-preview";

type QueryValues = Record<string, string | string[] | undefined>;

export interface PhysicalCatalogQuery {
  category?: PhysicalCollection;
  code: string;
  page: number;
}

export interface PhysicalCatalogPage {
  items: PhysicalCatalogCard[];
  total: number;
  pages: number;
  page: number;
}

export interface PhysicalCatalogRepository {
  list(query: PhysicalCatalogQuery): Promise<PhysicalCatalogPage>;
  find(id: string): Promise<PhysicalCatalogProduct | null>;
}

export function physicalCatalogQuery(
  values: QueryValues,
): PhysicalCatalogQuery {
  const { category, q, page } = values;
  const number =
    typeof page === "string" && /^\d+$/.test(page) ? Number(page) : 1;
  return {
    category:
      typeof category === "string" &&
      Object.hasOwn(physicalCollections, category)
        ? (category as PhysicalCollection)
        : undefined,
    code: typeof q === "string" ? q.trim().slice(0, 32) : "",
    page: Number.isSafeInteger(number) && number > 0 ? number : 1,
  };
}

export function physicalCatalogPageInfo(total: number, requestedPage: number) {
  const pages = Math.ceil(total / physicalPageSize);
  return { total, pages, page: Math.min(requestedPage, Math.max(1, pages)) };
}

const defaultQuantityOptions = Array.from(
  { length: 20 },
  (_, index) => (index + 1) * 50,
);
const defaultPrintingOptions = [
  "Tek renk ofset baskı",
  "İki renk ofset baskı",
  "Varak yaldız baskı",
];
const defaultEnvelopeOptions = [
  "İsim baskısız zarf",
  "Tek renk ofset baskı",
  "Varak yaldız baskı",
  "Kabartma baskı",
];

export type PhysicalPurchaseProduct = Pick<
  PhysicalCatalogProduct,
  | "slug"
  | "collection"
  | "code"
  | "salePriceCents"
  | "saleVatIncluded"
  | "envelopePrintSupported"
  | "approvedFixedSurchargesCents"
  | "quantityOptions"
  | "printingOptions"
  | "envelopeOptions"
>;

export function physicalPurchaseOptions(product?: PhysicalPurchaseProduct) {
  return {
    quantities: product?.quantityOptions.length
      ? product.quantityOptions
      : defaultQuantityOptions,
    prints: product?.printingOptions.length
      ? product.printingOptions
      : defaultPrintingOptions,
    envelopes:
      product?.envelopePrintSupported === false
        ? []
        : product?.envelopeOptions.length
          ? product.envelopeOptions
          : defaultEnvelopeOptions,
  };
}

export function physicalQuoteSelectionValid(
  product: PhysicalPurchaseProduct,
  selection: {
    invitation_quantity: number | null;
    invitation_print: string;
    envelope_print: string;
  },
) {
  const options = physicalPurchaseOptions(product);
  const { invitation_quantity, invitation_print, envelope_print } = selection;
  return (
    invitation_quantity !== null &&
    options.quantities.includes(invitation_quantity) &&
    (!invitation_print || options.prints.includes(invitation_print)) &&
    (options.envelopes.length
      ? options.envelopes.includes(envelope_print)
      : envelope_print === "")
  );
}

export interface PhysicalQuoteEstimate {
  currency: "TRY";
  quantity: number;
  unitPriceCents: number;
  surchargeCents: number;
  totalCents: number;
  vatIncluded: boolean | null;
}

export function physicalQuoteEstimate(
  product: PhysicalPurchaseProduct,
  selection: Parameters<typeof physicalQuoteSelectionValid>[1],
): PhysicalQuoteEstimate | null {
  const quantity = selection.invitation_quantity;
  const unitPriceCents = product.salePriceCents;
  if (
    quantity === null ||
    unitPriceCents === null ||
    !Number.isSafeInteger(unitPriceCents) ||
    unitPriceCents <= 0 ||
    !physicalQuoteSelectionValid(product, selection)
  )
    return null;
  const surcharges = product.approvedFixedSurchargesCents;
  const printing = surcharges?.printing;
  const envelope = surcharges?.envelope;
  const printingCents =
    printing && Object.hasOwn(printing, selection.invitation_print)
      ? printing[selection.invitation_print]
      : 0;
  const envelopeCents =
    envelope && Object.hasOwn(envelope, selection.envelope_print)
      ? envelope[selection.envelope_print]
      : 0;
  if (
    ![printingCents, envelopeCents].every(
      (cents) => Number.isSafeInteger(cents) && cents >= 0,
    )
  )
    return null;
  const surchargeCents = printingCents + envelopeCents;
  const totalCents = unitPriceCents * quantity + surchargeCents;
  if (!Number.isSafeInteger(totalCents)) return null;
  return {
    currency: "TRY",
    quantity,
    unitPriceCents,
    surchargeCents,
    totalCents,
    vatIncluded: product.saleVatIncluded ?? null,
  };
}
