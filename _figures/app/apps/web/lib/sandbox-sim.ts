// A simulation of agent/lib/fanout.ts. The queue, the limit, the retry waits and what happens on
// failure are the code's. How long a start or a fetch takes is an input, not a measurement.

/** MAX_BOXES_AT_ONCE. A test reads fanout.ts, so this and the waits below cannot drift from it. */
export const SLOTS = 3;
/** Seconds startBox waits before trying again: 6, 12, 18, 24, then 30. It gives up after the eighth refusal. */
export const retryWait = (attempt: number) => Math.min(30, 6 * (attempt + 1));
export const MAX_ATTEMPTS = 8;

export type Trouble = "none" | "limit" | "page" | "crash";
export type Stage = "queued" | "refused" | "create" | "write" | "run" | "return" | "failed" | "delete";
export type Phase = { stage: Stage; start: number; end: number };
export type SimJob = { index: number; slot: number; start: number; end: number; refusals: number; outcome: "text" | "partial" | "failed"; phases: Phase[] };
export type Settings = { jobs: number; fetchSeconds: number; trouble: Trouble; slots?: number };

/** Assumed seconds for the steps around a fetch. */
export const ASSUMED = { create: 1.5, write: 0.5, return: 0.5, delete: 0.5 };
/** Pages differ, so jobs do too: fixed multipliers of the chosen fetch time. */
export const SPREAD = [1, 1.35, 0.8, 1.15, 0.9, 1.5, 0.75, 1.2, 1.05, 0.85];
/** Which jobs the chosen trouble happens to. */
const REFUSED: Record<number, number> = { 1: 1, 4: 2 };
const TROUBLED = 2;
const round = (v: number) => Number(v.toFixed(3));

export function simulate({ jobs, fetchSeconds, trouble, slots = SLOTS }: Settings): SimJob[] {
  const free = Array.from({ length: slots }, () => 0);
  return Array.from({ length: jobs }, (_, index) => {
    // withBoxSlot: take a free slot, or wait and be handed the next one to free up.
    const start = Math.min(...free);
    const slot = free.indexOf(start);
    const phases: Phase[] = [];
    let at = 0;
    const add = (stage: Stage, seconds: number) => {
      if (seconds > 0) phases.push({ stage, start: round(at), end: round(at + seconds) });
      at += seconds;
    };
    add("queued", start);
    // startBox: a refused start waits inside the slot it already holds.
    const refusals = trouble === "limit" ? (REFUSED[index] ?? 0) : 0;
    for (let attempt = 0; attempt < refusals; attempt++) add("refused", retryWait(attempt));
    add("create", ASSUMED.create);
    add("write", ASSUMED.write);
    const troubled = index === Math.min(TROUBLED, jobs - 1);
    const crashed = trouble === "crash" && troubled;
    add("run", fetchSeconds * SPREAD[index % SPREAD.length]! * (crashed ? 0.5 : 1));
    // A command that fails throws. The finally block still deletes the box, and nothing runs it again.
    add(crashed ? "failed" : "return", ASSUMED.return);
    add("delete", ASSUMED.delete);
    free[slot] = round(at);
    return { index, slot, start: round(start), end: round(at), refusals, outcome: crashed ? "failed" : trouble === "page" && troubled ? "partial" : "text", phases };
  });
}

export const finish = (jobs: readonly SimJob[]) => Math.max(...jobs.map((j) => j.end));
export const phaseAt = (job: SimJob, time: number) => job.phases.find((p) => p.start <= time && time < p.end);
