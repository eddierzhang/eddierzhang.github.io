// The numbers behind the case study's figures. Everything comes from the sample brief and the
// engine; the figures themselves only draw. Pure: no React, no network.
import { baselineOf, effectsOf, projectFull, runCombined, runItem, type Item } from "../../../packages/engine/engine.ts";
import type { Brief } from "../../../packages/engine/schemas.ts";
import { itemsOf, responseOptions, type Overrides } from "./brief-model.ts";

/** The sample brief's two observed changes: the price cut and the launch. Predictions are left out. */
export function signalItems(brief: Brief): Item[] {
  return itemsOf(brief).slice(0, brief.signals.length);
}

export function baseline(brief: Brief) {
  return baselineOf(brief.profile);
}

/** The chosen changes in one projection, with any edited assumptions. */
export function combined(brief: Brief, triggers: readonly string[], overrides: Overrides) {
  const items = signalItems(brief)
    .filter((item) => triggers.includes(item.trigger))
    .map((item) => ({ ...item, overrides: overrides[item.trigger] }));
  return runCombined(brief.profile, brief.chains, items);
}

/** Where a propagated number is read in the causal chain. The engine's own burn step uses the same month. */
export const READ_MONTH = 6;

/** A competitor price cut of `cut`, followed through every quantity the engine computes on the way to runway. */
export function priceCutChain(brief: Brief, cut: number) {
  const item: Item = { id: "cut", trigger: "price_cut", params: { cut } };
  const { profile, chains } = brief;
  const result = runItem(profile, chains, item);
  const before = projectFull(profile);
  const after = projectFull(profile, effectsOf(profile, chains, [item]));
  const value = (name: string) => result.assumptions.find((a) => a.name === name)!.value;
  const last = after.series[after.series.length - 1]!;
  return {
    cut,
    matchShare: value("matchShare"),
    growthPerTenPctCut: value("growthPerTenPctCut"),
    /** Points of monthly growth: where it starts, what each cause takes, and where it ends. */
    growth: {
      gross: profile.monthlyGrowth,
      price: profile.monthlyGrowth * result.derived.newDealPriceChange!,
      deals: result.derived.growthHit!,
      churn: -profile.monthlyChurn,
      before: result.growthBefore,
      after: result.growthAfter,
    },
    before: before.series,
    after: after.series,
    runwayBefore: result.runwayBefore,
    runwayAfter: result.runwayAfter,
    /** The month in which cash runs out, with that month's cash and burn. */
    last,
  };
}

/** The price cut alone, under each response the engine supports. */
export function responses(brief: Brief) {
  const item = signalItems(brief).find((i) => i.trigger === "price_cut")!;
  return responseOptions(brief, item, {})!.options;
}

/** A cash line as [month, dollars] points, ending exactly where it reaches zero. */
export function cashLine(cash: readonly number[], runway: number): [number, number][] {
  const points: [number, number][] = [];
  for (let month = 0; month < Math.min(cash.length, runway); month++) points.push([month, cash[month]!]);
  if (runway < cash.length) points.push([runway, 0]);
  return points;
}
