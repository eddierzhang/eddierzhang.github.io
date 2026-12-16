import { motion, useMotionValue, useSpring, useTransform, type MotionValue } from "motion/react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Box, Figure, isoSpace, Logo, On, Patterns, pressable, useReduced, useWidth, Wire, type P3 } from "./kit";

// Five plates, each L by D units. The lowest is drawn first so that upper plates cover it while the stack is closed.
const L = 14;
const D = 6;
const OX = 365;
const OY = 84;
const GAP = 208;
const CLOSED = 20;
const s = isoSpace(26, OX, OY);
const HEIGHT = OY + GAP * 4 + 292;

type Id = "next" | "eve" | "gateway" | "sandbox" | "blob";
const LAYERS: { id: Id; name: string; role: string; text: string[]; uses: Id[]; note: string }[] = [
  { id: "next", name: "Next.js", role: "Interface", text: ["Starts runs, follows them", "live, and serves the briefs."], uses: ["eve", "blob"], note: "Next.js talks to eve over its session API and reads finished briefs from Blob. The sliders need neither: the engine also runs in the browser." },
  { id: "eve", name: "eve", role: "Orchestration", text: ["A durable session loops", "between model and tools."], uses: ["gateway", "sandbox", "blob"], note: "eve is the only layer that touches everything below it. Its tools start sandboxes and read and write Blob; the model can only ask for a tool." },
  { id: "gateway", name: "AI Gateway", role: "Inference", text: ["Decides which changes", "matter. Never does the sums."], uses: [], note: "Every model call goes through AI Gateway. It has no line to the sandboxes or to Blob: the model sees its instructions and whatever the tools return." },
  { id: "sandbox", name: "Vercel Sandbox", role: "Execution", text: ["One throwaway machine", "for each job."], uses: [], note: "A tool starts a box, copies files in, runs one command and reads the output. Only boxes that fetch pages keep their internet access." },
  { id: "blob", name: "Vercel Blob", role: "Memory", text: ["What has to outlive a run:", "pages, predictions, briefs."], uses: [], note: "eve's tools write here and Next.js reads here. Last week's copy of each page is what makes this week's change visible." },
];
const index = (id: Id) => LAYERS.findIndex((l) => l.id === id);
const related = (id: Id) => new Set<Id>([id, ...LAYERS[index(id)]!.uses, ...LAYERS.filter((l) => l.uses.includes(id)).map((l) => l.id)]);

// ---------- What stands on each plate ----------
const Floor = ({ at, children, size = 10.5, fill = "var(--muted)" }: { at: P3; children: ReactNode; size?: number; fill?: string }) => (
  <On s={s} at={at} plane="floor"><text className="rf-m" fontSize={size} fill={fill}>{children}</text></On>
);

/** An upright screen facing the reader. */
function Screen({ x, y, w, h, children }: { x: number; y: number; w: number; h: number; children: ReactNode }) {
  return (
    <g>
      <Box s={s} at={[x, y - 0.16, 0.12]} size={[w, 0.16, h]} />
      <On s={s} at={[x, y, 0.12 + h]} plane="left">
        <path d={`M0 9H${w * 26}`} stroke="var(--ink)" strokeOpacity=".4" />
        {[5, 9, 13].map((cx) => <circle key={cx} cx={cx} cy="4.6" r="1.1" fill="var(--ink)" opacity=".5" />)}
        {children}
      </On>
    </g>
  );
}

