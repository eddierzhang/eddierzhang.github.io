import { useRef, useState } from "react";
import { runItem, baselineOf } from "@engine/engine";
import type { Brief } from "@engine/schemas";
import { n, path, PlayButton, type Pt } from "@/app/_components/figures/frame";
import { useFrames } from "@/app/_components/figures/motion";
import type { Data } from "../data";
import { Dots, Panel, useBox } from "./kit";

const VIEWS = [
  { key: "page", name: "Web page", seconds: 5.2, says: "Two snapshots. Menus, headers and footers are skipped." },
  { key: "text", name: "Text", seconds: 3.6, says: "What is left is plain text. The model reads both copies." },
  { key: "event", name: "Event", seconds: 4.6, says: "The model answers with a typed event, not with prose." },
  { key: "impact", name: "Impact", seconds: 4.6, says: "The engine, not the model, calculates the runway." },
] as const;
const PLANS = [
  { name: "Free", old: "$0", now: "$0", has: ["300 minutes"] },
  { name: "Pro", old: "$20", now: "$14", has: ["Unlimited", "AI summaries", "CRM sync"] },
  { name: "Business", old: "$35", now: "$35", has: ["Admin controls", "SSO", "Priority support"] },
];
const SCAN = 0.6; // share of the page view spent scanning

function wrap(text: string, width: number): string[] {
  return text.trim().split("\n").flatMap((raw) => {
    const out: string[] = [];
    let line = "";
    for (const word of raw.split(" ")) {
      if (line && (line + " " + word).length > width) (out.push(line), (line = "  " + word));
      else line = line ? `${line} ${word}` : word;
    }
    return [...out, line];
  });
}

