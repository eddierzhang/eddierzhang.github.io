"use client";

import { useMemo, useRef, useState } from "react";
import { compare, type Recorded } from "@/lib/parity-model";
import type { Chain, Profile } from "@engine/schemas";
import { Figure, n } from "../figures/frame";
import { useFrames, useStage } from "../figures/motion";
import { Snippet } from "./kit";

const MONTHS = 36;
const ROW = 13;
const TOP = 40;
const SWEEP = 3.2; // seconds
const usd = (v: number) => `${v < 0 ? "−" : ""}$${Math.abs(v).toLocaleString("en-US")}`;
const short = (v: number) => `$${v / 1e6}m`;

export function ParityFigure({ profile, chains, recorded }: { profile: Profile; chains: Chain[]; recorded: Recorded[] }) {
  const stage = useStage();
  const c = stage.compact;
  const cases = useMemo(() => compare(profile, chains, recorded), [profile, chains, recorded]);
  const [picked, setPicked] = useState(0);
  const [month, setMonth] = useState(6);
  // How many months have been compared so far. Everything is compared at rest.
  const [upTo, setUpTo] = useState(MONTHS);
  const clock = useRef<number | null>(null);
  const [run, setRun] = useState(false);
  useFrames(run && stage.active && !stage.reduced, (s) => {
    clock.current = (clock.current ?? 0) + s / SWEEP;
    setUpTo(Math.min(MONTHS, Math.floor(clock.current * MONTHS)));
    if (clock.current >= 1) setRun(false);
  });
  const replay = () => ((clock.current = 0), setUpTo(0), setRun(true));

  const one = cases[picked]!;
  const values = cases.length * MONTHS;
  const equal = cases.reduce((s, x) => s + x.equalMonths, 0);
  const runways = cases.filter((x) => x.runway === x.ours.runway).length;
  const peak = Math.max(...cases.flatMap((x) => x.cash.map(Math.abs)));
  const reach = Math.ceil(peak / 2e6) * 2e6;

  // Both halves share the month column in the middle.
  const W = c ? 600 : 1180;
  const mid = c ? 300 : 342;
  const gap = c ? 26 : 22;
  const half = mid - gap - (c ? 8 : 6);
  const wide = (v: number) => n((Math.abs(v) / reach) * half);
  const y = (m: number) => TOP + m * ROW;
  const dotsX = 746;
  const pitch = (W - dotsX - 4) / cases.length;
  const bottom = y(MONTHS);
  const fs = c ? 15 : 11.5;
  const inputs = { ...one.item.params, ...one.item.overrides };

  const bars = (cash: readonly number[], dir: 1 | -1) =>
    cash.slice(0, upTo).map((v, m) => {
      const w = wide(v);
      const on = m === month;
      return <rect key={m} x={dir > 0 ? mid + gap : mid - gap - w} y={y(m) + 2} width={w} height={ROW - 4} fill={v >= 0 ? (on ? "var(--rr-ink)" : "var(--rr-blue)") : "var(--rr-paper)"} fillOpacity={v >= 0 && !on ? 0.75 : 1} stroke={v >= 0 ? "none" : on ? "var(--rr-ink)" : "var(--rr-red)"} strokeOpacity={on ? 1 : 0.55} strokeWidth=".9" />;
    });

  return (
    <Figure
      stage={stage}
      id="eng-parity"
      number="08"
      title="Two engines, one answer"
      lead="The agent runs the engine in Python. The page runs a TypeScript copy, so a slider answers without a server. Two copies can drift apart, so a test replays recorded Python results through the TypeScript one and allows no difference at all."
      note={`The Python side is recorded: it is the output of runway.py for ${cases.length} cases, saved as test fixtures. The TypeScript side was calculated by this page. All cases use the fictional sample company.`}
      tools={!stage.reduced && <button type="button" className="rr-button" onClick={replay}>Compare again</button>}
    >
      <div className="en-twins">
        <div><h3>Python</h3><p className="en-tech">Recorded from runway.py, which the agent runs in a sealed sandbox</p><Snippet of="month" /></div>
        <div className="en-fork">
          <label htmlFor="eng-p-case">Same input to both</label>
          <select id="eng-p-case" value={picked} onChange={(e) => setPicked(+e.target.value)}>
            {cases.map((x, i) => <option key={x.item.id} value={i}>{x.item.id}</option>)}
          </select>
          <pre>{`${one.item.trigger}\n${Object.entries(inputs).map(([k, v]) => `  ${k}: ${v}`).join("\n") || "  rule defaults"}`}</pre>
        </div>
        <div><h3>TypeScript</h3><p className="en-tech">Calculated just now, in your browser</p><Snippet of="monthTs" /></div>
      </div>

      <svg viewBox={`0 0 ${W} ${bottom + 34}`} className="rr-svg en-hour" role="img" aria-label={`Cash by month for ${one.item.id}: ${one.equalMonths} of ${MONTHS} months are equal. Across all cases, ${equal} of ${values} months are equal.`}>
        {/* shared scale */}
        {[0.25, 0.5, 0.75, 1].map((f) => [-1, 1].map((d) => (
          <path key={`${f}${d}`} d={`M${mid + d * (gap + half * f)} ${TOP - 4}V${bottom}`} stroke="var(--rr-hair)" strokeDasharray="2 4" />
        )))}
        <g className="rr-m rr-mute" fontSize={fs - 1} textAnchor="middle">
          {[0.5, 1].map((f) => [-1, 1].map((d) => <text key={`${f}${d}`} x={mid + d * (gap + half * f)} y={bottom + 16} textAnchor={f < 1 ? "middle" : d < 0 ? "start" : "end"}>{short(reach * f)}</text>))}
        </g>
        <g fontSize={fs + 1} fontWeight="600" fill="var(--rr-ink)">
          <text x={mid - gap} y="16" textAnchor="end">runway.py, recorded</text>
          <text x={mid + gap} y="16">engine.ts, live</text>
        </g>
        <rect x="0" y={y(month)} width={W} height={ROW} fill="var(--rr-ink)" fillOpacity=".07" />
        {bars(one.cash, -1)}
        {bars(one.ours.cash, 1)}
        <path d={`M${mid - gap} ${TOP - 4}V${bottom}M${mid + gap} ${TOP - 4}V${bottom}`} stroke="var(--rr-ink)" />
        {Array.from({ length: MONTHS }, (_, m) => (
          <text key={m} x={mid} y={y(m) + 10} textAnchor="middle" fontSize={fs - 1} className="rr-m" fill={m === month ? "var(--rr-ink)" : "var(--rr-mute)"} fontWeight={m === month ? 600 : 400} opacity={m === month || m % 3 === 0 ? 1 : 0}>{m}</text>
        ))}
        {/* where cash runs out, on both sides */}
        {upTo > one.runway && (
          <g stroke="var(--rr-red)">
            <path d={`M${c ? 20 : 8} ${y(one.runway)}H${mid - gap}M${mid + gap} ${y(one.ours.runway)}H${mid + gap + half}`} strokeWidth="1.4" />
            <g fill="var(--rr-red)" stroke="var(--rr-paper)" strokeWidth="5" paintOrder="stroke" className="rr-m" fontSize={fs + 1.5} fontWeight="600">
              <text x={c ? 20 : 8} y={y(one.runway) + 17}>{one.runway} months</text>
              <text x={mid + gap + half} y={y(one.ours.runway) + 17} textAnchor="end">{one.ours.runway} months</text>
            </g>
          </g>
        )}

        {!c && (
          <g>
            <text x={dotsX} y="16" fontSize="12.5" fontWeight="600" fill="var(--rr-ink)">{cases.length} cases</text>
            <text x={W} y="16" fontSize="12" textAnchor="end" className="rr-mute">a dot is one month with no difference</text>
            <rect x={n(dotsX + picked * pitch)} y={TOP - 6} width={n(pitch)} height={bottom - TOP + 10} fill="var(--rr-blue-wash)" />
            <Dots cases={cases} upTo={upTo} x0={dotsX} pitch={pitch} />
            {cases.map((x, i) => <rect key={i} className="rr-press" x={n(dotsX + i * pitch)} y={TOP - 6} width={n(pitch)} height={bottom - TOP + 10} fill="transparent" onClick={() => setPicked(i)}><title>{x.item.id}</title></rect>)}
            {groups(cases).map((g) => (
              <g key={g.trigger}>
                <path d={`M${n(dotsX + g.from * pitch) + 2} ${bottom + 7}H${n(dotsX + g.to * pitch) - 2}`} stroke="var(--rr-ink)" strokeOpacity=".5" />
                <text x={n(dotsX + ((g.from + g.to) / 2) * pitch)} y={bottom + 21} textAnchor="middle" fontSize="10.5" className="rr-mute">{GROUP[g.trigger] ?? g.trigger}</text>
              </g>
            ))}
          </g>
        )}
        {Array.from({ length: MONTHS }, (_, m) => <rect key={m} x="0" y={y(m)} width={c ? W : dotsX - 20} height={ROW} fill="transparent" onPointerEnter={() => setMonth(m)} />)}
      </svg>

      <div className="en-verdict">
        <Digits label={`Month ${month}, Python`} value={usd(one.cash[month]!)} />
        <Digits label="Difference" value={usd(one.cash[month]! - one.ours.cash[month]!)} strong />
        <Digits label={`Month ${month}, TypeScript`} value={usd(one.ours.cash[month]!)} />
        <Digits label="Equal months, all cases" value={`${equal.toLocaleString("en-US")} / ${values.toLocaleString("en-US")}`} />
        <Digits label="Equal runways" value={`${runways} / ${cases.length}`} />
      </div>
      <p className="en-dial en-month"><label htmlFor="eng-p-month">Month<output>{month}</output></label><input id="eng-p-month" type="range" min="0" max={MONTHS - 1} value={month} onChange={(e) => setMonth(+e.target.value)} /></p>
    </Figure>
  );
}

