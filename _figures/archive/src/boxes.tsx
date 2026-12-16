import { useEffect, useRef, useState, type ReactNode } from "react";
import { Box, Figure, isoSpace, Logo, On, Patterns, useInView, useReduced, Wire, type P3 } from "./kit";

// Both boxes live through the same six calls. The third one is where they part ways.
const STEPS: { code: string; name: string; fetch: string; engine: string }[] = [
  { name: "Create", code: "const sandbox = await Sandbox.create({ resources: { vcpus: 1 }, persistent: false })", fetch: "An empty machine starts.", engine: "An empty machine starts. It is still online." },
  { name: "Copy in", code: "await sandbox.writeFiles(job.files)", fetch: "The fetcher and one competitor's details go in.", engine: "The engine, our numbers, the rules and the findings go in." },
  { name: "Cut off", code: 'if (!job.internet) await sandbox.updateNetworkPolicy("deny-all")', fetch: "Skipped: this job needs the web.", engine: "The network is cut before any of our code runs." },
  { name: "Run", code: 'const run = await sandbox.runCommand("bash", ["-lc", job.command])', fetch: "Pages come in and are cleaned to plain text.", engine: "The engine projects cash month by month, with nothing to call out to." },
  { name: "Read", code: "return await run.stdout()", fetch: "One JSON document comes back: the text of each page.", engine: "One JSON document comes back: the runway results." },
  { name: "Destroy", code: "await sandbox.stop(); await sandbox.delete({ deleteOrphanSnapshots: true })", fetch: "The box is deleted, with anything a page left in it.", engine: "The box is deleted, along with the numbers." },
];
const s = isoSpace(30, 184, 184);
const X = 6.8;
const Y = 4.4;
const Z = 4.3;

function Sheet({ at, name, on, i, stroke = "var(--ink)" }: { at: P3; name: string; on: boolean; i: number; stroke?: string }) {
  const [x, y, z] = at;
  return (
    <g className="rf-drop" data-on={on || undefined} style={{ transitionDelay: `${i * 90}ms` }}>
      <Box s={s} at={[x, y, z]} size={[3, 0.82, 0.07]} look={{ stroke }} />
      <On s={s} at={[x + 0.12, y + 0.56, z + 0.07]} plane="floor"><text className="rf-m" fontSize="9.4" fill={stroke}>{name}</text></On>
    </g>
  );
}

const SCREEN: P3 = [0.5, 1.2, 0];
const SCREEN_HEIGHT = 2.35;
/** Printed after the near walls, so no edge of the box crosses the words. */
function Printed({ lines, step }: { lines: string[]; step: number }) {
  return (
    <On s={s} at={[SCREEN[0], SCREEN[1], SCREEN[2] + SCREEN_HEIGHT]} plane="left">
      {step < 3 || step === 5
        ? <text x="8" y="28" className="rf-m" fontSize="9.6" fill="var(--paper)" opacity=".7">$ ▌</text>
        : lines.slice(0, step === 3 ? -1 : undefined).map((t, i) => <text key={t} x="8" y={28 + i * 12.5} className="rf-m" fontSize="9.6" fill={i > 1 ? "#9fd8d0" : "var(--paper)"} xmlSpace="preserve">{t}</text>)}
    </On>
  );
}

function Terminal() {
  const [x, y, z] = SCREEN;
  const w = 5.8;
  const h = SCREEN_HEIGHT;
  return (
    <g>
      <Box s={s} at={[x, y - 0.14, z]} size={[w, 0.14, h]} look={{ stroke: "var(--ink)", left: "var(--ink)", right: "var(--ink)", top: "var(--ink)" }} />
      <On s={s} at={[x, y, z + h]} plane="left">
        <Logo name="python" x={w * 30 - 14} y={3} size={8} fill="var(--paper)" />
        {[7, 12, 17].map((cx) => <circle key={cx} cx={cx} cy="7" r="1.5" fill="var(--paper)" opacity=".5" />)}
        <path d={`M0 13H${w * 30}`} stroke="var(--paper)" strokeOpacity=".25" />
      </On>
    </g>
  );
}

