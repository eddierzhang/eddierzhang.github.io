import { useEffect, useRef, useState } from "react";
import { Figure, Logo, Patterns, useInView, useReduced, useWidth } from "./kit";
import { base, profile, simulate } from "./model";

const k = (v: number) => `$${Math.round(v / 1000).toLocaleString("en-US")}k`;
const pct = (v: number) => `${Number((v * 100).toFixed(2))}%`.replace("-", "−");
const FOUND = 0.3;

type Row = { text: string; tone: "same" | "old" | "new" };
const Mono = ({ x, y, children, fill = "var(--text)", size = 10.5, weight = 400, anchor }: { x: number; y: number; children: React.ReactNode; fill?: string; size?: number; weight?: number; anchor?: "middle" | "end" }) => (
  <text x={x} y={y} className="rf-m" fontSize={size} fill={fill} fontWeight={weight} textAnchor={anchor} xmlSpace="preserve">{children}</text>
);

// ---------- Above the line: text becomes a record ----------
function Reading({ width: available, price, cut }: { width: number; price: string; cut: number }) {
  const tall = available < 700;
  const width = tall ? available : 920;
  const at = tall
    ? { pages: [0, 26], diff: [0, 236], prompt: [0, 402], gate: [0, 540], json: [0, 650] }
    : { pages: [0, 36], diff: [218, 36], prompt: [458, 36], gate: [628, 32], json: [722, 36] };
  const H = tall ? 826 : 296;
  const full = tall ? Math.min(width, 330) : 0;
  const page: Row[] = [{ text: "Free: $0", tone: "same" }, { text: `Pro: ${price}`, tone: "new" }, { text: "Business: $35", tone: "same" }, { text: "New: Action items now…", tone: "new" }];
  const diff: Row[] = [{ text: "  Free: $0 per seat", tone: "same" }, { text: "- Pro: $20 per seat", tone: "old" }, { text: `+ Pro: ${price} per seat`, tone: "new" }, { text: "  Business: $35 per seat", tone: "same" }, { text: "+ New: Action items now…", tone: "new" }];
  const mark = { same: "var(--muted)", old: "var(--red)", new: "var(--head)" };
  const [px, py] = at.pages as [number, number];
  const [dx, dy] = at.diff as [number, number];
  const [cx, cy] = at.prompt as [number, number];
  const [gx, gy] = at.gate as [number, number];
  const [jx, jy] = at.json as [number, number];
  const rowY = (i: number) => py + 74 + i * 26;
  const diffY = (i: number) => dy + 34 + i * 21;
  const curve = (x0: number, y0: number, x1: number, y1: number) => `M${x0} ${y0}C${(x0 + x1) / 2} ${y0} ${(x0 + x1) / 2} ${y1} ${x1} ${y1}`;
  const head = (x: number, y: number, title: string) => <text x={x} y={y} fontSize="13" fontWeight="600" fill="var(--head)">{title}</text>;
  const gateY = gy + 106;
  const tallX = [full - 62, full - 38];
  return (
    <svg viewBox={`0 0 ${width} ${H}`} width="100%" role="img" aria-label={`Two copies of a pricing page are compared. The changed lines go to the model through AI Gateway, which returns a typed record with a cut of ${cut}.`}>
      <Patterns id="pl" />
      {!tall && <rect x="0" y="0" width={width} height={H} fill="url(#pl-grid)" />}
      {/* Threads: unchanged lines stop at the comparison; the changed ones go on through the gate. */}
      {tall ? (
        <g fill="none">
          {tallX.map((x, i) => <path key={x} d={`M${x} 196V${jy - 16}`} className="rf-thread" style={{ animationDelay: `${i * 0.5}s` }} />)}
          {[full - 130, full - 100].map((x) => <g key={x}><path d={`M${x} 196V${dy - 22}`} stroke="var(--muted)" strokeDasharray="1 3" /></g>)}
        </g>
      ) : (
        <g fill="none">
          <path d={curve(184, rowY(0) - 4, dx, diffY(0) - 4)} stroke="var(--muted)" strokeDasharray="1 3" />
          <path d={curve(184, rowY(2) - 4, dx, diffY(3) - 4)} stroke="var(--muted)" strokeDasharray="1 3" />
          <path d={curve(184, rowY(1) - 4, dx, diffY(2) - 4)} className="rf-thread" /><path d={curve(184, rowY(3) - 4, dx, diffY(4) - 4)} className="rf-thread" />
          <path d={curve(dx + 196, diffY(2) - 4, cx, cy + 98)} className="rf-thread" /><path d={curve(dx + 196, diffY(4) - 4, cx, cy + 112)} className="rf-thread" />
          <path d={curve(cx + 130, cy + 98, gx, gateY - 4)} className="rf-thread" /><path d={curve(cx + 130, cy + 112, gx, gateY + 4)} className="rf-thread" />
          <path d={`M${gx} ${gateY - 4}h52`} className="rf-thread" /><path d={`M${gx} ${gateY + 4}h52`} className="rf-thread" />
          <path d={curve(gx + 52, gateY - 4, jx - 2, jy + 92)} className="rf-thread" /><path d={curve(gx + 52, gateY + 4, jx - 2, jy + 205)} className="rf-thread" />
        </g>
      )}
      {head(px, py - 14, "Two copies of one page")}
      <g>
        <rect x={px + 12.5} y={py + 0.5} width={tall ? full - 13 : 172} height="150" fill="var(--paper)" stroke="var(--ink)" strokeOpacity=".5" />
        <Mono x={px + 22} y={py + 15} fill="var(--muted)" size={10}>last week</Mono>
        <rect x={px + 0.5} y={py + 22.5} width={tall ? full - 13 : 172} height="150" fill="var(--paper)" stroke="var(--ink)" />
        <path d={`M${px} ${py + 41.5}h${tall ? full - 12 : 173}`} stroke="var(--ink)" strokeOpacity=".4" />
        <Mono x={px + 10} y={py + 36} fill="var(--muted)" size={10}>this week</Mono>
        {page.map((r, i) => <g key={r.text}>{r.tone === "new" && <rect x={px + 5} y={rowY(i) - 15} width={tall ? full - 22 : 163} height="20" fill="var(--amber-wash)" />}<Mono x={px + 10} y={rowY(i)} fill={mark[r.tone]} weight={r.tone === "new" ? 500 : 400}>{r.text}</Mono></g>)}
      </g>
      {head(dx, dy - 14 + (tall ? 0 : 0), "What differs")}
      <rect x={dx + 0.5} y={dy + 0.5} width={tall ? full - 1 : 195} height="128" fill="var(--paper)" stroke="var(--ink)" />
      <Mono x={dx + 9} y={dy + 15} fill="var(--muted)" size={10}>sha256 differs</Mono>
      {diff.map((r, i) => <g key={r.text}>{r.tone !== "same" && <rect x={dx + 4} y={diffY(i) - 13} width={tall ? full - 8 : 188} height="18" fill={r.tone === "old" ? "var(--red-wash)" : "var(--amber-wash)"} />}<Mono x={dx + 9} y={diffY(i)} fill={mark[r.tone]}>{r.text}</Mono></g>)}
      {head(cx, cy - 14, "What the model reads")}
      {["instructions.md", "tool schemas", "both page texts"].map((t, i) => (
        <g key={t}><rect x={cx + 0.5} y={cy + i * 36 + 0.5 + (i === 2 ? 4 : 0)} width={tall ? full - 1 : 129} height={i === 2 ? 46 : 30} fill="var(--paper)" stroke="var(--ink)" strokeOpacity={i === 2 ? 1 : 0.5} /><Mono x={cx + 9} y={cy + i * 36 + 19 + (i === 2 ? 4 : 0)} fill={i === 2 ? "var(--head)" : "var(--muted)"}>{t}</Mono></g>
      ))}
      {tall ? (
        <g>
          <rect x="0.5" y={gy + 0.5} width={full - 78} height="66" fill="url(#pl-dots)" stroke="var(--amber)" /><rect x={full - 22.5} y={gy + 0.5} width="22" height="66" fill="url(#pl-dots)" stroke="var(--amber)" />
          <rect x="14" y={gy + 14} width="176" height="39" fill="var(--paper)" /><Logo name="vercel" x={22} y={gy + 19} size={11} fill="var(--amber)" /><text x="40" y={gy + 29} fontSize="13" fontWeight="600" fill="var(--head)">AI Gateway</text><Mono x={22} y={gy + 46} fill="var(--muted)" size={10}>openai/gpt-6-luna-fast</Mono>
        </g>
      ) : (
        <g>
          <rect x={gx + 0.5} y={gy - 4.5} width="51" height={gateY - gy - 9} fill="url(#pl-dots)" stroke="var(--amber)" /><rect x={gx + 0.5} y={gateY + 13.5} width="51" height="76" fill="url(#pl-dots)" stroke="var(--amber)" />
          <rect x={gx + 15} y={gy + 34} width="22" height="22" fill="var(--paper)" /><Logo name="vercel" x={gx + 19} y={gy + 38} size={14} fill="var(--amber)" />
          <text x={gx + 26} y={gateY + 108} textAnchor="middle" fontSize="13" fontWeight="600" fill="var(--head)">AI Gateway</text><Mono x={gx + 26} y={gateY + 124} anchor="middle" fill="var(--muted)" size={10}>gpt-6-luna-fast</Mono>
        </g>
      )}
      {head(jx, jy - 12, "What comes back")}
      <g>
        <rect x={jx + 0.5} y={jy + 0.5} width={tall ? full - 1 : 197} height="140" fill="var(--paper)" stroke="var(--ink)" />
        {["{", '  "type": "price",', '  "trigger": "price_cut",'].map((t, i) => <Mono key={t} x={jx + 10} y={jy + 22 + i * 18}>{t}</Mono>)}
        <Mono x={jx + 10} y={jy + 76}>{'  "params": {'}</Mono>
        <rect x={jx + 31} y={jy + 82} width="86" height="20" fill="var(--teal-wash)" stroke="var(--teal)" />
        <Mono x={jx + 36} y={jy + 96} fill="var(--teal)" weight={500} size={12}>{`"cut": ${cut}`}</Mono>
        <Mono x={jx + 10} y={jy + 118}>{"  }"}</Mono><Mono x={jx + 10} y={jy + 133}>{"}"}</Mono>
        {!tall && <><rect x={jx + 0.5} y={jy + 188.5} width="197" height="32" fill="var(--paper)" stroke="var(--ink)" strokeOpacity=".5" /><Mono x={jx + 10} y={jy + 208} fill="var(--muted)">{'{ "feature_launch", … }'}</Mono></>}
      </g>
      {/* The one number that crosses. */}
      <path d={tall ? `M74 ${jy + 102}V${jy + 158}H1V${H}` : `M${jx + 74} ${jy + 102}V${jy + 160}H${jx - 12}V286H1V${H}`} fill="none" stroke="var(--teal)" strokeWidth="2" />
    </svg>
  );
}

