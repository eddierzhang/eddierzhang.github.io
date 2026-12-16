"use client";

import { memo, useMemo, useRef, useState } from "react";
import { cashLine } from "@/lib/figure-model";
import { baselineOf, runCombined, type Item } from "@engine/engine";
import type { Chain, Profile } from "@engine/schemas";
import { Figure, n, path, PlayButton, type Pt } from "../figures/frame";
import { useFrames, useStage } from "../figures/motion";
import { EventMark } from "../figures/radar";
import { Box, FaceText, Hatches, isometric } from "./kit";

// The disc lies flat and is seen from above at an angle, so a circle is drawn half as tall as it is wide.
const CX = 420;
const CY = 356;
const RINGS = [150, 235, 320] as const;
const RIM = 362;
const at = (bearing: number, r: number, up = 0): Pt => {
  const a = (bearing * Math.PI) / 180;
  return [n(CX + r * Math.sin(a)), n(CY - r * Math.cos(a) * 0.5 - up)];
};
const ENGINE = isometric(30, CX, CY - 4);

type Site = { name: string; bearing: number; ring: 0 | 1 | 2; page: "pricing" | "changelog" | "news"; event?: { kind: "price" | "launch" | "funding"; rule: string; title: string; item: Item } };
const SITES: Site[] = [
  { name: "B", bearing: 12, ring: 2, page: "pricing" },
  { name: "C", bearing: 66, ring: 1, page: "news" },
  { name: "Scribely", bearing: 128, ring: 1, page: "pricing", event: { kind: "price", rule: "price_cut", title: "$20 → $14", item: { id: "a", trigger: "price_cut", params: { cut: 0.3 } } } },
  { name: "D", bearing: 181, ring: 2, page: "changelog" },
  { name: "Scribely", bearing: 236, ring: 1, page: "changelog", event: { kind: "launch", rule: "feature_launch", title: "Action-item sync", item: { id: "b", trigger: "feature_launch", params: {} } } },
  { name: "E", bearing: 283, ring: 2, page: "pricing" },
  { name: "F", bearing: 326, ring: 1, page: "news", event: { kind: "funding", rule: "funding", title: "Raises a round", item: { id: "c", trigger: "funding", params: {} } } },
];
const colour = { price: "var(--rr-red)", launch: "var(--rr-blue)", funding: "var(--rr-amber)" };

const TURN = 15; // seconds for one sweep
const CYCLE = 19;
const FROM = 96; // the bearing the sweep starts at
const FLIGHT = 1.3;
const SETTLE = 0.9;
const REST = 14.9; // paused and printed: every event has landed
const reached = (bearing: number) => (((bearing - FROM + 360) % 360) / 360) * TURN;
const EVENTS = SITES.filter((s) => s.event).sort((a, b) => reached(a.bearing) - reached(b.bearing));
const ease = (t: number) => 1 - (1 - Math.min(1, Math.max(0, t))) ** 3;

