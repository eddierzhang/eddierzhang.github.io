import assert from "node:assert/strict";
import { test } from "node:test";
import { base, profile, simulate } from "./model.ts";

test("the figure opens on the published sample result", () => {
  assert.equal(base.runway, 13.5);
  assert.equal(simulate(0.3, 0.5).runway, 12.3);
  assert.equal(simulate(0.3, 0).runway, 12.6);
  assert.equal(simulate(0.3, 1).runway, 12.1);
});

test("the formulas printed beside the chart give the engine's numbers", () => {
  for (const cut of [0.05, 0.1, 0.3, 0.5]) for (const match of [0, 0.5, 1]) {
    const { months, runway, lost } = simulate(cut, match);
    const net = profile.monthlyGrowth * (1 - cut * match) - lost - profile.monthlyChurn;
    for (const [i, row] of months.entries()) {
      assert.ok(Math.abs(row.growth - net) < 6e-5);
      assert.ok(Math.abs(row.opex - row.mrr * profile.grossMargin - row.netBurn) < 2);
      const next = months[i + 1];
      if (next) { assert.ok(Math.abs(row.cash - row.netBurn - next.cash) < 2); assert.ok(Math.abs(row.mrr * (1 + net) - next.mrr) < 2); }
    }
    const last = months.at(-1)!;
    assert.ok(last.cash - last.netBurn < 0);
    assert.equal(Number((last.month + last.cash / last.netBurn).toFixed(1)), runway);
  }
});
