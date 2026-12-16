// Builds the Runway Radar figures for the static site:
//   assets/js/runway-figures.js   the interactive version
//   work/runway-radar.html        a finished drawing in each data-figure slot, so the page reads without JavaScript
import { build } from "esbuild";
import { readFile, writeFile, rm } from "node:fs/promises";
import { createElement } from "react";
import { renderToString } from "react-dom/server";

const root = new URL("..", import.meta.url).pathname;
const shared = { bundle: true, jsx: "automatic", define: { "process.env.NODE_ENV": '"production"' }, logLevel: "warning" };
await build({ ...shared, entryPoints: ["src/main.tsx"], outfile: `${root}assets/js/runway-figures.js`, minify: true, format: "iife", target: "es2020", legalComments: "none" });

const temp = new URL("./node_modules/.figures.mjs", import.meta.url).pathname;
await build({ ...shared, entryPoints: ["src/figures.tsx"], outfile: temp, format: "esm", platform: "node", packages: "external" });
const { FIGURES } = await import(temp);
const page = `${root}work/runway-radar.html`;
let html = await readFile(page, "utf8");
for (const [name, Component] of Object.entries(FIGURES)) {
  const slot = new RegExp(`(<div data-figure="${name}">)[\\s\\S]*?(</div><!-- /${name} -->)`);
  if (!slot.test(html)) throw new Error(`No slot for ${name} in ${page}`);
  html = html.replace(slot, (_, open, close) => open + renderToString(createElement(Component)) + close);
}
await writeFile(page, html);
await rm(temp);
console.log("Built", Object.keys(FIGURES).join(", "));
