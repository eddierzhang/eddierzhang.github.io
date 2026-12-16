// The runway surface: every height is one run of the engine. Pure: no React, no network.
import { effectsOf, projectFull } from "../../../packages/engine/engine.ts";
import type { Chain, Profile } from "../../../packages/engine/schemas.ts";
import type { Brief } from "../../../packages/engine/schemas.ts";

/** What can be varied: the competitor's cut, how many points of monthly growth each 10% of it costs, and how much we match. */
export type Inputs = { cut: number; sensitivity: number; match: number };
export type Reading = Inputs & {
  /** The engine's published figure, to one decimal. */
  runway: number;
  /** The same figure before its last rounding: the month cash runs out, plus that month's cash over its burn. */
  exact: number;
  cash: readonly number[];
  growth: number;
};

const ruleOf = (chains: readonly Chain[]) => chains.find((c) => c.trigger === "price_cut")!;
/** The sensitivity axis is the rule's own allowed range. */
export const sensitivityRange = (chains: readonly Chain[]): [number, number] => {
  const a = ruleOf(chains).assumptions.find((x) => x.name === "growthPerTenPctCut")!;
  return [a.min!, a.max!];
};
export const MAX_CUT = 0.6;

export function read(profile: Profile, chains: readonly Chain[], at: Inputs): Reading {
  const effects = effectsOf(profile, chains, [
    { id: "surface", trigger: "price_cut", params: { cut: at.cut }, overrides: { matchShare: at.match, growthPerTenPctCut: at.sensitivity } },
  ]);
  const run = projectFull(profile, effects);
  const last = run.series.at(-1)!;
  return { ...at, runway: run.runway, exact: run.series.length < run.cash.length ? last.month + last.cash / last.netBurn : run.runway, cash: run.cash, growth: run.series[0]!.growth };
}

export type Grid = { cuts: number[]; sensitivities: number[]; /** [sensitivity][cut] */ rows: Reading[][] };
const steps = (from: number, to: number, count: number) => Array.from({ length: count + 1 }, (_, i) => Number((from + ((to - from) * i) / count).toFixed(6)));

export function gridOf(brief: Pick<Brief, "profile" | "chains">, match: number, across: number, deep: number): Grid {
  const cuts = steps(0, MAX_CUT, across);
  const sensitivities = steps(...sensitivityRange(brief.chains), deep);
  return { cuts, sensitivities, rows: sensitivities.map((sensitivity) => cuts.map((cut) => read(brief.profile, brief.chains, { cut, sensitivity, match }))) };
}

export type Vertex = readonly [x: number, y: number, z: number];
/** Where the level line crosses one cell, in the cell's own plane. Four corners in order around the cell. */
export function crossing(corners: readonly Vertex[], level: number): [Vertex, Vertex] | null {
  const hits: Vertex[] = [];
  corners.forEach((a, i) => {
    const b = corners[(i + 1) % corners.length]!;
    if (a[2] >= level === b[2] >= level) return;
    const t = (level - a[2]) / (b[2] - a[2]);
    hits.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, level]);
  });
  return hits.length >= 2 ? [hits[0]!, hits[1]!] : null;
}