function Interface() {
  return (
    <g>
      <Floor at={[0.5, 4.1, 0]}>/briefs/[runId]</Floor>
      <Floor at={[6.3, 4.1, 0]}>/runs/[runId]</Floor>
      <Floor at={[11, 4.1, 0]}>/api/what-if</Floor>
      <Screen x={0.5} y={2.7} w={5} h={2.5}>
        <text x="8" y="23" className="rf-m" fontSize="11" fontWeight="500" fill="var(--ink)">12.3</text>
        <path d="M8 30H30M8 35H26M8 40H32" stroke="var(--ink)" strokeOpacity=".3" strokeWidth="1.5" />
        <path d="M46 16V52H122" fill="none" stroke="var(--ink)" strokeOpacity=".5" />
        <path d="M46 20 118 52" stroke="var(--ink)" strokeDasharray="2 2" strokeOpacity=".55" />
        <path d="M46 20 108 52" stroke="var(--teal)" strokeWidth="1.8" />
        <circle cx="108" cy="52" r="2.2" fill="var(--teal)" />
        <path d="M8 58H38" stroke="var(--ink)" strokeOpacity=".3" /><circle cx="24" cy="58" r="2.4" fill="var(--paper)" stroke="var(--teal)" strokeWidth="1.4" />
      </Screen>
      <Screen x={6.3} y={2.7} w={4} h={2.1}>
        {[0, 1, 2, 3, 4].map((i) => <g key={i}><circle cx="10" cy={17 + i * 7.6} r="1.9" fill={i < 4 ? "var(--ink)" : "var(--paper)"} stroke="var(--ink)" strokeWidth=".8" /><path d={`M17 ${17 + i * 7.6}h${[44, 60, 34, 40, 22][i]}`} stroke="var(--ink)" strokeOpacity={i < 4 ? 0.45 : 0.2} strokeWidth="2" /></g>)}
      </Screen>
      <Screen x={11} y={2.7} w={2.5} h={1.5}>
        <rect x="6" y="14" width="52" height="9" fill="none" stroke="var(--ink)" strokeOpacity=".4" /><path d="M9 18.5h26" stroke="var(--ink)" strokeOpacity=".6" /><path d="M6 28h40M6 33h30" stroke="var(--ink)" strokeOpacity=".3" />
      </Screen>
      <On s={s} at={[0.6, 5.1, 0]} plane="floor"><Logo name="next" size={17} y={-9} /></On>
    </g>
  );
}

const TOOLS = ["set_profile", "snapshot_competitors", "add_competitors", "run_chains", "build_brief", "publish_brief"];
function Orchestration() {
  const disc = (r: number, z: number, from = 0, to = 360) => s.line(...Array.from({ length: 49 }, (_, i): P3 => {
    const a = ((from + ((to - from) * i) / 48) * Math.PI) / 180;
    return [2.7 + r * Math.cos(a), 3 + r * Math.sin(a), z];
  }));
  return (
    <g>
      <path d={`${disc(2.05, 0)}z`} fill="var(--shade)" stroke="var(--ink)" />
      <path d={`${disc(2.05, 0.4)}z`} fill="var(--paper)" stroke="var(--ink)" />
      <path d={disc(1.45, 0.4, 20, 320)} fill="none" stroke="var(--ink)" strokeWidth="2" />
      <path d={s.face([4.28, 2.75, 0.4], [3.95, 2.75, 0.4], [4.02, 2.3, 0.4])} fill="var(--ink)" />
      {[60, 120, 180, 240, 300].map((deg) => { const [cx, cy] = s.at([2.7 + 1.45 * Math.cos((deg * Math.PI) / 180), 3 + 1.45 * Math.sin((deg * Math.PI) / 180), 0.4]); return <circle key={deg} cx={cx} cy={cy} r="2.6" fill="var(--paper)" stroke="var(--ink)" />; })}
      <On s={s} at={[2.05, 3.22, 0.4]} plane="floor"><text className="rf-m" fontSize="15" fontWeight="500" fill="var(--ink)">eve</text></On>
      {TOOLS.map((tool, i) => {
        const y = 0.35 + i * 0.92;
        const engine = tool === "run_chains";
        return (
          <g key={tool}>
            <path d={s.line([4.75, 3, 0], [5.6, 3, 0], [5.6, y + 0.33, 0], [6.4, y + 0.33, 0])} fill="none" stroke="var(--ink)" strokeOpacity=".4" />
            <Box s={s} at={[6.4, y, 0]} size={[7, 0.66, 0.34]} look={engine ? { stroke: "var(--teal)", right: "var(--teal-wash)", left: "var(--teal-wash)" } : {}} />
            <On s={s} at={[6.65, y + 0.5, 0.34]} plane="floor"><text className="rf-m" fontSize="10.5" fill={engine ? "var(--teal)" : "var(--ink)"}>{tool}</text></On>
          </g>
        );
      })}
    </g>
  );
}

