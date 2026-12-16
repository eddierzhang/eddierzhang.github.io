"use client";

import { useRef, useState, type ReactNode } from "react";
import { Figure, n, pressable } from "../figures/frame";
import { useFrames, useStage, useTween } from "../figures/motion";
import { Box, FaceText, Hatches, isometric, shape, Snippet, stroke, Tabs, type P3 } from "./kit";

const W = 12;
const D = 6;
const GAP = 114;
const OPEN = 78;
const p = isometric(30, 400, 92);

const LAYERS = [
  {
    name: "Presentation", tech: "Next.js 16, React 19, TypeScript", snippet: "next",
    does: "Shows a run as it happens and the brief when it is done. A reload replays the session's events and rebuilds the same screen.",
    why: "The runway engine is also written in TypeScript, so a slider reruns the whole projection in the browser, with no request.",
  },
  {
    name: "Orchestration", tech: "eve agent runtime", snippet: "eve",
    does: "Holds one durable session per run, calls the model, and runs the six tools it asks for. A schedule starts the weekly run.",
    why: "Progress is saved at every step. After a crash or a redeploy, a run picks up from its last finished step.",
  },
  {
    name: "Intelligence", tech: "Vercel AI Gateway, LLM", snippet: "gateway",
    does: "Reads both copies of a changed page, decides what matters, and answers with a typed tool call.",
    why: "The model is one line of configuration. Nothing else in the system talks to it or depends on which one it is.",
  },
  {
    name: "Execution", tech: "Vercel Sandbox", snippet: "sandbox",
    does: "Gives each Python job a machine of its own: one per competitor, one for the engine, one for the brief. The session keeps a separate workspace.",
    why: "The code that reads the open web and the code that computes runway never run on the same machine. Only the fetch boxes stay online.",
  },
  {
    name: "Persistence", tech: "Vercel Blob, private", snippet: "blob",
    does: "Keeps page snapshots, signals, predictions and briefs under one prefix.",
    why: "A session ends and a sandbox is deleted. Next week's comparison needs something that outlives both.",
  },
] as const;

type Link = { from: number; to: number; x: number; y: number; text: string; both?: boolean };
const LINKS: Link[] = [
  { from: 0, to: 1, x: 1.4, y: 5.6, text: "starts a session" },
  { from: 1, to: 0, x: 2.6, y: 5.6, text: "streams events" },
  { from: 1, to: 2, x: 5.2, y: 5.6, text: "model calls", both: true },
  { from: 1, to: 3, x: 7.6, y: 5.6, text: "jobs out, text back", both: true },
  { from: 1, to: 4, x: 10, y: 5.6, text: "reads and writes", both: true },
  { from: 4, to: 0, x: 11.6, y: 2, text: "saved briefs" },
];