export function OpeningFigure({ profile, chains }: { profile: Profile; chains: Chain[] }) {
  const stage = useStage();
  const c = stage.compact;
  const [playing, setPlaying] = useState(true);
  const [time, setTime] = useState(REST);
  const exact = useRef(REST);
  useFrames(stage.active && playing && !stage.reduced, (s) => {
    exact.current = (exact.current + s) % CYCLE;
    setTime(n(exact.current));
  });

  // After each event the engine is given every event so far, in one projection.
  const runs = useMemo(() => {
    const base = baselineOf(profile);
    return [{ runway: base.runway, cash: base.cash }, ...EVENTS.map((_, i) => {
      const run = runCombined(profile, chains, EVENTS.slice(0, i + 1).map((s) => s.event!.item));
      return { runway: run.runwayAfter, cash: run.cash };
    })];
  }, [profile, chains]);

  const landed = EVENTS.map((s) => reached(s.bearing) + FLIGHT);
  const count = landed.filter((t) => time >= t).length;
  const now = runs[count]!;
  // Between two engine results the line moves from one to the other. It rests only on results.
  const settle = count === 0 ? 1 : ease((time - landed[count - 1]!) / SETTLE);
  const was = runs[Math.max(0, count - 1)]!;
  const back = time < 0.8 ? ease(time / 0.8) : 1;
  const [from, to, k] = count === 0 ? [runs.at(-1)!, now, back] : [was, now, settle];
  const runway = from.runway + (to.runway - from.runway) * k;
  const cash = to.cash.map((v, i) => from.cash[i]! + (v - from.cash[i]!) * k);

  const bearing = (FROM + (time / TURN) * 360) % 360;
  const x = (m: number) => n(44 + (m / 15) * 316);
  const y = (v: number) => n(300 - (v / profile.cash) * 190);
  const line = (values: readonly number[], r: number) => path(cashLine(values, r).map(([m, v]) => [x(m), y(v)] as const));
  const behind = SITES.filter((s) => Math.cos((s.bearing * Math.PI) / 180) > 0).sort((a, b) => at(a.bearing, RINGS[a.ring])[1] - at(b.bearing, RINGS[b.ring])[1]);
  const ahead = SITES.filter((s) => !behind.includes(s)).sort((a, b) => at(a.bearing, RINGS[a.ring])[1] - at(b.bearing, RINGS[b.ring])[1]);
  const site = (s: Site) => {
    const since = time - reached(s.bearing);
    return <Page key={s.bearing} site={s} glow={since >= 0 && since < 1.6 ? n(1 - since / 1.6) : 0} found={Boolean(s.event) && since >= 0} compact={c} />;
  };
  const tip = (t: number, s: Site): Pt => {
    const [ax, ay] = at(s.bearing, RINGS[s.ring], 92);
    const [bx, by] = [CX, CY - 78];
    const [mx, my] = [(ax + bx) / 2, Math.min(ay, by) - 64];
    return [n((1 - t) ** 2 * ax + 2 * t * (1 - t) * mx + t * t * bx), n((1 - t) ** 2 * ay + 2 * t * (1 - t) * my + t * t * by)];
  };
  const arc = (s: Site, upTo: number) => path(Array.from({ length: 25 }, (_, i) => tip((i / 24) * upTo, s)));
  const pulse = landed.some((t) => time >= t && time < t + 0.5);

  return (
    <Figure
      stage={stage}
      id="eng-opening"
      number="00"
      title="Competitors move. The runway answers."
      lead="Runway Radar watches competitors' pricing pages, changelogs and news. When one of them makes a move that matters, the engine recalculates how many months of cash the company has left."
      note="Illustration. Scribely is a fictional competitor, and its price cut and launch come from the recorded sample. B to F are stand-ins, and F's round is a staged example. The engine calculates every runway figure for the fictional sample company; between results, the line only moves from one to the next."
      tools={!stage.reduced && <PlayButton playing={playing} onToggle={() => setPlaying(!playing)} what="the sweep" />}
    >
      <div className="en-open">
        <svg viewBox="0 100 840 478" className="rr-svg" role="img" aria-label={`Seven competitor pages stand on a round radar. Three have changed: a price cut, a launch and a funding round. Each is passed to the engine in the middle, and runway falls from ${runs[0]!.runway} to ${runs.at(-1)!.runway} months.`}>
          <Hatches id="en0" />
          <Disc compact={c} />
          {/* the sweep: a wedge of light on the disc and the upright sheet that leads it */}
          <g pointerEvents="none">
            {Array.from({ length: 20 }, (_, i) => {
              const [a, b] = [at(bearing - i * 2.6, RIM - 4), at(bearing - (i + 1) * 2.6, RIM - 4)];
              return <path key={i} d={`M${CX} ${CY}L${a[0]} ${a[1]}L${b[0]} ${b[1]}z`} fill="var(--rr-blue)" opacity={n(0.2 * (1 - i / 20) ** 1.5)} />;
            })}
          </g>
          {behind.map(site)}
          {Math.cos((bearing * Math.PI) / 180) > 0 && <Curtain bearing={bearing} />}
          <g>
            <Box p={ENGINE} at={[-1.5, -1.5, 0]} size={[3, 3, 0.28]} line="var(--rr-blue)" />
            <Box p={ENGINE} at={[-1.1, -1.1, 0.28]} size={[2.2, 2.2, 1.35]} line="var(--rr-blue)" top={pulse ? "var(--rr-blue)" : "var(--rr-blue-wash)"} side="url(#en0-engine)" width={1.4} />
            <FaceText p={ENGINE} at={[-0.78, 0.2, 1.63]} size={12} fontWeight={600} fill={pulse ? "var(--rr-paper)" : "var(--rr-blue)"}>engine</FaceText>
          </g>
          {Math.cos((bearing * Math.PI) / 180) <= 0 && <Curtain bearing={bearing} />}
          {ahead.map(site)}
          {/* events on their way to the engine */}
          {EVENTS.map((s) => {
            const u = (time - reached(s.bearing)) / FLIGHT;
            if (u < 0) return null;
            const t = u >= 1 ? 1 : u * u * (3 - 2 * u);
            const [ex, ey] = tip(t, s);
            return (
              <g key={s.bearing} pointerEvents="none">
                <path d={arc(s, t)} fill="none" stroke={colour[s.event!.kind]} strokeWidth={u < 1 ? 1.6 : 1} strokeOpacity={u < 1 ? 1 : 0.5} strokeDasharray={u < 1 ? undefined : "3 4"} />
                {u < 1 && <EventMark kind={s.event!.kind} x={ex} y={ey} size={8} />}
              </g>
            );
          })}
        </svg>

        <div className="en-open-side">
          <p className="en-answer"><b>{runway.toFixed(1)}</b> months of runway{count > 0 ? `, was ${runs[0]!.runway}` : ""}</p>
          <svg viewBox="0 84 380 246" className="rr-svg" role="img" aria-label={`Cash by month, starting at $4.2m and reaching zero after ${now.runway} months.`}>
            {[0, 1, 2, 3, 4].map((m) => <path key={m} d={`M44 ${y(m * 1e6)}H366`} stroke="var(--rr-hair)" />)}
            {[2, 4].map((m) => <text key={m} x="36" y={y(m * 1e6) + 4} textAnchor="end" fontSize="11" className="rr-m rr-mute">${m}m</text>)}
            {[0, 3, 6, 9, 12, 15].map((m) => <text key={m} x={x(m)} y="320" textAnchor="middle" fontSize="11" className="rr-m rr-mute">{m}</text>)}
            <path d={line(runs[0]!.cash, runs[0]!.runway)} fill="none" stroke="var(--rr-ink)" strokeOpacity=".6" strokeDasharray="5 4" strokeWidth="1.5" />
            {runs.slice(1, count).map((r, i) => <path key={i} d={line(r.cash, r.runway)} fill="none" stroke="var(--rr-blue)" strokeOpacity=".35" />)}
            <path d={`${line(cash, runway)}L${x(0)} ${y(0)}z`} fill="var(--rr-blue)" fillOpacity=".09" />
            <path d={line(cash, runway)} fill="none" stroke="var(--rr-blue)" strokeWidth="2.6" />
            <path d="M44 300H366" stroke="var(--rr-ink)" />
            <circle cx={x(runs[0]!.runway)} cy="300" r="3.5" fill="var(--rr-paper)" stroke="var(--rr-ink)" />
            <circle cx={x(runway)} cy="300" r="5" fill="var(--rr-red)" />
          </svg>
          <ol className="en-log">
            {EVENTS.map((s, i) => (
              <li key={s.bearing} data-on={count > i ? "" : undefined}>
                <svg viewBox="0 0 16 16" width="13" height="13" aria-hidden><EventMark kind={s.event!.kind} x={8} y={8} /></svg>
                <span>{s.name === "Scribely" ? s.name : `Competitor ${s.name}`}<small>{s.event!.title}</small></span>
                <code>{s.event!.rule}</code>
                <b>{runs[i + 1]!.runway.toFixed(1)}</b>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </Figure>
  );
}

/** The upright sheet of light at the front of the sweep. */
function Curtain({ bearing }: { bearing: number }) {
  const [a, b, d] = [at(bearing, 62), at(bearing, RIM - 4), at(bearing, RIM - 4, 74)];
  return (
    <g pointerEvents="none">
      <path d={`${path([a, b, d])}z`} fill="var(--rr-blue)" fillOpacity=".09" />
      <path d={path([a, b, d])} fill="none" stroke="var(--rr-blue)" strokeWidth="1.5" />
      <path d={path([a, d])} stroke="var(--rr-blue)" strokeOpacity=".35" />
    </g>
  );
}

/** Everything on the disc that never moves. */
const Disc = memo(function Disc({ compact }: { compact: boolean }) {
  const ring = (r: number) => <ellipse key={r} cx={CX} cy={CY} rx={r} ry={r / 2} fill="none" stroke="var(--rr-ink)" strokeOpacity=".32" />;
  const spoke = (b: number, from: number, to: number) => path([at(b, from), at(b, to)]);
  return (
    <g>
      <path d={`M${CX - RIM} ${CY}v13A${RIM} ${RIM / 2} 0 0 0 ${CX + RIM} ${CY + 13}v-13`} fill="var(--rr-shade)" stroke="var(--rr-ink)" />
      <ellipse cx={CX} cy={CY} rx={RIM} ry={RIM / 2} fill="var(--rr-paper)" stroke="var(--rr-ink)" />
      {[...RINGS].reverse().map((r) => <ellipse key={r} cx={CX} cy={CY} rx={r} ry={r / 2} fill="var(--rr-ink)" fillOpacity=".018" />)}
      {RINGS.map(ring)}
      <g stroke="var(--rr-ink)" fill="none">
        {[70, 110, 192, 278].map((r) => <ellipse key={r} cx={CX} cy={CY} rx={r} ry={r / 2} strokeOpacity=".16" strokeDasharray="1 6" />)}
        <path strokeOpacity=".2" d={[0, 90, 180, 270].map((b) => spoke(b, 0, RIM)).join("")} />
        <path strokeOpacity=".16" strokeDasharray="2 5" d={[30, 60, 120, 150, 210, 240, 300, 330].map((b) => spoke(b, 70, RIM)).join("")} />
        <path strokeOpacity=".4" d={Array.from({ length: 120 }, (_, i) => spoke(i * 3, RIM - (i % 10 === 0 ? 13 : i % 5 === 0 ? 9 : 5), RIM)).join("")} />
      </g>
      <g className="rr-m rr-mute" fontSize={compact ? 17 : 10} textAnchor="middle">
        {!compact && [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((b) => {
          const [x, y] = at(b, RIM + 20);
          return <text key={b} x={x} y={y + (b > 90 && b < 270 ? 18 : 3)}>{String(b).padStart(3, "0")}</text>;
        })}
      </g>
    </g>
  );
});

/** A competitor's page, standing on the disc. Nearer pages are drawn larger. */
function Page({ site, glow, found, compact }: { site: Site; glow: number; found: boolean; compact: boolean }) {
  const [fx, fy] = at(site.bearing, RINGS[site.ring]);
  const near = -Math.cos((site.bearing * Math.PI) / 180);
  const size = 0.92 + near * 0.2;
  const [w, h] = site.event ? [108, 76] : [78, 56];
  const tone = site.event ? colour[site.event.kind] : "var(--rr-ink)";
  const lit = found || glow > 0;
  const left = fx < CX;
  const bar = (x: number, y: number, width: number, o = 0.26, weight = 2.4, fill = "var(--rr-ink)") => <path d={`M${x} ${y}h${width}`} stroke={fill} strokeWidth={weight} strokeOpacity={o} />;
  return (
    <g>
      <ellipse cx={fx} cy={fy} rx={n(26 * size)} ry={n(10 * size)} fill="var(--rr-ink)" fillOpacity=".09" />
      {glow > 0 && <ellipse cx={fx} cy={fy} rx={n(30 + (1 - glow) * 34)} ry={n(15 + (1 - glow) * 17)} fill="none" stroke={site.event ? tone : "var(--rr-blue)"} strokeOpacity={glow} strokeWidth="1.5" />}
      <path d={`M${fx} ${fy}v${n(-18 * size)}`} stroke="var(--rr-ink)" />
      <circle cx={fx} cy={fy} r="2.4" fill={lit && site.event ? tone : "var(--rr-ink)"} />
      <g transform={`translate(${fx} ${n(fy - 18 * size)}) scale(${n(size)}) translate(${-w / 2} ${-h})`}>
        <path d={`M${w} 3l5 -4v${h - 2}l-5 3z`} fill="var(--rr-shade)" stroke="var(--rr-ink)" strokeOpacity=".6" strokeWidth=".8" />
        <rect width={w} height={h} fill="var(--rr-paper)" stroke={found && site.event ? tone : "var(--rr-ink)"} strokeWidth={found && site.event ? 1.8 : 1} />
        <path d={`M0 11H${w}`} stroke="var(--rr-ink)" strokeOpacity=".4" />
        {[6, 11, 16].map((x) => <circle key={x} cx={x} cy="5.5" r="1.4" fill="var(--rr-mute)" />)}
        {bar(24, 5.5, w - 32, 0.12, 4)}
        {site.event?.kind === "price" ? (
          <>
            {[["Free", "$0"], ["Pro", found ? "$14" : "$20"], ["Business", "$35"]].map(([name, price], i) => (
              <g key={name} transform={`translate(${6 + i * 33} 18)`}>
                <rect width="30" height="51" fill={i === 1 && found ? "color-mix(in srgb, var(--rr-red) 14%, transparent)" : "none"} stroke={i === 1 && found ? tone : "var(--rr-ink)"} strokeOpacity={i === 1 && found ? 1 : 0.25} />
                <text x="4" y="11" fontSize="6.4" className="rr-mute">{name}</text>
                <text x="4" y="25" fontSize="12" className="rr-m" fontWeight="600" letterSpacing="-.05em" fill={i === 1 && found ? tone : "var(--rr-ink)"}>{price}</text>
                {bar(4, 33, 20, 0.2, 1.8)}{bar(4, 38, 16, 0.2, 1.8)}{bar(4, 43, 19, 0.2, 1.8)}
              </g>
            ))}
          </>
        ) : site.page === "pricing" ? (
          [0, 1, 2].map((i) => <g key={i} transform={`translate(${6 + i * 23} 17)`}><rect width="20" height="33" fill="none" stroke="var(--rr-ink)" strokeOpacity=".25" />{bar(4, 8, 9, 0.5, 3.4)}{bar(4, 16, 12, 0.2, 1.8)}{bar(4, 21, 9, 0.2, 1.8)}{bar(4, 26, 11, 0.2, 1.8)}</g>)
        ) : site.page === "changelog" ? (
          (site.event ? [0, 1, 2, 3] : [0, 1, 2]).map((i) => {
            const hot = Boolean(site.event) && i === 0 && found;
            return <g key={i} transform={`translate(9 ${21 + i * 14})`}>{i > 0 && <path d="M2 -11v8" stroke="var(--rr-ink)" strokeOpacity=".3" />}<circle cx="2" r="2.4" fill={hot ? tone : "none"} stroke={hot ? tone : "var(--rr-mute)"} />{hot ? <text x="10" y="3" fontSize="8" className="rr-m" fontWeight="600" fill={tone}>New: sync (beta)</text> : bar(10, 0, [62, 44, 54, 38][i]! * (w / 108))}</g>;
          })
        ) : (
          <>
            <rect x="7" y="18" width={w * 0.28} height={h - 26} fill="var(--rr-ink)" fillOpacity=".1" />
            {bar(w * 0.43, 23, w * 0.46, found && site.event ? 1 : 0.5, 4.5, found && site.event ? tone : "var(--rr-ink)")}
            {bar(w * 0.43, 32, w * 0.48, 0.22, 2)}{bar(w * 0.43, 38, w * 0.4, 0.22, 2)}{bar(w * 0.43, 44, w * 0.45, 0.22, 2)}
          </>
        )}
      </g>
      {site.event && found && !compact && (
        <g className="rr-fade" stroke="var(--rr-paper)" strokeWidth="5" paintOrder="stroke" strokeLinejoin="round" textAnchor={left ? "start" : "end"}>
          {(() => {
            const x = n(fx + ((left ? -1 : 1) * w * size) / 2);
            const y = n(fy - (18 + h) * size - 10);
            return <text x={x} y={y} fontSize="15" fontWeight="600" fill="var(--rr-ink)">{site.event.title}</text>;
          })()}
        </g>
      )}
    </g>
  );
}
