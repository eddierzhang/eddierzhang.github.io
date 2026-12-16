// Runs at build time only: checks the app's data and keeps what the figures draw.
import type { Item } from "@engine/engine";
import { briefSchema, chainsFileSchema, profileSchema } from "@engine/schemas";
import { spansOf } from "@/lib/engineering-model";
import type { RunEvent } from "@/lib/run-reducer";
import sampleBrief from "@/data/sample-brief.json";
import recordedRun from "@/lib/fixtures/run-demo.json";
import fixtures from "@engine/fixtures/chains.json";
import chainsFile from "../app/agent/sandbox/workspace/chains.json";
import profileFile from "../app/agent/sandbox/workspace/profile.json";

/** The first event of the recorded run, exactly as the model wrote it in its run_chains call. */
function recordedEvent() {
  for (const e of recordedRun as unknown as { type: string; data?: unknown }[]) {
    const hit = e.type === "call.requested" && find(e.data);
    if (hit) return hit as { trigger: string; params: { cut: number } } & Record<string, unknown>;
  }
  throw new Error("No recorded run_chains call");
}
function find(value: unknown): unknown {
  if (!value || typeof value !== "object") return null;
  const signals = (value as { signals?: unknown[] }).signals;
  if (Array.isArray(signals) && signals[0]) return signals[0];
  for (const inner of Object.values(value)) {
    const hit = find(inner);
    if (hit) return hit;
  }
  return null;
}

export const data = {
  event: recordedEvent(),
  profile: profileSchema.parse(profileFile),
  chains: chainsFileSchema.parse(chainsFile).chains,
  brief: briefSchema.parse(sampleBrief),
  spans: spansOf(recordedRun as unknown as RunEvent[]),
  recorded: fixtures.cases.map(({ item, result }) => ({ item: item as Item, name: result.chainName, runway: result.runwayAfter, cash: result.cash })),
};
export type Data = typeof data;
