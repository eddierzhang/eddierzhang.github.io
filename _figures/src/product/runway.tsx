import { useEffect, useState } from "react";
import { runCombined, runItem, type Item } from "@engine/engine";
import type { Brief } from "@engine/schemas";
import { n, path, type Pt } from "@/app/_components/figures/frame";
import { useTween } from "@/app/_components/figures/motion";
import { signalItems } from "@/lib/figure-model";
import { before, money, Panel, useBox } from "./kit";

const MONTHS = 15;
const TOP = 4_600_000;
const NAMES: Record<string, { text: string; tag: string }> = {
  price_cut: { text: "Scribely cuts its price", tag: "$20 → $14" },
  feature_launch: { text: "Scribely launches", tag: "Action-item sync" },
};

export function RunwayFigure({ brief }: { brief: Brief }) {
  const box = useBox();
  const items: Item[] = signalItems(brief);
  const [on, setOn] = useState<readonly string[]>(items.map((i) => i.trigger));
  const [intro, setIntro] = useState(items.length);
  const [at, setAt] = useState<number | null>(null);
  const waiting = before(box);
  // On arrival the two events land one after the other.
  useEffect(() => {
    if (waiting) return setIntro(0);
    const ids = [1, 2].map((k) => setTimeout(() => setIntro((v) => Math.max(v, k)), 500 + (k - 1) * 1000));
    return () => ids.forEach(clearTimeout);
  }, [waiting]);
  const active = items.filter((item, i) => on.includes(item.trigger) && i < intro);
  const run = runCombined(brief.profile, brief.chains, active);
  const base = runCombined(brief.profile, brief.chains, []);
  const tween = useTween([run.runwayAfter, ...run.cash.slice(0, MONTHS + 1)], box.reduced, 800);
  const runway = tween[0]!;
  const cash = tween.slice(1);
  const lost = base.runwayAfter - runway;
  const alone = items.map((item) => runItem(brief.profile, brief.chains, item).runwayDelta);
  const toggle = (trigger: string) => (setIntro(items.length), setOn(on.includes(trigger) ? on.filter((t) => t !== trigger) : [...on, trigger]));

  const W = box.width;
  const small = W < 640;
  const H = small ? 330 : 440;
  const left = small ? 34 : 44;
  const floor = H - 56;
  const x = (m: number) => left + (m / MONTHS) * (W - left - 6);
  const y = (v: number) => floor - (v / TOP) * (floor - 6);
  const line = (values: readonly number[]): Pt[] => values.slice(0, MONTHS + 1).map((v, m) => [x(m), y(v)]);
  const lineA = line(base.cash);
  const lineB = line(cash);
  const month = at ?? 10;
  const gap = base.cash[month]! - cash[month]!;
  const label = active.length === 2 ? "With both changes" : active.length === 0 ? "" : "With this change";
  const move = (clientX: number, node: Element) => {
    const r = node.getBoundingClientRect();
    setAt(Math.max(0, Math.min(MONTHS - 1, Math.round(((((clientX - r.left) / r.width) * W - left) / (W - left - 6)) * MONTHS))));
  };
  const shown = (v: number) => (v > 0 ? money(v) : "none left");
  const tipLeft = x(month) > W - 210;

  return (
    <Panel
      id="runway"
      title="Two competitor moves, one runway"
      lead="Switch a move off to see what it costs."
      note="A fictional company and competitor. The app's engine recalculates every month in this page."
    >
      <dl className="pf-metrics">
        <div data-tone="main"><dt>Projected runway</dt><dd>{runway.toFixed(1)}<i>months</i></dd></div>
        <div><dt>Baseline</dt><dd>{base.runwayAfter.toFixed(1)}</dd></div>
        <div data-tone="bad"><dt>Lost</dt><dd>{Math.abs(lost).toFixed(1)}</dd></div>
      </dl>
      <div ref={box.ref}>
        <svg
          viewBox={`0 0 ${W} ${H}`} className="rr-svg pf-cross" tabIndex={0} role="slider" aria-label="Month to inspect" aria-valuemin={0} aria-valuemax={MONTHS - 1} aria-valuenow={month}
          aria-valuetext={`Month ${month}: ${shown(cash[month]!)} with the changes, ${shown(base.cash[month]!)} without`}
          onPointerMove={(e) => move(e.clientX, e.currentTarget)} onPointerDown={(e) => move(e.clientX, e.currentTarget)} onPointerLeave={() => setAt(null)} onBlur={() => setAt(null)}
          onKeyDown={(e) => {
            const step = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0;
            if (step) (e.preventDefault(), setAt(Math.max(0, Math.min(MONTHS - 1, month + step))));
          }}
        >
          <defs><clipPath id="rw-above"><rect x="0" y="-10" width={W} height={floor + 10} /></clipPath></defs>
          {[1, 2, 3, 4].map((v) => (
            <g key={v}>
              <path d={`M${left} ${n(y(v * 1e6))}H${W}`} stroke="var(--rr-ink)" strokeOpacity=".3" strokeDasharray="1 5" />
              <text x={left - 9} y={n(y(v * 1e6) + 4)} textAnchor="end" fontSize="12" className="rr-m rr-mute">${v}m</text>
            </g>
          ))}
          {[3, 6, 9, 12, 15].map((m) => <path key={m} d={`M${n(x(m))} 6V${floor}`} stroke="var(--rr-ink)" strokeOpacity=".22" strokeDasharray="1 5" />)}
          <g clipPath="url(#rw-above)">
            <path d={`${path(lineB)}L${n(x(MONTHS))} ${floor}L${x(0)} ${floor}z`} fill="var(--rr-blue)" fillOpacity=".05" />
            <path d={`${path(lineA)}${path([...lineB].reverse()).replace("M", "L")}z`} fill="var(--rr-red)" fillOpacity=".16" />
            <path d={path(lineA)} fill="none" stroke="var(--rr-ink)" strokeOpacity=".65" strokeWidth="1.5" strokeDasharray="6 5" />
            <path d={path(lineB)} fill="none" stroke="var(--rr-blue)" strokeWidth="3" strokeLinejoin="round" />
          </g>
          <path d={`M${left} ${floor}H${W}`} stroke="var(--rr-ink)" />
          {Array.from({ length: MONTHS + 1 }, (_, m) => <path key={m} d={`M${n(x(m))} ${floor}v${m % 3 ? 4 : 7}`} stroke="var(--rr-ink)" />)}
          {[0, 3, 6, 9, 12, 15].map((m) => <text key={m} x={n(x(m))} y={floor + 23} textAnchor={m === 15 ? "end" : "middle"} fontSize="12" className="rr-m rr-mute">{m === 0 && !small ? "month 0" : m}</text>)}

          <text x={n(x(small ? 4.4 : 4) + 12)} y={n(y(base.cash[4]!) - 8)} fontSize="13" className="rr-mute">Without them</text>
          {label && <text x={n(x(5) - 12)} y={n(y(cash[5]!) + 22)} textAnchor="end" fontSize="13" fontWeight="600" fill="var(--rr-blue)">{label}</text>}

          {/* where the cash runs out */}
          <path d={`M${n(x(base.runwayAfter))} ${floor}V${n(y(1.25e6))}`} stroke="var(--rr-ink)" strokeOpacity=".6" />
          <text x={n(Math.min(x(base.runwayAfter) + (small ? 0 : -1), W - 34))} y={n(y(1.25e6) - 8)} fontSize="14" fontWeight="500" className="rr-m rr-mute">{base.runwayAfter.toFixed(1)}</text>
          <path d={`M${n(x(runway))} ${floor}V${n(y(2.1e6))}`} stroke="var(--rr-blue)" strokeWidth="1.5" />
          <text x={n(x(runway) - 1)} y={n(y(2.1e6) - 27)} fontSize="13" fill="var(--rr-ink)" textAnchor={small ? "middle" : "start"}>Cash runs out</text>
          <text x={n(x(runway) - 1)} y={n(y(2.1e6) - 8)} fontSize="17" fontWeight="600" fill="var(--rr-blue)" className="rr-m" textAnchor={small ? "middle" : "start"}>{runway.toFixed(1)}</text>
          <path d={`M${n(x(runway))} ${floor}H${n(x(base.runwayAfter))}`} stroke="var(--rr-red)" strokeWidth="5" />
          {lost > 0.05 && <text x={n(x((runway + base.runwayAfter) / 2))} y={floor + 45} textAnchor="middle" fontSize="14" fontWeight="600" fill="var(--rr-red)" className="rr-m">−{lost.toFixed(1)}</text>}
          <circle cx={n(x(base.runwayAfter))} cy={floor} r="4.5" fill="var(--rr-paper)" stroke="var(--rr-ink)" strokeWidth="1.5" />
          <circle cx={n(x(runway))} cy={floor} r="5.5" fill="var(--rr-blue)" stroke="var(--rr-paper)" strokeWidth="2" />

          {/* the gap between the lines: labelled at month 10 until a reader picks another */}
          {gap > 1000 && cash[month]! > 0 && <path d={`M${n(x(month))} ${n(y(base.cash[month]!))}V${n(y(cash[month]!))}`} stroke="var(--rr-red)" strokeWidth="2" />}
          {at === null ? (
            gap > 1000 && <text x={n(x(10) - 12)} y={n(y(cash[10]!) + 24)} textAnchor="end" fontSize="13" fill="var(--rr-ink)"><tspan fontWeight="600" fill="var(--rr-red)" className="rr-m">{money(gap)}</tspan> less by month 10</text>
          ) : (
            <g pointerEvents="none">
              <path d={`M${n(x(month))} 6V${floor}`} stroke="var(--rr-ink)" />
              {base.cash[month]! > 0 && <circle cx={n(x(month))} cy={n(y(base.cash[month]!))} r="4" fill="var(--rr-paper)" stroke="var(--rr-ink)" strokeWidth="1.5" />}
              {cash[month]! > 0 && <circle cx={n(x(month))} cy={n(y(cash[month]!))} r="5" fill="var(--rr-blue)" stroke="var(--rr-paper)" strokeWidth="2" />}
              <g transform={`translate(${n(tipLeft ? x(month) - 202 : x(month) + 14)} 8)`} fontSize="13">
                <rect width="188" height="92" rx="5" fill="var(--rr-paper)" stroke="var(--rr-ink)" />
                <text x="13" y="23" fontWeight="600">Month {month}</text>
                {([["Without", shown(base.cash[month]!), "var(--rr-ink)"], ["With", shown(cash[month]!), "var(--rr-blue)"], ["Difference", money(gap), "var(--rr-red)"]] as const).map(([a, b, c], i) => (
                  <g key={a}><text x="13" y={43 + i * 18} className="rr-mute">{a}</text><text x="175" y={43 + i * 18} textAnchor="end" className="rr-m" fontWeight="500" fill={c}>{b}</text></g>
                ))}
              </g>
            </g>
          )}
        </svg>
      </div>
      <div className="pf-events">
        {items.map((item, i) => {
          const pressed = on.includes(item.trigger);
          return (
            <button key={item.id} type="button" role="switch" aria-checked={pressed} onClick={() => toggle(item.trigger)}>
              <i aria-hidden />
              <span>{NAMES[item.trigger]!.text}<b>{NAMES[item.trigger]!.tag}</b></span>
              <em>{alone[i]!.toFixed(1).replace("-", "−")}<small>alone</small></em>
            </button>
          );
        })}
        <p>
          <span>Together, in one projection<small>{on.length === 2 ? `not ${alone.reduce((a, b) => a + b, 0).toFixed(1).replace("-", "−")}: effects overlap` : "switch both on to compare"}</small></span>
          <em>{lost > 0.05 ? `−${lost.toFixed(1)}` : "0.0"}</em>
        </p>
      </div>
    </Panel>
  );
}
