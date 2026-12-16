"use client";

import { useRef, useState } from "react";
import { finish, phaseAt, simulate, SLOTS, type Phase, type SimJob, type Stage as Step, type Trouble } from "@/lib/sandbox-sim";
import { Figure, n, PlayButton } from "../figures/frame";
import { useFrames, useStage } from "../figures/motion";
import { Box, FaceText, Hatches, isometric, shape, Snippet, stroke, Tabs } from "./kit";
import { Dial } from "./surface";

const p = isometric(46, 268, 246);
const SLOT = 4.5;
const TROUBLES: { id: Trouble; name: string; what: string }[] = [
  { id: "none", name: "None", what: "Every box starts and every page loads." },
  { id: "limit", name: "Start refused", what: "Vercel limits how fast an account may start machines. A refused start waits 6 seconds, then 12, then 18, and keeps its slot while it waits. After eight refusals it gives up." },
  { id: "page", name: "Page won't load", what: "The fetcher catches this for each page. The box still returns the pages it could read, and the brief lists the missing one under Not checked. There is no retry." },
  { id: "crash", name: "Box fails", what: "The command exits with an error. The box is deleted anyway, the competitor is listed under Not checked, and the others carry on. There is no retry." },
];
const JUDGE = 4; // drawn length of the model's turn and of the engine's box, in simulated seconds
const ENGINE = 6;
const LOOP = 16; // real seconds to play a run, however long it is
const REST = 0.42;
const secs = (v: number) => `${v.toFixed(1)} s`;