function Inference() {
  const amber = { stroke: "var(--amber)", left: "url(#sys-dots)", right: "var(--amber-wash)" };
  return (
    <g>
      <path d={s.line([0.6, 2.4, 0], [9, 2.4, 0])} stroke="var(--amber)" /><path d={s.line([9, 3.6, 0], [0.6, 3.6, 0])} stroke="var(--amber)" strokeDasharray="4 3" />
      {[1, 1.9].map((x) => <Box key={x} s={s} at={[x, 1.9, 0]} size={[0.6, 1, 0.12]} />)}
      <On s={s} at={[0.6, 4.35, 0]} plane="floor"><text className="rf-m" fontSize="10.5" fill="var(--muted)">tool calls</text></On>
      <On s={s} at={[0.6, 1.55, 0]} plane="floor"><text className="rf-m" fontSize="10.5" fill="var(--muted)">messages</text></On>
      <Box s={s} at={[5.2, 0.5, 0]} size={[0.8, 0.8, 1.3]} look={amber} />
      <path d={s.line([5, 2.4, 0], [6.2, 2.4, 0])} stroke="var(--amber)" />
      <Box s={s} at={[5.2, 4.7, 0]} size={[0.8, 0.8, 1.3]} look={amber} />
      <Box s={s} at={[5.2, 0.5, 1.3]} size={[0.8, 5, 0.65]} look={amber} />
      <On s={s} at={[6, 3.35, 1.85]} plane="right"><Logo name="vercel" size={13} fill="var(--amber)" /></On>
      <Box s={s} at={[8.8, 0.9, 0]} size={[4.6, 4.2, 0.5]} look={amber} />
      <Box s={s} at={[9.5, 1.6, 0.5]} size={[3.2, 2.8, 0.45]} look={amber} />
      {[0, 1, 2, 3, 4, 5].map((i) => <path key={i} d={s.line([9.1 + i * 0.8, 5.1, 0.1], [9.1 + i * 0.8, 5.5, 0])} stroke="var(--amber)" />)}
      <path d={s.face([9.75, 1.85, 0.95], [12.45, 1.85, 0.95], [12.45, 4.15, 0.95], [9.75, 4.15, 0.95])} fill="url(#sys-dots)" stroke="none" opacity=".75" />
    </g>
  );
}

function Doc({ at: [x, y, z], w = 0.9, h = 1.15, stroke = "var(--ink)" }: { at: P3; w?: number; h?: number; stroke?: string }) {
  return (
    <g>
      <path d={s.face([x, y, z], [x + w, y, z], [x + w, y, z + h], [x, y, z + h])} fill="var(--paper)" stroke={stroke} />
      {[0.25, 0.45, 0.65, 0.85].map((k) => <path key={k} d={s.line([x + w * 0.15, y, z + h * k], [x + w * (k === 0.25 ? 0.55 : 0.85), y, z + h * k])} stroke={stroke} strokeOpacity=".5" />)}
    </g>
  );
}

function Execution() {
  const sealed = { stroke: "var(--teal)", left: "url(#sys-lines)", right: "var(--teal-wash)" };
  return (
    <g>
      {/* One shared line to the public web, with a drop into each fetch box and nothing further. */}
      <path d={s.line([-2.7, 0.7, 0], [7.2, 0.7, 0])} stroke="var(--ink)" strokeDasharray="4 3" />
      {[0.5, 3.2, 5.9].map((x) => (
        <g key={x}>
          <path d={s.line([x + 1.1, 0.7, 0], [x + 1.1, 1.7, 0])} stroke="var(--ink)" strokeDasharray="4 3" />
          <Wire s={s} at={[x, 1.7, 0]} size={[2.1, 2.1, 1.9]} part="back" fill="var(--tint)" />
          <Doc at={[x + 0.35, 2.4, 0]} /><Doc at={[x + 0.85, 3.1, 0]} />
          <Wire s={s} at={[x, 1.7, 0]} size={[2.1, 2.1, 1.9]} part="front" />
        </g>
      ))}
      <Floor at={[0.5, 4.75, 0]}>internet: true</Floor>
      {[9, 11.5].map((x) => <Box key={x} s={s} at={[x, 1.7, 0]} size={[2.1, 2.1, 1.9]} look={sealed} />)}
      <On s={s} at={[9.65, 2.95, 1.9]} plane="floor"><Logo name="python" size={17} y={-9} fill="var(--teal)" /></On>
      <On s={s} at={[12.15, 2.95, 1.9]} plane="floor"><Logo name="python" size={17} y={-9} fill="var(--teal)" /></On>
      <Floor at={[11.2, 4.75, 0]} fill="var(--teal)">deny-all</Floor>
    </g>
  );
}

