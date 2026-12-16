// The last figure's numbers, all from the same engine the app uses.
import { effectsOf, projectFull } from "./engine.ts";
import type { Chain, Profile } from "./schemas.ts";
import sample from "./sample.json" with { type: "json" };

export const profile = sample.profile as Profile;
const chains = [sample.chain as Chain];
export const base = projectFull(profile);
export const POINT_PER_TEN = 0.01;

export function simulate(cut: number, matchShare: number) {
  const run = projectFull(profile, effectsOf(profile, chains, [{ id: "cut", trigger: "price_cut", params: { cut }, overrides: { matchShare } }]));
  const opex0 = profile.netBurn + profile.mrr * profile.grossMargin;
  const months = run.series.map((row) => ({ ...row, opex: opex0 * (1 + (profile.opexGrowth ?? 0)) ** row.month }));
  return { runway: run.runway, months, lost: (cut / 0.1) * POINT_PER_TEN };
}
