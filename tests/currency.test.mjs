import test from "node:test";
import assert from "node:assert/strict";
import {
  demoRates,
  ratesFromQuotes,
  baseLimit,
  asInput,
  formatValue,
} from "../packages/shared/currency.mjs";
test("all display currencies share a single limit", () => {
  for (const [code, rate] of Object.entries(demoRates)) {
    assert.equal(baseLimit(asInput(500, rate), rate), 500);
    assert.ok(formatValue(500, code, rate));
  }
  assert.equal(formatValue(14000, "USD", 0.25), "$3,500");
  assert.equal(formatValue(9200, "USD", 0.25), "$2,300");
  assert.equal(formatValue(1906.4, "USD", 0.25), "$476.60");
  assert.equal(formatValue(0.0001, "USD", 0.25, true), "$0.000025");
});
test("quotes and integer limits", () => {
  assert.deepEqual(
    ratesFromQuotes({ pln: 400, usd: 100, eur: 92, gbp: 78 }),
    demoRates,
  );
  assert.equal(baseLimit(100, 0.2415), 414);
  assert.equal(baseLimit("", 0.24), "");
  assert.equal(formatValue(500, "USD", undefined), "—");
});