// ---------- Below the line: the engine's months ----------
type Sim = ReturnType<typeof simulate>;
function Months({ width, sim, month, setMonth, drawn }: { width: number; sim: Sim; month: number; setMonth: (m: number) => void; drawn: number }) {
  const left = width < 420 ? 44 : 58;
  const span = 14;
  const col = (width - left - 4) / span;
  const x = (m: number) => left + m * col;
  const rows = [
    { key: "mrr" as const, name: "MRR", top: 22, h: 62, max: 345000, tone: "var(--ink)" },
    { key: "netBurn" as const, name: "Burn", top: 116, h: 62, max: 400000, tone: "var(--ink)" },
    { key: "cash" as const, name: "Cash", top: 212, h: 150, max: profile.cash, tone: "var(--teal)" },
  ];
  const H = 390;
  const end = sim.runway;
  const floor = 212 + 150;
  return (
    <svg viewBox={`0 0 ${width} ${H}`} width={width} height={H} role="group" aria-label={`Month by month projection. Cash runs out after ${end} months, against ${base.runway} before the price cut.`}>
      <Patterns id="mo" />
      <rect x={x(month) - 2} y="4" width={col} height={floor + 22} fill="var(--pick)" />
      {rows.map((r) => (
        <g key={r.key}>
          <text x="0" y={r.top + r.h - 2} fontSize="12" fontWeight="600" fill="var(--head)">{r.name}</text>
          <path d={`M${left - 4} ${r.top + r.h + 0.5}H${width}`} stroke="var(--ink)" strokeOpacity=".6" />
          {base.series.map((b) => { const h = (b[r.key] / r.max) * r.h; return <path key={b.month} d={`M${x(b.month)} ${r.top + r.h - h}h${col - 4}`} stroke="var(--ink)" strokeWidth="1.2" strokeDasharray="2 2" strokeOpacity=".65" />; })}
          {sim.months.map((m) => {
            const h = (m[r.key] / r.max) * r.h;
            return <rect key={m.month} className="rf-col" style={{ transitionDelay: `${m.month * 28}ms`, clipPath: `inset(${(100 * (1 - h / r.h)).toFixed(2)}% 0 0 0)`, opacity: m.month <= drawn ? 1 : 0.08 }} x={x(m.month)} y={r.top} width={col - 4} height={r.h} fill={r.key === "cash" ? "url(#mo-lines)" : "var(--ink)"} fillOpacity={r.key === "cash" ? 1 : m.month === month ? 0.85 : 0.32} />;
          })}
          {sim.months[month] && <text x={Math.min(x(month) + col / 2 - 2, width - 26)} y={r.top - 5} textAnchor="middle" className="rf-m" fontSize="11" fontWeight="500" fill={r.key === "cash" ? "var(--teal)" : "var(--head)"}>{k(sim.months[month]![r.key])}</text>}
        </g>
      ))}
      <text x="0" y="14" fontSize="0">months</text>
      {Array.from({ length: 14 }, (_, m) => (width > 420 || m % 2 === 0) && <Mono key={m} x={x(m) + (col - 4) / 2} y={floor + 17} anchor="middle" fill="var(--muted)" size={10.5}>{m}</Mono>)}
      <g className="rf-end" style={{ transform: `translateX(${x(end)}px)`, opacity: drawn >= sim.months.length - 1 ? 1 : 0 }}>
        <path d={`M0 ${floor - 62}V${floor}`} stroke="var(--red)" strokeWidth="1.6" /><path d={`M0 ${floor - 62}h-9l3 4.500-3 4.500h9z`} fill="var(--red)" />
        <text x="-14" y={floor - 52} textAnchor="end" fontSize="13" fontWeight="600" fill="var(--red)">{end.toFixed(1)}</text>
      </g>
      <path d={`M${x(base.runway)} ${floor - 34}V${floor}`} stroke="var(--ink)" strokeDasharray="3 3" />
      <text x={x(base.runway)} y={floor - 41} textAnchor="middle" fontSize="12" fill="var(--muted)">{base.runway}</text>
      {Array.from({ length: sim.months.length }, (_, m) => <rect key={m} x={x(m) - 2} y="4" width={col} height={floor + 20} fill="transparent" onMouseEnter={() => setMonth(m)} onClick={() => setMonth(m)} />)}
    </svg>
  );
}

