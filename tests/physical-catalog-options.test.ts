import { physicalSaleUnitCents } from "../src/lib/physical-invitation-pricing";
import assert from "node:assert/strict";
import test from "node:test";
import {
  physicalPurchaseOptions,
  physicalQuoteEstimate,
  physicalQuoteSelectionValid,
  type PhysicalPurchaseProduct,
} from "../src/lib/physical-catalog";

const draft: PhysicalPurchaseProduct = {
  slug: "eko-polen-40301",
  collection: "eko-polen",
  code: "40301",
  salePriceCents: null,
  quantityOptions: [],
  printingOptions: [],
  envelopeOptions: [],
};

test("draft products use the existing quote request options without a unit price", () => {
  const options = physicalPurchaseOptions(draft);
  assert.equal(draft.salePriceCents, null);
  assert.equal(options.quantities.length, 20);
  assert.deepEqual(
    [options.quantities[0], options.quantities.at(-1)],
    [50, 1000],
  );
  const selection = {
    invitation_quantity: 50,
    invitation_print: "",
    envelope_print: options.envelopes[0],
  };
  assert.equal(physicalQuoteSelectionValid(draft, selection), true);
  assert.equal(
    physicalQuoteSelectionValid(draft, {
      ...selection,
      invitation_quantity: 51,
    }),
    false,
  );
  assert.equal(
    physicalQuoteSelectionValid(draft, {
      ...selection,
      invitation_quantity: null,
    }),
    false,
  );
});

test("explicit product options constrain the server-side quote request", () => {
  const product = {
    ...draft,
    quantityOptions: [200],
    printingOptions: ["Offset"],
    envelopeOptions: ["Plain"],
  };
  const selection = {
    invitation_quantity: 200,
    invitation_print: "Offset",
    envelope_print: "Plain",
  };
  assert.equal(physicalQuoteSelectionValid(product, selection), true);
  assert.equal(
    physicalQuoteSelectionValid(product, {
      ...selection,
      invitation_quantity: 50,
    }),
    false,
  );
  assert.equal(
    physicalQuoteSelectionValid(product, {
      ...selection,
      invitation_print: "Unsupported",
    }),
    false,
  );
  assert.equal(
    physicalQuoteSelectionValid(product, {
      ...selection,
      envelope_print: "Unsupported",
    }),
    false,
  );
});

test("each collection rounds the unit once and computes exact quote totals", () => {
  for (const [pack, unit] of [[97200, 1458], [172800, 2592], [105120, 1577], [117750, 1766]]) {
    assert.equal(physicalSaleUnitCents(pack), unit);
    for (const quantity of [50, 100, 1000]) {
      const selection = { invitation_quantity: quantity, invitation_print: "", envelope_print: "" };
      const result = physicalQuoteEstimate({ ...draft, salePriceCents: unit, envelopePrintSupported: false }, selection);
      assert.equal(result?.unitPriceCents, unit);
      assert.equal(result?.totalCents, unit * quantity);
      assert.equal(result?.vatIncluded, null);
    }
  }
  assert.equal(physicalSaleUnitCents(33300), 500);
});

test("canonical quote rejects fabricated envelope, quantity and options and ignores client totals", () => {
  const product = {
    ...draft, salePriceCents: 1458, envelopePrintSupported: false, quantityOptions: [100],
    printingOptions: ["Offset"], approvedFixedSurchargesCents: { printing: { Offset: 500 } },
  };
  const input = { invitation_quantity: 100, invitation_print: "Offset", envelope_print: "", totalCents: 1 };
  assert.equal(physicalQuoteEstimate(product, input)?.totalCents, 146300);
  assert.equal(physicalQuoteEstimate(product, { ...input, invitation_quantity: 50 }), null);
  assert.equal(physicalQuoteEstimate(product, { ...input, envelope_print: "Plain" }), null);
  assert.equal(physicalQuoteEstimate(product, { ...input, invitation_print: "Unknown" }), null);
  assert.equal(physicalQuoteEstimate(product, { ...input, invitation_print: "" })?.totalCents, 145800);
});
