import { useEffect, useRef, useState } from "react";
import { effectsOf, projectFull } from "@engine/engine";
import type { Brief } from "@engine/schemas";
import { Dial } from "@/app/_components/engineering/surface";
import { n, path, type Pt } from "@/app/_components/figures/frame";
import { useTween } from "@/app/_components/figures/motion";
import { before, Dots, Panel, pct, points, useBox, useLater } from "./kit";

const CUT = 0.3;
const GROWTH_MONTHS = 10;
const MAX_BURN = 365_000;
const range = (k: number) => Array.from({ length: k }, (_, i) => i);

/** Everything the drawing shows for one set of assumptions, read from one engine run. */
function readChain(brief: Brief, match: number, sensitivity: number, cut = CUT) {
  const effects = effectsOf(brief.profile, brief.chains, [{ id: "c", trigger: "price_cut", params: { cut }, overrides: { matchShare: match, growthPerTenPctCut: sensitivity } }]);
  const { series, runway } = projectFull(brief.profile, effects);
  return { growth: series[0]!.growth, mrr: range(GROWTH_MONTHS + 1).map((m) => series[m]!.mrr), burn: range(7).map((m) => series[m]!.netBurn), runway };
}

/** Two compositions of the same five stages. Each stage hands its result to the next along one thread. */
const WIDE = {
  w: 920, h: 600,
  page: { x: 0, y: 40, w: 206, h: 196 }, yTop: 106, yBottom: 202, track: 318,
  growth: { x: 520, y: 62, w: 316, h: 140 },
  burn: { x: 520, y: 312, w: 340, row: 17 },
  number: { x: 0, y: 408, size: 92 }, time: { x: 0, y: 526, w: 912 },
  heads: [[0, 14], [284, 14], [520, 14], [520, 284], [0, 284]] as Pt[],
};
const TALL = {
  w: 350, h: 806,
  page: { x: 0, y: 34, w: 148, h: 164 }, yTop: 92, yBottom: 172, track: 224,
  growth: { x: 8, y: 262, w: 264, h: 118 },
  burn: { x: 24, y: 462, w: 280, row: 16 },
  number: { x: 0, y: 694, size: 68 }, time: { x: 0, y: 758, w: 346 },
  heads: [[0, 14], [196, 14], [22, 236], [0, 438], [0, 618]] as Pt[],
};
const HEADS = ["They cut the price", "We match part of it", "Growth slows", "Burn rises", "Runway shrinks"];