export function PipelineFigure() {
  const [top, topWidth] = useWidth<HTMLDivElement>();
  const [chart, chartWidth] = useWidth<HTMLDivElement>(560);
  const inView = useInView(chart, 0.5);
  const reduced = useReduced();
  const [cut, setCut] = useState(FOUND);
  const [match, setMatch] = useState(0.5);
  const sim = simulate(cut, match);
  const last = sim.months.length - 1;
  const [picked, setPicked] = useState<number | null>(null);
  const [drawn, setDrawn] = useState(99);
  const played = useRef(false);
  useEffect(() => {
    if (!inView || reduced || played.current) return;
    played.current = true;
    setDrawn(0);
    const timer = setInterval(() => setDrawn((d) => { if (d >= 14) { clearInterval(timer); return 99; } return d + 1; }), 260);
  }, [inView, reduced]);
  const month = Math.min(last, picked ?? Math.min(drawn, last));
  const now = sim.months[month]!;
  const next = sim.months[month + 1];
  const price = `$${Number((20 * (1 - cut)).toFixed(2))}`;
  const change = Number((sim.runway - base.runway).toFixed(1));
  const net = now.growth;
  const lines: { code: string; worked: string; on?: boolean }[] = [
    { code: "g = new × (1 − cut × match) − lost − churn", worked: `10% × (1 − ${cut} × ${match}) − ${pct(sim.lost)} − 2% = ${pct(net)}` },
    { code: "burn = opex − MRR × margin", worked: `${k(now.opex)} − ${k(now.mrr)} × 0.62 = ${k(now.netBurn)}` },
    next
      ? { code: "cash = cash − burn", worked: `${k(now.cash)} − ${k(now.netBurn)} = ${k(next.cash)}` }
      : { code: "if cash < burn: runway = t + cash ÷ burn", worked: `${now.month} + ${k(now.cash)} ÷ ${k(now.netBurn)} = ${sim.runway.toFixed(1)} months`, on: true },
    { code: "MRR = MRR × (1 + g)", worked: next ? `${k(now.mrr)} × ${(1 + net).toFixed(4).replace(/0+$/, "")} = ${k(next.mrr)}` : "stopped" },
    { code: "opex = opex × 1.02", worked: next ? `${k(now.opex)} × 1.02 = ${k(next.opex)}` : "stopped" },
  ];
  return (
    <Figure number={4} label="From a pricing page to months of runway" caption={<>Sample data: both companies are fictional. This follows the price cut alone. The engine here is the app's own TypeScript port of <code>runway.py</code>; dashed marks show the projection without the cut. These are results of editable assumptions, not forecasts.</>}>
      <div ref={top}><Reading width={topWidth} price={price} cut={cut} /></div>
      <div className="rf-border">
        <p><svg width="26" height="12" aria-hidden="true"><Patterns id="b1" /><rect width="26" height="12" fill="url(#b1-dots)" /></svg>Above: the model's judgement. It can vary from run to run.</p>
        <p><svg width="26" height="12" aria-hidden="true"><Patterns id="b2" /><rect width="26" height="12" fill="url(#b2-lines)" /></svg>Below: arithmetic. The same input gives the same answer.</p>
      </div>
      <div className="rf-engine">
        <div className="rf-sums">
          <p className="rf-sums-head">for t in range(36): <b>t = {now.month}</b></p>
          <ol>{lines.map((l) => <li key={l.code} data-on={l.on || undefined} data-off={l.worked === "stopped" || undefined}><code>{l.code}</code><span>{l.worked}</span></li>)}</ol>
        </div>
        <div ref={chart} onMouseLeave={() => setPicked(null)}><Months width={chartWidth} sim={sim} month={month} setMonth={setPicked} drawn={drawn} /></div>
      </div>
      <div className="rf-controls">
        <label>Size of the competitor's cut <output>{pct(cut)}</output><input type="range" min="5" max="50" step="5" value={Math.round(cut * 100)} onChange={(e) => { setCut(Number(e.target.value) / 100); setDrawn(99); }} /></label>
        <label>Share of it we match <output>{pct(match)}</output><input type="range" min="0" max="100" step="10" value={Math.round(match * 100)} onChange={(e) => { setMatch(Number(e.target.value) / 100); setDrawn(99); }} /></label>
        <p aria-live="polite"><strong>{sim.runway.toFixed(1)}</strong> months <span>{change < 0 ? `${Math.abs(change)} fewer than without it` : "no change"}</span></p>
      </div>
      {(cut !== FOUND || match !== 0.5) && <p className="rf-note">The agent found a 30% cut, and the default is to match half. <button type="button" onClick={() => { setCut(FOUND); setMatch(0.5); }}>Reset</button></p>}
    </Figure>
  );
}
