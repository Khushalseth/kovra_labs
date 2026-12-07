import { test } from "node:test";
import assert from "node:assert/strict";
import { toBaseUnits, fromBaseUnits, parseMoney } from "../src/amount.ts";

test("converts decimal strings to base units without floats", () => {
  assert.equal(toBaseUnits("4.20", 6), 4_200_000n);
  assert.equal(toBaseUnits("0.0001", 9), 100_000n);
  assert.equal(toBaseUnits("1000000", 6), 1_000_000_000_000n);
});

test("rejects too many decimal places", () => {
  assert.throws(() => toBaseUnits("0.0000001", 6), /more than 6 decimal places/);
});

test("rejects non-decimal input", () => {
  assert.throws(() => toBaseUnits("4,20", 6), /Invalid amount/);
});

test("round-trips base units to strings", () => {
  assert.equal(fromBaseUnits(4_200_000n, 6), "4.2");
  assert.equal(fromBaseUnits(1n, 9), "0.000000001");
  assert.equal(fromBaseUnits(5_000_000_000n, 9), "5");
});

test("parses money strings", () => {
  assert.deepEqual(parseMoney("2.00 USDC"), { amount: "2.00", currency: "USDC" });
  assert.throws(() => parseMoney("two dollars"));
});
