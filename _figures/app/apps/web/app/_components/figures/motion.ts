"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type RefObject } from "react";

const QUERY = "(prefers-reduced-motion: reduce)";
const subscribe = (notify: () => void) => {
  const media = matchMedia(QUERY);
  media.addEventListener("change", notify);
  return () => media.removeEventListener("change", notify);
};
export const useReducedMotion = () => useSyncExternalStore(subscribe, () => matchMedia(QUERY).matches, () => false);

export type Stage = {
  ref: RefObject<HTMLDivElement | null>;
  /** The figure has come into view at least once. */
  seen: boolean;
  /** It is on screen now, so its loop may run. */
  active: boolean;
  reduced: boolean;
  /** Too narrow for the wide composition. */
  compact: boolean;
  /** False on the server and the first render, when every figure shows its finished state. */
  mounted: boolean;
};

export function useStage(): Stage {
  const ref = useRef<HTMLDivElement>(null);
  const reduced = useReducedMotion();
  const [state, setState] = useState({ seen: false, active: false, compact: false, mounted: false });
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    const view = new IntersectionObserver(
      ([entry]) => setState((s) => ({ ...s, active: entry!.isIntersecting, seen: s.seen || entry!.isIntersecting })),
      { rootMargin: "-18% 0px -18% 0px" },
    );
    const size = new ResizeObserver(([entry]) => {
      const compact = entry!.contentRect.width < 880;
      setState((s) => (s.compact === compact && s.mounted ? s : { ...s, compact, mounted: true }));
    });
    view.observe(node);
    size.observe(node);
    return () => (view.disconnect(), size.disconnect());
  }, []);
  return { ref, reduced, ...state };
}

/** Calls `frame` with the seconds since the last one while `running`. Stops entirely otherwise. */
export function useFrames(running: boolean, frame: (seconds: number) => void) {
  const latest = useRef(frame);
  useEffect(() => {
    latest.current = frame;
  });
  useEffect(() => {
    if (!running) return;
    let last: number | null = null;
    let id = requestAnimationFrame(function tick(now) {
      latest.current(last === null ? 0 : Math.min(0.1, (now - last) / 1000));
      last = now;
      id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [running]);
}

const ease = (t: number) => 1 - (1 - t) ** 3;

/** Moves a list of numbers to its new values together, so a line and the figure beside it never disagree. */
export function useTween(target: readonly number[], reduced: boolean, ms = 450): readonly number[] {
  const [shown, setShown] = useState(target);
  const current = useRef(target);
  const key = target.join();
  useEffect(() => {
    const goal = key.split(",").map(Number);
    const from = current.current;
    const set = (values: readonly number[]) => {
      current.current = values;
      setShown(values);
    };
    if (reduced || from.length !== goal.length) return set(goal);
    if (from.every((v, i) => v === goal[i])) return;
    const start = performance.now();
    let id = requestAnimationFrame(function tick(now) {
      const t = Math.min(1, Math.max(0, (now - start) / ms));
      set(t === 1 ? goal : goal.map((v, i) => from[i]! + (v - from[i]!) * ease(t)));
      if (t < 1) id = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(id);
  }, [key, reduced, ms]);
  return shown.length === target.length ? shown : target;
}
