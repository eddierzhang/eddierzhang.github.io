"use client";

import { useState } from "react";
import { covered, type Span } from "@/lib/engineering-model";
import { Figure } from "../figures/frame";
import { useStage } from "../figures/motion";
import { Tabs } from "./kit";

const WHAT: Record<string, string> = {
  turn: "The whole run, from the message arriving to the reply being finished.",
  snapshot_competitors: "Starts the run and compares pages. This was a demo, so it read the recorded page and fetched nothing.",
  bash: "The model looked at the workspace files for itself. eve gives it a shell in the session's own sandbox.",
  run_chains: "The runway engine, once for each change and prediction.",
  build_brief: "Puts the brief together from the engine's figures and streams the draft to the page.",
  publish_brief: "Publishes the brief. No store was connected here, so it returned no link.",
  "model step": "One call to the model. The log does not record it directly: this is the time between the last result and the model's next request.",
};
const ms = (v: number) => (v >= 1000 ? `${(v / 1000).toFixed(1)} s` : `${Math.round(v)} ms`);

function pretty(value: unknown): string {
  if (typeof value === "string") return value;
  const short = JSON.stringify(value, (_, v) => (typeof v === "string" && v.length > 220 ? `${v.slice(0, 220)}…` : v), 2) ?? "nothing";
  return short.length > 2600 ? `${short.slice(0, 2600)}\n…` : short;
}

export function TraceFigure({ spans }: { spans: Span[] }) {
  const stage = useStage();
  const [picked, setPicked] = useState(spans.findIndex((s) => s.name === "run_chains"));
  const [scale, setScale] = useState(0);
  const [side, setSide] = useState(0);
  const span = spans[picked]!;
  const total = spans[0]!.end;
  const tools = covered(spans.filter((s) => s.kind === "tool"));
  // "By step" gives every stretch between two boundaries the same width, so short calls can be read.
  const marks = [...new Set(spans.flatMap((s) => [s.start, s.end]))].sort((a, b) => a - b);
  const x = (t: number) => {
    if (scale === 0) return (t / total) * 100;
    const i = Math.max(0, marks.findLastIndex((m) => m <= t));
    const next = marks[i + 1];
    return ((i + (next === undefined ? 0 : (t - marks[i]!) / (next - marks[i]!))) / (marks.length - 1)) * 100;
  };
  const ticks = scale === 0 ? [0, 5, 10, 15, 20, 25] : [];
  return (
    <Figure
      stage={stage}
      id="eng-trace"
      number="05"
      title={`${(total / 1000).toFixed(1)} seconds, ${(tools / 1000).toFixed(1)} of them in tools`}
      lead="A recorded run, drawn from its own event log. Almost all of the time is spent in the model. Two shell calls it asked for in the same step ran in parallel. The rest ran in order, because each needed the one before."
      note="One local run on 2026-12-13, with a fictional competitor and local processes in place of Vercel Sandboxes. It is a trace, not a benchmark. Publishing still asked for approval then; that step has since been removed."
      tools={<Tabs label="Time scale" names={["Real time", "By step"]} value={scale} onPick={setScale} />}
    >
      <div className="en-trace">
        <div className="en-axis" aria-hidden>{ticks.map((t) => <span key={t} style={{ left: `${x(t * 1000)}%` }}>{t} s</span>)}</div>
        <ul>
          {spans.map((s, i) => (
            <li key={s.id}>
              <button type="button" className="en-span" data-kind={s.kind} aria-pressed={i === picked} onClick={() => setPicked(i)} style={{ "--i": i } as React.CSSProperties}>
                <span className="en-name" style={{ paddingLeft: s.depth * 16 }}>{s.name}{s.parallel && <i>parallel</i>}</span>
                <span className="en-track">
                  {ticks.map((t) => <i key={t} style={{ left: `${x(t * 1000)}%` }} />)}
                  <b style={{ left: `${x(s.start)}%`, width: `max(3px, ${x(s.end) - x(s.start)}%)` }} />
                  {s.emitted.map((e, k) => <em key={k} style={{ left: `${x(e.at)}%` }} />)}
                </span>
                <span className="en-ms">{ms(s.end - s.start)}</span>
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="en-inspect" aria-live="polite">
        <div>
          <h3>{span.name}</h3>
          <p>{WHAT[span.kind === "turn" ? "turn" : span.name]}</p>
          <dl className="en-facts">
            <div><dt>Started</dt><dd>{ms(span.start)}</dd></div>
            <div><dt>Took</dt><dd>{ms(span.end - span.start)}</dd></div>
            <div><dt>Log lines</dt><dd>{span.lines.toLocaleString("en-US")}</dd></div>
            {span.emitted.length > 0 && <div><dt>Sent to page</dt><dd>{[...new Set(span.emitted.map((e) => e.kind))].join(", ")}</dd></div>}
          </dl>
        </div>
        <div className="en-code">
          <Tabs label="Show" names={["Input", "Output"]} value={side} onPick={setSide} />
          <pre tabIndex={0} aria-label={side ? "Output" : "Input"}>{pretty(side ? span.output : span.input)}</pre>
        </div>
      </div>
    </Figure>
  );
}
