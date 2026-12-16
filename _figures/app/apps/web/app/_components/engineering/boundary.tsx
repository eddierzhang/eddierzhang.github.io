"use client";

import { useState } from "react";
import { cashLine } from "@/lib/figure-model";
import { baselineOf, runItem } from "@engine/engine";
import type { Brief } from "@engine/schemas";
import { Figure, path } from "../figures/frame";
import { useStage, useTween } from "../figures/motion";
import { Hatches, Snippet } from "./kit";

const PRICE = 20;
const usd = (v: number) => `$${v % 1 ? v.toFixed(2) : v}`;

export function BoundaryFigure({ brief, cases }: { brief: Brief; cases: number }) {
  const stage = useStage();
  const [percent, setPercent] = useState(30);
  const cut = percent / 100;
  const result = runItem(brief.profile, brief.chains, { id: "cut", trigger: "price_cut", params: { cut } });
  const base = baselineOf(brief.profile);
  const [after] = useTween([result.runwayAfter], stage.reduced);
  const x = (month: number) => 34 + (month / 15) * 336;
  const y = (cash: number) => 132 - (cash / brief.profile.cash) * 112;
  const line = (cash: readonly number[], runway: number) => path(cashLine(cash, runway).map(([m, v]) => [x(m), y(v)] as const));
  const growth = (v: number) => `${+(v * 100).toFixed(2)}%`;
  return (
    <Figure
      stage={stage}
      id="eng-boundary"
      number="06"
      title="The model reads. The engine counts."
      lead="Telling a price cut from a new headline takes judgement. Compounding 36 months of cash takes arithmetic. So the model only names the event and its inputs. Every runway figure comes from code that gives the same answer each time."
      note={`Move the price and the engine reruns in this page. The same rules exist in Python, which the agent runs, and in TypeScript, which the browser runs. A test holds the two to the same results on ${cases} recorded cases. For events with no price or plan, the model also estimates the size of the effect, within set limits.`}
    >
      <svg width="0" height="0" className="en-defs" aria-hidden><Hatches id="en6" /></svg>
      <div className="en-halves">
        <section className="en-soft" aria-labelledby="eng-soft">
          <h3 id="eng-soft">Interprets</h3>
          <p className="en-tech">Language model, may vary</p>
          <div className="en-scatter">
            <p data-drop="">“Simple, <u>fair</u> pricing”</p>
            <p data-keep="">“Pro: <s>{usd(PRICE)}</s> <b>{usd(+(PRICE * (1 - cut)).toFixed(2))}</b> per seat per month”</p>
            <p data-drop="">“© Scribely, updated Dec 13”</p>
          </div>
          <ul className="en-asks">
            <li>Is it material?</li>
            <li>Which rule describes it?</li>
            <li>With what inputs?</li>
          </ul>
          <Snippet of="rule" />
        </section>

        <section className="en-seam" aria-labelledby="eng-seam">
          <h3 id="eng-seam">What the engine gets</h3>
          <pre aria-live="polite">{"{\n  trigger: "}<b>{'"price_cut"'}</b>{",\n  params: {\n    cut: "}<b>{cut.toFixed(2)}</b>{"\n  }\n}"}</pre>
          <label htmlFor="eng-cut">Competitor&apos;s price cut<output>{percent}%</output></label>
          <input id="eng-cut" type="range" min="5" max="60" step="5" value={percent} onChange={(e) => setPercent(+e.target.value)} aria-valuetext={`${percent}% cut`} />
        </section>

        <section className="en-hard" aria-labelledby="eng-hard">
          <h3 id="eng-hard">Calculates</h3>
          <p className="en-tech">Runway engine, repeatable</p>
          <dl className="en-math">
            <div><dt><i>g</i>′</dt><dd>= <i>g</i> (1 − ½ · <b>{cut.toFixed(2)}</b>) − 0.01 · <b>{cut.toFixed(2)}</b> / 0.1</dd></div>
            <div><dt><i>g</i>′ − <i>c</i></dt><dd>= {growth(result.growthAfter)} <small>a month, was {growth(result.growthBefore)}</small></dd></div>
            <div><dt>cash<sub>t+1</sub></dt><dd>= cash<sub>t</sub> − (opex<sub>t</sub> − MRR<sub>t</sub> · <i>m</i>)</dd></div>
          </dl>
          <p className="en-fine">½ and 0.01 are the rule's default assumptions. The brief lets you edit both.</p>
          <svg viewBox="0 0 390 156" className="rr-svg" role="img" aria-label={`Cash reaches zero after ${result.runwayAfter} months, against ${base.runway} without the cut.`}>
            <path d="M34 132H380M34 132V14" stroke="var(--rr-ink)" strokeOpacity=".4" />
            {[0, 3, 6, 9, 12, 15].map((m) => <text key={m} x={x(m)} y="150" textAnchor="middle" fontSize="11" className="rr-mute">{m}</text>)}
            <text x="28" y="24" textAnchor="end" fontSize="11" className="rr-mute">$4.2m</text>
            <path d={line(base.cash, base.runway)} fill="none" stroke="var(--rr-ink)" strokeOpacity=".55" strokeWidth="1.5" strokeDasharray="5 4" />
            <path d={line(result.cash, result.runwayAfter)} fill="none" stroke="var(--rr-blue)" strokeWidth="2.5" />
            <circle cx={x(base.runway)} cy="132" r="3.5" fill="var(--rr-paper)" stroke="var(--rr-ink)" />
            <circle cx={x(result.runwayAfter)} cy="132" r="4.5" fill="var(--rr-blue)" />
          </svg>
          <p className="en-answer"><b>{after!.toFixed(1)}</b> months, was {base.runway}</p>
          <Snippet of="month" />
        </section>
      </div>
    </Figure>
  );
}