export function SandboxFigure() {
  const stage = useStage();
  const c = stage.compact;
  const [count, setCount] = useState(6);
  const [fetchSeconds, setFetch] = useState(8);
  const [trouble, setTrouble] = useState(0);
  const [playing, setPlaying] = useState(true);
  const settings = { jobs: count, fetchSeconds, trouble: TROUBLES[trouble]!.id };
  const jobs = simulate(settings);
  const alone = simulate({ ...settings, slots: 1 });
  const fetched = finish(jobs);
  const single = finish(alone);
  const engineAt = fetched + JUDGE;
  const total = engineAt + ENGINE + 1.5;

  // Time is kept as a share of the run, so changing a control keeps the playhead in place.
  const [share, setShare] = useState(REST);
  const exact = useRef(REST);
  const seek = (v: number) => ((exact.current = v), setShare(v));
  useFrames(stage.active && playing && !stage.reduced, (s) => seek((exact.current + s / LOOP) % 1));
  const time = share * total;

  const running = jobs.filter((j) => j.start <= time && time < j.end);
  const waiting = jobs.filter((j) => j.start > time);
  const done = jobs.filter((j) => j.end <= time);
  const failed = done.filter((j) => j.outcome === "failed").length;
  const sealed = time >= engineAt && time < engineAt + ENGINE;
  const says =
    time < fetched
      ? `${running.length} ${running.length === 1 ? "slot" : "slots"} in use, ${waiting.length} waiting, ${done.length} finished${failed ? `, ${failed} of them failed` : ""}.`
      : time < engineAt
        ? "Every job has ended. The model decides which changes matter."
        : sealed
          ? "The engine runs alone, with its network already cut."
          : "The engine's box is deleted too. Nothing is left running.";

  return (
    <Figure
      stage={stage}
      id="eng-sandboxes"
      number="02"
      title="One machine per competitor, three at a time"
      lead="Every competitor gets a fresh sandbox, so a page that fails or misbehaves takes nothing else down. A queue hands out three slots. Change the workload, or make something go wrong, and watch the queue absorb it."
      note="A simulation. The queue, the limit of three, the retry waits and the failure handling follow the agent's code. The times for starting, copying, fetching and deleting are assumptions, not measurements."
      tools={!stage.reduced && <PlayButton playing={playing} onToggle={() => setPlaying(!playing)} what="the sandbox run" />}
    >
      <svg viewBox={c ? "76 8 740 830" : "0 8 1200 690"} className="rr-svg" role="img" aria-label="Three transparent sandboxes fetch pages from the web while other jobs wait. A fourth, sealed sandbox runs the runway engine with no network.">
        <Hatches id="en2" />
        <path d={c ? `M${p([12.6, 4.8, 0]).join(" ")}V764H392` : stroke(p, [[-0.4, 4, 0], [14.4, 4, 0], [14.4, -4.9, 0], [13.6, -4.9, 0]])} fill="none" stroke="var(--rr-ink)" strokeOpacity=".5" strokeDasharray="4 4" />
        <path d={shape(p, [[-0.4, 3.2, 0], [13.2, 3.2, 0], [13.2, 4.8, 0], [-0.4, 4.8, 0]])} fill="var(--rr-shade)" stroke="var(--rr-ink)" strokeOpacity=".35" />
        <path d={Array.from({ length: 9 }, (_, i) => stroke(p, [[1.1 + i * 1.3, 3.2, 0], [1.1 + i * 1.3, 4.8, 0]])).join("")} stroke="var(--rr-ink)" strokeOpacity=".12" />

        {waiting.map((job, i) => <Box key={job.index} p={p} at={[-1.5 - i * 0.52, 0.7, 0]} size={[0.36, 1, 0.8]} dash="3 3" />)}
        {Array.from({ length: SLOTS }, (_, slot) => <Slot key={slot} slot={slot} job={running.find((j) => j.slot === slot)} time={time} />)}
        {done.map((job, i) => <Sheet key={job.index} x={-0.1 + i * 1.3} y={3.5} outcome={job.outcome} />)}

        <g opacity={sealed ? 1 : 0.4} className="en-ease" transform={c ? "translate(-668 332)" : undefined}>
          <path d={shape(p, [[8.9, -7, 0], [13.6, -7, 0], [13.6, -3.4, 0], [8.9, -3.4, 0]])} fill="var(--rr-blue)" fillOpacity=".06" stroke="var(--rr-blue)" />
          <Box p={p} at={[9.9, -6.1, 0]} size={[2.5, 1.7, 1.3]} line="var(--rr-blue)" top="var(--rr-blue-wash)" side="url(#en2-engine)" />
          <FaceText p={p} at={[10.15, -5, 1.3]} size={14} fontWeight={600} fill="var(--rr-blue)">runway.py</FaceText>
          <Box p={p} at={[8.9, -7, 0]} size={[4.7, 3.6, 2.6]} line="var(--rr-blue)" glass width={2.2} />
          {(() => {
            const [x, y] = p([11.25, -5.2, 2.6]);
            return <path d={`M${x} ${y}v-34M${x - 13} ${y - 47}l26 26M${x + 13} ${y - 47}l-26 26`} stroke="var(--rr-red)" strokeWidth="2" fill="none" />;
          })()}
        </g>

        {c ? (
          <g fontSize="23" className="rr-mute">
            <text x="300" y="46">Public web</text>
            <text x="430" y="806">Network denied, then runs</text>
          </g>
        ) : (
          <g fontSize="13">
            <text x="452" y="34" className="rr-mute">Public web: pricing page, changelog, news</text>
            <Callout x={28} y={72} title="Waiting" lines={["Jobs over the limit"]} />
            <Callout x={28} y={438} title="Text, not HTML" lines={["Each box returns JSON", "and is then deleted"]} />
            <Callout x={1040} y={474} title="Network denied" lines={["Set before the command", "starts, not after"]} tone="var(--rr-blue)" />
            <Callout x={930} y={600} title="Back to the agent" lines={["The model judges first,", "then calls the engine"]} />
          </g>
        )}
      </svg>

      <div className="en-board">
        <div className="en-sim">
          <Dial id="eng-b-jobs" label="Competitors to check" shown={String(count)} min={1} max={10} step={1} value={count} onChange={setCount} />
          <Dial id="eng-b-fetch" label="Typical fetch time" shown={`${fetchSeconds} s`} min={2} max={25} step={1} value={fetchSeconds} onChange={setFetch} />
          <div>
            <p>What goes wrong</p>
            <Tabs label="What goes wrong" names={TROUBLES.map((t) => t.name)} value={trouble} onPick={setTrouble} />
          </div>
        </div>
        <p className="en-what" aria-live="polite">{TROUBLES[trouble]!.what}</p>
        <div className="en-bar en-clock">
          <b>{secs(time)}</b>
          <span>simulated</span>
          <p aria-live={playing && !stage.reduced ? "off" : "polite"}>{says}</p>
        </div>
        <Waterfall jobs={jobs} time={time} total={total} fetched={fetched} engineAt={engineAt} compact={c} onSeek={(v) => (setPlaying(false), seek(v))} />
        <Race jobs={jobs} alone={alone} fetched={fetched} single={single} time={time} compact={c} />
        <Snippet of={trouble === 1 ? "retry" : "slots"} />
      </div>
    </Figure>
  );
}