const GROUP: Record<string, string> = { price_cut: "price cut", feature_launch: "launch", funding: "funding", model_price_drop: "model price", frontier_lab: "frontier lab", other_event: "other" };
function groups(cases: readonly Recorded[]) {
  const out: { trigger: string; from: number; to: number }[] = [];
  cases.forEach((x, i) => {
    const last = out.at(-1);
    if (last?.trigger === x.item.trigger) last.to = i + 1;
    else out.push({ trigger: x.item.trigger, from: i, to: i + 1 });
  });
  return out;
}

/** One path for equal months and one for any that differ, so a mismatch could not be missed. */
function Dots({ cases, upTo, x0, pitch }: { cases: ReturnType<typeof compare>; upTo: number; x0: number; pitch: number }) {
  const [same, differ] = useMemo(() => {
    const draw = (want: boolean) =>
      cases.flatMap((x, i) => x.cash.slice(0, upTo).flatMap((v, m) => ((v === x.ours.cash[m]) === want ? [`M${n(x0 + (i + 0.5) * pitch)} ${n(TOP + (m + 0.5) * ROW)}h0`] : []))).join("");
    return [draw(true), draw(false)];
  }, [cases, upTo, x0, pitch]);
  return (
    <g strokeLinecap="round" fill="none">
      <path d={same} stroke="var(--rr-blue)" strokeWidth="4.4" />
      <path d={differ} stroke="var(--rr-red)" strokeWidth="9" />
    </g>
  );
}

const Digits = ({ label, value, strong }: { label: string; value: string; strong?: boolean }) => <p data-strong={strong ? "" : undefined}><span>{label}</span><b>{value}</b></p>;
