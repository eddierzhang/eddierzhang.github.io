import { useState } from "react";
import type { Brief } from "@engine/schemas";
import { Dial } from "@/app/_components/engineering/surface";
import { n, path, type Pt } from "@/app/_components/figures/frame";
import { useTween } from "@/app/_components/figures/motion";
import { read, sensitivityRange } from "@/lib/surface-model";
import { baselineOf } from "@engine/engine";
import { Panel, pct, points, useBox } from "./kit";

const FROM = 9;
const TO = 14;
const TOP = 1_500_000;
const START = { cut: 0.3, sensitivity: 0.01 };
const CHOICES = [
  { match: 0, name: "Hold our price", short: "Hold" },
  { match: 0.5, name: "Match half the cut", short: "Half" },
  { match: 1, name: "Match all of it", short: "All" },
];
const MONTHS = Array.from({ length: 16 }, (_, i) => i);

export function StrategiesFigure({ brief }: { brief: Brief }) {
  const box = useBox(590);
  const [inputs, setInputs] = useState(START);
  const [match, setMatch] = useState(0.5);
  const [view, setView] = useState<"lines" | "map">("lines");
  const at = (m: number, sensitivity = inputs.sensitivity) => read(brief.profile, brief.chains, { cut: inputs.cut, sensitivity, match: m });
  const custom = !CHOICES.some((c) => c.match === match);
  const options = [...CHOICES, ...(custom ? [{ match, name: `Match ${pct(match)}`, short: pct(match) }] : [])].map((c) => ({ ...c, run: at(c.match) }));
  const base = baselineOf(brief.profile);
  const flat = useTween(options.flatMap((o) => [o.run.runway, o.run.exact, ...MONTHS.map((m) => o.run.cash[m]!)]), box.reduced, 420);
  const lines = options.map((o, i) => ({ ...o, runway: flat[i * 18]!, exact: flat[i * 18 + 1]!, cash: flat.slice(i * 18 + 2, i * 18 + 18) }));
  const [low, high] = sensitivityRange(brief.chains);

  const W = box.width;
  const small = W < 480;
  const H = small ? 360 : 400;
  const left = 48;
  const floor = H - 34;
  const x = (m: number) => left + ((m - FROM) / (TO - FROM)) * (W - left - 4);
  const y = (v: number) => floor - (v / TOP) * (floor - 8);
  const inset = { w: small ? 112 : 168, h: small ? 64 : 92 };
  const ix = (m: number) => W - inset.w + (m / 15) * inset.w;
  const iy = (v: number) => 24 + inset.h - (v / 4_300_000) * inset.h;
  const line = (cash: readonly number[], fx: (m: number) => number, fy: (v: number) => number): Pt[] => cash.slice(0, 16).map((v, m) => [fx(m), fy(v)]);
  // The earliest endpoint gets the tallest leader, so no leader crosses another's label.
  const order = [...lines].sort((a, b) => b.exact - a.exact);

  const cols = small ? [0, 0.25, 0.5, 0.75, 1] : [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1];
  const rows = [0.02, 0.0175, 0.015, 0.0125, 0.01, 0.0075, 0.005];
  const cw = (W - left - 2) / cols.length;
  const ch = (H - 104) / rows.length;
  const reset = inputs.cut === START.cut && inputs.sensitivity === START.sensitivity && match === 0.5;

  return (
    <Panel
      id="respond"
      title="Three ways to respond"
      lead="Choose a response, then change what you assume about the market."
      note="In this rule, matching makes each new deal worth less and wins back no growth, so holding the price always lasts longest. Fictional sample company."
      tools={<button type="button" className="rr-button" disabled={reset} onClick={() => (setInputs(START), setMatch(0.5))}>Reset</button>}
    >
      <div className="pf-explore">
        <div>
          <div className="pf-choices" role="group" aria-label="Response to the price cut">
            {lines.map((o) => (
              <button key={o.short} type="button" aria-pressed={o.match === match} onClick={() => setMatch(o.match)}>
                <span>{o.name}<small>growth {pct(o.run.growth)} a month</small></span>
                <b>{o.runway.toFixed(1)}</b>
              </button>
            ))}
          </div>
          <div className="pf-dials" data-stack="">
            <Dial id="st-cut" label="Competitor's price cut" shown={pct(inputs.cut)} min={0.05} max={0.6} step={0.01} value={inputs.cut} onChange={(cut) => setInputs({ ...inputs, cut })} />
            <Dial id="st-sens" label="Growth lost for each 10% cut" shown={points(inputs.sensitivity)} min={low} max={high} step={0.0005} value={inputs.sensitivity} onChange={(sensitivity) => setInputs({ ...inputs, sensitivity })} />
          </div>
        </div>
        <div>
          <p className="pf-viewbar">
            <span>{view === "lines" ? "Cash, months 9 to 14" : "Months of runway"}</span>
            <span className="rr-seg" role="group" aria-label="View">
              <button type="button" aria-pressed={view === "lines"} onClick={() => setView("lines")}>Cash</button>
              <button type="button" aria-pressed={view === "map"} onClick={() => setView("map")}>Heatmap</button>
            </span>
          </p>
          <div ref={box.ref}>
            {view === "lines" ? (
              <svg viewBox={`0 0 ${W} ${H}`} className="rr-svg rr-fade" role="img" aria-label={lines.map((o) => `${o.name}: ${o.run.runway} months`).join(". ")}>
                <defs><clipPath id="st-clip"><rect x={left} y="0" width={W - left} height={floor} /></clipPath><clipPath id="st-in"><rect x={W - inset.w} y="10" width={inset.w} height={inset.h + 14} /></clipPath></defs>
                {[0.5, 1, 1.5].map((v) => <g key={v}><path d={`M${left} ${n(y(v * 1e6))}H${v > 0.9 ? n(W - inset.w - 14) : W}`} stroke="var(--rr-ink)" strokeOpacity=".3" strokeDasharray="1 5" /><text x={left - 8} y={n(y(v * 1e6) + 4)} textAnchor="end" fontSize="12" className="rr-m rr-mute">${v}m</text></g>)}
                <g clipPath="url(#st-clip)" fill="none">
                  <path d={path(line(base.cash, x, y))} stroke="var(--rr-ink)" strokeOpacity=".55" strokeWidth="1.4" strokeDasharray="5 5" />
                  {lines.map((o) => o.match !== match && <path key={o.short} d={path(line(o.cash, x, y))} stroke="var(--rr-ink)" strokeOpacity=".5" strokeWidth="1.6" />)}
                  {lines.map((o) => o.match === match && <path key={o.short} d={path(line(o.cash, x, y))} stroke="var(--rr-blue)" strokeWidth="3.2" />)}
                </g>
                <path d={`M${left} ${floor}H${W}`} stroke="var(--rr-ink)" />
                {[9, 10, 11, 12, 13, 14].map((m) => <g key={m}><path d={`M${n(x(m))} ${floor}v6`} stroke="var(--rr-ink)" /><text x={n(x(m))} y={floor + 22} textAnchor={m === 14 ? "end" : "middle"} fontSize="12" className="rr-m rr-mute">{m}</text></g>)}
                {order.map((o, i) => {
                  const chosen = o.match === match;
                  const top = floor - 62 - i * 36;
                  return (
                    <g key={o.short}>
                      <path d={`M${n(x(o.exact))} ${floor}V${top}`} stroke={chosen ? "var(--rr-blue)" : "var(--rr-ink)"} strokeWidth={chosen ? 1.8 : 1} strokeOpacity={chosen ? 1 : 0.5} />
                      <circle cx={n(x(o.exact))} cy={floor} r={chosen ? 5.5 : 4} fill={chosen ? "var(--rr-blue)" : "var(--rr-paper)"} stroke={chosen ? "var(--rr-paper)" : "var(--rr-ink)"} strokeWidth={chosen ? 2 : 1.3} />
                      <text x={n(x(o.exact) + 7)} y={top + 11} fontSize="13" fill={chosen ? "var(--rr-blue)" : "var(--rr-ink)"} stroke="var(--rr-paper)" strokeWidth="5" paintOrder="stroke" fontWeight={chosen ? 600 : 400}><tspan className="rr-m" fontSize={chosen ? 17 : 14}>{o.runway.toFixed(1)}</tspan>  {o.short}</text>
                    </g>
                  );
                })}
                {/* the whole run, with the part enlarged above */}
                <text x={W - inset.w} y="11" fontSize="12" className="rr-mute">The whole run</text>
                <g clipPath="url(#st-in)" fill="none">
                  <path d={path(line(base.cash, ix, iy))} stroke="var(--rr-ink)" strokeOpacity=".5" strokeDasharray="3 3" />
                  {lines.map((o) => <path key={o.short} d={path(line(o.cash, ix, iy).filter(([, v]) => v < 24 + inset.h + 12))} stroke={o.match === match ? "var(--rr-blue)" : "var(--rr-ink)"} strokeOpacity={o.match === match ? 1 : 0.4} />)}
                </g>
                <path d={`M${W - inset.w} ${24 + inset.h}h${inset.w}`} stroke="var(--rr-ink)" strokeOpacity=".5" />
                <rect x={n(ix(FROM))} y={n(iy(TOP))} width={n(ix(TO) - ix(FROM))} height={n(iy(0) - iy(TOP))} fill="var(--rr-blue)" fillOpacity=".07" stroke="var(--rr-blue)" />
              </svg>
            ) : (
              <svg viewBox={`0 0 ${W} ${H}`} className="rr-svg rr-fade" role="img" aria-label={`Runway by share matched and growth lost, for a ${pct(inputs.cut)} cut. From ${at(1, high).runway} to ${at(0, low).runway} months.`}>
                {CHOICES.map((c) => <text key={c.short} x={n(left + cols.indexOf(c.match) * cw + cw / 2)} y="18" textAnchor="middle" fontSize="12.5" fontWeight={c.match === match ? 600 : 400} fill={c.match === match ? "var(--rr-blue)" : "var(--rr-ink)"}>{c.short}</text>)}
                {rows.map((s, j) => (
                  <g key={s}>
                    <text x={left - 9} y={n(30 + j * ch + ch / 2 + 4)} textAnchor="end" fontSize="12" className="rr-m rr-mute">{Number((s * 100).toFixed(2))}</text>
                    {cols.map((m, i) => {
                      const run = at(m, s);
                      const deep = Math.round(Math.min(1, Math.max(0, (run.runway - 11.2) / 1.8)) * 92) + 8;
                      return (
                        <g key={m} className="pf-cell" onClick={() => (setMatch(m), setInputs({ ...inputs, sensitivity: s }))}>
                          <rect x={n(left + i * cw + 1)} y={n(30 + j * ch + 1)} width={n(cw - 2)} height={n(ch - 2)} style={{ fill: `color-mix(in srgb, var(--rr-blue) ${deep}%, var(--rr-paper))` }} />
                          <text x={n(left + i * cw + cw / 2)} y={n(30 + j * ch + ch / 2 + 5)} textAnchor="middle" fontSize="13" className="rr-m" fill={deep > 72 ? "var(--rr-paper)" : "var(--rr-ink)"}>{run.runway.toFixed(1)}</text>
                        </g>
                      );
                    })}
                  </g>
                ))}
                {cols.includes(match) && <rect pointerEvents="none" x={n(left + cols.indexOf(match) * cw)} y={n(30 + ((0.02 - inputs.sensitivity) / 0.0025) * ch)} width={n(cw)} height={n(ch)} fill="none" stroke="var(--rr-ink)" strokeWidth="2.5" />}
                {cols.map((m, i) => (small || i % 5 === 0) && <text key={m} x={n(left + i * cw + cw / 2)} y={H - 52} textAnchor="middle" fontSize="12" className="rr-m rr-mute">{pct(m)}</text>)}
                <text x={left} y={H - 24} fontSize="12.5" className="rr-mute">Across: share of the cut we match</text>
                <text x={left} y={H - 6} fontSize="12.5" className="rr-mute">Up: points of growth lost for each 10% cut</text>
              </svg>
            )}
          </div>
        </div>
      </div>
    </Panel>
  );
}
