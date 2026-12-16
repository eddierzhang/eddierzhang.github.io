// Compares this engine with the recorded output of runway.py. Pure: no React, no network.
import { runItem, type Item } from "../../../packages/engine/engine.ts";
import type { Chain, Profile } from "../../../packages/engine/schemas.ts";

/** One recorded case, as `npm run check:chains` wrote it from runway.py. */
export type Recorded = { item: Item; name: string; runway: number; cash: number[] };
export type Compared = Recorded & { ours: { runway: number; cash: number[] }; /** Largest difference in any month, in dollars. */ worst: number; equalMonths: number };

export function compare(profile: Profile, chains: readonly Chain[], recorded: readonly Recorded[]): Compared[] {
  return recorded.map((r) => {
    const result = runItem(profile, chains, r.item);
    const gaps = r.cash.map((v, i) => Math.abs(v - (result.cash[i] ?? NaN)));
    return { ...r, ours: { runway: result.runwayAfter, cash: [...result.cash] }, worst: Math.max(...gaps), equalMonths: gaps.filter((g) => g === 0).length };
  });
}
