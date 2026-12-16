// Copies the figures from the Runway Radar app into app/, keeping the app's own paths.
//   npm run sync -- /path/to/app     (default: ~/vercelhack)
// Then `npm run build`. Edit figures in the app, not in app/.
import { cp, mkdir, rm } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, join } from "node:path";

const from = process.argv[2] ?? join(homedir(), "vercelhack");
const here = import.meta.dirname;
const web = "apps/web";
const FILES = [
  ...["boundary", "inference", "kit", "memory", "opening", "parity", "sandboxes", "stack", "surface", "trace"].map((f) => `${web}/app/_components/engineering/${f}.tsx`),
  `${web}/app/_components/engineering/engineering.css`,
  ...["frame.tsx", "motion.ts", "radar.tsx", "figures.css"].map((f) => `${web}/app/_components/figures/${f}`),
  ...["brief-model", "engineering-model", "engineering-snippets", "figure-model", "parity-model", "run-reducer", "sandbox-sim", "surface-model"].map((f) => `${web}/lib/${f}.ts`),
  `${web}/lib/fixtures/run-demo.json`,
  `${web}/data/sample-brief.json`,
  "packages/engine/engine.ts",
  "packages/engine/schemas.ts",
  "packages/engine/fixtures/chains.json",
  "agent/sandbox/workspace/chains.json",
  "agent/sandbox/workspace/profile.json",
];
await rm(join(here, "app"), { recursive: true, force: true });
for (const file of FILES) {
  await mkdir(dirname(join(here, "app", file)), { recursive: true });
  await cp(join(from, file), join(here, "app", file));
}
console.log(`Copied ${FILES.length} files from ${from}`);