export function DetectFigure({ brief, event }: { brief: Brief; event: Data["event"] }) {
  const box = useBox();
  const [view, setView] = useState(0);
  const [t, setT] = useState(1);
  const [playing, setPlaying] = useState(true);
  const begun = useRef(false);
  const run = box.active && playing && !box.reduced;
  useFrames(run, (s) => {
    if (!begun.current) return (begun.current = true), setT(0);
    const next = t + s / VIEWS[view]!.seconds;
    if (next < 1) return setT(next);
    setT(0);
    setView((view + 1) % VIEWS.length);
  });
  const pick = (i: number) => (setPlaying(false), setView(i), setT(1));

  const tall = box.width < 700;
  const W = tall ? 350 : 920;
  const H = tall ? 498 : 452;
  const key = VIEWS[view]!.key;
  const scan = Math.min(1, t / SCAN);
  const item = { id: "e", trigger: event.trigger, params: event.params };
  const result = runItem(brief.profile, brief.chains, item);

  // ---- 1: the pages ----
  const pw = tall ? 169 : 436;
  const ph = tall ? 404 : 412;
  const top = 26;
  const px = [0, W - pw];
  const scanY = top + scan * ph;
  const plan = (i: number) => (tall ? { x: 12, y: 74 + i * 84, w: pw - 24, h: 76 } : { x: 18 + i * 136, y: 92, w: 128, h: 214 });
  const priceAt = (side: number): Pt => {
    const b = plan(1);
    return [px[side]! + b.x + 10, top + b.y + (tall ? 44 : 60)];
  };
  const priceSize = tall ? 22 : 30;

  // ---- 2: the text, from the recorded comparison ----
  const diff = brief.signals[0]!.page!.diff;
  const text = [diff.filter((d) => d.op !== "added"), diff.filter((d) => d.op !== "removed")].map((parts) => wrap(parts.map((d) => d.text).join(""), 52));
  const fs = tall ? 10.8 : 13;
  const cw = fs * 0.6;
  const lh = tall ? 19 : 25;
  const block = (side: number): Pt => (tall ? [0, side ? 262 : 34] : [side ? W - pw : 0, 70]);
  const row = (side: number, what: string) => text[side]!.findIndex((l) => l.startsWith(what));

  // ---- 3: the event, as the model wrote it ----
  const jfs = tall ? 10.8 : 13;
  const jw = jfs * 0.6;
  const jlh = tall ? 18 : 23;
  const json = JSON.stringify(event, null, 2).split("\n").flatMap((l) => (l.length > 50 ? [l.slice(0, l.lastIndexOf(" ", 50)), `      ${l.slice(l.lastIndexOf(" ", 50) + 1)}`] : [l]));
  const jy = (i: number) => (tall ? 22 : 34) + i * jlh;
  const triggerRow = json.findIndex((l) => l.includes('"trigger"'));
  const cutRow = json.findIndex((l) => l.includes('"cut"'));
  const cutCol = json[cutRow]!.indexOf(String(event.params.cut));

  // ---- 4: the result ----
  const base = baselineOf(brief.profile);
  const C = tall ? { x: 0, y: 326, w: 344, h: 144 } : { x: 408, y: 150, w: 506, h: 266 };
  const cx = (m: number) => C.x + (m / 15) * C.w;
  const cy = (v: number) => C.y + C.h - (v / 4_300_000) * C.h;
  const cashLine = (cash: readonly number[]): Pt[] => cash.slice(0, 16).map((v, m) => [cx(m), cy(v)]);

  // The one value that travels through all four views.
  const [prx, pry] = priceAt(1);
  const [bx, by] = block(1);
  const textRow = row(1, "Pro:");
  const token = {
    page: { x: prx, y: pry, size: priceSize, value: "$14" },
    text: { x: bx + 5 * cw, y: by + textRow * lh, size: fs, value: "$14" },
    event: { x: cutCol * jw, y: jy(cutRow), size: jfs, value: String(event.params.cut) },
    impact: { x: tall ? 148 : 148, y: 64, size: 26, value: String(event.params.cut) },
  }[key];
  const tokenOn = key !== "page" || scanY > pry + 4;
  const engine = tall ? { x: 190, y: 372, w: 158, h: 84 } : { x: 690, y: 226, w: 206, h: 124 };

  return (
    <Panel
      id="detect"
      title="Finding the one change that counts"
      lead="Follow the new price from a competitor's page to the engine."
      note="The text and the event are from a recorded run on a fictional competitor. The page design, its menu and its footer are drawn for illustration."
      tools={!box.reduced && <PlayButton playing={playing} onToggle={() => setPlaying(!playing)} what="the walk from page to runway" />}
    >
      <div className="pf-views" role="group" aria-label="View">
        {VIEWS.map((v, i) => (
          <button key={v.key} type="button" aria-pressed={i === view} onClick={() => pick(i)}>
            <i aria-hidden><u style={{ transform: `scaleX(${i < view ? 1 : i > view ? 0 : n(t)})` }} /></i>{v.name}
          </button>
        ))}
      </div>
      <p className="pf-says" aria-live={run ? "off" : "polite"}>{VIEWS[view]!.says}</p>
      <div ref={box.ref} data-compact={tall ? "" : undefined}>
        <svg viewBox={`0 0 ${W} ${H}`} className="rr-svg" role="img" aria-label={`${VIEWS[view]!.name}: ${VIEWS[view]!.says} The price falls from $20 to $14, recorded as a cut of ${event.params.cut}, and runway goes from ${result.runwayBefore} to ${result.runwayAfter} months.`}>
          <defs>
            <Dots id="dt-dots" />
            <pattern id="dt-skip" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="6" height="6" fill="var(--rr-paper)" fillOpacity=".78" /><path d="M0 0V6" stroke="var(--rr-ink)" strokeOpacity=".28" /></pattern>
          </defs>

          {key === "page" && (
            <g className="rr-fade">
              {[0, 1].map((side) => {
                const passed = (y: number) => scanY > y;
                return (
                  <g key={side}>
                    <text x={px[side]} y="13" fontSize="13" fontWeight="600">{side ? "This week" : "Last week"}</text>
                    <g transform={`translate(${px[side]} ${top})`}>
                      <rect x=".5" width={pw - 1} height={ph} rx="7" fill="var(--rr-paper)" stroke="var(--rr-ink)" strokeWidth="1.2" />
                      {/* header: the menu differs */}
                      <circle cx="20" cy="20" r="6" fill="var(--rr-ink)" />
                      <text x="32" y="24.5" fontSize={tall ? 11 : 13} fontWeight="600">Scribely</text>
                      {!tall && (side ? ["Product", "Customers", "Pricing"] : ["Product", "Pricing"]).map((w, i, all) => <text key={w} x={pw - 18 - (all.length - 1 - i) * 72} y="24.5" textAnchor="end" fontSize="11.5" className="rr-mute">{w}</text>)}
                      {tall && <path d={side ? "M140 16h16M140 20h16M140 24h16" : "M140 17h16M140 23h16"} stroke="var(--rr-ink)" />}
                      <path d={`M0 40H${pw}`} stroke="var(--rr-ink)" strokeOpacity=".2" />
                      {passed(top + 40) && <g className="rr-fade"><rect x="1" y="1" width={pw - 2} height="38" rx="6" fill="url(#dt-skip)" /><Tag x={pw * (tall ? 0.5 : 0.4)} y={24} text="header skipped" /></g>}
                      <text x={tall ? 12 : 18} y={tall ? 62 : 74} fontSize={tall ? 13 : 20} fontWeight="600" letterSpacing="-.02em">Scribely pricing</text>
                      {PLANS.map((p, i) => {
                        const b = plan(i);
                        const price = side ? p.now : p.old;
                        const changed = p.old !== p.now;
                        const lit = changed && passed(top + b.y + 50);
                        return (
                          <g key={p.name} transform={`translate(${b.x} ${b.y})`}>
                            <rect width={b.w} height={b.h} rx="5" fill={lit ? "var(--rr-paper)" : changed ? "var(--rr-shade)" : "var(--rr-paper)"} stroke={lit ? "var(--rr-red)" : "var(--rr-ink)"} strokeOpacity={lit ? 1 : 0.2} strokeWidth={lit ? 1.5 : 1} />
                            <g opacity={!changed && passed(top + b.y + 50) ? 0.45 : 1} className="pf-dim">
                              <text x="10" y={tall ? 18 : 24} fontSize={tall ? 11 : 13} fontWeight="500">{p.name}</text>
                              {!(side && changed && tokenOn) && <text x="10" y={tall ? 44 : 60} fontSize={priceSize} fontWeight="600" letterSpacing="-.04em" className="rr-m" fill={lit ? "var(--rr-mute)" : "var(--rr-ink)"} textDecoration={lit && !side ? "line-through" : undefined}>{price}</text>}
                              <text x="10" y={tall ? 61 : 80} fontSize={tall ? 10 : 11} className="rr-mute">per seat per month</text>
                              {!tall && p.has.map((f, k) => <g key={f}><path d={`M11 ${107 + k * 22}l3 3l5 -6`} fill="none" stroke="var(--rr-ink)" /><text x="26" y={111 + k * 22} fontSize="11.5">{f}</text></g>)}
                              {!tall && <rect x="10" y="178" width="108" height="24" rx={side ? 12 : 3} fill={side ? "var(--rr-ink)" : "none"} fillOpacity=".8" stroke="var(--rr-ink)" strokeOpacity=".6" />}
                            </g>
                          </g>
                        );
                      })}
                      {side === 1 && (
                        <g>
                          <text x={tall ? 12 : 18} y={tall ? 342 : 344} fontSize={tall ? 10.5 : 12.5}><tspan fontWeight="600" fill={passed(top + 330) ? "var(--rr-blue)" : "var(--rr-ink)"}>New: </tspan>{tall ? "Action items now" : "Action items now sync to Asana and Linear (beta)."}</text>
                          {tall && <text x="12" y="356" fontSize="10.5">sync to Asana, Linear</text>}
                        </g>
                      )}
                      <path d={`M0 ${ph - 40}H${pw}`} stroke="var(--rr-ink)" strokeOpacity=".2" />
                      {(side ? [0, 1, 2, 3] : [0, 1, 2]).map((k) => <rect key={k} x={(tall ? 12 : 18) + k * (tall ? 36 : 84)} y={ph - 23} width={tall ? 26 : 58} height="5" rx="2" fill="var(--rr-ink)" fillOpacity=".22" />)}
                      {passed(top + ph - 8) && <g className="rr-fade"><rect x="1" y={ph - 39} width={pw - 2} height="38" rx="6" fill="url(#dt-skip)" /><Tag x={pw / 2} y={ph - 16} text="footer skipped" /></g>}
                    </g>
                  </g>
                );
              })}
              {scan < 1 && <g><rect x="-6" y={n(scanY - 46)} width={W + 12} height="46" fill="var(--rr-blue)" fillOpacity=".06" /><path d={`M-6 ${n(scanY)}H${W + 6}`} stroke="var(--rr-blue)" strokeWidth="2" /></g>}
              {!tall && scan >= 1 && <path className="rr-fade" d={`M218 ${top + 307}v13H${px[1]! + 218}v-13`} fill="none" stroke="var(--rr-red)" strokeWidth="1.4" />}
              {!tall && scan >= 1 && <text className="rr-fade rr-m" x={W / 2} y={top + 325} textAnchor="middle" fontSize="14" fontWeight="600" fill="var(--rr-red)" stroke="var(--rr-paper)" strokeWidth="8" paintOrder="stroke">{`−${Math.round(event.params.cut * 100)}%`}</text>}
            </g>
          )}

          {key === "text" && (
            <g className="rr-fade">
              {[0, 1].map((side) => {
                const [x0, y0] = block(side);
                return (
                  <g key={side}>
                    <text x={x0} y={y0 - (tall ? 22 : 40)} fontSize="13" fontWeight="600">{side ? "currentText" : "previousText"}</text>
                    {text[side]!.map((l, i) => {
                      const pro = l.startsWith("Pro:");
                      const fresh = side === 1 && i >= row(1, "New:");
                      return (
                        <g key={i}>
                          {(pro || fresh) && <rect x={x0 - 6} y={y0 + i * lh - lh * 0.72} width={pw + (tall ? 181 : 0) + 6} height={lh} fill={pro ? "var(--rr-red)" : "var(--rr-blue)"} fillOpacity=".09" />}
                          <text x={x0} y={y0 + i * lh} fontSize={fs} className="rr-m" fill="var(--rr-ink)" fillOpacity={pro || fresh ? 1 : 0.5}>
                            {pro ? <>Pro: <tspan fill={side ? "transparent" : "var(--rr-red)"} textDecoration={side ? undefined : "line-through"}>{side ? "$14" : "$20"}</tspan>{l.slice(8)}</> : l}
                          </text>
                        </g>
                      );
                    })}
                  </g>
                );
              })}
              <text x={tall ? 0 : W - pw} y={tall ? 464 : 330} fontSize="13" className="rr-mute">Two changes kept. This figure follows the price.</text>
            </g>
          )}

          {key === "event" && (
            <g className="rr-fade">
              <rect x={tall ? 0 : 420} y={tall ? 340 : 0} width={tall ? 350 : 500} height={tall ? 150 : H} fill="url(#dt-dots)" />
              {[triggerRow, cutRow].map((i) => <rect key={i} x="-6" y={n(jy(i) - jlh * 0.72)} width={tall ? 356 : 470} height={jlh} fill="var(--rr-blue)" fillOpacity=".1" />)}
              {json.map((l, i) => {
                const hot = i === triggerRow || i === cutRow;
                return <text key={i} x="0" y={jy(i)} fontSize={jfs} className="rr-m" fill="var(--rr-ink)" fillOpacity={hot ? 1 : 0.55}>{i === cutRow ? <>{l.slice(0, cutCol)}<tspan fill="transparent">{l.slice(cutCol)}</tspan></> : l}</text>;
              })}
              {[triggerRow, cutRow].map((r, i) => {
                const to: Pt = [engine.x, engine.y + (tall ? 34 : 46) + i * (tall ? 34 : 46)];
                return <path key={r} d={tall ? `M${i ? 240 : 300} ${n(jy(r))}V${engine.y}` : `M464 ${n(jy(r) - 4)}C580 ${n(jy(r) - 4)} 580 ${to[1]} ${to[0]} ${to[1]}`} fill="none" stroke="var(--rr-blue)" strokeWidth="1.5" />;
              })}
              <rect x={engine.x} y={engine.y} width={engine.w} height={engine.h} rx="4" fill="var(--rr-paper)" stroke="var(--rr-blue)" strokeWidth="1.6" />
              <text x={engine.x + 12} y={tall ? engine.y + engine.h + 19 : engine.y - 9} fontSize="13" fontWeight="600" fill="var(--rr-blue)">Runway engine</text>
              {["trigger", "cut"].map((t2, i) => <g key={t2}><circle cx={tall ? (i ? 240 : 300) : engine.x} cy={tall ? engine.y : engine.y + 46 + i * 46} r="4" fill="var(--rr-blue)" /><text x={engine.x + 14} y={engine.y + (tall ? 38 : 50) + i * (tall ? 34 : 46)} fontSize={tall ? 11 : 13} className="rr-m"><tspan className="rr-mute">{t2} </tspan>{i ? event.params.cut : event.trigger}</text></g>)}
              {!tall && <text x="690" y="386" fontSize="13" className="rr-mute">It takes two fields.</text>}
              {!tall && <text x="690" y="405" fontSize="13" className="rr-mute">The rest is for the brief.</text>}
            </g>
          )}

          {key === "impact" && (
            <g className="rr-fade">
              <text x="0" y="13" fontSize="13" fontWeight="600" fill="var(--rr-blue)">Engine input</text>
              <text x="0" y="64" fontSize="18" className="rr-m">{event.trigger}</text>
              <text x="0" y="92" fontSize="12.5" className="rr-mute">the rule, and the size of the cut</text>
              <path d={`M6 ${tall ? 110 : 112}V${tall ? 238 : 330}`} stroke="var(--rr-blue)" strokeWidth="1.5" />
              {result.steps.slice(1, 4).map((s, i) => {
                const y0 = (tall ? 132 : 146) + i * (tall ? 42 : 76);
                const lines = wrap(s.replace(" → ", "\n").replace("Monthly growth 8%\n", "Monthly growth 8% → "), tall ? 60 : 46);
                return <g key={s}><circle cx="6" cy={y0} r="4.5" fill="var(--rr-paper)" stroke="var(--rr-blue)" strokeWidth="1.5" />{lines.map((l, k) => <text key={l} x="24" y={y0 + 5 + k * 19} fontSize="14" fillOpacity={k ? 0.7 : 1}>{l}</text>)}</g>;
              })}
              <text x={tall ? -3 : C.x - 4} y={tall ? 302 : 86} fontSize={tall ? 56 : 92} fontWeight="500" letterSpacing="-.06em" className="rr-m" fill="var(--rr-blue)">{result.runwayAfter.toFixed(1)}</text>
              <text x={tall ? 128 : C.x + 218} y={tall ? 300 : 84} fontSize="15" className="rr-mute">months of runway, was {result.runwayBefore}</text>
              <clipPath id="dt-clip"><rect x={C.x} y={C.y - 4} width={C.w} height={C.h + 4} /></clipPath>
              {[1, 2, 3, 4].map((v) => <path key={v} d={`M${C.x} ${n(cy(v * 1e6))}h${C.w}`} stroke="var(--rr-ink)" strokeOpacity=".3" strokeDasharray="1 5" />)}
              <g clipPath="url(#dt-clip)" fill="none">
                <path d={`${path(cashLine(base.cash))}${path(cashLine(result.cash).reverse()).replace("M", "L")}z`} fill="var(--rr-red)" fillOpacity=".14" />
                <path d={path(cashLine(base.cash))} stroke="var(--rr-ink)" strokeOpacity=".6" strokeDasharray="5 5" strokeWidth="1.4" />
                <path d={path(cashLine(result.cash))} stroke="var(--rr-blue)" strokeWidth="2.8" />
              </g>
              <path d={`M${C.x} ${C.y + C.h}h${C.w}`} stroke="var(--rr-ink)" />
              {[0, 3, 6, 9, 12, 15].map((m) => <text key={m} x={n(cx(m))} y={C.y + C.h + 20} textAnchor={m === 0 ? "start" : m === 15 ? "end" : "middle"} fontSize="12" className="rr-m rr-mute">{m}</text>)}
              <circle cx={n(cx(result.runwayBefore))} cy={C.y + C.h} r="4" fill="var(--rr-paper)" stroke="var(--rr-ink)" strokeWidth="1.4" />
              <circle cx={n(cx(result.runwayAfter))} cy={C.y + C.h} r="5.5" fill="var(--rr-blue)" stroke="var(--rr-paper)" strokeWidth="2" />
            </g>
          )}

          <g className="pf-token" data-off={tokenOn ? undefined : ""} style={{ transform: `translate(${n(token.x)}px, ${n(token.y)}px)` }}>
            <rect x={n(-token.size * 0.16)} y={n(-token.size * 0.92)} width={n(token.value.length * token.size * 0.6 + token.size * 0.3)} height={n(token.size * 1.2)} rx="3" fill="var(--rr-red)" />
            <text fontSize={token.size} fontWeight="600" className="rr-m" fill="var(--rr-paper)">{token.value}</text>
          </g>
        </svg>
      </div>
    </Panel>
  );
}

const Tag = ({ x, y, text }: { x: number; y: number; text: string }) => (
  <text x={x} y={y} textAnchor="middle" fontSize="11.5" className="rr-m" stroke="var(--rr-paper)" strokeWidth="6" paintOrder="stroke">{text}</text>
);