function Scene({ kind, step, title, sub, lines, children }: { kind: "fetch" | "engine"; step: number; title: string; sub: string; lines: string[]; children: ReactNode }) {
  const engine = kind === "engine";
  const stroke = engine ? "var(--teal)" : "var(--ink)";
  const online = engine ? step < 2 : true;
  const gone = step === 5;
  const flowing = !engine && step === 3;
  const roof = s.at([2.4, 1.3, Z]);
  const out = [[X, 3.4, 0.2], [X + 1.7, 3.4, 0.2]] as P3[];
  const inn = [[1, Y, 0.2], [1, Y + 1.9, 0.2]] as P3[];
  return (
    <svg viewBox="0 0 450 420" className="rf-scene" role="img" aria-label={`${title}. ${sub}`}>
      <Patterns id={`bx-${kind}`} />
      <text x="0" y="16" fontSize="15" fontWeight="600" fill="var(--head)">{title}</text>
      <text x="0" y="34" className="rf-m" fontSize="11" fill={engine ? "var(--teal)" : "var(--muted)"}>{sub}</text>
      {/* Three slots are shared by every job; a fourth box waits. */}
      {!engine && (
        <g>
          {[0, 1, 2, 3].map((i) => { const m = isoSpace(7, 352 + i * 25, 14); return <Box key={i} s={m} at={[0, 0, 0]} size={[1.5, 1.5, 1.5]} look={i === 3 ? { dash: "2 2", stroke: "var(--muted)", left: "none", right: "none", top: "none" } : {}} />; })}
          <text x="447" y="46" textAnchor="end" className="rf-m" fontSize="10.5" fill="var(--muted)">3 at once, rest wait</text>
        </g>
      )}
      {/* The line to the public web. */}
      <g>
        <path d={`M${roof[0]} 40V${online ? roof[1] : 56}`} stroke={online ? "var(--ink)" : "var(--muted)"} strokeDasharray="4 3" fill="none" className={flowing ? "rf-flow" : undefined} />
        <text x={roof[0] + 9} y="49" className="rf-m" fontSize="11" fill="var(--muted)">public web</text>
        {!online && <path d={`M${roof[0] - 4.5} 55l9 9m0 -9l-9 9`} stroke="var(--teal)" strokeWidth="1.8" />}
      </g>
      <g className="rf-box" data-gone={gone || undefined}>
        <Wire s={s} at={[0, 0, 0]} size={[X, Y, Z]} part="back" stroke={stroke} fill={engine ? "var(--teal-wash)" : "var(--tint)"} />
        {Array.from({ length: 6 }, (_, i) => <path key={i} d={s.line([i + 1, 0, 0], [i + 1, Y, 0])} stroke={stroke} strokeOpacity=".16" />)}
        {Array.from({ length: 4 }, (_, i) => <path key={i} d={s.line([0, i + 1, 0], [X, i + 1, 0])} stroke={stroke} strokeOpacity=".16" />)}
        <path className="rf-seal" data-on={(engine && step >= 2) || undefined} d={s.face([0, 0, Z], [X, 0, Z], [X, Y, Z], [0, Y, Z])} fill={`url(#bx-${kind}-lines)`} fillOpacity=".55" />
        {children}
        {/* Sealing a box closes its roof and puts a hatched skirt around the base. */}
        <g className="rf-seal" data-on={(engine && step >= 2) || undefined}>
          {[0].map((z) => <g key={z}><path d={s.face([0, Y, z], [X, Y, z], [X, Y, z + 0.42], [0, Y, z + 0.42])} fill={`url(#bx-${kind}-lines)`} stroke={stroke} strokeWidth=".8" /><path d={s.face([X, 0, z], [X, Y, z], [X, Y, z + 0.42], [X, 0, z + 0.42])} fill={`url(#bx-${kind}-lines)`} stroke={stroke} strokeWidth=".8" /></g>)}
        </g>
        <Wire s={s} at={[0, 0, 0]} size={[X, Y, Z]} part="front" stroke={stroke} width={engine && step >= 2 ? 1.8 : 1.1} />
        <Printed lines={lines} step={step} />
      </g>
      {/* Files in on the left, one document out on the right. */}
      <g className="rf-io" data-on={step === 1 || undefined}><path d={s.line(...[...inn].reverse())} stroke={stroke} fill="none" /><path d={s.face([0.75, Y + 0.35, 0.2], [1, Y, 0.2], [1.25, Y + 0.35, 0.2])} fill={stroke} /><text x={s.at(inn[1]!)[0] - 4} y={s.at(inn[1]!)[1] + 14} className="rf-m" fontSize="11" fill="var(--text)" textAnchor="middle">files in</text></g>
      <g className="rf-io" data-on={step === 4 || undefined}><path d={s.line(...out)} stroke={stroke} fill="none" /><path d={s.face([X + 1.35, 3.15, 0.2], [X + 1.7, 3.4, 0.2], [X + 1.35, 3.65, 0.2])} fill={stroke} /><text x={s.at(out[1]!)[0] - 2} y={s.at(out[1]!)[1] + 18} className="rf-m" fontSize="11" fill="var(--text)" textAnchor="middle">stdout</text></g>
      <text x="0" y="410" fontSize="13" fill="var(--text)">{STEPS[step]![kind]}</text>
    </svg>
  );
}

