"use client";

import { useRef, useState } from "react";
import { Figure, n, path, PlayButton, type Pt } from "./frame";
import { useFrames, useStage } from "./motion";

type Kind = "price" | "launch" | "funding";
type Contact = {
  id: string;
  name: string;
  /** Degrees clockwise from the top, and the ring: the kind of page the change was read from. */
  bearing: number;
  ring: 0 | 1 | 2;
  event?: { kind: Kind; title: string; figure: string; detail: string };
  status: string;
};

const CX = 600;
const CY = 372;
const RINGS = [132, 214, 296] as const;
const RING_NAMES = ["PRICING", "CHANGELOG", "NEWS"] as const;
const BEZEL = 326;
const SWEEP_SECONDS = 14;
const REST = 79;

// Scribely is the recorded sample competitor. The others are unnamed stand-ins; their launch and
// funding figures are the defaults of the app's own "Stage a change" form.
const CONTACTS: Contact[] = [
  { id: "f", name: "Competitor F", bearing: 17, ring: 2, status: "no change" },
  { id: "scribely", name: "Scribely", bearing: 62, ring: 0, status: "1 page changed", event: { kind: "price", title: "Pricing change", figure: "$20 → $14", detail: "Pro plan, per seat, Dec 13" } },
  { id: "e", name: "Competitor E", bearing: 101, ring: 1, status: "no change" },
  { id: "c", name: "Competitor C", bearing: 144, ring: 2, status: "1 page changed", event: { kind: "funding", title: "Funding round", figure: "$50M", detail: "read from a news item" } },
  { id: "d", name: "Competitor D", bearing: 217, ring: 1, status: "no change" },
  { id: "g", name: "Competitor G", bearing: 248, ring: 2, status: "page not fetched" },
  { id: "b", name: "Competitor B", bearing: 301, ring: 1, status: "1 page changed", event: { kind: "launch", title: "Feature launch", figure: "Action-item sync", detail: "overlaps our core product" } },
];

const at = (bearing: number, r: number): Pt => {
  const a = (bearing * Math.PI) / 180;
  return [n(CX + r * Math.sin(a)), n(CY - r * Math.cos(a))];
};
const colour: Record<Kind, string> = { price: "var(--rr-red)", launch: "var(--rr-blue)", funding: "var(--rr-amber)" };

/** Each kind of event has its own shape as well as its own colour. */
export function EventMark({ kind, x, y, size = 5 }: { kind: Kind; x: number; y: number; size?: number }) {
  const s = size;
  if (kind === "price") return <path d={`M${x - s} ${y - s * 0.8}h${2 * s}L${x} ${y + s}z`} fill={colour[kind]} />;
  if (kind === "launch") return <path d={`M${x} ${y - s * 1.2}L${x + s * 1.2} ${y}L${x} ${y + s * 1.2}L${x - s * 1.2} ${y}z`} fill={colour[kind]} />;
  return <circle cx={x} cy={y} r={s} fill="none" stroke={colour[kind]} strokeWidth={s * 0.7} />;
}