/** One of the three places a box can stand, and the box in it. */
function Slot({ slot, job, time }: { slot: number; job: SimJob | undefined; time: number }) {
  const x = slot * SLOT;
  const phase = job && phaseAt(job, time);
  const step = phase?.stage;
  const u = phase ? (time - phase.start) / (phase.end - phase.start) : 0;
  const online = step === "run";
  const lost = online && job!.outcome === "partial" && u > 0.55;
  const [px, py] = p([x + 1.85, 1.1, 5.1]);
  const [tx, ty] = p([x + 1.85, 1.1, 2.5]);
  const go = (u * 7) % 2;
  const bounce = go > 1 ? 2 - go : go;
  const built = step && step !== "refused";
  const tone = step === "failed" || step === "refused" ? "var(--rr-red)" : "var(--rr-ink)";
  const lines = !built ? [] : [
    `fetch-${job!.index + 1}`,
    step === "create" ? "starting 1 vCPU" : "+ competitor.json",
    step === "create" || step === "write" ? "" : "$ fetch_pages.py",
    step === "run" ? (lost ? "  timed out" : "  GET /pricing") : step === "return" || (step === "delete" && job!.outcome !== "failed") ? '{"pages":[…]}' : step === "failed" || step === "delete" ? "exit 1" : "",
  ];
  return (
    <g>
      <path d={shape(p, [[x, 0, 0], [x + 3.7, 0, 0], [x + 3.7, 2.2, 0], [x, 2.2, 0]])} fill="none" stroke="var(--rr-ink)" strokeOpacity=".35" strokeDasharray="3 4" />
      <FaceText p={p} at={[x + 0.12, 2.72, 0]} size={11} fill="var(--rr-mute)">{`slot ${slot + 1}`}</FaceText>
      <g opacity={online ? 1 : 0.28} className="en-ease">
        <path d={`M${px} ${py + 24}V${ty}`} stroke={lost ? "var(--rr-red)" : "var(--rr-ink)"} strokeDasharray="4 4" />
        <rect x={px - 34} y={py - 24} width="68" height="48" rx="3" fill="var(--rr-paper)" stroke={lost ? "var(--rr-red)" : "var(--rr-ink)"} />
        <path d={`M${px - 34} ${py - 13}H${px + 34}`} stroke="var(--rr-ink)" strokeOpacity=".5" />
        {lost ? <path d={`M${px - 7} ${py - 2}l14 14m0-14l-14 14`} stroke="var(--rr-red)" strokeWidth="2" /> : <path d={`M${px - 26} ${py - 3}h30M${px - 26} ${py + 5}h42M${px - 26} ${py + 13}h24`} stroke="var(--rr-ink)" strokeWidth="2.6" strokeOpacity=".3" />}
      </g>
      {online && !lost && <circle cx={px} cy={n(ty + (py + 24 - ty) * bounce)} r="4.5" fill="var(--rr-ink)" />}
      {step === "refused" && (
        <g>
          <Box p={p} at={[x, 0, 0]} size={[3.7, 2.2, 2.5]} glass line="var(--rr-red)" dash="5 5" />
          <text x={tx} y={ty + 62} textAnchor="middle" fontSize="14" fontWeight="600" fill="var(--rr-red)">Start refused</text>
          <text x={tx} y={ty + 82} textAnchor="middle" fontSize="13" className="rr-m" fill="var(--rr-red)">again in {Math.ceil(phase!.end - time)} s</text>
        </g>
      )}
      {built && (
        <g opacity={step === "create" ? n(0.2 + u * 0.8) : step === "delete" ? n(1 - u * 0.85) : 1}>
          <path d={shape(p, [[x + 0.25, 1.7, 0.25], [x + 3.45, 1.7, 0.25], [x + 3.45, 1.7, 2.2], [x + 0.25, 1.7, 2.2]])} fill="var(--en-term)" />
          {lines.map((t, i) => <FaceText key={i} p={p} at={[x + 0.42, 1.7, 1.84 - i * 0.43]} upright size={12.5} fill={i === 0 ? "var(--en-term-mute)" : t === "exit 1" || t.includes("timed") ? "#ff9b8f" : "var(--en-term-ink)"}>{t}</FaceText>)}
          <Box p={p} at={[x, 0, 0]} size={[3.7, 2.2, 2.5]} glass line={tone} width={1.5} />
        </g>
      )}
      {step === "return" && <Sheet x={x + 1.4} y={2.2 + u * 1.3} outcome={job!.outcome} />}
    </g>
  );
}