export function ChainFigure({ brief }: { brief: Brief }) {
  const box = useBox();
  const rule = brief.chains.find((c) => c.trigger === "price_cut")!;
  const sens = rule.assumptions.find((a) => a.name === "growthPerTenPctCut")!;
  const [match, setMatch] = useState(0.5);
  const [sensitivity, setSensitivity] = useState(sens.default);
  const [pulse, setPulse] = useState(0);
  const lastPulse = useRef(0);
  const waiting = before(box);
  const key = waiting ? "start" : `${match}:${sensitivity}`;
  useEffect(() => {
    if (waiting || !box.mounted) return;
    const now = performance.now();
    if (now - lastPulse.current > 700) (lastPulse.current = now), setPulse((p) => p + 1);
  }, [key, waiting, box.mounted]);

  const pace = box.reduced ? 0 : 1;
  const value = (k: string) => {
    if (k === "start") return readChain(brief, 0, 0.01, 0);
    const [a, b] = k.split(":").map(Number);
    return readChain(brief, a!, b!);
  };
  const base = readChain(brief, 0, 0.01, 0);
  const g = value(useLater(key, 280 * pace));
  const b = value(useLater(key, 620 * pace));
  const r = value(useLater(key, 960 * pace));
  const growth = useTween([g.growth, ...g.mrr], box.reduced, 420);
  const burn = useTween(b.burn, box.reduced, 420);
  const [runway] = useTween([r.runway], box.reduced, 520) as [number];

  const L = box.width < 700 ? TALL : WIDE;
  const tall = L === TALL;
  const ladder = (share: number) => L.yTop + share * (L.yBottom - L.yTop);
  const gx = (m: number) => L.growth.x + (m / GROWTH_MONTHS) * L.growth.w;
  const gy = (v: number) => L.growth.y + L.growth.h - ((v - 120_000) / 145_000) * L.growth.h;
  const curve = (values: readonly number[]): Pt[] => values.map((v, m) => [gx(m), gy(v)]);
  const now = curve(growth.slice(1));
  const was = curve(base.mrr);
  const end = now[GROWTH_MONTHS]!;
  const bw = (v: number) => (v / MAX_BURN) * L.burn.w;
  const by = (m: number) => L.burn.y + m * L.burn.row;
  const tx = (m: number) => L.time.x + (m / 15) * L.time.w;
  const extra = burn[6]! - base.burn[6]!;
  const tip: Pt = [L.burn.x + bw(burn[6]!), by(6) + 11];
  const handle: Pt = [L.track, ladder(match)];
  const threads = [
    tall
      ? `M${handle[0]} ${n(handle[1])}C${handle[0] + 110} ${n(handle[1])} ${handle[0] + 90} 211 ${handle[0] - 20} 211H40Q${L.growth.x} 211 ${L.growth.x} 243V${n(gy(120_000))}`
      : `M${handle[0]} ${n(handle[1])}C${handle[0] + 110} ${n(handle[1])} ${L.growth.x - 110} ${n(gy(120_000))} ${L.growth.x} ${n(gy(120_000))}`,
    `M${n(end[0])} ${n(end[1])}C${n(end[0])} ${n(end[1] + 76)} ${n(L.burn.x + bw(burn[0]!))} ${L.burn.y - 70} ${n(L.burn.x + bw(burn[0]!))} ${L.burn.y - 1}`,
    `M${n(tip[0])} ${n(tip[1])}C${n(tip[0])} ${n(tip[1] + 60)} ${n(tx(runway))} ${L.time.y - 70} ${n(tx(runway))} ${L.time.y - 4}`,
  ];

  const svg = useRef<SVGSVGElement>(null);
  const drag = (clientY: number) => {
    const rect = svg.current!.getBoundingClientRect();
    const v = (((clientY - rect.top) / rect.height) * L.h - L.yTop) / (L.yBottom - L.yTop);
    setMatch(Math.round(Math.min(1, Math.max(0, v)) * 20) / 20);
  };
  const p = L.page;
  const pro = { x: p.x + p.w * 0.35, w: p.w * 0.38 };
  const edited = match !== 0.5 || sensitivity !== sens.default;

  return (
    <Panel
      id="cause"
      title="From a price tag to a runway"
      lead="Drag the blue handle. Every stage after it recalculates."
      note="The price cut alone, on the fictional sample company. The two assumptions are the app's defaults, and both can be changed."
      tools={<button type="button" className="rr-button" disabled={!edited} onClick={() => (setMatch(0.5), setSensitivity(sens.default))}>Reset</button>}
    >
      <div ref={box.ref} data-compact={tall ? "" : undefined}>
        <svg ref={svg} viewBox={`0 0 ${L.w} ${L.h}`} className="rr-svg" role="group" aria-label={`A 30% price cut, ${pct(match)} matched: growth ${pct(g.growth)} a month, runway ${r.runway} months`}>
          <defs><Dots id="ch-dots" /><pattern id="ch-lost" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="var(--rr-paper)" /><path d="M0 0V5" stroke="var(--rr-red)" strokeWidth="2.4" /></pattern></defs>
          <rect x={tall ? 0 : 226} y="26" width={tall ? 350 : 694} height={L.h - 100} fill="url(#ch-dots)" />
          {HEADS.map((t, i) => (
            <text key={t} x={L.heads[i]![0]} y={L.heads[i]![1]} fontSize={tall ? 13 : 14} fontWeight="600" stroke="var(--rr-paper)" strokeWidth="5" paintOrder="stroke"><tspan className="rr-m rr-mute" fontWeight="400">{i + 1}  </tspan>{t}</text>
          ))}

          {/* 1: the competitor's page. Its two prices set the height of the ladder beside it. */}
          <rect x={p.x + 0.5} y={p.y} width={p.w} height={p.h} rx="6" fill="var(--rr-paper)" stroke="var(--rr-ink)" strokeWidth="1.2" />
          <path d={`M${p.x} ${p.y + 20}h${p.w}`} stroke="var(--rr-ink)" strokeOpacity=".25" />
          {[0, 1, 2].map((i) => <circle key={i} cx={p.x + 11 + i * 8} cy={p.y + 10} r="2.2" fill="var(--rr-ink)" fillOpacity=".3" />)}
          {[p.x + p.w * 0.07, p.x + p.w * 0.79].map((x, i) => (
            <g key={x} fill="var(--rr-ink)" fillOpacity=".13"><rect x={x} y={L.yTop - 26} width={p.w * 0.14} height="5" rx="2" /><rect x={x} y={L.yTop - 8} width={p.w * (i ? 0.16 : 0.12)} height="13" rx="2" />{[0, 1, 2, 3].map((k) => <rect key={k} x={x} y={L.yTop + 22 + k * 13} width={p.w * [0.2, 0.15, 0.18, 0.11][k]!} height="4" rx="2" />)}</g>
          ))}
          <rect x={pro.x} y={L.yTop - 38} width={pro.w} height={L.yBottom - L.yTop + 62} rx="4" fill="var(--rr-paper)" stroke="var(--rr-red)" strokeWidth="1.4" />
          <text x={pro.x + 9} y={L.yTop - 20} fontSize="11.5" className="rr-mute">Pro</text>
          <g className="rr-m" fontWeight="600">
            <text x={pro.x + 8} y={L.yTop + 7} fontSize={tall ? 18 : 23} className="rr-mute" textDecoration="line-through">$20</text>
            <text x={pro.x + 8} y={L.yBottom + 9} fontSize={tall ? 22 : 29} fill="var(--rr-red)">$14</text>
          </g>
          <path d={`M${pro.x + 15} ${L.yTop + 17}V${L.yBottom - 24}m-4 -5l4 5l4 -5`} fill="none" stroke="var(--rr-red)" strokeWidth="1.3" />
          <path d={`M${pro.x + pro.w} ${L.yTop}H${L.track}`} stroke="var(--rr-ink)" strokeOpacity=".5" strokeDasharray="2 4" />
          <path d={`M${pro.x + pro.w} ${L.yBottom}H${L.track}`} stroke="var(--rr-red)" strokeDasharray="2 4" />

          {/* threads, under the handles they join */}
          {threads.map((d, i) => (
            <g key={i} fill="none">
              <path d={d} stroke="var(--rr-paper)" strokeWidth="6" />
              <path d={d} stroke="var(--rr-blue)" strokeWidth="1.3" strokeOpacity=".75" />
              {pulse > 0 && !box.reduced && <path key={pulse} d={d} pathLength={1} className="pf-pulse" style={{ animationDelay: `${i * 0.34}s` }} stroke="var(--rr-blue)" strokeWidth="4" strokeLinecap="round" />}
            </g>
          ))}

          {/* 2: how far we follow */}
          <path d={`M${L.track} ${L.yTop}V${L.yBottom}`} stroke="var(--rr-ink)" strokeWidth="2" />
          <path d={`M${L.track} ${L.yTop}V${n(handle[1])}`} stroke="var(--rr-blue)" strokeWidth="4" />
          {[0, 0.25, 0.5, 0.75, 1].map((s) => <path key={s} d={`M${L.track - 5} ${ladder(s)}h10`} stroke="var(--rr-ink)" />)}
          <g
            className="pf-handle" role="slider" tabIndex={0} aria-label="Share of the cut we match" aria-orientation="vertical" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(match * 100)} aria-valuetext={`${pct(match)}, new deals ${pct(-CUT * match)}`}
            onPointerDown={(e) => (e.currentTarget.setPointerCapture(e.pointerId), drag(e.clientY))}
            onPointerMove={(e) => e.currentTarget.hasPointerCapture(e.pointerId) && drag(e.clientY)}
            onKeyDown={(e) => {
              const step = { ArrowDown: 0.05, ArrowRight: 0.05, ArrowUp: -0.05, ArrowLeft: -0.05 }[e.key];
              if (step) (e.preventDefault(), setMatch(Math.round(Math.min(1, Math.max(0, match + step)) * 20) / 20));
            }}
          >
            <rect x={L.track - 24} y={L.yTop - 18} width="48" height={L.yBottom - L.yTop + 36} fill="transparent" />
            <circle cx={L.track} cy={n(handle[1])} r="10" fill="var(--rr-blue)" stroke="var(--rr-paper)" strokeWidth="3" />
            <path d={`M${L.track - 3} ${n(handle[1] - 2)}h6m-6 4h6`} stroke="var(--rr-paper)" strokeWidth="1.2" />
          </g>
          <g transform={`translate(${L.track + (tall ? 20 : 22)} ${n(handle[1] + (tall ? -30 : match > 0.75 ? -34 : 30))})`} stroke="var(--rr-paper)" strokeWidth="5" paintOrder="stroke" pointerEvents="none">
            <text fontSize={tall ? 20 : 24} fontWeight="600" className="rr-m" fill="var(--rr-blue)">{pct(match)}</text>
            <text y={tall ? 16 : 18} fontSize="12" className="rr-mute">{match ? `new deals −${pct(CUT * match)}` : "price held"}</text>
          </g>

          {/* 3: monthly revenue at the two growth rates */}
          <path d={`M${L.growth.x} ${L.growth.y + L.growth.h}h${L.growth.w}`} stroke="var(--rr-ink)" strokeOpacity=".4" />
          <path d={`${path(was)}${path([...now].reverse()).replace("M", "L")}z`} fill="var(--rr-red)" fillOpacity=".09" />
          <path d={path(was)} fill="none" stroke="var(--rr-ink)" strokeOpacity=".6" strokeWidth="1.5" strokeDasharray="5 4" />
          <path d={path(now)} fill="none" stroke="var(--rr-blue)" strokeWidth="2.8" />
          <circle cx={L.growth.x} cy={n(gy(120_000))} r="4" fill="var(--rr-blue)" />
          <circle cx={n(end[0])} cy={n(end[1])} r="4.5" fill="var(--rr-blue)" stroke="var(--rr-paper)" strokeWidth="2" />
          <text x={n(end[0] + 11)} y={n(was[GROWTH_MONTHS]![1] + 5)} fontSize="17" className="rr-m rr-mute">{pct(base.growth)}</text>
          <text x={n(end[0] + 11)} y={n(end[1] + 7)} fontSize={tall ? 20 : 24} fontWeight="600" className="rr-m" fill="var(--rr-blue)">{(growth[0]! * 100).toFixed(1)}%</text>
          <text x={L.growth.x} y={L.growth.y + L.growth.h + 17} fontSize="12" className="rr-mute">Monthly revenue, 10 months</text>

          {/* 4: what is spent each month, and the part the price cut added */}
          {burn.map((v, m) => (
            <g key={m}>
              <rect x={L.burn.x} y={by(m)} width={n(bw(base.burn[m]!))} height="10" fill="var(--rr-ink)" fillOpacity={m === 6 ? 0.5 : 0.17} />
              <rect x={n(L.burn.x + bw(base.burn[m]!))} y={by(m)} width={n(Math.max(0, bw(v) - bw(base.burn[m]!)))} height="10" fill="var(--rr-red)" />
              {(m === 0 || m === 6) && <text x={L.burn.x - 8} y={by(m) + 9.5} textAnchor="end" fontSize="12" className="rr-m rr-mute">{m}</text>}
            </g>
          ))}
          <text x={tall ? 346 : L.burn.x + L.burn.w + 4} y={by(6) + (tall ? 30 : 10)} textAnchor={tall ? "end" : "start"} fontSize="18" fontWeight="600" className="rr-m" fill="var(--rr-red)">+${Math.round(extra / 1000)}k</text>
          <text x={L.burn.x} y={by(7) + 10} fontSize="12" className="rr-mute">Net burn, months 0 to 6</text>

          {/* 5: what is left */}
          <text x={L.number.x - 2} y={L.number.y} fontSize={L.number.size} fontWeight="500" letterSpacing="-.06em" className="rr-m" fill="var(--rr-blue)">{runway.toFixed(1)}</text>
          <text x={tall ? 152 : 2} y={tall ? L.number.y : L.number.y + 30} fontSize="15" className="rr-mute">months, was {base.runway}</text>
          <rect x={L.time.x} y={L.time.y} width={n(tx(runway) - L.time.x)} height="18" fill="var(--rr-blue)" />
          <rect x={n(tx(runway))} y={L.time.y} width={n(Math.max(0, tx(base.runway) - tx(runway)))} height="18" fill="url(#ch-lost)" stroke="var(--rr-red)" />
          {range(16).map((m) => <path key={m} d={`M${n(Math.max(0.5, tx(m)))} ${L.time.y + (m < runway ? 0 : 18)}v${m < runway ? 18 : 5}`} stroke={m < runway ? "var(--rr-paper)" : "var(--rr-ink)"} strokeOpacity={m < runway ? 0.45 : 0.5} />)}
          {[0, 3, 6, 9, 12, 15].map((m) => <text key={m} x={n(tx(m))} y={L.time.y + 37} textAnchor={m === 0 ? "start" : m === 15 ? "end" : "middle"} fontSize="12" className="rr-m rr-mute">{m}</text>)}
          <text x={n(tx(base.runway) + 7)} y={L.time.y + 14} fontSize={tall ? 13 : 16} fontWeight="600" className="rr-m" fill="var(--rr-red)">−{(base.runway - runway).toFixed(1)}</text>
        </svg>
      </div>
      <div className="pf-dials">
        <Dial id="ch-sens" label="Growth lost for each 10% cut" shown={points(sensitivity)} min={sens.min!} max={sens.max!} step={0.0005} value={sensitivity} onChange={setSensitivity} />
      </div>
    </Panel>
  );
}
