import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";

// ---------- Isometric drawing ----------
// x runs down to the right, y down to the left, z straight up.
export const COS = 0.8660254;
export type P3 = readonly [number, number, number];
export type P2 = readonly [number, number];
export const n = (v: number) => Math.round(v * 100) / 100;
export const path = (points: readonly P2[]) => points.map(([x, y], i) => `${i ? "L" : "M"}${n(x)} ${n(y)}`).join("");

export function isoSpace(scale: number, ox: number, oy: number) {
  const at = ([x, y, z]: P3): P2 => [n(ox + (x - y) * COS * scale), n(oy + (x + y) * 0.5 * scale - z * scale)];
  const line = (...points: P3[]) => path(points.map(at));
  const face = (...points: P3[]) => `${line(...points)}z`;
  return { scale, at, line, face };
}
export type Space = ReturnType<typeof isoSpace>;

type Look = { stroke?: string; top?: string; left?: string; right?: string; dash?: string; width?: number };
/** A solid box: the top, and the two sides that face the reader. */
export function Box({ s, at: [x, y, z], size: [w, d, h], look = {} }: { s: Space; at: P3; size: P3; look?: Look }) {
  const { stroke = "var(--ink)", top = "var(--paper)", left = "var(--tint)", right = "var(--shade)", dash, width = 1 } = look;
  const t = z + h;
  const line = { stroke, strokeWidth: width, strokeLinejoin: "round" as const, strokeDasharray: dash };
  return (
    <g>
      <path d={s.face([x, y + d, z], [x + w, y + d, z], [x + w, y + d, t], [x, y + d, t])} fill={left} {...line} />
      <path d={s.face([x + w, y, z], [x + w, y + d, z], [x + w, y + d, t], [x + w, y, t])} fill={right} {...line} />
      <path d={s.face([x, y, t], [x + w, y, t], [x + w, y + d, t], [x, y + d, t])} fill={top} {...line} />
    </g>
  );
}

/** The far or near edges of a see-through box, so contents can be drawn between the two calls. */
export function Wire({ s, at: [x, y, z], size: [w, d, h], part, stroke = "var(--ink)", fill = "none", dash, width = 1 }: {
  s: Space; at: P3; size: P3; part: "back" | "front"; stroke?: string; fill?: string; dash?: string; width?: number;
}) {
  const t = z + h;
  const line = { stroke, strokeWidth: width, strokeLinejoin: "round" as const, strokeDasharray: dash };
  if (part === "back")
    return (
      <g>
        <path d={s.face([x, y, z], [x + w, y, z], [x + w, y + d, z], [x, y + d, z])} fill={fill} {...line} />
        <path d={s.line([x, y, z], [x, y, t])} fill="none" {...line} strokeDasharray="2 3" strokeOpacity=".6" />
        <path d={s.line([x, y + d, t], [x, y, t], [x + w, y, t])} fill="none" {...line} strokeOpacity=".6" />
      </g>
    );
  return (
    <g>
      <path d={s.face([x, y + d, z], [x + w, y + d, z], [x + w, y + d, t], [x, y + d, t])} fill={fill} {...line} />
      <path d={s.face([x + w, y, z], [x + w, y + d, z], [x + w, y + d, t], [x + w, y, t])} fill={fill} {...line} />
      <path d={s.line([x, y + d, t], [x, y, t], [x + w, y, t], [x + w, y + d, t])} fill="none" {...line} />
    </g>
  );
}

type Plane = "floor" | "left" | "right";
/** A drawing plane: inside it, one unit is one pixel along the isometric axes. */
export function On({ s, at, plane, children }: { s: Space; at: P3; plane: Plane; children: ReactNode }) {
  const [x, y] = s.at(at);
  const m = plane === "floor" ? `${COS} .5 ${-COS} .5` : plane === "left" ? `${COS} .5 0 1` : `${COS} -.5 0 1`;
  return <g transform={`matrix(${m} ${x} ${y})`}>{children}</g>;
}