export function StackFigure() {
  const stage = useStage();
  const [open, setOpen] = useState(1);
  const folded = stage.mounted && !stage.seen && !stage.reduced;
  // Layers below the open one move down, so it can be seen whole. The top one has nothing over it.
  const target = LAYERS.map((_, i) => (folded ? i * 26 : i * GAP + (i >= Math.max(1, open) ? OPEN : 0)));
  const off = useTween(target, stage.reduced, 650);
  const dots = useRef<(SVGCircleElement | null)[]>([]);
  const clock = useRef(0);
  const ends = (link: Link, layer: number) => {
    const [x, y] = p([link.x, link.y, 0]);
    return [x, n(y + off[layer]!)] as const;
  };
  useFrames(stage.active && !stage.reduced, (seconds) => {
    clock.current += seconds;
    LINKS.forEach((link, i) => {
      const node = dots.current[i];
      if (!node) return;
      const t = (clock.current / 2.4 + i * 0.37) % (link.both ? 2 : 1);
      const u = t > 1 ? 2 - t : t;
      const [x, a] = ends(link, link.from);
      const [, b] = ends(link, link.to);
      node.setAttribute("cx", String(x));
      node.setAttribute("cy", (a + (b - a) * u).toFixed(1));
    });
  });

  const c = stage.compact;
  const layer = LAYERS[open]!;
  const touches = (link: Link) => link.from === open || link.to === open;

  return (
    <Figure
      stage={stage}
      id="eng-stack"
      number="01"
      title="Five layers, and the one in the middle"
      lead="The agent runtime is on one end of almost every line. The model reaches a sandbox or the store only by asking it to, and a job's sandbox never touches the store. The exception is the site, which reads saved briefs directly."
      note="Drawn from the code. The site and the agent deploy together; the site also keeps the TypeScript copy of the engine."
    >
      <div className="en-split">
        <svg viewBox={c ? "232 20 492 850" : "0 20 730 850"} className="rr-svg" role="group" aria-label="Five stacked layers: presentation, orchestration, intelligence, execution and persistence. Choose a layer to separate it.">
          <Hatches id="en1" />
          {[4, 3, 2, 1, 0].map((i) => {
            const on = i === open;
            const [lx, ly] = p([0, D, 0]);
            return (
              <g key={i}>
                <g
                  className="rr-press en-layer"
                  data-on={on ? "" : undefined}
                  transform={`translate(0 ${n(off[i]!)})`}
                  onPointerEnter={(e) => e.pointerType === "mouse" && setOpen(i)}
                  onClick={() => setOpen(i)}
                >
                  <Slab on={on} />
                  {/* the button is the plate alone, so words drawn on it are not read as part of its name */}
                  <path d={shape(p, [[0, 0, 0], [W, 0, 0], [W, D, 0], [0, D, 0]])} fill="transparent" className="rr-press" onFocus={() => setOpen(i)} {...pressable(`${LAYERS[i]!.name}: ${LAYERS[i]!.tech}`, on, () => setOpen(i))} />
                  {PARTS[i]}
                  {!c && (
                    <g>
                      <path d={`M${lx - 12} ${ly}H${lx - 34}`} stroke="var(--rr-ink)" strokeOpacity=".5" />
                      <text x={lx - 42} y={ly - 2} textAnchor="end" fontSize="16" fontWeight="600" fill="var(--rr-ink)">{LAYERS[i]!.name}</text>
                      {LAYERS[i]!.tech.split(", ").map((t, k) => <text key={t} x={lx - 42} y={ly + 16 + k * 15} textAnchor="end" fontSize="12" className="rr-mute">{t}</text>)}
                    </g>
                  )}
                </g>
                {/* what rises from this layer to the one above, drawn before that one covers it */}
                {i > 0 && LINKS.map((link) => {
                  const high = Math.min(link.from, link.to);
                  const low = Math.max(link.from, link.to);
                  if (i <= high || i > low) return null;
                  const [x, y1] = ends(link, i);
                  const [, y2] = ends(link, i - 1);
                  const lit = touches(link);
                  return (
                    <g key={link.text} stroke="var(--rr-ink)">
                      <path d={`M${x} ${y1}V${y2}`} strokeWidth={lit ? 1.8 : 1} strokeOpacity={lit ? 1 : 0.4} strokeDasharray={lit ? undefined : "3 3"} />
                      {i === low ? <circle cx={x} cy={y1} r="3" fill="var(--rr-ink)" stroke="none" /> : <ellipse cx={x} cy={y1} rx="6" ry="3.4" fill="var(--rr-paper)" strokeOpacity=".6" />}
                    </g>
                  );
                })}
              </g>
            );
          })}
          {LINKS.map((link, i) => {
            const [x, y] = ends(link, Math.min(link.from, link.to));
            return (
              <g key={link.text}>
                <circle cx={x} cy={y} r="3" fill="var(--rr-ink)" />
                <circle ref={(node) => void (dots.current[i] = node)} cx={x} cy={n((ends(link, link.from)[1] + ends(link, link.to)[1]) / 2)} r="4.5" fill={link.to === 2 ? "var(--rr-amber)" : "var(--rr-blue)"} stroke="var(--rr-paper)" strokeWidth="1.5" />
              </g>
            );
          })}
        </svg>
        <div className="en-panel">
          {c && <Tabs label="Layer" names={["1", "2", "3", "4", "5"]} value={open} onPick={setOpen} />}
          <h3>{layer.name}</h3>
          <p className="en-tech">{layer.tech}</p>
          <p>{layer.does}</p>
          <p>{layer.why}</p>
          <dl className="en-links">
            {LINKS.filter(touches).map((link) => (
              <div key={link.text}>
                <dt>{LAYERS[link.from]!.name} {link.both ? "↔" : "→"} {LAYERS[link.to]!.name}</dt>
                <dd>{link.text}</dd>
              </div>
            ))}
          </dl>
          <Snippet of={layer.snippet} />
        </div>
      </div>
    </Figure>
  );
}

