"use client";

import { useRef, useState } from "react";
import { Figure, n, PlayButton, pressable } from "../figures/frame";
import { useFrames, useStage } from "../figures/motion";
import { Tabs } from "./kit";

// Three Mondays. The dates are examples; the paths, and which week reads or writes each, follow the tools.
const WEEKS = ["2026-11-30", "2026-12-07", "2026-12-14"];
type Lane = { path: string; keep: "stack" | "replace"; read: number[]; write: number[]; text: string; holds?: string[] };
const LANES: Lane[] = [
  { path: "competitors.added.json", keep: "replace", write: [0], read: [1, 2], text: "The first run picks the competitors and saves them here. Every later run starts by reading this list." },
  { path: "snapshots/{id}/pricing/{date}.txt", keep: "stack", write: [0, 1, 2], read: [], text: "One dated copy per page per day. Nothing overwrites an earlier day, so the history of a page stays readable." },
  { path: "snapshots/{id}/pricing.latest.json", keep: "replace", write: [0, 1, 2], read: [1, 2], text: "The copy to compare against, with its date and hash. It is read first, then replaced with today's.", holds: WEEKS },
  { path: "snapshots/{id}/pricing.previous.json", keep: "replace", write: [1, 2], read: [], text: "The copy that “latest” just replaced. If a page is fetched twice in one day, this is what the second scan compares against.", holds: ["", WEEKS[0]!, WEEKS[1]!] },
  { path: "predictions.json", keep: "replace", write: [1, 2], read: [1, 2], text: "Earlier predictions go back to the model, which marks each one came true, missed or open. The file is then saved with this week's added." },
  { path: "signals/{date}.json", keep: "stack", write: [1, 2], read: [], text: "The material changes of each weekly scan, as typed records. A first run is not part of the weekly record." },
  { path: "briefs/{runId}.json", keep: "stack", write: [0, 1, 2], read: [], text: "The finished brief, with every input its figures came from. An HTML copy is saved beside it. Publishing twice writes the same path." },
  { path: "briefs/index.json", keep: "replace", write: [0, 1, 2], read: [1, 2], text: "One line per brief. The next run reads last week's runway from it, and the History page lists it." },
];
const SECONDS = 4.2;

