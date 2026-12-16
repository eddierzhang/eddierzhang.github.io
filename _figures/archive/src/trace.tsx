import { useEffect, useRef, useState } from "react";
import { Figure, Patterns, pressable, useInView, useReduced, useWidth } from "./kit";
import traces from "./traces.json";

type Span = { name: string; kind: string; start: number; end: number; tokensIn?: number; tokensOut?: number };
type RunId = "demo" | "live";
type Note = { role: string; input: string; output: string };

// What each call was for. Inputs and outputs are abridged from the recorded span.
const NOTES: Record<string, Note> = {
  "runway-radar": { role: "One turn of a durable eve session. Every span below belongs to it.", input: "", output: "" },
  "agent.step": { role: "One pass of the loop: the model answers, then eve runs whatever tools it asked for. The next step waits until all of them have finished.", input: "", output: "" },
  chat: { role: "A model call through AI Gateway. The whole conversation so far goes in; a tool request or the final reply comes out.", input: "openai/gpt-6-luna-fast, reasoning: high", output: "" },
  bash: { role: "The agent reads its own workspace files before judging anything.", input: "cat profile.json && cat chains.json", output: '{ "mrr": 120000, "netBurn": 310000, "cash": 4200000, … }' },
  web_search: { role: "The model checks a fact on the public web in the middle of its answer. Any wait for results counts toward the model call around it.", input: '{ "max_results": 8, "mode": "basic", … }', output: '{ "results": [ { "url", "title", "excerpts" }, … ] }' },
  add_competitors: { role: "The agent proposes companies to watch. The tool checks each one and can reject it.", input: '{ "candidates": [ 2 companies, each with a pricing page ] }', output: '{ "added": 2, "rejected": [] }' },
  build_brief: { role: "Assembles the brief and renders it to a page in its own job.", input: '{ "runId": "20261213-223630", "question": "How should we prioritize…" }', output: '{ "headlineRunway": 12.3, "changes": 2 }' },
  publish_brief: { role: "Saves the brief. There was no Blob store in this development run, so it returned no link.", input: '{ "runId": "20261213-223630" }', output: '{ "url": null }' },
};
const PER_RUN: Record<RunId, Record<string, Note>> = {
  demo: {
    snapshot_competitors: { role: "Starts the run. With demo: true it loads a recorded page of a fictional competitor instead of fetching one.", input: '{ "demo": true }', output: '{ "id": "scribely", "pages": [ { "kind": "pricing", "changed": true } ] }' },
    run_chains: { role: "Hands the model's two findings to the engine. Every runway figure comes from here.", input: '{ "signals": [ { "trigger": "price_cut", "params": { "cut": 0.3 } }, { "trigger": "feature_launch" } ] }', output: '{ "baselineRunway": 13.5, "results": [ "13.5 → 12.3 months", "13.5 → 12.9 months" ] }' },
  },
  live: {
    snapshot_competitors: { role: "Fetches three competitors side by side, one job each, and compares every page with its saved copy. Four of the pages could not be read; the tool reports them and the run carries on.", input: '{ "demo": false }', output: '{ "competitors": 3, "notChecked": 4, "storage": "workspace" }' },
    run_chains: { role: "Nothing material had changed, so the engine runs with no signals and returns the baseline.", input: '{ "signals": [], "predictions": [] }', output: '{ "baselineRunway": 13.5, "results": [] }' },
  },
};
const isTool = (s: Span) => s.kind === "execute_tool";
const seconds = (v: number) => (v < 0.1 ? `${Math.round(v * 1000)} ms` : v < 10 ? `${v.toFixed(2)} s` : `${v.toFixed(1)} s`);

/** Time covered by at least one of the spans. */
function covered(spans: Span[]) {
  let total = 0;
  let edge = -1;
  for (const s of [...spans].sort((a, b) => a.start - b.start)) {
    total += Math.max(0, s.end - Math.max(edge, s.start));
    edge = Math.max(edge, s.end);
  }
  return total;
}
/** Within a step: parent first, then by start time. */
const RUNS = Object.fromEntries((["demo", "live"] as const).map((id) => {
  const spans = (traces[id] as Span[]).map((s) => ({ ...s }));
  spans.sort((a, b) => a.start - b.start || b.end - a.end);
  // A step and its model call start within a few milliseconds and the log orders them either way.
  for (let i = 1; i < spans.length; i++) if (spans[i]!.kind === "agent.step" && spans[i - 1]!.kind === "chat" && spans[i]!.start - spans[i - 1]!.start < 0.01) [spans[i - 1], spans[i]] = [spans[i]!, spans[i - 1]!];
  const total = spans[0]!.end;
  return [id, { spans, total, model: covered(spans.filter((s) => s.kind === "chat")), tools: covered(spans.filter(isTool)) }];
})) as Record<RunId, { spans: Span[]; total: number; model: number; tools: number }>;

