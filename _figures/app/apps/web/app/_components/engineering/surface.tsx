"use client";

import { useMemo, useRef, useState } from "react";
import { cashLine } from "@/lib/figure-model";
import { crossing, gridOf, MAX_CUT, read, sensitivityRange, type Inputs, type Reading, type Vertex } from "@/lib/surface-model";
import { baselineOf } from "@engine/engine";
import type { Brief } from "@engine/schemas";
import { Figure, n, path, PlayButton, type Pt } from "../figures/frame";
import { useFrames, useStage, useTween } from "../figures/motion";
import { Tabs } from "./kit";

const START: Inputs = { cut: 0.3, sensitivity: 0.01, match: 0.5 };
const ACROSS = 20;
const DEEP = 12;
// The height axis, in months. Every height the controls can reach lies between them; a test checks it.
export const LOW = 11;
export const HIGH = 14;
const LEVELS = [11.25, 11.5, 11.75, 12, 12.25, 12.5, 12.75, 13, 13.25];
const VIEW = { yaw: -0.62, pitch: 0.5 };
const FLAT = { yaw: 0, pitch: Math.PI / 2 };

const percent = (v: number) => `${Number((v * 100).toFixed(1))}%`;
const points = (v: number) => `${Number((v * 100).toFixed(2))} ${Math.abs(v - 0.01) < 1e-9 ? "pt" : "pts"}`;
const height = (runway: number) => (runway - LOW) / (HIGH - LOW);
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

/** An orthographic camera over a unit box: cut to the right, sensitivity into the page, runway up. */
function camera(yaw: number, pitch: number) {
  const [c, s] = [Math.cos(yaw), Math.sin(yaw)];
  const flat = clamp((pitch - 0.9) / 0.6, 0, 1);
  const size = 400 + flat * 90;
  const at = ([x, y, z]: Vertex): Pt => [n(360 + (x * c - y * s) * size * 1.12), n(292 + (x * s + y * c) * size * Math.sin(pitch) - (z - 0.5) * 320 * Math.cos(pitch))];
  return { at, depth: (x: number, y: number) => x * s + y * c, farX: s > 0 ? -0.5 : 0.5, farY: c > 0 ? -0.5 : 0.5, flat };
}

