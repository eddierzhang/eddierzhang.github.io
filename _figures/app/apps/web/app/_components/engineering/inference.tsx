"use client";

import { useRef, useState, type ReactNode } from "react";
import { Figure, PlayButton } from "../figures/frame";
import { useFrames, useStage } from "../figures/motion";
import { Hatches } from "./kit";

/** sha256 of the two recorded pages, first 16 digits, as the snapshot tool keeps them. A test recomputes both. */
const HASH = { previous: "cc8ad3e4ba3f6280", current: "6c6008e9a12f4646" };
const SECONDS = 2.6;
const Hot = ({ children }: { children: ReactNode }) => <mark className="en-hot">{children}</mark>;

const STAGES: { name: string; by: "code" | "model" | "engine"; where: string; text: string; body: ReactNode }[] = [
  {
    name: "Page", by: "code", where: "fetch sandbox",
    text: "The page arrives as HTML. Menus, headers, footers and scripts are skipped before anyone reads it.",
    body: <pre><s>{"<nav>Product Pricing</nav>"}</s>{"\n<h3>Pro</h3>\n<p><b>"}<Hot>$14</Hot>{"</b> per seat</p>\n"}<s>{"<script>track()</script>\n<footer>© 2026</footer>"}</s></pre>,
  },
  {
    name: "Text", by: "code", where: "fetch_pages.py",
    text: "What is left is plain text, one line per block, cut at 20,000 characters.",
    body: <pre className="en-wrap">{"Free: $0 per seat per month.\nPro: "}<Hot>$14</Hot>{" per seat per month, billed annually.\nBusiness: $35 per seat per month."}</pre>,
  },
  {
    name: "Compare", by: "code", where: "snapshot_competitors",
    text: "Two hashes decide whether the model sees the page at all. If they match, only “unchanged” is sent on.",
    body: <pre>{"last week  "}{HASH.previous}{"\nthis week  "}<Hot>{HASH.current}</Hot>{"\n\nchanged: true"}</pre>,
  },
  {
    name: "Prompt", by: "code", where: "eve session",
    text: "The model gets both copies in full, up to 6,000 characters each, and not a computed diff. It also has the analyst's instructions and the typed tools.",
    body: (
      <ul className="en-sheets">
        <li>instructions.md</li>
        <li>tool schemas</li>
        <li>previousText <i>$20</i></li>
        <li>currentText <Hot>$14</Hot></li>
      </ul>
    ),
  },
  {
    name: "Model", by: "model", where: "AI Gateway",
    text: "The one step that could come out differently twice. It reads, judges what is material, and picks a trigger and its inputs.",
    body: <ModelDrawing />,
  },
  {
    name: "Tool call", by: "model", where: "run_chains",
    text: "The answer is not prose. It is the argument of a tool call, shown here as the model wrote it in the recorded run.",
    body: <pre>{'{ "type": "price",\n  "trigger": "price_cut",\n  "params": { "cut": '}<Hot>0.3</Hot>{' },\n  "competitorId":\n    "scribely" }'}</pre>,
  },
  {
    name: "Checks", by: "engine", where: "zod, then the tool",
    text: "Types are checked before the tool runs. Then ids must be unique, the trigger must exist and its inputs must be there. The model's own estimates are clamped to set limits.",
    body: (
      <ul className="en-checks">
        <li>type is one of four</li>
        <li>cut is a number <Hot>0.3</Hot></li>
        <li>ids are unique</li>
        <li>trigger has a rule</li>
      </ul>
    ),
  },
  {
    name: "Runway", by: "engine", where: "runway.py",
    text: "Only now is anything calculated. The model wrote one number, 0.3. The engine turned it into this one.",
    body: <p className="en-big"><span>13.5</span> → <Hot>12.3</Hot><small>months of runway</small></p>,
  },
];

export function InferenceFigure() {
  const stage = useStage();
  const [at, setAt] = useState(STAGES.length - 1);
  const [playing, setPlaying] = useState(true);
  const clock = useRef(0);
  const begun = useRef(false);
  const run = stage.active && playing && !stage.reduced;
  useFrames(run, (seconds) => {
    if (!begun.current) {
      begun.current = true;
      setAt(0);
    }
    clock.current += seconds / SECONDS;
    if (clock.current < (at === STAGES.length - 1 ? 1.8 : 1)) return;
    clock.current = 0;
    setAt((i) => (i + 1) % STAGES.length);
  });
  const pick = (i: number) => ((clock.current = 0), setPlaying(false), setAt(i));
  const now = STAGES[at]!;
  return (
    <Figure
      stage={stage}
      id="eng-inference"
      number="03"
      title="One price, eight forms"
      lead="Follow a single fact from a web page to a runway figure. The model handles it once, in the middle. Everything before that is preparation, and everything after it is checked or calculated."
      note="The text, tool call and result are from a recorded run on a fictional competitor. The HTML is drawn to match, and the hashes are of the two recorded pages."
      tools={!stage.reduced && <PlayButton playing={playing} onToggle={() => setPlaying(!playing)} what="the walk from page to runway" />}
    >
      <svg width="0" height="0" className="en-defs" aria-hidden><Hatches id="en3" /></svg>
      <ol className="en-pipe">
        {STAGES.map((s, i) => (
          <li key={s.name} data-by={s.by} data-on={i === at ? "" : undefined} data-past={i < at ? "" : undefined}>
            <button type="button" aria-pressed={i === at} onClick={() => pick(i)}><b>{s.name}</b><span>{s.where}</span></button>
            <div className="en-body">{s.body}</div>
          </li>
        ))}
      </ol>
      <p className="en-says" aria-live={run ? "off" : "polite"}><b>{now.name}.</b> {now.text}</p>
    </Figure>
  );
}

/** Many readings go in; one is written down. */
function ModelDrawing() {
  const left = [10, 30, 50, 70, 90];
  const mid = [20, 40, 60, 80];
  return (
    <svg viewBox="0 0 220 128" className="en-model" role="img" aria-label="Model openai/gpt-6-luna-fast, reasoning high">
      {left.flatMap((a) => mid.map((b) => <path key={`${a}-${b}`} d={`M8 ${a}L92 ${b}`} stroke="var(--rr-amber)" strokeOpacity=".28" />))}
      {mid.map((b) => <path key={b} d={`M92 ${b}L176 50`} stroke="var(--rr-amber)" strokeOpacity={b === 60 ? 1 : 0.28} strokeWidth={b === 60 ? 2 : 1} />)}
      {left.map((a) => <circle key={a} cx="8" cy={a} r="3" fill="var(--rr-paper)" stroke="var(--rr-amber)" />)}
      {mid.map((b) => <circle key={b} cx="92" cy={b} r="4" fill={b === 60 ? "var(--rr-amber)" : "var(--rr-paper)"} stroke="var(--rr-amber)" />)}
      <circle cx="176" cy="50" r="7" fill="var(--rr-amber)" />
      <text x="0" y="109" fontSize="11" className="rr-m" fill="var(--rr-ink)">openai/gpt-6-luna-fast</text>
      <text x="0" y="124" fontSize="11" className="rr-m rr-mute">reasoning: high</text>
    </svg>
  );
}