function Slab({ on }: { on: boolean }) {
  const t = -0.2;
  const edge = { stroke: "var(--rr-ink)", strokeOpacity: on ? 1 : 0.5, strokeWidth: on ? 1.4 : 1 };
  return (
    <>
      <path d={shape(p, [[0, D, t], [W, D, t], [W, D, 0], [0, D, 0]])} fill="var(--rr-shade)" {...edge} />
      <path d={shape(p, [[W, 0, t], [W, D, t], [W, D, 0], [W, 0, 0]])} fill="var(--rr-shade)" {...edge} />
      <path d={shape(p, [[0, 0, 0], [W, 0, 0], [W, D, 0], [0, D, 0]])} fill="var(--rr-paper)" fillOpacity=".95" {...edge} />
      <path d={Array.from({ length: W - 1 }, (_, i) => stroke(p, [[i + 1, 0, 0], [i + 1, D, 0]])).join("") + Array.from({ length: D - 1 }, (_, i) => stroke(p, [[0, i + 1, 0], [W, i + 1, 0]])).join("")} stroke="var(--rr-ink)" strokeOpacity=".07" />
    </>
  );
}

const ink = (points: P3[], width = 1, opacity = 0.6, color = "var(--rr-ink)", dash?: string) => (
  <path d={stroke(p, points)} fill="none" stroke={color} strokeWidth={width} strokeOpacity={opacity} strokeDasharray={dash} strokeLinejoin="round" />
);
const ring = (cx: number, cy: number, z: number, r: number): P3[] => Array.from({ length: 41 }, (_, i) => [cx + r * Math.cos((i / 20) * Math.PI), cy + r * Math.sin((i / 20) * Math.PI), z] as const);

/** Upright page: u across, v up. */
const page = (u: number, v: number): P3 => [1 + u * 6.4, 3, v * 2.7];

