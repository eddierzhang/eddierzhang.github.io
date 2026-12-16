// Only the shapes engine.ts needs, from packages/engine/schemas.ts in the VercelHack repo.
export type Profile = {
  name: string; mrr: number; monthlyGrowth: number; monthlyChurn: number; grossMargin: number;
  inferenceShare: number; netBurn: number; opexGrowth?: number; cash: number;
};
export type Assumption = { name: string; default: number; min?: number; max?: number; decision?: boolean; why: string };
export type Chain = {
  trigger: string; name: string;
  params: { name: string; why?: string; example?: number; default?: number }[];
  assumptions: Assumption[];
  derive: { name: string; value: string | number }[];
  effects: { type: string; value: string | number; fromMonth?: string | number; months?: string | number }[];
  steps: string[];
};
export type Baseline = { runway: number; breakevenMonth: number | null; cashShort: number | null; cash: number[] };
export type ChainResult = Omit<Baseline, "runway"> & {
  id: string; trigger: string; chainName: string; label: string; steps: string[];
  runwayBefore: number; runwayAfter: number; runwayDelta: number; runwayRange: [number, number];
  growthBefore: number; growthAfter: number; params: Record<string, number>; derived: Record<string, number>;
  assumptions: (Assumption & { value: number })[];
};