const PAGES = ["pricing", "changelog", "news"];
export function BoxesFigure() {
  const wrap = useRef<HTMLDivElement>(null);
  const inView = useInView(wrap, 0.4);
  const reduced = useReduced();
  const [step, setStep] = useState(3);
  const [playing, setPlaying] = useState(true);
  useEffect(() => {
    if (!inView || !playing || reduced) return;
    const timer = setInterval(() => setStep((v) => (v + 1) % STEPS.length), 2800);
    return () => clearInterval(timer);
  }, [inView, playing, reduced]);
  const has = step >= 1 && step < 5;
  return (
    <Figure number={3} label="How a sandbox job is isolated" caption={<>Two kinds of job go through the same function. At most three boxes run at once, and the rest wait for a free slot. The code is abridged from <code>agent/lib/fanout.ts</code>; the third line is the whole difference between the two boxes.</>}>
      <div className="rf-scenes" ref={wrap}>
        <Scene kind="fetch" step={step} title="Fetch a competitor's pages" sub="internet: true" lines={["$ python3 fetch_pages.py \\", "  competitor.json", "GET pricing, changelog, …", '{"id":…,"pages":[…]}']}>
          <Terminal />
          {PAGES.map((p, i) => {
            const x = 0.3 + i * 2.15;
            const on = step >= 3 && step < 5;
            return <g key={p} className="rf-page" data-on={on || undefined} style={{ transitionDelay: `${i * 260}ms` }}>
              <Box s={s} at={[x, 1.75, 0]} size={[1.85, 0.95, 0.06]} /><On s={s} at={[x + 0.1, 2.3, 0.06]} plane="floor"><text className="rf-m" fontSize="8.8" fill="var(--muted)">{p}</text></On></g>;
          })}
          <Sheet at={[0.3, 3.2, 0]} name="fetch_pages.py" on={has} i={0} />
          <Sheet at={[3.5, 3.2, 0]} name="competitor.json" on={has} i={1} />
        </Scene>
        <Scene kind="engine" step={step} title="Run the financial engine" sub={step < 2 ? "network: open" : "network: deny-all"} lines={["$ python3 runway.py \\", "  --items items.json", "for t in range(36): …", '{"baselineRunway":13.5,…}']}>
          <Terminal />
          <g><Sheet at={[0.3, 1.95, 0]} name="runway.py" on={has} i={0} stroke="var(--teal)" /><Sheet at={[3.5, 1.95, 0]} name="profile.json" on={has} i={1} stroke="var(--teal)" /><Sheet at={[0.3, 3.2, 0]} name="chains.json" on={has} i={2} stroke="var(--teal)" /><Sheet at={[3.5, 3.2, 0]} name="items.json" on={has} i={3} stroke="var(--teal)" /></g>
        </Scene>
      </div>
      <ol className="rf-code" aria-label="The life of a box">
        {STEPS.map((item, i) => (
          <li key={item.name}><button type="button" aria-current={step === i ? "step" : undefined} onClick={() => { setStep(i); setPlaying(false); }}><span>{item.name}</span><code>{item.code}</code></button></li>
        ))}
      </ol>
      {!reduced && <button type="button" className="rf-button" onClick={() => setPlaying(!playing)}>{playing ? "Pause" : "Play"}</button>}
    </Figure>
  );
}