function Stack({ x, y, w, d, sheets, accent }: { x: number; y: number; w: number; d: number; sheets: number; accent?: boolean }) {
  return (
    <g>
      {Array.from({ length: sheets }, (_, i) => {
        const z = i * 0.32;
        const last = i === sheets - 1;
        return (
          <g key={i}>
            <Box s={s} at={[x, y, z]} size={[w, d, 0.06]} look={{ stroke: "var(--ink)" }} />
            {last && [0.22, 0.4, 0.58, 0.76].map((k) => <path key={k} d={s.line([x + w * 0.12, y + d * k, z + 0.06], [x + w * (k > 0.7 ? 0.5 : 0.86), y + d * k, z + 0.06])} stroke={accent && k === 0.4 ? "var(--teal)" : "var(--ink)"} strokeOpacity={accent && k === 0.4 ? 1 : 0.35} strokeWidth="1.5" />)}
          </g>
        );
      })}
    </g>
  );
}
function Memory() {
  return (
    <g>
      <Stack x={0.7} y={0.8} w={2.6} d={3} sheets={5} accent />
      <Stack x={5.1} y={0.8} w={2.6} d={3} sheets={3} />
      <Stack x={9.2} y={0.8} w={1.5} d={1.8} sheets={1} />
      <Stack x={11.7} y={0.8} w={1.5} d={1.8} sheets={1} />
      <Floor at={[0.7, 4.75, 0]}>snapshots/</Floor>
      <Floor at={[5.1, 4.75, 0]}>briefs/</Floor>
      <Floor at={[8.6, 3.6, 0]}>predictions.json</Floor>
    </g>
  );
}
const SCENES: Record<Id, () => ReactNode> = { next: Interface, eve: Orchestration, gateway: Inference, sandbox: Execution, blob: Memory };

// ---------- The lines between plates ----------
type Link = { id: string; a: Id; b: Id; from: P3[]; to: P3[]; both?: boolean };
const LINKS: Link[] = [
  { id: "run", a: "next", b: "eve", from: [[8.6, 4.6, 0], [8.6, 6.7, 0]], to: [[8.6, 6.7, 0], [8.6, 5.7, 0]], both: true },
  { id: "chat", a: "eve", b: "gateway", from: [[3.6, 4.9, 0], [3.6, 6.7, 0]], to: [[3.6, 6.7, 0], [3.6, 3.6, 0]], both: true },
  { id: "fetch", a: "eve", b: "sandbox", from: [[7.2, 5.7, 0], [7.2, 6.7, 0]], to: [[7.2, 6.7, 0], [7.2, 3.9, 0]] },
  { id: "chains", a: "eve", b: "sandbox", from: [[10.2, 5.7, 0], [10.2, 6.7, 0]], to: [[10.2, 6.7, 0], [10.2, 3.9, 0]], both: true },
  { id: "store", a: "eve", b: "blob", from: [[12.4, 5.7, 0], [12.4, 6.7, 0]], to: [[12.4, 6.7, 0], [12.4, 5.6, 0], [4.2, 5.6, 0], [4.2, 2.3, 0], [3.4, 2.3, 0]], both: true },
  { id: "serve", a: "blob", b: "next", from: [[7.8, 1.5, 0], [8.4, 1.5, 0], [8.4, 0.35, 0], [14.7, 0.35, 0]], to: [[14.7, 0.35, 0], [14, 0.35, 0]] },
];
function linkPath(link: Link, ya: number, yb: number) {
  const shift = (points: P3[], dy: number) => points.map((p) => { const [x, y] = s.at(p); return `${x} ${(y + dy).toFixed(1)}`; });
  return `M${[...shift(link.from, ya), ...shift(link.to, yb)].join("L")}`;
}
function LinkLine({ link, ys, open, state }: { link: Link; ys: MotionValue<number>[]; open: MotionValue<number>; state: "on" | "off" | "idle" }) {
  const d = useTransform([ys[index(link.a)]!, ys[index(link.b)]!], ([a, b]: number[]) => linkPath(link, a!, b!));
  const first = linkPath(link, index(link.a) * GAP, index(link.b) * GAP);
  return (
    <motion.g style={{ opacity: open }}><g className="rf-link" data-state={state}>
      <motion.path d={d} initial={{ d: first }} className="rf-link-line" fill="none" />
      <motion.path d={d} initial={{ d: first }} className="rf-pulse" fill="none" pathLength={100} />
      {link.both && <motion.path d={d} initial={{ d: first }} className="rf-pulse rf-pulse-back" fill="none" pathLength={100} />}
    </g></motion.g>
  );
}

