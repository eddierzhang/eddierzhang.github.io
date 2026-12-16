// Excerpts shown in the engineering figures. A test checks each against the file it names; "…" marks a cut.
export const SNIPPETS = {
  next: { file: "apps/web/app/_components/run/use-run.ts", code: `const agent = useEveAgent({
  initialSession: { sessionId, streamIndex: 0 },
  resume: true
});
const state = useMemo(() =>
  reduceRun(agent.events …` },
  eve: { file: "agent/schedules/weekly-radar.ts", code: `export default defineSchedule({
  cron: "0 7 * * 1",
  timezone: "America/Los_Angeles",
  async run({ to, waitUntil, appAuth }) {` },
  gateway: { file: "agent/agent.ts", code: `export default defineAgent({
  model: "openai/gpt-6-luna-fast",
  reasoning: "high",
});` },
  sandbox: { file: "agent/lib/fanout.ts", code: `// Jobs that don't fetch pages run with the box cut off from the internet.
if (!job.internet)
  await sandbox.updateNetworkPolicy("deny-all");` },
  blob: { file: "agent/lib/store.ts", code: `await put(\`radar/\${path}\`, content, {
  access: "private",
  addRandomSuffix: false,
  allowOverwrite: true,` },
  slots: { file: "agent/lib/fanout.ts", code: `if (boxesRunning >= MAX_BOXES_AT_ONCE)
  await new Promise<void>((resolve) => boxQueue.push(resolve));
else boxesRunning++;` },
  month: { file: "agent/sandbox/workspace/runway.py", code: `burn = o - mrr * m
…
cash -= burn
…
mrr *= 1 + g - c
opex *= 1 + opex_growth` },
  monthTs: { file: "packages/engine/engine.ts", code: `const burn = o - mrr * m;
…
cash -= burn;
…
mrr *= 1 + g - c;
opex *= 1 + opexGrowth;` },
  retry: { file: "agent/lib/fanout.ts", code: `if (!isStartLimit(error) || attempt >= 7) throw error;
…
await new Promise((resolve) => setTimeout(resolve, Math.min(30_000, 6_000 * (attempt + 1))));` },
  rule: { file: "agent/instructions.md", code: `Never work out a runway, breakeven or cash figure yourself.` },
} as const;
