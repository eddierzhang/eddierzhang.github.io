"use client";

import type { ReactNode } from "react";
import type { Stage } from "./motion";

/** The shared setting of every figure: number, title, one short explanation, then the drawing. */
export function Figure({ stage, id, number, title, lead, note, tools, children }: {
  stage: Stage;
  id: string;
  number: string;
  title: string;
  lead: ReactNode;
  /** What is sample data or drawn for illustration. Shown under the drawing. */
  note: ReactNode;
  tools?: ReactNode;
  children: ReactNode;
}) {
  return (
    <figure id={id} aria-labelledby={`${id}-title`} className="rr-figure">
      <header className="rr-head">
        <p className="rr-num">{number}</p>
        <h2 id={`${id}-title`}>{title}</h2>
        <p className="rr-lead">{lead}</p>
      </header>
      <div ref={stage.ref} className="rr-stage" data-wait={stage.mounted && !stage.seen && !stage.reduced ? "" : undefined} data-compact={stage.compact ? "" : undefined}>
        {children}
      </div>
      <figcaption className="rr-foot">
        <span>{note}</span>
        {tools && <span className="rr-tools">{tools}</span>}
      </figcaption>
    </figure>
  );
}

export function PlayButton({ playing, onToggle, what }: { playing: boolean; onToggle: () => void; what: string }) {
  return (
    <button type="button" className="rr-button" onClick={onToggle} aria-label={`${playing ? "Pause" : "Play"} ${what}`}>
      <svg viewBox="0 0 10 10" width="9" height="9" aria-hidden>
        {playing ? <path d="M1.5 1v8M8.5 1v8" stroke="currentColor" strokeWidth="2.4" /> : <path d="M1 .5v9l8.5-4.5z" fill="currentColor" />}
      </svg>
      {playing ? "Pause" : "Play"}
    </button>
  );
}

export type Pt = readonly [number, number];
/** Two decimals. The server and the browser can differ in the last digit of a sine, which would not hydrate. */
export const n = (v: number) => Number(v.toFixed(2));
export const path = (points: readonly Pt[]) => points.map(([x, y], i) => `${i ? "L" : "M"}${n(x)} ${n(y)}`).join("");
/** Props for things in a drawing that can be pointed at, focused or pressed. */
export const pressable = (label: string, pressed: boolean, act: () => void) => ({
  role: "button",
  tabIndex: 0,
  "aria-label": label,
  "aria-pressed": pressed,
  onClick: act,
  onKeyDown: (event: React.KeyboardEvent) => {
    if (event.key !== "Enter" && event.key !== " ") return;
    event.preventDefault();
    act();
  },
});
