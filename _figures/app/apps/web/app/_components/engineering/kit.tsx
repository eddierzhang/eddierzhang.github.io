import type { ReactNode } from "react";
import { SNIPPETS } from "@/lib/engineering-snippets";
import { n, path, type Pt } from "../figures/frame";

export type P3 = readonly [number, number, number];
export type Project = (p: P3) => Pt;
const COS = 0.8660254;

/** A true isometric projection: x runs down to the right, y down to the left, z up. */
export const isometric = (scale: number, ox: number, oy: number): Project => ([x, y, z]) => [
  n(ox + (x - y) * COS * scale),
  n(oy + (x + y) * 0.5 * scale - z * scale),
];
export const shape = (p: Project, points: P3[]) => `${path(points.map(p))}z`;
export const stroke = (p: Project, points: P3[]) => path(points.map(p));

type Look = { line?: string; top?: string; side?: string; dash?: string; glass?: boolean; width?: number };

/** A box: its top and the two faces that look toward us. Glass also shows its far edges. */
export function Box({ p, at: [x, y, z], size: [w, d, h], line = "var(--rr-ink)", top = "var(--rr-paper)", side = "var(--rr-shade)", dash, glass, width = 1.1 }: { p: Project; at: P3; size: P3 } & Look) {
  const t = z + h;
  const common = { stroke: line, strokeWidth: width, strokeLinejoin: "round" as const, strokeDasharray: dash, fillOpacity: glass ? 0.05 : 1 };
  return (
    <g>
      {glass && <path d={stroke(p, [[x, y + d, z], [x, y, z], [x + w, y, z]]) + stroke(p, [[x, y, z], [x, y, t]])} fill="none" stroke={line} strokeOpacity=".3" />}
      <path d={shape(p, [[x, y + d, z], [x + w, y + d, z], [x + w, y + d, t], [x, y + d, t]])} fill={glass ? line : side} {...common} />
      <path d={shape(p, [[x + w, y, z], [x + w, y + d, z], [x + w, y + d, t], [x + w, y, t]])} fill={glass ? line : side} {...common} />
      {!glass && <path d={shape(p, [[x + w, y, z], [x + w, y + d, z], [x + w, y + d, t], [x + w, y, t]])} fill="var(--rr-ink)" fillOpacity=".05" />}
      <path d={shape(p, [[x, y, t], [x + w, y, t], [x + w, y + d, t], [x, y + d, t]])} fill={glass ? line : top} {...common} />
    </g>
  );
}

/** Text lying on a horizontal surface, or standing on the face that looks down-left. */
export function FaceText({ p, at, upright, size = 11, children, ...rest }: { p: Project; at: P3; upright?: boolean; size?: number; children: ReactNode; fill?: string; className?: string; fontWeight?: number; opacity?: number }) {
  const [x, y] = p(at);
  return (
    <text transform={upright ? `matrix(${COS} .5 0 1 ${x} ${y})` : `matrix(${COS} .5 ${-COS} .5 ${x} ${y})`} fontSize={size} {...rest} className={`rr-m ${rest.className ?? ""}`}>
      {children}
    </text>
  );
}

/** The two hatches both case studies share: dots for the model's judgement, lines for the engine's arithmetic. */
export function Hatches({ id }: { id: string }) {
  return (
    <defs>
      <pattern id={`${id}-model`} width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="var(--rr-paper)" /><circle cx="1.5" cy="1.5" r=".95" fill="var(--rr-amber)" /><circle cx="4" cy="4" r=".6" fill="var(--rr-amber)" /></pattern>
      <pattern id={`${id}-engine`} width="4.5" height="4.5" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><rect width="4.5" height="4.5" fill="var(--rr-paper)" /><path d="M0 0H4.5" stroke="var(--rr-blue)" strokeWidth="1.3" /></pattern>
    </defs>
  );
}

export function Snippet({ of }: { of: keyof typeof SNIPPETS }) {
  const { file, code } = SNIPPETS[of];
  return (
    <div className="en-code">
      <p>{file}</p>
      <pre tabIndex={0} aria-label={`Excerpt from ${file}`}>{code}</pre>
    </div>
  );
}

export function Tabs({ names, value, onPick, label }: { names: readonly string[]; value: number; onPick: (i: number) => void; label: string }) {
  return (
    <div className="rr-seg en-tabs" role="group" aria-label={label}>
      {names.map((name, i) => <button key={name} type="button" aria-pressed={i === value} onClick={() => onPick(i)}>{name}</button>)}
    </div>
  );
}