const look = (stage: Step) =>
  ({
    queued: { fill: "none", stroke: "none" },
    refused: { fill: "url(#en2-wait)", stroke: "var(--rr-red)" },
    create: { fill: "var(--rr-paper)", stroke: "var(--rr-ink)" },
    write: { fill: "var(--rr-paper)", stroke: "var(--rr-ink)" },
    run: { fill: "var(--rr-ink)", stroke: "var(--rr-ink)" },
    return: { fill: "var(--rr-shade)", stroke: "var(--rr-ink)" },
    failed: { fill: "var(--rr-red)", stroke: "var(--rr-red)" },
    delete: { fill: "var(--rr-shade)", stroke: "var(--rr-ink)" },
  })[stage];

const nice = (total: number) => [2, 5, 10, 20, 30, 60].find((s) => total / s <= 9) ?? 60;

/** Every job's life on one clock, over a count of the slots in use at each moment. */
function Waterfall({ jobs, time, total, fetched, engineAt, compact, onSeek }: { jobs: SimJob[]; time: number; total: number; fetched: number; engineAt: number; compact: boolean; onSeek: (share: number) => void }) {
  const W = compact ? 560 : 1180;
  const left = compact ? 66 : 150;
  const ROW = compact ? 24 : 21;
  const top = 26;
  const body = top + jobs.length * ROW;
  const x = (t: number) => n(left + (t / total) * (W - left));
  const size = compact ? 14 : 12;
  const every = nice(total);
  const edges = [...new Set([0, ...jobs.flatMap((j) => [j.start, j.end])])].sort((a, b) => a - b);
  const alive = (t: number) => jobs.filter((j) => j.start <= t && t < j.end).length;
  const foot = body + 50;
  const steps = `M${x(0)} ${foot}` + edges.map((t, i) => `V${foot - alive(t) * 11}H${x(edges[i + 1] ?? fetched)}`).join("") + `V${foot}z`;
  const bar = (ph: Phase, y: number) => {
    const w = Math.max(1, x(ph.end) - x(ph.start));
    return <rect key={ph.start} x={x(ph.start)} y={y + 4} width={w} height={ROW - 9} {...look(ph.stage)} strokeWidth=".9" />;
  };
  return (
    <svg
      viewBox={`0 0 ${W} ${foot + 8}`}
      className="rr-svg en-seek"
      role="img"
      aria-label={`Waterfall of ${jobs.length} simulated jobs over three slots, ending after ${secs(fetched)}. ${jobs.map((j) => `Job ${j.index + 1} starts at ${secs(j.start)} and ends at ${secs(j.end)}${j.outcome === "failed" ? ", failed" : ""}`).join(". ")}.`}
      onClick={(e) => {
        const box = e.currentTarget.getBoundingClientRect();
        onSeek(Math.min(0.999, Math.max(0, (((e.clientX - box.left) / box.width) * W - left) / (W - left))));
      }}
    >
      <defs><pattern id="en2-wait" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="5" height="5" fill="var(--rr-paper)" /><path d="M0 0H5" stroke="var(--rr-red)" strokeWidth="1.6" /></pattern></defs>
      <rect width={W} height={foot} fill="transparent" />
      {Array.from({ length: Math.floor(total / every) + 1 }, (_, i) => i * every).filter((t) => t < total * 0.97).map((t) => (
        <g key={t}>
          <path d={`M${x(t)} ${top - 6}V${foot}`} stroke="var(--rr-hair)" />
          <text x={x(t)} y="12" fontSize={size - 1} className="rr-m rr-mute">{t}{t === 0 ? " s" : ""}</text>
        </g>
      ))}
      {jobs.map((job, i) => {
        const y = top + i * ROW;
        const now = phaseAt(job, time);
        return (
          <g key={job.index}>
            <text x="0" y={y + ROW - 8} className="rr-m" fontSize={size} fill={now && now.stage !== "queued" ? "var(--rr-ink)" : "var(--rr-mute)"}>fetch-{job.index + 1}</text>
            {!compact && <text x="64" y={y + ROW - 8} fontSize="11.5" fill={job.outcome === "failed" ? "var(--rr-red)" : "var(--rr-mute)"}>slot {job.slot + 1}{job.outcome === "failed" ? ", failed" : job.outcome === "partial" ? ", 1 lost" : job.refusals ? `, ${job.refusals + 1} tries` : ""}</text>}
            {job.start > 0 && <path d={`M${x(0)} ${y + ROW / 2}H${x(job.start)}`} stroke="var(--rr-ink)" strokeOpacity=".45" strokeDasharray="1 4" />}
            {job.phases.filter((f) => f.stage !== "queued").map((f) => bar(f, y))}
          </g>
        );
      })}
      <rect x={x(fetched) + 1} y={top} width={x(engineAt) - x(fetched) - 2} height={body - top} fill="url(#en2-model)" stroke="var(--rr-amber)" strokeDasharray="3 2.5" />
      <rect x={x(engineAt) + 1} y={top} width={x(engineAt + ENGINE) - x(engineAt) - 2} height={Math.max(14, ROW - 6)} fill="url(#en2-engine)" stroke="var(--rr-blue)" />
      <g fontSize={size} textAnchor="middle">
        <text x={(x(fetched) + x(engineAt)) / 2} y={body + 16} fill="var(--rr-amber)">model</text>
        <text x={(x(engineAt) + x(engineAt + ENGINE)) / 2} y={top + ROW + 13} fill="var(--rr-blue)">engine</text>
      </g>
      <text x="0" y={foot - 12} fontSize={size} className="rr-mute">{compact ? "Slots" : "Slots in use, limit 3"}</text>
      <path d={`M${x(0)} ${foot - 33}H${x(fetched)}`} stroke="var(--rr-red)" strokeOpacity=".7" strokeDasharray="4 3" />
      <path d={steps} fill="var(--rr-ink)" fillOpacity=".12" stroke="var(--rr-ink)" />
      <path d={`M${x(time)} ${top - 8}V${foot}`} stroke="var(--rr-red)" strokeWidth="1.5" />
      <path d={`M${x(time) - 4} ${top - 12}h8l-4 6z`} fill="var(--rr-red)" />
    </svg>
  );
}

