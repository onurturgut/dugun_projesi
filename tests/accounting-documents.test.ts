import assert from "node:assert/strict";
import { test } from "node:test";
import {
  canTransitionAccountingDocument,
  nextAccountingDocumentStatuses,
} from "../src/lib/accounting-documents";

test("accounting documents follow approval and provider submission order", () => {
  assert.equal(canTransitionAccountingDocument("draft", "pending_approval"), true);
  assert.equal(canTransitionAccountingDocument("pending_approval", "submitted"), true);
  assert.equal(canTransitionAccountingDocument("submitted", "accepted"), true);
});

test("accounting documents cannot skip approval or reopen terminal states", () => {
  assert.equal(canTransitionAccountingDocument("draft", "accepted"), false);
  assert.equal(canTransitionAccountingDocument("accepted", "rejected"), false);
  assert.equal(canTransitionAccountingDocument("cancelled", "draft"), false);
});

test("rejected documents can return to draft without mutating accepted history", () => {
  assert.equal(canTransitionAccountingDocument("submitted", "rejected"), true);
  assert.equal(canTransitionAccountingDocument("rejected", "draft"), true);
  assert.equal(canTransitionAccountingDocument("accepted", "draft"), false);
});

test("the UI receives only valid next states", () => {
  assert.deepEqual(nextAccountingDocumentStatuses("draft"), [
    "pending_approval",
    "cancelled",
  ]);
  assert.deepEqual(nextAccountingDocumentStatuses("accepted"), []);
});