const PARTS: ReactNode[] = [
  // the run page, and the engine that the sliders rerun beside it
  <g key="web">
    <Box p={p} at={[1, 2.7, 0]} size={[6.4, 0.3, 2.7]} side="var(--rr-paper)" />
    {ink([page(0, 0.89), page(1, 0.89)], 1, 0.4)}
    {[0.72, 0.58, 0.44, 0.3, 0.16].map((v, i) => (
      <g key={v}>
        <circle cx={p(page(0.07, v))[0]} cy={p(page(0.07, v))[1]} r="3" fill={i < 3 ? "var(--rr-ink)" : "var(--rr-paper)"} stroke="var(--rr-ink)" />
        {ink([page(0.12, v), page(i % 2 ? 0.3 : 0.36, v)], 2.4, i < 3 ? 0.55 : 0.2)}
      </g>
    ))}
    {ink([page(0.46, 0.14), page(0.94, 0.14)], 1, 0.6)}
    {ink([page(0.46, 0.76), page(0.92, 0.14)], 1.2, 0.5, "var(--rr-ink)", "4 3")}
    {ink([page(0.46, 0.76), page(0.64, 0.5), page(0.85, 0.14)], 2, 1, "var(--rr-blue)")}
    <Box p={p} at={[8.7, 2.6, 0]} size={[2, 2, 0.9]} line="var(--rr-blue)" top="var(--rr-blue-wash)" side="url(#en1-engine)" />
    <FaceText p={p} at={[8.82, 3.75, 0.9]} size={9} fill="var(--rr-blue)">engine.ts</FaceText>
    {/* React's mark, then TypeScript's */}
    <g transform={`translate(${p([4.9, 4.9, 0]).join(" ")}) scale(1 .6)`} fill="none" stroke="var(--rr-ink)" strokeWidth="1.3">
      {[0, 60, 120].map((a) => <ellipse key={a} rx="13" ry="5" transform={`rotate(${a})`} />)}
      <circle r="2.2" fill="var(--rr-ink)" />
    </g>
    <FaceText p={p} at={[6, 5.1, 0]} size={17} fontWeight={700} fill="var(--rr-ink)">TS</FaceText>
  </g>,
  // the session loop with its saved steps, and the six tools
  <g key="eve">
    <Box p={p} at={[0.8, 2.2, 0]} size={[4, 3, 0.8]} />
    <path d={stroke(p, ring(2.8, 3.7, 0.8, 1.15))} fill="var(--rr-shade)" stroke="var(--rr-ink)" strokeWidth="2" />
    {Array.from({ length: 6 }, (_, i) => {
      const a = (i / 3) * Math.PI;
      const [x, y] = p([2.8 + 1.15 * Math.cos(a), 3.7 + 1.15 * Math.sin(a), 0.8]);
      return <circle key={i} cx={x} cy={y} r="4" fill={i === 0 ? "var(--rr-blue)" : "var(--rr-paper)"} stroke="var(--rr-ink)" strokeWidth="1.3" />;
    })}
    <FaceText p={p} at={[2.35, 3.95, 0.8]} size={14} fontWeight={600} fill="var(--rr-ink)">eve</FaceText>
    {ink([[4.8, 3.7, 0], [6, 3.7, 0]], 1.2, 1)}
    {[0, 1, 2, 3, 4, 5].map((i) => <Box key={i} p={p} at={[6 + (i % 3) * 1.85, 2.3 + Math.floor(i / 3) * 1.5, 0]} size={[1.5, 1.15, 0.35]} top={i === 5 ? "var(--rr-shade)" : undefined} />)}
    {["snapshot", "add", "chains", "brief", "publish", "profile"].map((t, i) => <FaceText key={t} p={p} at={[6.12 + (i % 3) * 1.85, 3 + Math.floor(i / 3) * 1.5, 0.35]} size={8} fill="var(--rr-ink)">{t}</FaceText>)}
  </g>,
  // a gate, then the model
  <g key="model">
    {ink([[0.8, 4, 0], [3, 4, 0]], 1.6, 1)}
    <Box p={p} at={[3, 2.5, 0]} size={[1.1, 0.7, 1.2]} line="var(--rr-amber)" side="var(--rr-amber-wash)" />
    {ink([[3, 4, 0], [7.2, 4, 0]], 1.6, 1, "var(--rr-amber)")}
    <Box p={p} at={[3, 4.6, 0]} size={[1.1, 0.7, 1.2]} line="var(--rr-amber)" side="var(--rr-amber-wash)" />
    <Box p={p} at={[3, 2.5, 1.2]} size={[1.1, 2.8, 0.4]} line="var(--rr-amber)" side="var(--rr-amber-wash)" />
    <Box p={p} at={[7.2, 2.5, 0]} size={[3, 2.7, 1.2]} line="var(--rr-amber)" side="url(#en1-model)" dash="3 2.5" />
    <FaceText p={p} at={[8.05, 4, 1.2]} size={12.5} fontWeight={600} fill="var(--rr-amber)">model</FaceText>
  </g>,
  // three boxes online, one sealed
  <g key="boxes">
    {[0.7, 3.1, 5.5].map((x) => (
      <g key={x}>
        <Box p={p} at={[x + 0.35, 3, 0]} size={[1.1, 1.2, 0.55]} />
        <Box p={p} at={[x, 2.6, 0]} size={[1.8, 2, 1.25]} glass />
      </g>
    ))}
    <Box p={p} at={[9, 3, 0]} size={[1.5, 1.4, 0.75]} line="var(--rr-blue)" top="var(--rr-blue-wash)" side="url(#en1-engine)" />
    <Box p={p} at={[8.4, 2.4, 0]} size={[2.7, 2.6, 1.35]} line="var(--rr-blue)" glass width={1.8} />
  </g>,
  // files under one prefix
  <g key="blob">
    {([["snapshots", 0.7, 6], ["signals", 3.5, 4], ["forecasts", 6.3, 1], ["briefs", 9.1, 5]] as const).map(([name, x, count]) => (
      <g key={name}>
        {Array.from({ length: count }, (_, k) => <Box key={k} p={p} at={[x, 2.6, k * 0.2]} size={[2.2, 2.2, 0.11]} />)}
        <FaceText p={p} at={[x + 0.14, 4.45, count * 0.2 - 0.09]} size={9} fill="var(--rr-ink)">{name === "forecasts" ? "predictions" : name}</FaceText>
      </g>
    ))}
  </g>,
];