// ---------- Marks ----------
const LOGOS = {
  next: "M18.665 21.978C16.758 23.255 14.465 24 12 24 5.377 24 0 18.623 0 12S5.377 0 12 0s12 5.377 12 12c0 3.583-1.574 6.801-4.067 9.001L9.219 7.2H7.2v9.596h1.615V9.251l9.85 12.727Zm-3.332-8.533 1.6 2.061V7.2h-1.6v6.245Z",
  vercel: "m12 1.608 12 20.784H0Z",
  python: "M11.858 0c-.978.005-1.913.088-2.736.234C6.7.662 6.26 1.558 6.26 3.21v2.182h5.725v.727H4.111c-1.664 0-3.121 1-3.577 2.903-.526 2.181-.549 3.542 0 5.82.407 1.694 1.379 2.902 3.043 2.902h1.969v-2.616c0-1.89 1.635-3.557 3.576-3.557h5.72c1.591 0 2.862-1.31 2.862-2.91v-5.45c0-1.553-1.309-2.718-2.863-2.977A18 18 0 0 0 11.858 0M8.762 1.755c.591 0 1.074.491 1.074 1.095 0 .601-.483 1.087-1.074 1.087A1.08 1.08 0 0 1 7.688 2.85c0-.604.48-1.095 1.074-1.095m9.656 4.364v2.543c0 1.971-1.671 3.63-3.577 3.63H9.122c-1.566 0-2.862 1.34-2.862 2.91v5.452c0 1.551 1.349 2.464 2.862 2.91 1.813.532 3.55.628 5.72 0 1.44-.418 2.862-1.258 2.862-2.91V18.47h-5.719v-.727h8.582c1.664 0 2.284-1.16 2.862-2.903.598-1.793.573-3.518 0-5.819-.41-1.656-1.196-2.903-2.862-2.903zm-3.216 13.807a1.08 1.08 0 0 1 1.074 1.088c0 .604-.48 1.094-1.074 1.094-.592 0-1.075-.49-1.075-1.094 0-.601.483-1.088 1.075-1.088",
};
export function Logo({ name, x = 0, y = 0, size = 14, fill = "var(--ink)" }: { name: keyof typeof LOGOS; x?: number; y?: number; size?: number; fill?: string }) {
  return <path d={LOGOS[name]} transform={`translate(${x} ${y}) scale(${n(size / 24)})`} fill={fill} />;
}

/** Fills shared by every figure: dots mean the model's judgement, diagonal lines mean the engine's arithmetic. */
export function Patterns({ id }: { id: string }) {
  return (
    <defs>
      <pattern id={`${id}-dots`} width="5" height="5" patternUnits="userSpaceOnUse"><rect width="5" height="5" fill="var(--paper)" /><circle cx="1.2" cy="1.2" r=".85" fill="var(--amber)" /><circle cx="3.7" cy="3.7" r=".85" fill="var(--amber)" /></pattern>
      <pattern id={`${id}-lines`} width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="5" fill="var(--paper)" /><path d="M0 0V5" stroke="var(--teal)" strokeWidth="1.3" /></pattern>
      <pattern id={`${id}-grid`} width="20" height="20" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="var(--ink)" opacity=".16" /></pattern>
    </defs>
  );
}

// ---------- Behaviour ----------
export function useReduced() {
  const [reduced, set] = useState(false);
  useEffect(() => {
    const q = matchMedia("(prefers-reduced-motion: reduce)");
    const read = () => set(q.matches);
    read();
    q.addEventListener("change", read);
    return () => q.removeEventListener("change", read);
  }, []);
  return reduced;
}

/** The element's width in pixels, so drawings can be laid out one unit to the pixel. */
export function useWidth<T extends Element>(initial = 920): [RefObject<T | null>, number] {
  const ref = useRef<T>(null);
  const [width, set] = useState(initial);
  useEffect(() => {
    if (!ref.current) return;
    const watch = new ResizeObserver(([e]) => e && e.contentRect.width > 0 && set(Math.round(e.contentRect.width)));
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, []);
  return [ref, width];
}

export function useInView(ref: RefObject<Element | null>, amount = 0.35) {
  const [inView, set] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const watch = new IntersectionObserver(([e]) => e && set(e.isIntersecting), { threshold: amount });
    watch.observe(ref.current);
    return () => watch.disconnect();
  }, [ref, amount]);
  return inView;
}

export function Figure({ number, label, caption, children, figureRef }: { number: number; label: string; caption: ReactNode; children: ReactNode; figureRef?: RefObject<HTMLElement | null> }) {
  return (
    <figure className="rf" aria-label={label} ref={figureRef}>
      {children}
      <figcaption>Figure {number}. {caption}</figcaption>
    </figure>
  );
}

/** Props that make an SVG group work as a button. */
export const pressable = (label: string, pressed: boolean, act: () => void) => ({
  role: "button", tabIndex: 0, "aria-label": label, "aria-pressed": pressed, onClick: act,
  onKeyDown: (e: React.KeyboardEvent) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); act(); } },
});