/** A competitor's page in miniature. What is drawn inside follows the kind of page being read. */
function Site({ contact, x, y, lit }: { contact: Contact; x: number; y: number; lit: boolean }) {
  const big = Boolean(contact.event);
  const w = big ? 104 : 72;
  const h = big ? 72 : 50;
  const lost = contact.status === "page not fetched";
  const tone = contact.event ? colour[contact.event.kind] : "var(--rr-ink)";
  const line = (lx: number, ly: number, lw: number, o = 0.28) => <path d={`M${lx} ${ly}h${lw}`} stroke="var(--rr-ink)" strokeWidth="2" opacity={o} />;
  const top = big ? 14 : 11;
  return (
    <g transform={`translate(${(x - w / 2).toFixed(2)} ${(y - h / 2).toFixed(2)})`}>
      <rect x="4" y="5" width={w} height={h} rx="3" fill="var(--rr-ink)" opacity=".06" />
      <rect className="rr-site" width={w} height={h} rx="3" fill="var(--rr-paper)" stroke={lit || big ? tone : "var(--rr-mute)"} strokeWidth={lit ? 1.75 : 1} strokeDasharray={lost ? "3 3" : undefined} />
      <path d={`M0 ${top}h${w}`} stroke="var(--rr-hair)" />
      {[7, 12, 17].map((cx) => <circle key={cx} cx={cx} cy={top / 2} r="1.4" fill="var(--rr-mute)" opacity=".7" />)}
      <path d={`M26 ${top / 2}h${w - 34}`} stroke="var(--rr-hair)" strokeWidth={big ? 5 : 4} />
      {lost ? (
        <path d={`M${w / 2 - 5} ${h / 2}l10 10m0-10l-10 10`} stroke="var(--rr-mute)" strokeWidth="1.25" />
      ) : contact.ring === 0 ? (
        [0, 1, 2].map((i) => (
          <g key={i} transform={`translate(${8 + i * 30} 22)`}>
            <rect width="27" height="42" fill={i === 1 ? "color-mix(in srgb, var(--rr-red) 12%, transparent)" : "none"} stroke={i === 1 ? "var(--rr-red)" : "var(--rr-hair)"} />
            {line(5, 8, 11)}
            <path d="M5 17h15" stroke={i === 1 ? "var(--rr-red)" : "var(--rr-ink)"} strokeWidth="4" opacity={i === 1 ? 1 : 0.45} />
            {line(5, 26, 17, 0.16)}{line(5, 31, 14, 0.16)}{line(5, 36, 16, 0.16)}
          </g>
        ))
      ) : contact.ring === 1 ? (
        (big ? [0, 1, 2, 3] : [0, 1, 2]).map((i) => {
          const ly = top + 10 + i * (big ? 13 : 11);
          const hot = big && i === 0;
          return (
            <g key={i}>
              <circle cx="11" cy={ly} r="2" fill={hot ? tone : "none"} stroke={hot ? tone : "var(--rr-mute)"} />
              <path d={`M11 ${ly + 3}v${i < (big ? 3 : 2) ? (big ? 7 : 5) : 0}`} stroke="var(--rr-hair)" />
              <path d={`M19 ${ly}h${[0.66, 0.5, 0.6, 0.4][i]! * w}`} stroke={hot ? tone : "var(--rr-ink)"} strokeWidth={hot ? 4 : 2} opacity={hot ? 1 : 0.25} />
            </g>
          );
        })
      ) : (
        <>
          <rect x="8" y={top + 7} width={w * 0.26} height={h - top - 14} fill="var(--rr-hair)" />
          <path d={`M${w * 0.42} ${top + 11}h${w * 0.48}`} stroke={big ? tone : "var(--rr-ink)"} strokeWidth="4" opacity={big ? 1 : 0.4} />
          {line(w * 0.42, top + 20, w * 0.42, 0.2)}{line(w * 0.42, top + 26, w * 0.46, 0.2)}{big && line(w * 0.42, top + 32, w * 0.3, 0.2)}
        </>
      )}
    </g>
  );
}

const NOTES: Record<string, { leader: Pt[]; x: number; y: number; end?: boolean }> = {
  scribely: { leader: [[770, 300], [898, 172], [940, 172]], x: 952, y: 148 },
  c: { leader: [[828, 618], [898, 572], [940, 572]], x: 952, y: 548 },
  b: { leader: [[364, 246], [300, 182], [262, 182]], x: 250, y: 158, end: true },
};

