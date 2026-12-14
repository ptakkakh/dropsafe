import test from "node:test";
import assert from "node:assert/strict";
import {
  demo,
  value,
  totals,
  plan,
  sweep,
  settle,
  volatility,
} from "../packages/shared/engine.mjs";
test("demo", () => {
  assert.equal(totals(demo).paper, 14000);
  assert.equal(Math.round(totals(demo).liquid), 9200);
});
test("limits and conservation", () => {
  for (const c of [true, false])
    for (let n = 50; n < 16000; n += 113) {
      const { pocket, moved } = plan(demo, n, c);
      assert.ok(totals(pocket)[c ? "paper" : "forecast"] <= n + 0.00001);
      assert.ok(Math.abs(totals([...pocket, ...moved]).paper - 14000) < 1e-6);
    }
});
test("flags", () => {
  assert.equal(value({ ...demo[3], trap: true }).liquid, 0);
  assert.equal(
    value({ ...demo[3], score: 10 }).liquid,
    value(demo[3]).liquid / 2,
  );
  assert.equal(
    volatility([
      [0, 0, 0, 0, 1],
      [0, 0, 0, 0, 1],
      [0, 0, 0, 0, 1],
    ]),
    0,
  );
});
test("locked until due", () => {
  const s = sweep({ pocket: demo, limit: 500, vault: [], log: [] });
  s.request = { time: 100, count: s.vault.length };
  assert.equal(settle(s, 99), s);
  assert.equal(settle(s, 100).vault.length, 0);
  assert.equal(sweep(s), s);
});
