import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { emptyWorkingHours, formatWorkingHours, parseWorkingHours } from "../src/lib/working-hours";

describe("working hours", () => {
  it("formats only explicitly configured days", () => {
    const entries = emptyWorkingHours();
    entries[0] = { ...entries[0], status: "open", opensAt: "09:30", closesAt: "18:30" };
    entries[6] = { ...entries[6], status: "closed" };
    assert.equal(formatWorkingHours(entries), "Pazartesi: 09:30–18:30\nPazar: Kapalı");
  });

  it("parses the structured display format without losing times", () => {
    const parsed = parseWorkingHours("Pazartesi: 10:00–19:00\nPazar: Kapalı");
    assert.equal(parsed.recognized, true);
    assert.deepEqual(
      { status: parsed.entries[0].status, opensAt: parsed.entries[0].opensAt, closesAt: parsed.entries[0].closesAt },
      { status: "open", opensAt: "10:00", closesAt: "19:00" },
    );
    assert.equal(parsed.entries[6].status, "closed");
  });

  it("keeps unrecognized legacy content in legacy mode", () => {
    assert.equal(parseWorkingHours("Pazartesi-Cumartesi 09:00-19:00").recognized, false);
  });
});
