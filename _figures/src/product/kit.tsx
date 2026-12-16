import { useEffect, useRef, useState, type ReactNode, type RefObject } from "react";
import { useReducedMotion } from "@/app/_components/figures/motion";

export type Box = { ref: RefObject<HTMLDivElement | null>; width: number; seen: boolean; active: boolean; mounted: boolean; reduced: boolean };
/** The drawing's real width, so charts are laid out in true pixels, and whether it is on screen. */
export function useBox(initial = 920): Box {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [state, setState] = useState({ width: initial, seen: false, active: false, mounted: false });
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const size = new ResizeObserver(([e]) => {
      const width = Math.round(e!.contentRect.width);
      if (width) setState((s) => (s.width === width && s.mounted ? s : { ...s, width, mounted: true }));
    });
    const view = new IntersectionObserver(([e]) => setState((s) => ({ ...s, active: e!.isIntersecting, seen: s.seen || e!.isIntersecting })), { rootMargin: "-22% 0px -22% 0px" });
    size.observe(node);
    view.observe(node);
    return () => (size.disconnect(), view.disconnect());
  }, []);
  return { ref, reduced, ...state };
}

/** True until the figure is first reached: it then starts from "nothing has changed yet". */
export const before = (box: Box) => box.mounted && !box.seen && !box.reduced;

/** The same value, some time later. A dragged value arrives as the same movement, not as one jump. */
export function useLater<T>(value: T, ms: number): T {
  const [shown, setShown] = useState(value);
  useEffect(() => {
    if (!ms) return setShown(value);
    const id = setTimeout(() => setShown(value), ms);
    return () => void id; // deliberately not cancelled: every step of a drag is passed on
  }, [value, ms]);
  return ms ? shown : value;
}

export function Panel({ id, title, lead, note, tools, children }: { id: string; title: string; lead: string; note: ReactNode; tools?: ReactNode; children: ReactNode }) {
  return (
    <figure id={id} className="pf-fig" aria-labelledby={`${id}-t`}>
      <header><h2 id={`${id}-t`}>{title}</h2><p>{lead}</p></header>
      {children}
      <figcaption className="rr-foot"><span>{note}</span>{tools && <span className="rr-tools">{tools}</span>}</figcaption>
    </figure>
  );
}

export const money = (v: number) => (Math.abs(v) >= 1e6 ? `$${(v / 1e6).toFixed(2)}m` : `$${Math.round(v / 1e3)}k`);
export const pct = (v: number) => `${Number((v * 100).toFixed(1))}%`.replace("-", "−");
export const points = (v: number) => `${Number((v * 100).toFixed(2))} ${Math.abs(v - 0.01) < 1e-9 ? "pt" : "pts"}`;
/** The part of a run the engine reads off as runway: where the cash line meets zero. */
export function zeroOf(cash: readonly number[]): number {
  const i = cash.findIndex((v) => v < 0);
  return i < 1 ? cash.length - 1 : i - 1 + cash[i - 1]! / (cash[i - 1]! - cash[i]!);
}
export const Dots = ({ id, gap = 20 }: { id: string; gap?: number }) => (
  <pattern id={id} width={gap} height={gap} patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".8" fill="var(--rr-ink)" fillOpacity=".16" /></pattern>
);