const CALLOUTS: { layer: Id; at: P3; y: number; title: string; text: string[] }[] = [
  { layer: "next", at: [5.5, 2.6, 2.2], y: 34, title: "Editable brief", text: ["engine.ts reruns the numbers", "in the browser"] },
  { layer: "next", at: [13.5, 2.6, 1], y: 106, title: "What-if questions", text: ["read by the agent, answered", "by the engine"] },
  { layer: "eve", at: [13.4, 0.7, 0.34], y: 70, title: "Six custom tools", text: ["the model asks for one; eve", "runs it and records the step"] },
  { layer: "gateway", at: [12.7, 2.4, 0.95], y: 76, title: "gpt-6-luna-fast", text: ["the only model, reasoning: high"] },
  { layer: "sandbox", at: [13.6, 2.6, 1.6], y: 60, title: "Sealed boxes", text: ["runway.py and build_brief.py run", "with the network cut off"] },
  { layer: "blob", at: [13.2, 1.6, 0.06], y: 92, title: "competitors.added.json", text: ["the watch list the agent", "chose for itself"] },
];

function Layer({ layer, i, y, open, dim, selected, onSelect, onHover }: {
  layer: (typeof LAYERS)[number]; i: number; y: MotionValue<number>; open: MotionValue<number>; dim: boolean; selected: boolean; onSelect: () => void; onHover: (on: boolean) => void;
}) {
  const Scene = SCENES[layer.id];
  return (
    <motion.g style={{ y }} initial={{ y: i * GAP }} className="rf-layer" data-dim={dim || undefined} data-selected={selected || undefined}
      onMouseEnter={() => onHover(true)} onMouseLeave={() => onHover(false)} {...pressable(`${layer.name}: ${layer.note}`, selected, onSelect)}>
      {layer.id === "sandbox" && <motion.text style={{ opacity: open }} x={s.at([-2.7, 0.7, 0])[0] - 6} y={s.at([-2.7, 0.7, 0])[1] - 2} textAnchor="end" className="rf-m rf-wide" fontSize="11" fill="var(--muted)">public web</motion.text>}
      <path d={s.face([0, D, -0.24], [L, D, -0.24], [L, D, 0], [0, D, 0])} fill="var(--shade)" stroke="var(--ink)" strokeOpacity=".6" />
      <path d={s.face([L, 0, -0.24], [L, D, -0.24], [L, D, 0], [L, 0, 0])} fill="var(--shade)" stroke="var(--ink)" strokeOpacity=".6" />
      <path className="rf-plate" d={s.face([0, 0, 0], [L, 0, 0], [L, D, 0], [0, D, 0])} fill="var(--paper)" stroke="var(--ink)" strokeOpacity=".6" />
      {Array.from({ length: L - 1 }, (_, a) => Array.from({ length: D - 1 }, (_, b) => { const [cx, cy] = s.at([a + 1, b + 1, 0]); return <circle key={`${a}${b}`} cx={cx} cy={cy} r=".7" fill="var(--ink)" opacity=".28" />; }))}
      <Scene />
      <motion.g style={{ opacity: open }} className="rf-wide">
        <text x="0" y={OY + 104} className="rf-m" fontSize="11" fill="var(--muted)">{layer.role}</text>
        {layer.id !== "eve" && <Logo name={layer.id === "next" ? "next" : "vercel"} x={0} y={OY + 113} size={15} />}
        <text x={layer.id === "eve" ? 0 : 22} y={OY + 126} fontSize="16" fontWeight="600" fill="var(--head)">{layer.name}</text>
        {layer.text.map((t, k) => <text key={t} x="0" y={OY + 147 + k * 17} fontSize="12.5" fill="var(--text)">{t}</text>)}
        {CALLOUTS.filter((c) => c.layer === layer.id).map((c) => {
          const [x, y0] = s.at(c.at);
          return (
            <g key={c.title}>
              <path d={`M${x} ${y0}L${Math.min(692, x + Math.abs(OY + c.y - y0))} ${OY + c.y}H696`} fill="none" stroke="var(--ink)" strokeOpacity=".55" />
              <circle cx={x} cy={y0} r="2.4" fill="var(--paper)" stroke="var(--ink)" />
              <text x="704" y={OY + c.y + 4} fontSize="12.5" fontWeight="600" fill="var(--head)">{c.title}</text>
              {c.text.map((t, k) => <text key={t} x="704" y={OY + c.y + 21 + k * 15} fontSize="12" fill="var(--muted)">{t}</text>)}
            </g>
          );
        })}
      </motion.g>
    </motion.g>
  );
}

