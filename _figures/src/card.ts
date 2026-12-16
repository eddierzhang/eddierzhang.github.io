// The Runway Radar picture on the home page: page diff, engine call, engine result, projection.
// Every value is from the recorded run, the sample brief or the engine.
import { runCombined, runItem } from "@engine/engine";
import { signalItems } from "@/lib/figure-model";
import type { Data } from "./data";

export function card({ brief, event }: Data, font: string): string {
  const cut = signalItems(brief).find((i) => i.trigger === "price_cut")!;
  const base = runCombined(brief.profile, brief.chains, []);
  const run = runItem(brief.profile, brief.chains, cut);
  const prices = String(event.change).match(/\$\d+/g);
  const burn = run.steps.join(" ").match(/\+\$\d+k/)?.[0];
  if (prices?.length !== 2 || !burn || event.params.cut !== cut.params?.cut) throw new Error("The card's values no longer match the data");
  const pct = (v: number) => `${+(v * 100).toFixed(1)}%`;

  const [left, right, top, floor] = [286, 458, 138, 254];
  const x = (m: number) => +(left + (m / 15) * (right - left)).toFixed(1);
  const y = (v: number) => +(floor - (v / 4.4e6) * (floor - top)).toFixed(1);
  const line = (r: { cash: readonly number[]; runwayAfter: number }) => [...r.cash.flatMap((v, m) => (v > 0 && m < r.runwayAfter ? [`${x(m)} ${y(v)}`] : [])), `${x(r.runwayAfter)} ${floor}`];
  const [a, b] = [line(base), line(run)];
  const [end, was] = [x(run.runwayAfter), x(base.runwayAfter)];
  const [white, mute, red, green] = ["#fff", "#a3a3a3", "#ff6b5e", "#5fd38d"];
  const panel = (py: number, name: string, body: string) => `<rect x="20.5" y="${py}.5" width="208" height="76" fill="#000" stroke="#fff" stroke-opacity=".55"/><path d="M20 ${py + 24}.5H229" stroke="#fff" stroke-opacity=".3"/><text x="31" y="${py + 17}" fill="${mute}" font-size="12">${name}</text>${body}`;
  const row = (py: number, key: string, value: string) => `<text x="31" y="${py}" fill="${mute}">${key}</text><text x="218" y="${py}" text-anchor="end">${value}</text>`;
  const down = (py: number) => `<path d="M124.5 ${py}V${py + 16}M120 ${py + 11}.5L124.5 ${py + 16}L129 ${py + 11}.5" fill="none" stroke="#fff"/>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 300" width="1440" height="900" font-family="Geist Mono, monospace" font-size="13" fill="${white}">
<style>@font-face{font-family:Geist Mono;font-weight:100 900;src:url(data:font/woff2;base64,${font})}</style>
<defs><pattern id="g" width="20" height="20" patternUnits="userSpaceOnUse"><path d="M20 .5H.5V20" fill="none" stroke="#fff" stroke-opacity=".09"/></pattern></defs>
<rect width="480" height="300" fill="#000"/><rect width="480" height="300" fill="url(#g)"/>
${panel(16, "competitor page diff", `<rect x="21" y="41" width="207" height="25" fill="${red}" fill-opacity=".16"/><rect x="21" y="66" width="207" height="26" fill="${green}" fill-opacity=".16"/><text x="31" y="58" fill="${red}">- Pro: ${prices[0]} per seat</text><text x="31" y="83" fill="${green}">+ Pro: ${prices[1]} per seat</text>`)}
${down(93)}
${panel(112, "run_chains(signal)", row(154, "trigger", `"${event.trigger}"`) + row(177, "cut", String(event.params.cut)))}
${down(189)}
${panel(208, "engine result", row(250, "growth", `${pct(run.growthAfter)}`) + row(273, "burn, month 6", burn))}
<path d="M229 246.500H241.500V54.500H256M251.500 50L256 54.500L251.500 59" fill="none" stroke="#fff"/>
<text x="266" y="33" fill="${mute}" font-size="12">runway, months</text>
<text x="262" y="82" font-size="50" font-weight="600" letter-spacing="-3">${run.runwayAfter.toFixed(1)}</text>
<text x="458" y="82" text-anchor="end" font-size="20" font-weight="600" fill="${red}">−${Math.abs(run.runwayDelta).toFixed(1)}</text>
<text x="266" y="109" fill="${mute}" font-size="12">range ${run.runwayRange.map((v) => v!.toFixed(1)).join("–")}</text>
${[2, 4].map((v) => `<path d="M${left} ${y(v * 1e6)}H${right}" stroke="#fff" stroke-opacity=".3" stroke-dasharray="2 4"/><text x="${left - 5}" y="${y(v * 1e6) + 4}" text-anchor="end" font-size="11" fill="${mute}">$${v}m</text>`).join("")}
${[0, 3, 6, 9, 12, 15].map((m) => `<path d="M${x(m)} ${floor}v5" stroke="#fff"/><text x="${x(m)}" y="${floor + 20}" text-anchor="${m === 15 ? "end" : "middle"}" font-size="12" fill="${mute}">${m}</text>`).join("")}
<path d="M${a.join("L")}L${[...b].reverse().join("L")}z" fill="${red}" fill-opacity=".45"/>
<path d="M${a.join("L")}" fill="none" stroke="#fff" stroke-opacity=".75" stroke-width="1.200" stroke-dasharray="4 3"/>
<path d="M${b.join("L")}" fill="none" stroke="#fff" stroke-width="2.500" stroke-linejoin="round"/>
<path d="M${left} ${top}V${floor}H${right}" fill="none" stroke="#fff"/>
<path d="M${end} ${floor}H${was}" stroke="${red}" stroke-width="5"/>
<circle cx="${end}" cy="${floor}" r="4.500" fill="#fff" stroke="#000" stroke-width="2"/>
</svg>
`;
}