export function RadarFigure() {
  const stage = useStage();
  const [playing, setPlaying] = useState(true);
  const [held, setHeld] = useState<string | null>(null);
  const [last, setLast] = useState({ index: 1, sweep: 0 });
  const beam = useRef<SVGGElement>(null);
  const readout = useRef<SVGTextElement>(null);
  const bearing = useRef(REST);
  const running = stage.active && playing && !stage.reduced;

  useFrames(running, (seconds) => {
    const from = bearing.current;
    const to = from + (seconds * 360) / SWEEP_SECONDS;
    const passed = CONTACTS.findIndex((c) => (c.bearing > from && c.bearing <= to) || (c.bearing + 360 > from && c.bearing + 360 <= to));
    if (passed >= 0) setLast((s) => ({ index: passed, sweep: s.sweep + 1 }));
    bearing.current = to % 360;
    beam.current?.setAttribute("transform", `rotate(${bearing.current.toFixed(2)} ${CX} ${CY})`);
    if (readout.current) readout.current.textContent = `BEARING ${String(Math.floor(bearing.current)).padStart(3, "0")}°`;
  });

  const shown = CONTACTS.find((c) => c.id === held) ?? CONTACTS[last.index]!;
  const k = stage.compact ? 1.75 : 1;
  const [sx, sy] = at(shown.bearing, RINGS[shown.ring]);

  return (
    <Figure
      stage={stage}
      id="figure-radar"
      number="01"
      title="Autonomous competitor monitoring"
      lead="Every Monday at 07:00 Pacific the agent reads each competitor's pricing page, changelog and news, and compares them with last week's copy. Each ring is one of those three kinds of page."
      note="Illustration. Scribely is the fictional competitor in the app's recorded sample; the other six are stand-ins."
      tools={!stage.reduced && <PlayButton playing={playing} onToggle={() => setPlaying(!playing)} what="the radar sweep" />}
    >
      <svg viewBox={stage.compact ? "246 18 708 708" : "0 0 1200 744"} className="rr-svg" role="group" aria-label="A radar with seven competitor websites on three rings. Three have changed: a price cut, a feature launch and a funding round.">
        <defs>
          <pattern id="rr-dots" width="16" height="16" patternUnits="userSpaceOnUse"><circle cx="8" cy="8" r=".8" fill="var(--rr-ink)" opacity=".17" /></pattern>
          <clipPath id="rr-scope"><circle cx={CX} cy={CY} r={BEZEL - 10} /></clipPath>
        </defs>
        {/* ground: coordinate paper outside, clean scope inside */}
        <rect width="1200" height="744" fill="url(#rr-dots)" />
        <circle cx={CX} cy={CY} r={BEZEL + 20} fill="var(--rr-paper)" />
        <g clipPath="url(#rr-scope)">
          <circle cx={CX} cy={CY} r={RINGS[2]} fill="var(--rr-ink)" opacity=".018" />
          <circle cx={CX} cy={CY} r={RINGS[1]} fill="var(--rr-ink)" opacity=".022" />
          <circle cx={CX} cy={CY} r={RINGS[0]} fill="var(--rr-ink)" opacity=".028" />
        </g>
        {RINGS.map((r, i) => (
          <g key={r}>
            <circle className="rr-ring" style={{ transitionDelay: `${i * 120}ms` }} cx={CX} cy={CY} r={r} fill="none" stroke="var(--rr-ink)" strokeWidth="1" strokeDasharray={i === 1 ? "2 5" : undefined} opacity={i === 1 ? 0.5 : 0.24} pathLength={i === 1 ? undefined : 1} />
            {Array.from({ length: 24 }, (_, t) => <path key={t} d={path([at(t * 15, r - 2.5), at(t * 15, r + 2.5)])} stroke="var(--rr-ink)" opacity=".35" />)}
          </g>
        ))}
        {[46, 86].map((r) => <circle key={r} cx={CX} cy={CY} r={r} fill="none" stroke="var(--rr-hair)" strokeDasharray="1 6" />)}
        <path d={`M${CX - BEZEL} ${CY}H${CX + BEZEL}M${CX} ${CY - BEZEL}V${CY + BEZEL}`} stroke="var(--rr-hair)" />
        <path d={path([at(45, 46), at(45, BEZEL)]) + path([at(135, 46), at(135, BEZEL)]) + path([at(225, 46), at(225, BEZEL)]) + path([at(315, 46), at(315, BEZEL)])} stroke="var(--rr-hair)" strokeDasharray="2 6" />
        {/* bezel */}
        {Array.from({ length: 120 }, (_, i) => (
          <path key={i} d={path([at(i * 3, BEZEL), at(i * 3, BEZEL + (i % 10 === 0 ? 10 : i % 5 === 0 ? 7 : 4))])} stroke="var(--rr-ink)" opacity={i % 10 === 0 ? 0.8 : 0.3} />
        ))}
        <circle cx={CX} cy={CY} r={BEZEL} fill="none" stroke="var(--rr-ink)" opacity=".5" />
        {!stage.compact && [30, 60, 120, 150, 210, 240, 300, 330].map((b) => {
          const [x, y] = at(b, BEZEL + 21);
          return <text key={b} x={x} y={y + 3} className="rr-m rr-mute" fontSize="9.5" textAnchor="middle">{String(b).padStart(3, "0")}</text>;
        })}

        {/* the sweep: a trail of thin sectors, then the line itself */}
        <g ref={beam} transform={`rotate(${REST} ${CX} ${CY})`} pointerEvents="none">
          {Array.from({ length: 22 }, (_, i) => {
            const a = at(-i * 2.4, BEZEL - 1);
            const b = at(-(i + 1) * 2.4, BEZEL - 1);
            return <path key={i} d={`M${CX} ${CY}L${a[0].toFixed(2)} ${a[1].toFixed(2)}A${BEZEL - 1} ${BEZEL - 1} 0 0 0 ${b[0].toFixed(2)} ${b[1].toFixed(2)}z`} fill="var(--rr-blue)" opacity={0.15 * (1 - i / 22) ** 1.6} />;
          })}
          <path d={`M${CX} ${CY - 30}V${CY - BEZEL}`} stroke="var(--rr-blue)" strokeWidth="1.5" />
          <path d={`M${CX - 4} ${CY - BEZEL - 12}h8l-4 8z`} fill="var(--rr-blue)" />
        </g>

        {RING_NAMES.map((name, i) => (
          <g key={name} transform={`translate(${CX} ${CY + RINGS[i]!})`}>
            <rect x={-name.length * 3.6 * k - 6} y={-8 * k} width={name.length * 7.2 * k + 12} height={16 * k} fill="var(--rr-paper)" />
            <text className="rr-m rr-mute" fontSize={10 * k} textAnchor="middle" y={3.5 * k} letterSpacing=".08em">{name}</text>
          </g>
        ))}

        {/* us, at the centre */}
        <circle cx={CX} cy={CY} r="30" fill="var(--rr-paper)" stroke="var(--rr-ink)" />
        <path d={`M${CX - 17} ${CY - 9}L${CX + 11} ${CY + 10}`} stroke="var(--rr-ink)" strokeWidth="1.75" />
        <path d={`M${CX - 17} ${CY - 13}V${CY + 10}H${CX + 17}`} fill="none" stroke="var(--rr-ink)" />
        <circle cx={CX + 11} cy={CY + 10} r="3" fill="var(--rr-ink)" />

        {CONTACTS.map((c) => {
          const [x, y] = at(c.bearing, RINGS[c.ring]);
          const lit = shown.id === c.id;
          return (
            <g key={c.id} className="rr-contact" tabIndex={0} role="img" aria-label={`${c.name}: ${c.event ? `${c.event.title}, ${c.event.figure}` : c.status}`} onPointerEnter={() => setHeld(c.id)} onPointerLeave={() => setHeld(null)} onFocus={() => setHeld(c.id)} onBlur={() => setHeld(null)}>
              <Site contact={c} x={x} y={y} lit={lit} />
              {c.event && <EventMark kind={c.event.kind} x={x + 50} y={y - 35} size={stage.compact ? 10 : 7} />}
            </g>
          );
        })}
        {/* lock-on brackets around whatever the sweep just read */}
        <g key={`${shown.id}-${last.sweep}`} className="rr-lock" style={{ transformOrigin: `${sx}px ${sy}px` }} pointerEvents="none">
          {[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([dx, dy]) => {
            const px = sx + dx! * (shown.event ? 64 : 46);
            const py = sy + dy! * (shown.event ? 47 : 34);
            return <path key={`${dx}${dy}`} d={`M${px} ${py - dy! * 10}V${py}H${px - dx! * 10}`} fill="none" stroke="var(--rr-ink)" strokeWidth="1.5" />;
          })}
        </g>

        {!stage.compact && (
          <>
            {CONTACTS.filter((c) => c.event).map((c) => {
              const note = NOTES[c.id]!;
              const event = c.event!;
              const anchor = note.end ? "end" : "start";
              return (
                <g key={c.id} className="rr-note" data-lit={shown.id === c.id ? "" : undefined}>
                  <path d={path(note.leader)} fill="none" stroke={colour[event.kind]} strokeWidth="1" />
                  <circle cx={note.leader[0]![0]} cy={note.leader[0]![1]} r="2.5" fill={colour[event.kind]} />
                  <text x={note.x} y={note.y} className="rr-m" fontSize="11" textAnchor={anchor} fill={colour[event.kind]}>{event.title}</text>
                  <text x={note.x} y={note.y + 31} className="rr-m" fontSize={event.figure.length > 10 ? 20 : 27} fontWeight="500" letterSpacing="-.03em" textAnchor={anchor} fill="var(--rr-ink)">{event.figure}</text>
                  <text x={note.x} y={note.y + 52} fontSize="13" textAnchor={anchor} fill="var(--rr-ink)">{c.name}</text>
                  <text x={note.x} y={note.y + 69} fontSize="12" textAnchor={anchor} className="rr-mute">{event.detail}</text>
                </g>
              );
            })}
            <g className="rr-m" fontSize="11">
              <text x="28" y="38" fill="var(--rr-ink)">MON 07:00 PT</text>
              <text x="28" y="55" className="rr-mute">0 7 * * 1</text>
              <text ref={readout} x="28" y="684" className="rr-mute">BEARING 079°</text>
              <text x="28" y="702" fill="var(--rr-ink)">{shown.name} / {RING_NAMES[shown.ring].toLowerCase()}</text>
              <text x="28" y="719" fill={shown.event ? colour[shown.event.kind] : "var(--rr-mute)"}>{shown.status}</text>
              <text x="1172" y="38" textAnchor="end" fill="var(--rr-ink)">7 WATCHED</text>
              <text x="1172" y="55" textAnchor="end" className="rr-mute">3 changed, 1 not fetched</text>
            </g>
          </>
        )}
      </svg>
      {stage.compact && (
        <div className="rr-radar-list">
          {CONTACTS.filter((c) => c.event).map((c) => (
            <button key={c.id} type="button" aria-pressed={held === c.id} onClick={() => setHeld(held === c.id ? null : c.id)}>
              <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden><EventMark kind={c.event!.kind} x={8} y={8} /></svg>
              <span>{c.name}<small>{c.event!.title}</small></span>
              <b>{c.event!.figure}</b>
            </button>
          ))}
        </div>
      )}
    </Figure>
  );
}