const SPRING = { stiffness: 210, damping: 32, mass: 0.6 };
export function SystemFigure() {
  const svg = useRef<SVGSVGElement>(null);
  const reduced = useReduced();
  const [wrap, width] = useWidth<HTMLDivElement>();
  const [hover, setHover] = useState<Id | null>(null);
  const [picked, setPicked] = useState<Id | null>(null);
  const targets = LAYERS.map((_, i) => useMotionValue(i * GAP));
  const ys = targets.map((t) => useSpring(t, SPRING));
  const opens = ys.map((y, i) => useTransform(() => (i === 0 ? 1 : Math.min(1, Math.max(0, (y.get() - ys[i - 1]!.get()) / GAP - 0.55) / 0.4))));

  // The closed stack travels down with the reader and leaves one plate behind at a time.
  useEffect(() => {
    if (reduced) { targets.forEach((t, i) => t.set(i * GAP)); return; }
    let first = true;
    const place = () => {
      const box = svg.current?.getBoundingClientRect();
      if (!box || !box.height) return;
      const reach = (innerHeight * 0.74 - box.top) * (HEIGHT / box.height) - OY - 170;
      targets.forEach((t, i) => {
        const y = Math.min(i * GAP, Math.max(i * CLOSED, reach - (LAYERS.length - 1 - i) * CLOSED));
        t.set(y);
        if (first) ys[i]!.jump(y);
      });
      first = false;
    };
    place();
    addEventListener("scroll", place, { passive: true });
    addEventListener("resize", place);
    return () => { removeEventListener("scroll", place); removeEventListener("resize", place); };
  }, [reduced]);

  const active = hover ?? picked;
  const lit = active && related(active);
  return (
    <Figure number={1} label="Exploded view of the Runway Radar system" caption={<>The whole system, taken apart. Amber dots mark the model's judgement and teal lines mark the engine's arithmetic, here and in the figures below. Choose a layer to see its dependencies.</>}>
      <div ref={wrap}><svg ref={svg} className="rf-system" viewBox={width < 660 ? `218 24 484 ${HEIGHT - 24}` : `0 0 920 ${HEIGHT}`} role="group" aria-label="Five layers: Next.js, eve, AI Gateway, Vercel Sandbox and Vercel Blob">
        <Patterns id="sys" />
        {[...LAYERS].reverse().map((layer) => {
          const i = index(layer.id);
          return <Layer key={layer.id} layer={layer} i={i} y={ys[i]!} open={opens[i]!} dim={Boolean(lit && !lit.has(layer.id))} selected={active === layer.id}
            onSelect={() => setPicked(picked === layer.id ? null : layer.id)} onHover={(on) => setHover(on ? layer.id : null)} />;
        })}
        <g pointerEvents="none">{LINKS.map((link) => <LinkLine key={link.id} link={link} ys={ys} open={opens[Math.max(index(link.a), index(link.b))]!} state={!active ? "idle" : link.a === active || link.b === active ? "on" : "off"} />)}</g>
      </svg></div>
      <ol className="rf-keys rf-narrow">{LAYERS.map((l) => <li key={l.id}><b>{l.name}</b> {l.text.join(" ")}</li>)}</ol>
      <p className="rf-readout" aria-live="polite">{active ? LAYERS[index(active)]!.note : "Requests travel down and results travel back up. The model itself never touches a sandbox or storage: it asks, and eve's tools act."}</p>
    </Figure>
  );
}