export function SurfaceFigure({ brief }: { brief: Brief }) {
  const stage = useStage();
  const { profile, chains } = brief;
  const [low, high] = sensitivityRange(chains);
  const [at, setAt] = useState(START);
  const [view, setView] = useState(0);
  const [turn, setTurn] = useState(VIEW);
  const [playing, setPlaying] = useState(true);
  const [hover, setHover] = useState<Reading | null>(null);
  const clock = useRef(0);
  const svg = useRef<SVGSVGElement>(null);
  const drag = useRef<null | { kind: "point" } | { kind: "turn"; x: number; y: number; yaw: number; pitch: number }>(null);

  useFrames(stage.active && playing && !stage.reduced && view === 0, (seconds) => {
    clock.current += seconds;
    setTurn({ yaw: VIEW.yaw + 0.3 * Math.sin(clock.current * 0.32), pitch: VIEW.pitch + 0.05 * Math.sin(clock.current * 0.21) });
  });

  // The map is the same drawing seen from straight above, so changing view is a camera move.
  const [blend] = useTween([view], stage.reduced, 700);
  const cam = camera(turn.yaw + (FLAT.yaw - turn.yaw) * blend!, turn.pitch + (FLAT.pitch - turn.pitch) * blend!);

  const grid = useMemo(() => gridOf(brief, at.match, ACROSS, DEEP), [brief, at.match]);
  const base = useMemo(() => baselineOf(profile), [profile]);
  const here = read(profile, chains, at);
  const slices = useMemo(
    () => ({
      cut: grid.cuts.map((cut) => read(profile, chains, { ...at, cut })),
      sensitivity: grid.sensitivities.map((sensitivity) => read(profile, chains, { ...at, sensitivity })),
    }),
    [grid, profile, chains, at],
  );

  const X = (cut: number) => cut / MAX_CUT - 0.5;
  const Y = (sensitivity: number) => (sensitivity - low) / (high - low) - 0.5;
  const spot = (r: Reading): Vertex => [X(r.cut), Y(r.sensitivity), height(r.exact)];
  const line = (vertices: readonly Vertex[]) => path(vertices.map(cam.at));

  // Geometry that does not depend on the camera.
  const cells = useMemo(() => {
    const out: { corners: Vertex[]; tone: number; levels: { major: boolean; ends: [Vertex, Vertex]; level: number }[] }[] = [];
    for (let j = 0; j < DEEP; j++)
      for (let i = 0; i < ACROSS; i++) {
        const corners = ([[j, i], [j, i + 1], [j + 1, i + 1], [j + 1, i]] as const).map(([r, c]): Vertex => [c / ACROSS - 0.5, r / DEEP - 0.5, height(grid.rows[r]![c]!.exact)]);
        const mean = corners.reduce((s, v) => s + v[2], 0) / 4;
        const levels = LEVELS.flatMap((level) => {
          const ends = crossing(corners, height(level));
          return ends ? [{ level, ends, major: level % 0.5 === 0 }] : [];
        });
        out.push({ corners, tone: Math.round(5 + (1 - mean) * 30), levels });
      }
    return out;
  }, [grid]);
  const order = cells
    .map((cell) => ({ cell, depth: cam.depth((cell.corners[0]![0] + cell.corners[2]![0]) / 2, (cell.corners[0]![1] + cell.corners[2]![1]) / 2) }))
    .sort((a, b) => a.depth - b.depth);

  /** The place on the surface drawn closest to a pointer. */
  function under(event: React.PointerEvent): Inputs {
    const box = svg.current!.getBoundingClientRect();
    const px = ((event.clientX - box.left) / box.width) * 720;
    const py = ((event.clientY - box.top) / box.height) * 600;
    let best = { d: Infinity, cut: 0, sensitivity: low };
    for (let v = 0; v <= 30; v++)
      for (let u = 0; u <= 60; u++) {
        const [fi, fj] = [(u / 60) * ACROSS, (v / 30) * DEEP];
        const [i, j] = [Math.min(ACROSS - 1, Math.floor(fi)), Math.min(DEEP - 1, Math.floor(fj))];
        const [a, b] = [fi - i, fj - j];
        const z = (r: number, c: number) => grid.rows[r]![c]!.exact;
        const exact = (z(j, i) * (1 - a) + z(j, i + 1) * a) * (1 - b) + (z(j + 1, i) * (1 - a) + z(j + 1, i + 1) * a) * b;
        const [sx, sy] = cam.at([u / 60 - 0.5, v / 30 - 0.5, height(exact)]);
        const d = (sx - px) ** 2 + (sy - py) ** 2;
        if (d < best.d) best = { d, cut: Number(((u / 60) * MAX_CUT).toFixed(2)), sensitivity: Number((low + ((high - low) * v) / 30).toFixed(4)) };
      }
    return { cut: best.cut, sensitivity: best.sensitivity, match: at.match };
  }
  const move = (event: React.PointerEvent) => {
    const held = drag.current;
    if (held?.kind === "point") return setAt(under(event));
    if (held?.kind === "turn") {
      if (view === 0) setTurn({ yaw: held.yaw + (event.clientX - held.x) * -0.007, pitch: clamp(held.pitch + (event.clientY - held.y) * 0.004, 0.36, 1) });
      return;
    }
    if (event.pointerType === "mouse") {
      const near = under(event);
      setHover(read(profile, chains, near));
    }
  };
  const grab = (event: React.PointerEvent, kind: "point" | "turn") => {
    event.stopPropagation();
    svg.current!.setPointerCapture(event.pointerId);
    setPlaying(false);
    setHover(null);
    drag.current = kind === "point" ? { kind } : { kind, x: event.clientX, y: event.clientY, ...turn };
  };
  const shift = (yaw: number) => (setPlaying(false), setTurn((t) => ({ ...t, yaw: t.yaw + yaw })));

  const { farX, farY } = cam;
  const [nearX, nearY] = [-farX, -farY];
  const solid = 1 - cam.flat;
  const plane = height(grid.rows[0]![0]!.exact); // with no cut, the surface is the baseline
  const point = spot(here);
  const [px, py] = cam.at(point);
  const ceiling: Vertex = [point[0], point[1], plane];
  const [, ceilingY] = cam.at(ceiling);
  const tick = (a: Vertex, dx: number, dy: number): Pt => {
    const [x, y] = cam.at(a);
    return [n(x + dx), n(y + dy)];
  };
  // The upright axis goes on whichever side corner is further left.
  const corner: [number, number] = cam.at([farX, nearY, 0])[0] < cam.at([nearX, farY, 0])[0] ? [farX, nearY] : [nearX, farY];
  const lost = base.runway - here.runway;
  const cx = (month: number) => n(30 + (month / 15) * 330);
  const cy = (cash: number) => n(150 - (cash / profile.cash) * 128);
  const cash = (values: readonly number[], runway: number) => path(cashLine(values, runway).map(([m, v]) => [cx(m), cy(v)] as const));
  const fs = stage.compact ? 17 : 12;
  /** A label beside an edge of the floor, pushed straight out from the middle of it so it clears the box from any angle. */
  const outside = (a: Vertex, middle: Vertex, by: number) => {
    const [ox, oy] = cam.at([0, 0, 0]);
    const [mx, my] = cam.at(middle);
    const far = Math.hypot(mx - ox, my - oy) || 1;
    const [dx, dy] = [(mx - ox) / far, (my - oy) / far];
    const [x, y] = cam.at(a);
    return { x: n(x + dx * by), y: n(y + dy * by + 4), textAnchor: dx > 0.4 ? ("start" as const) : dx < -0.4 ? ("end" as const) : ("middle" as const) };
  };
  const cutEdge: Vertex = [0, nearY, 0];
  const sensitivityEdge: Vertex = [nearX, 0, 0];
  const right = cam.at(sensitivityEdge)[0] > 360;
  const away = stage.compact ? 62 : 48;

  return (
    <Figure
      stage={stage}
      id="eng-surface"
      number="07"
      title="Every answer the price rule can give"
      lead="How much runway a price cut costs depends on how big it is and how sensitive customers are. Neither is known exactly, so the figure shows the whole range. Drag the point across it, or drag the space around it to turn the view."
      note={`Each corner of the mesh is one run of the engine on the fictional sample company: ${(ACROSS + 1) * (DEEP + 1)} runs, repeated when you change how much is matched. Heights are drawn before the engine's last rounding, to one decimal. The results follow from assumptions and are not a forecast.`}
      tools={
        <>
          {view === 0 && !stage.reduced && <PlayButton playing={playing} onToggle={() => setPlaying(!playing)} what="the slow turn" />}
          <Tabs label="View" names={["Surface", "Map"]} value={view} onPick={setView} />
        </>
      }
    >
      <div className="en-split en-surface">
        <svg
          ref={svg}
          viewBox="0 0 720 600"
          className="rr-svg en-turn"
          role="group"
          tabIndex={0}
          aria-label={`Surface of remaining runway. At a ${percent(at.cut)} cut and ${points(at.sensitivity)} of growth lost per 10%, runway is ${here.runway} months. Left and right arrows turn the view; the sliders move the point.`}
          onPointerDown={(e) => grab(e, view === 0 ? "turn" : "point")}
          onPointerMove={move}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
          onPointerLeave={() => setHover(null)}
          onKeyDown={(e) => {
            if (view !== 0 || (e.key !== "ArrowLeft" && e.key !== "ArrowRight")) return;
            e.preventDefault();
            shift(e.key === "ArrowLeft" ? 0.12 : -0.12);
          }}
        >
          {/* floor, the two far walls, and the level lines dropped onto the floor */}
          <g fill="none" stroke="var(--rr-ink)" opacity={n(solid)}>
            <path d={`${line([[-0.5, -0.5, 0], [0.5, -0.5, 0], [0.5, 0.5, 0], [-0.5, 0.5, 0]])}z`} fill="var(--rr-shade)" fillOpacity=".5" strokeOpacity=".5" />
            <path strokeOpacity=".13" d={Array.from({ length: 7 }, (_, i) => line([[i / 6 - 0.5, -0.5, 0], [i / 6 - 0.5, 0.5, 0]]) + line([[i / 6 - 0.5, farY, 0], [i / 6 - 0.5, farY, 1]])).join("")} />
            <path strokeOpacity=".13" d={[0, 1, 2, 3].map((i) => line([[-0.5, i / 3 - 0.5, 0], [0.5, i / 3 - 0.5, 0]]) + line([[farX, i / 3 - 0.5, 0], [farX, i / 3 - 0.5, 1]])).join("")} />
            <path strokeOpacity=".13" d={[1, 2, 3, 4, 5, 6].map((i) => line([[farX, nearY, i / 6], [farX, farY, i / 6], [nearX, farY, i / 6]])).join("")} />
            <path strokeOpacity=".5" d={line([[farX, farY, 0], [farX, farY, 1]]) + line([[farX, nearY, 0], [farX, nearY, 1], [farX, farY, 1], [nearX, farY, 1], [nearX, farY, 0]])} />
            <path stroke="var(--rr-blue)" strokeOpacity=".45" strokeWidth=".9" d={cells.flatMap((c) => c.levels.filter((l) => l.major).map((l) => line(l.ends.map(([x, y]): Vertex => [x, y, 0])))).join("")} />
            {/* the two sections through the point, cast on the walls */}
            <path stroke="var(--rr-blue)" strokeWidth="1.2" strokeDasharray="4 3" d={line(slices.cut.map((r): Vertex => [X(r.cut), farY, height(r.exact)]))} />
            <path stroke="var(--rr-blue)" strokeWidth="1.2" strokeDasharray="4 3" d={line(slices.sensitivity.map((r): Vertex => [farX, Y(r.sensitivity), height(r.exact)]))} />
          </g>

          {/* the surface, back to front */}
          <g strokeLinejoin="round">
            {order.map(({ cell }, i) => (
              <g key={i}>
                <path d={`${line(cell.corners)}z`} fill={`color-mix(in srgb, var(--rr-blue) ${cell.tone}%, var(--rr-paper))`} stroke="var(--rr-blue)" strokeOpacity=".34" strokeWidth=".7" />
                {cell.levels.length > 0 && <path d={cell.levels.map((l) => line(l.ends)).join("")} fill="none" stroke="var(--rr-blue)" strokeWidth={cell.levels.some((l) => l.major) ? 1.7 : 0.8} strokeLinecap="round" />}
              </g>
            ))}
          </g>
          <path d={line(grid.rows.map((r) => spot(r[0]!)))} fill="none" stroke="var(--rr-ink)" strokeWidth="2.4" />
          <path d={line(slices.cut.map(spot)) + line(slices.sensitivity.map(spot))} fill="none" stroke="var(--rr-ink)" strokeWidth="1.1" />

          {/* the runway with no cut, as a level plane */}
          <g opacity={n(solid)}>
            <path d={`${line([[-0.5, -0.5, plane], [0.5, -0.5, plane], [0.5, 0.5, plane], [-0.5, 0.5, plane]])}z`} fill="none" stroke="var(--rr-ink)" strokeOpacity=".7" strokeDasharray="6 4" />
            <path d={line([ceiling, point])} stroke="var(--rr-red)" strokeWidth="2" />
            <path d={line([[ceiling[0] - 0.03, ceiling[1], ceiling[2]], [ceiling[0] + 0.03, ceiling[1], ceiling[2]]])} stroke="var(--rr-red)" strokeWidth="2" />
            <path d={line([point, [point[0], point[1], 0]]) + line([[point[0], nearY, 0], [point[0], point[1], 0], [nearX, point[1], 0]])} fill="none" stroke="var(--rr-ink)" strokeOpacity=".55" strokeDasharray="2 3" />
          </g>

          {/* scales */}
          <g fontSize={fs} className="rr-m rr-mute">
            {[0, 0.2, 0.4, 0.6].map((v) => <text key={v} {...outside([X(v), nearY, 0], cutEdge, 16)}>{percent(v)}</text>)}
            {[0.005, 0.01, 0.015, 0.02].map((v) => <text key={v} {...outside([nearX, Y(v), 0], sensitivityEdge, 14)}>{Number((v * 100).toFixed(1))}</text>)}
            <g opacity={n(solid)}>
              {[11, 12, 13, 14].map((v) => {
                const [x, y] = tick([corner[0], corner[1], height(v)], -10, v === LOW ? -6 : 4);
                return <text key={v} x={x} y={y} textAnchor="end">{v}</text>;
              })}
            </g>
          </g>
          <g fontSize={fs + 1} fill="var(--rr-ink)">
            {(() => {
              // Side-on, a title goes on two lines and is kept inside the drawing.
              const room = stage.compact ? 118 : 84;
              const titled = (edge: Vertex) => {
                const label = outside(edge, edge, away);
                return { ...label, x: label.textAnchor === "start" ? Math.min(label.x, 720 - room) : label.textAnchor === "end" ? Math.max(label.x, room) : label.x };
              };
              const across = titled(cutEdge);
              const beside = titled(sensitivityEdge);
              const [zx, zy] = tick([corner[0], corner[1], 1], -24, stage.compact ? -34 : -30);
              return (
                <>
                  {across.textAnchor === "middle" ? (
                    <text {...across}>Competitor&apos;s price cut</text>
                  ) : (
                    <text {...across}><tspan x={across.x}>Competitor&apos;s</tspan><tspan x={across.x} dy="1.25em">price cut</tspan></text>
                  )}
                  {cam.flat < 0.5 ? (
                    <text {...beside}><tspan x={beside.x}>Growth lost</tspan><tspan x={beside.x} dy="1.25em">per 10% cut, pts</tspan></text>
                  ) : (
                    <text transform={`translate(${right ? 694 : 26} 292) rotate(${right ? 90 : -90})`} textAnchor="middle">Growth lost per 10% cut, pts</text>
                  )}
                  <text x={zx} y={zy} opacity={n(solid)}>Months of runway</text>
                </>
              );
            })()}
          </g>
          {/* on the map the level lines carry their own values */}
          {cam.flat > 0.9 && (
            <g className="rr-m" fontSize={fs} textAnchor="middle">
              {LEVELS.filter((l) => l % 0.5 === 0).map((level) => {
                const hit = cells.slice(5 * ACROSS, 6 * ACROSS).flatMap((c) => c.levels).find((l) => l.level === level);
                if (!hit) return null;
                const [x, y] = cam.at(hit.ends[0]);
                return <text key={level} x={x} y={y + 4} stroke="var(--rr-paper)" strokeWidth="5" paintOrder="stroke" fill="var(--rr-blue)">{level}</text>;
              })}
            </g>
          )}

          {hover && !drag.current && (() => {
            const [x, y] = cam.at(spot(hover));
            const left = x > 520;
            return (
              <g pointerEvents="none" fontSize="12">
                <circle cx={x} cy={y} r="4" fill="var(--rr-paper)" stroke="var(--rr-blue)" strokeWidth="1.5" />
                <g transform={`translate(${left ? x - 166 : x + 14} ${y - 62})`}>
                  <rect width="152" height="54" rx="2" fill="var(--rr-paper)" stroke="var(--rr-ink)" />
                  <text x="10" y="21" className="rr-m" fontWeight="600" fill="var(--rr-ink)">{hover.runway.toFixed(1)} months</text>
                  <text x="10" y="41" className="rr-m rr-mute" fontSize="11">{percent(hover.cut)} cut, {points(hover.sensitivity)}</text>
                </g>
              </g>
            );
          })()}

          <g className="en-grab" onPointerDown={(e) => grab(e, "point")}>
            <circle cx={px} cy={py} r={stage.compact ? 34 : 24} fill="transparent" />
            <circle cx={px} cy={py} r="11" fill="var(--rr-red)" fillOpacity=".16" />
            <circle cx={px} cy={py} r="6" fill="var(--rr-red)" stroke="var(--rr-paper)" strokeWidth="2" />
          </g>
          {lost > 0 && solid > 0.5 && (
            <text x={px + 12} y={n((ceilingY + py) / 2 + 4)} className="rr-m" fontSize={fs + 2} fontWeight="600" fill="var(--rr-red)" stroke="var(--rr-paper)" strokeWidth="4" paintOrder="stroke" pointerEvents="none">−{lost.toFixed(1)}</text>
          )}
        </svg>

        <div className="en-readout">
          <p className="en-answer" aria-live="polite"><b>{here.runway.toFixed(1)}</b> months, was {base.runway}</p>
          <svg viewBox="0 0 380 178" className="rr-svg" role="img" aria-label={`Cash by month. It reaches zero after ${here.runway} months, against ${base.runway} with no cut.`}>
            {[0, 1, 2, 3, 4].map((m) => <path key={m} d={`M30 ${cy(m * 1e6)}H366`} stroke="var(--rr-hair)" />)}
            {[2, 4].map((m) => <text key={m} x="24" y={cy(m * 1e6) + 4} textAnchor="end" fontSize="11" className="rr-m rr-mute">${m}m</text>)}
            {[0, 3, 6, 9, 12, 15].map((m) => <text key={m} x={cx(m)} y="168" textAnchor="middle" fontSize="11" className="rr-m rr-mute">{m}</text>)}
            <path d={`${cash(here.cash, here.runway)}L${cx(0)} ${cy(0)}z`} fill="var(--rr-blue)" fillOpacity=".08" />
            <path d={cash(base.cash, base.runway)} fill="none" stroke="var(--rr-ink)" strokeOpacity=".6" strokeWidth="1.5" strokeDasharray="5 4" />
            <path d={cash(here.cash, here.runway)} fill="none" stroke="var(--rr-blue)" strokeWidth="2.4" />
            <path d={`M30 150H366`} stroke="var(--rr-ink)" />
            <circle cx={cx(base.runway)} cy="150" r="3.5" fill="var(--rr-paper)" stroke="var(--rr-ink)" />
            <circle cx={cx(here.runway)} cy="150" r="4.5" fill="var(--rr-red)" />
          </svg>
          <p className="en-worked">
            g − c = {percent(profile.monthlyGrowth)} × (1 − {n(at.cut)} × {n(at.match)}) − {n(at.cut * 10)} × {points(at.sensitivity)} − {percent(profile.monthlyChurn)} = <b>{percent(here.growth)}</b> a month
          </p>
          <div className="en-dials">
            <Dial id="eng-s-cut" label="Competitor's price cut" shown={percent(at.cut)} min={0} max={MAX_CUT} step={0.01} value={at.cut} onChange={(cut) => setAt({ ...at, cut })} />
            <Dial id="eng-s-sens" label="Growth lost per 10% cut" shown={points(at.sensitivity)} min={low} max={high} step={0.0005} value={at.sensitivity} onChange={(sensitivity) => setAt({ ...at, sensitivity })} />
            <Dial id="eng-s-match" label="Share of the cut we match" shown={percent(at.match)} min={0} max={1} step={0.05} value={at.match} onChange={(match) => setAt({ ...at, match })} />
          </div>
          <button type="button" className="rr-button" onClick={() => setAt(START)}>Back to the sample: 30% cut</button>
        </div>
      </div>
      <details className="en-table">
        <summary>The same values as a table</summary>
        <div>
          <table>
            <caption>Months of runway when we match {percent(at.match)} of the cut</caption>
            <thead><tr><th scope="col">Growth lost per 10%</th>{[0, 4, 8, 12, 16, 20].map((i) => <th key={i} scope="col">{percent(grid.cuts[i]!)} cut</th>)}</tr></thead>
            <tbody>{[0, 4, 8, 12].map((j) => <tr key={j}><th scope="row">{points(grid.sensitivities[j]!)}</th>{[0, 4, 8, 12, 16, 20].map((i) => <td key={i}>{grid.rows[j]![i]!.runway.toFixed(1)}</td>)}</tr>)}</tbody>
          </table>
        </div>
      </details>
    </Figure>
  );
}

export function Dial({ id, label, shown, onChange, ...range }: { id: string; label: string; shown: string; min: number; max: number; step: number; value: number; onChange: (v: number) => void }) {
  return (
    <p className="en-dial">
      <label htmlFor={id}>{label}<output>{shown}</output></label>
      <input id={id} type="range" {...range} onChange={(e) => onChange(+e.target.value)} aria-valuetext={shown} />
    </p>
  );
}