export function MemoryFigure() {
  const stage = useStage();
  const c = stage.compact;
  const [week, setWeek] = useState(2);
  const [lane, setLane] = useState(2);
  const [playing, setPlaying] = useState(true);
  const [t, setT] = useState(1);
  const clock = useRef(1);
  const begun = useRef(false);
  const run = stage.active && playing && !stage.reduced;
  useFrames(run, (seconds) => {
    if (!begun.current) {
      begun.current = true;
      clock.current = 0;
      setWeek(0);
    }
    clock.current += seconds / SECONDS;
    if (clock.current > 1.35) {
      clock.current = 0;
      setWeek((w) => (w + 1) % 3);
    }
    setT(Math.min(1, n(clock.current)));
  });
  const pick = (w: number) => ((clock.current = 1), setT(1), setPlaying(false), setWeek(w));

  const top = c ? 66 : 84;
  const gap = c ? 84 : 66;
  const colX = (w: number) => (c ? 92 + w * 156 : 520 + w * 224);
  const laneY = (i: number) => top + i * gap + (c ? 44 : 30);
  const right = c ? 480 : 1180;
  const bottom = laneY(LANES.length - 1) + 34;
  // Each run works down the page: it meets a lane when the head reaches it.
  const reached = (w: number, i: number) => w < week || (w === week && t >= (i + 0.6) / (LANES.length + 0.6));
  const headY = top - 10 + (bottom - top) * t;

  const sheet = (x: number, y: number, key: string | number, look: { faint?: boolean; hot?: boolean } = {}) => (
    <g key={key} transform={`translate(${x} ${y}) scale(${c ? 1 : 1.2})`} opacity={look.faint ? 0.3 : 1}>
      <path d="M-25 0L-9 -12H27L11 0z" fill={look.hot ? "var(--rr-blue-wash)" : "var(--rr-paper)"} stroke={look.hot ? "var(--rr-blue)" : "var(--rr-ink)"} strokeDasharray={look.faint ? "3 3" : undefined} strokeLinejoin="round" />
      {!look.faint && <path d="M-8 -8.5H14M-12 -4.5H6" stroke={look.hot ? "var(--rr-blue)" : "var(--rr-ink)"} strokeOpacity=".5" />}
    </g>
  );

  return (
    <Figure
      stage={stage}
      id="eng-memory"
      number="04"
      title="What one Monday leaves for the next"
      lead="The agent has no memory of its own between runs. It has files. Some paths carry a date, so copies pile up. Others are replaced, so the next run always finds the newest one in the same place."
      note="Paths, reads and writes are from the code, for one competitor's pricing page with changes in both later weeks. The dates are examples. The current demo archives all but the snapshots on each production deployment."
      tools={!stage.reduced && <PlayButton playing={playing} onToggle={() => setPlaying(!playing)} what="three weeks of runs" />}
    >
      <svg viewBox={`0 0 ${c ? 490 : 1200} ${bottom + 12}`} className="rr-svg" role="group" aria-label="Three weekly runs crossing eight stored paths. Hollow marks are reads, filled marks are writes.">
        {!c && <text x="0" y="34" className="rr-m" fontSize="15" fill="var(--rr-ink)">radar/</text>}
        {LANES.map((l, i) => {
          const y = laneY(i);
          const on = i === lane;
          const inked = [...l.write].filter((w) => reached(w, i));
          return (
            <g key={l.path} className="rr-press" onPointerEnter={(e) => e.pointerType === "mouse" && setLane(i)} onClick={() => setLane(i)}>
              <rect x="0" y={y - (c ? 54 : 38)} width={right} height={gap} fill={on ? "var(--rr-shade)" : "transparent"} className="rr-press" onFocus={() => setLane(i)} {...pressable(`${l.path}. ${l.text}`, on, () => setLane(i))} />
              <path d={`M0 ${y + (c ? 30 : 28)}H${right}`} stroke="var(--rr-hair)" />
              {!c && <text x="12" y={y - 6} className="rr-m" fontSize="13.5" fill="var(--rr-ink)">{l.path}</text>}
              {!c && <text x="12" y={y + 13} fontSize="12.5" className="rr-mute">{l.keep === "stack" ? "adds a file" : "replaces the file"}</text>}
              {WEEKS.map((date, w) => {
                const x = colX(w) + (c ? 48 : 70);
                if (l.keep === "stack") {
                  const pile = inked.filter((k) => k <= w);
                  return w <= week && pile.length && reached(w, i) ? pile.map((k, d) => sheet(x, y + 8 - d * 7, k, { hot: k === w && w === week })) : null;
                }
                if (!inked.includes(w)) return null;
                // dashed: written that week, and replaced since
                const later = inked.some((k) => k > w);
                return (
                  <g key={date}>
                    {sheet(x, y + 4, date, { faint: later, hot: w === week })}
                    {l.holds && !c && <text x={x + 38} y={y + 2} className="rr-m rr-mute" fontSize="11" opacity={later ? 0.6 : 1}>{l.holds[w]!.slice(5)}</text>}
                  </g>
                );
              })}
            </g>
          );
        })}
        {WEEKS.map((date, w) => {
          const x = colX(w);
          const past = w <= week;
          return (
            <g key={date} pointerEvents="none">
              <text x={x} y={c ? 20 : 34} textAnchor="middle" fontSize={c ? 15 : 15} fontWeight="600" fill="var(--rr-ink)" opacity={past ? 1 : 0.45}>{w === 0 ? "First run" : `Week ${w + 1}`}</text>
              <text x={x} y={c ? 38 : 53} textAnchor="middle" className="rr-m rr-mute" fontSize={c ? 12.5 : 12}>{date}</text>
              <path d={`M${x} ${top - 14}V${bottom}`} stroke="var(--rr-ink)" strokeOpacity=".2" strokeDasharray="2 4" />
              {past && <path d={`M${x} ${top - 14}V${w < week ? bottom : headY}`} stroke="var(--rr-ink)" strokeWidth="2" />}
              {LANES.map((l, i) => {
                const y = laneY(i);
                const on = reached(w, i);
                const tip = x + (c ? 18 : 34);
                const reads = l.read.includes(w);
                const writes = l.write.includes(w);
                return (
                  <g key={l.path} opacity={on ? 1 : 0.18} className="en-ease">
                    {writes && <path d={`M${x} ${y + 5}H${tip}m-6 -4l6 4l-6 4`} fill="none" stroke="var(--rr-blue)" strokeWidth="1.8" />}
                    {/* a read takes what the week before left */}
                    {reads && <path d={`M${x - (c ? 46 : 64)} ${y - 8}H${x - 7}m-6 -4l6 4l-6 4`} fill="none" stroke="var(--rr-ink)" strokeWidth="1.4" />}
                    {reads && <circle cx={x} cy={y - 8} r="4.5" fill="var(--rr-paper)" stroke="var(--rr-ink)" strokeWidth="1.6" />}
                    {writes && <circle cx={x} cy={y + 5} r="4.5" fill="var(--rr-blue)" />}
                  </g>
                );
              })}
              {w === week && t < 1 && <circle cx={x} cy={headY} r="6" fill="var(--rr-red)" stroke="var(--rr-paper)" strokeWidth="2" />}
            </g>
          );
        })}
        {/* on a phone the runs cross the names, so the names go on top with a clear edge */}
        {c && LANES.map((l, i) => (
          <text key={l.path} x="12" y={laneY(i) - 34} className="rr-m" fontSize="14.5" fill="var(--rr-ink)" stroke={i === lane ? "var(--rr-shade)" : "var(--rr-paper)"} strokeWidth="7" strokeLinejoin="round" paintOrder="stroke" pointerEvents="none" aria-hidden>{l.path}</text>
        ))}
      </svg>
      <div className="en-bar en-under">
        <Tabs label="Run" names={["First run", "Week 2", "Week 3"]} value={week} onPick={pick} />
        <div className="rr-legend">
          <span><svg width="14" height="14" aria-hidden><circle cx="7" cy="7" r="5" fill="var(--rr-paper)" stroke="var(--rr-ink)" strokeWidth="1.6" /></svg>Read</span>
          <span><svg width="14" height="14" aria-hidden><circle cx="7" cy="7" r="5.5" fill="var(--rr-blue)" /></svg>Written</span>
          <span><svg width="26" height="14" aria-hidden><path d="M1 12L8 2H25L18 12z" fill="none" stroke="var(--rr-ink)" strokeOpacity=".5" strokeDasharray="3 3" /></svg>Replaced since</span>
        </div>
      </div>
      <p className="en-says"><code>{LANES[lane]!.path}</code> {LANES[lane]!.text}</p>
    </Figure>
  );
}
