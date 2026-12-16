// What the engineering figures draw: the recorded run as spans, and the sandbox queue. Pure: no React, no network.
import type { RunEvent } from "./run-reducer.ts";

export type Span = {
  id: string;
  name: string;
  kind: "turn" | "model" | "tool";
  /** Milliseconds from the first event. */
  start: number;
  end: number;
  depth: number;
  input: unknown;
  output: unknown;
  /** Lines of the event stream written while this span was open. */
  lines: number;
  /** Data the tool streamed to the page while it ran. */
  emitted: { at: number; kind: string }[];
  /** It shares some of its time with another call of the same step. */
  parallel: boolean;
};

type Stamped = RunEvent & { data: Record<string, any>; scope?: { runId?: string }; meta: { at: string; position: { line: number } } };

/**
 * A recorded run as nested spans. Tool spans are exact: the log says when each call started and
 * settled. The log has no model events, so a model span is the time from the previous call
 * settling (or the turn starting) to the model's next request or finished reply.
 */
export function spansOf(events: readonly RunEvent[]): Span[] {
  const log = events as readonly Stamped[];
  const zero = Date.parse(log[0]!.meta.at);
  const at = (e: Stamped) => Date.parse(e.meta.at) - zero;
  const line = (e: Stamped) => e.meta.position.line;
  const turn = log.find((e) => e.type === "turn.started")!;
  const settled = log.find((e) => e.type === "turn.settled")!;
  const asked = log.find((e) => e.type === "delivery.consumed")!;
  const reply = log.find((e) => e.type === "content.completed")!;

  const tools: Span[] = [];
  const models: Span[] = [];
  let from = turn;
  let handed: unknown = asked.data.parts?.[0]?.text ?? null;
  for (const step of [...new Set(log.filter((e) => e.type === "call.requested").map((e) => e.scope!.runId!))]) {
    const requests = log.filter((e) => e.type === "call.requested" && e.scope?.runId === step);
    const calls = requests.map((request) => {
      const mine = (type: string) => log.find((e) => e.type === type && e.data.callId === request.data.callId)!;
      const started = mine("call.started");
      const done = mine("call.settled");
      return {
        done,
        span: {
          id: request.data.callId as string,
          name: request.data.capability.name as string,
          kind: "tool" as const,
          start: at(started),
          end: at(done),
          depth: 2,
          input: request.data.input,
          output: done.data.output,
          lines: line(done) - line(started),
          emitted: log.filter((e) => e.type === "data.emitted" && at(e) >= at(started) && at(e) <= at(done)).map((e) => ({ at: at(e), kind: e.data.kind as string })),
          parallel: requests.length > 1,
        },
      };
    });
    const last = requests.at(-1)!;
    models.push({
      id: step,
      name: "model step",
      kind: "model",
      start: at(from),
      end: at(last),
      depth: 1,
      input: handed,
      output: requests.map((r) => ({ call: r.data.capability.name, input: r.data.input })),
      lines: line(last) - line(from),
      emitted: [],
      parallel: false,
    });
    tools.push(...calls.map((c) => c.span));
    from = calls.map((c) => c.done).sort((a, b) => at(b) - at(a))[0]!;
    handed = calls.map((c) => ({ result: c.span.name, output: c.span.output }));
  }
  models.push({
    id: reply.data.runId, name: "model step", kind: "model", start: at(from), end: at(reply), depth: 1,
    input: handed, output: reply.data.value, lines: line(reply) - line(from), emitted: [], parallel: false,
  });
  const inner = [...models, ...tools].sort((a, b) => a.start - b.start || a.depth - b.depth);
  return [
    { id: "turn", name: "agent turn", kind: "turn", start: at(turn), end: at(settled), depth: 0, input: asked.data.parts?.[0]?.text, output: reply.data.value, lines: line(settled) - line(turn), emitted: [], parallel: false },
    ...inner,
  ];
}

/** Time covered by at least one of the spans, so parallel calls are not counted twice. */
export function covered(spans: readonly Span[]): number {
  let total = 0;
  let until = -Infinity;
  for (const s of [...spans].sort((a, b) => a.start - b.start)) {
    if (s.end > until) total += s.end - Math.max(s.start, until);
    until = Math.max(until, s.end);
  }
  return total;
}

/** agent/lib/fanout.ts: MAX_BOXES_AT_ONCE. A test reads that file, so the two cannot drift apart. */
export const BOXES_AT_ONCE = 3;

export type Job = { index: number; slot: number; start: number; end: number };

/** The same queue as withBoxSlot: a job takes a free slot, or waits and is handed the next one to free up. */
export function schedule(durations: readonly number[], slots = BOXES_AT_ONCE): Job[] {
  const free = Array.from({ length: slots }, () => 0);
  return durations.map((duration, index) => {
    const start = Math.min(...free);
    const slot = free.indexOf(start);
    free[slot] = start + duration;
    return { index, slot, start, end: start + duration };
  });
}