const ROW = 23;
const TOP = 30;
const SWEEP = 5.5; // seconds to replay any run

export function TraceFigure() {
  const [wrap, width] = useWidth<HTMLDivElement>();
  const inView = useInView(wrap, 0.3);
  const reduced = useReduced();
  const [run, setRun] = useState<RunId>("demo");
  const [focus, setFocus] = useState<number | null>(null);
  const [clock, setClock] = useState(1);
  const played = useRef<Set<RunId>>(new Set());
  const [playing, setPlaying] = useState(false);
  const { spans, total, model, tools } = RUNS[run];

  useEffect(() => {
    if (inView && !reduced && !played.current.has(run)) { played.current.add(run); setClock(0); setPlaying(true); }
  }, [inView, reduced, run]);
  useEffect(() => {
    if (!playing) return;
    let frame = 0;
    let last: number | null = null;
    let at = clock >= 1 ? 0 : clock;
    const tick = (now: number) => {
      at = Math.min(1, at + (last === null ? 0 : (now - last) / 1000 / SWEEP));
      last = now;
      setClock(at);
      if (at >= 1) setPlaying(false);
      else frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [playing, run]);

  const narrow = width < 640;
  const names = narrow ? 138 : 212;
  const right = narrow ? 8 : 62;
  const x = (t: number) => names + (t / total) * (width - names - right);
  const now = clock * total;
  const height = TOP + spans.length * ROW + 14;
  const tick = total > 40 ? (narrow ? 20 : 10) : narrow ? 5 : 2;
  const rest = run === "demo" ? spans.findIndex((s) => s.name === "run_chains") : spans.findIndex((s) => s.name === "snapshot_competitors");
  const running = spans.reduce((best, s, i) => (s.start <= now && s.kind !== "agent.step" && i > 0 ? i : best), 1);
  const shown = focus ?? (playing ? running : rest);
  const span = spans[shown]!;
  const note = PER_RUN[run][span.name] ?? NOTES[span.name]!;
  const step = (i: number) => { let k = i; while (k > 0 && spans[k]!.kind !== "agent.step") k--; return k; };
  const depth = (s: Span) => (s.kind === "invoke_agent" ? 0 : s.kind === "agent.step" ? 1 : 2);
  const steps = spans.map((s, i) => ({ s, i })).filter(({ s }) => s.kind === "agent.step");

  return (
    <Figure number={2} label="Waterfall of two recorded runs" caption={<>Two real runs, drawn from their saved traces (December 13, 2026). Both were recorded in development, where each sandbox job ran as a local process, so in production the tool spans would also include starting a Vercel Sandbox.</>}>
      <div className="rf-bar">
        <div className="rf-seg" role="group" aria-label="Recorded run">
          {([["demo", "Price cut found"], ["live", "Quiet week, live pages"]] as const).map(([id, name]) => <button key={id} type="button" aria-pressed={run === id} onClick={() => { if (id === run) return; setRun(id); setFocus(null); setPlaying(false); setClock(1); }}>{name}</button>)}
        </div>
        <dl className="rf-stats">
          <div><dt>Total</dt><dd>{total.toFixed(1)} s</dd></div>
          <div><dt>In model calls</dt><dd className="rf-amber">{model.toFixed(1)} s</dd></div>
          <div><dt>In tools</dt><dd>{tools.toFixed(1)} s</dd></div>
        </dl>
        <button type="button" className="rf-button" onClick={() => { if (playing) setPlaying(false); else { if (clock >= 1) setClock(0); setFocus(null); setPlaying(true); } }}>{playing ? "Pause" : clock >= 1 ? "Replay" : "Resume"}</button>
      </div>
      <div ref={wrap}>
        <svg viewBox={`0 0 ${width} ${height}`} width={width} height={height} className="rf-trace" role="group" aria-label="Spans in time order" onMouseLeave={() => setFocus(null)}>
          <Patterns id="tr" />
          <clipPath id="tr-clip"><rect x="0" y="0" width={x(now) + (clock >= 1 ? right : 0)} height={height} /></clipPath>
          {Array.from({ length: Math.floor(total / tick) + 1 }, (_, i) => i * tick).map((t) => (
            <g key={t}><path d={`M${x(t)} ${TOP - 6}V${height - 8}`} stroke="var(--ink)" strokeOpacity=".14" strokeDasharray="1 3" /><text x={x(t)} y={TOP - 13} textAnchor="middle" className="rf-m" fontSize="10.5" fill="var(--muted)">{t}{t === 0 ? " s" : ""}</text></g>
          ))}
          {steps.map(({ s, i }, k) => {
            const end = steps[k + 1]?.i ?? spans.length;
            return k % 2 === 0 && <rect key={i} x="0" y={TOP + i * ROW} width={width} height={(end - i) * ROW} fill="var(--tint)" />;
          })}
          {spans.map((s, i) => {
            const y = TOP + i * ROW;
            const on = i === shown;
            const d = depth(s);
            const x0 = x(s.start);
            const w = Math.max(2.5, x(s.end) - x0);
            const reached = s.start <= now;
            const engine = s.name === "run_chains";
            const label = s.kind === "chat" ? "model call" : s.kind === "agent.step" ? `step ${steps.findIndex((e) => e.i === i) + 1}` : s.kind === "invoke_agent" ? "turn" : s.name;
            const fits = x(s.end) + 60 < width;
            return (
              <g key={i} className="rf-span" data-on={on || undefined} onMouseEnter={() => setFocus(i)} {...pressable(`${label}, ${seconds(s.end - s.start)}. ${(PER_RUN[run][s.name] ?? NOTES[s.name]!).role}`, on, () => setFocus(i))} onFocus={() => setFocus(i)}>
                <rect x="0" y={y} width={width} height={ROW} fill={on ? "var(--pick)" : "transparent"} />
                {d > 0 && <path d={`M${6 + (d - 1) * 13} ${y - (d === 2 ? 4 : 4)}V${y + ROW / 2}h7`} fill="none" stroke="var(--ink)" strokeOpacity=".35" />}
                <text x={d === 0 ? 4 : 4 + d * 13 + 2} y={y + 15.5} className={isTool(s) ? "rf-m" : undefined} fontSize={isTool(s) ? (narrow ? 10 : 11.5) : 12.5} fontWeight={d < 2 ? 600 : 400} fill={reached ? "var(--head)" : "var(--muted)"}>{label}</text>
                <g clipPath="url(#tr-clip)">
                  {d < 2 ? <path d={`M${x0} ${y + 15}V${y + 8}H${x0 + w}V${y + 15}`} fill="none" stroke="var(--ink)" strokeWidth={d === 0 ? 1.8 : 1.1} />
                    : s.kind === "chat" ? <rect x={x0} y={y + 5} width={w} height={13} fill="url(#tr-dots)" stroke="var(--amber)" />
                    : <rect x={x0} y={y + 5} width={w} height={13} fill={engine ? "url(#tr-lines)" : "var(--ink)"} stroke={engine ? "var(--teal)" : "var(--ink)"} />}
                </g>
                {reached && !narrow && d > 0 && <text x={fits ? Math.min(x(s.end), x(Math.max(now, s.start))) + 6 : x0 - 6} textAnchor={fits ? "start" : "end"} y={y + 15.5} className="rf-m" fontSize="10.5" fill="var(--muted)">{seconds(Math.min(now, s.end) - s.start)}</text>}
              </g>
            );
          })}
          {/* A tool starts when the model asks for it, and the next step waits for every tool. */}
          <g pointerEvents="none" clipPath="url(#tr-clip)">
            {steps.map(({ i }, k) => {
              const end = steps[k + 1]?.i ?? spans.length;
              const inside = spans.slice(i, end).map((s, j) => ({ s, i: i + j }));
              const calls = inside.filter(({ s }) => isTool(s) && s.name !== "web_search");
              const chat = inside.find(({ s }) => s.kind === "chat");
              const next = steps[k + 1];
              const lit = step(shown) === i && shown > 0;
              if (!chat || !calls.length) return null;
              const lastEnd = Math.max(...calls.map((c) => c.s.end));
              return (
                <g key={i} fill="none" stroke="var(--ink)" strokeOpacity={lit ? 0.9 : 0.28} strokeDasharray="2 2">
                  {calls.map((c) => <path key={c.i} d={`M${x(c.s.start)} ${TOP + chat.i * ROW + 18}V${TOP + c.i * ROW + 5}`} />)}
                  {next && <path d={`M${x(lastEnd)} ${TOP + calls[0]!.i * ROW + 5}V${TOP + next.i * ROW + 8}`} strokeDasharray="none" />}
                </g>
              );
            })}
          </g>
          {clock < 1 && <path d={`M${x(now)} ${TOP - 8}V${height - 8}`} stroke="var(--teal)" strokeWidth="1.5" />}
        </svg>
      </div>
      <div className="rf-inspect" aria-live={playing ? "off" : "polite"}>
        <div>
          <p className="rf-inspect-name"><b className={isTool(span) ? "rf-m" : undefined}>{span.kind === "chat" ? "Model call" : span.kind === "agent.step" ? "Step" : span.kind === "invoke_agent" ? "Turn" : span.name}</b> <span className="rf-m">{seconds(span.end - span.start)}</span></p>
          <p>{note.role}</p>
        </div>
        <pre>{note.input ? <><i>in </i>{note.input}{"\n"}</> : null}<i>{note.output || span.tokensIn ? "out " : "at "}</i>{span.tokensIn ? `${span.tokensIn.toLocaleString("en-US")} tokens read, ${span.tokensOut!.toLocaleString("en-US")} written` : note.output || `${span.start.toFixed(2)} s to ${span.end.toFixed(2)} s`}</pre>
      </div>
    </Figure>
  );
}