/** The same jobs with three slots and with one, on one scale. */
function Race({ jobs, alone, fetched, single, time, compact }: { jobs: SimJob[]; alone: SimJob[]; fetched: number; single: number; time: number; compact: boolean }) {
  const lane = (list: SimJob[], rows: number) => (
    <span className="en-lane" style={{ width: `${(finish(list) / single) * 100}%` }}>
      {Array.from({ length: rows }, (_, slot) => (
        <span key={slot}>
          {list.filter((j) => j.slot === slot).map((j) => (
            <i key={j.index} data-done={j.end <= time ? "" : undefined} data-bad={j.outcome === "failed" ? "" : undefined} style={{ left: `${(j.start / finish(list)) * 100}%`, width: `${((j.end - j.start) / finish(list)) * 100}%` }}>{!compact && rows === 1 ? j.index + 1 : ""}</i>
          ))}
        </span>
      ))}
    </span>
  );
  return (
    <dl className="en-race">
      <div><dt>Three at a time</dt><dd>{lane(jobs, SLOTS)}</dd><dd><b>{secs(fetched)}</b></dd></div>
      <div><dt>One at a time</dt><dd>{lane(alone, 1)}</dd><dd><b>{secs(single)}</b></dd></div>
      <div><dt /><dd>{single / fetched < 1.05 ? "One job gains nothing from more slots." : `Three slots finish ${(single / fetched).toFixed(1)} times as fast in this simulation.`}</dd><dd /></div>
    </dl>
  );
}

function Sheet({ x, y, outcome }: { x: number; y: number; outcome: SimJob["outcome"] }) {
  const bad = outcome === "failed";
  const tone = bad ? "var(--rr-red)" : "var(--rr-ink)";
  return (
    <g>
      <path d={shape(p, [[x, y, 0.05], [x + 0.95, y, 0.05], [x + 0.95, y + 1, 0.05], [x, y + 1, 0.05]])} fill="var(--rr-paper)" stroke={tone} strokeDasharray={bad ? "3 3" : undefined} />
      {bad ? (
        <path d={stroke(p, [[x + 0.25, y + 0.25, 0.05], [x + 0.7, y + 0.75, 0.05]]) + stroke(p, [[x + 0.7, y + 0.25, 0.05], [x + 0.25, y + 0.75, 0.05]])} stroke={tone} strokeWidth="1.6" />
      ) : (
        [0.25, 0.5, 0.75].map((v) => <path key={v} d={stroke(p, [[x + 0.18, y + v, 0.05], [x + (v === 0.5 ? 0.8 : 0.6), y + v, 0.05]])} stroke={outcome === "partial" && v === 0.75 ? "var(--rr-red)" : tone} strokeOpacity={outcome === "partial" && v === 0.75 ? 1 : 0.4} strokeWidth="1.6" />)
      )}
    </g>
  );
}

function Callout({ x, y, title, lines, tone = "var(--rr-ink)" }: { x: number; y: number; title: string; lines: string[]; tone?: string }) {
  return (
    <g>
      <text x={x} y={y} fontSize="15" fontWeight="600" fill={tone}>{title}</text>
      {lines.map((line, i) => <text key={line} x={x} y={y + 19 + i * 17} fontSize="13" className="rr-mute">{line}</text>)}
    </g>
  );
}
