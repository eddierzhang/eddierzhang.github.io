// Builds the Runway Radar figures for the static site:
//   assets/js/runway-figures.js, assets/css/runway-figures.css
//   assets/images/thumbs/runwayradar-card.svg   the home page picture
//   work/runway-radar.html, work/runway-radar-figures.html   a finished drawing in each data-figure slot, so the page reads without JavaScript
import { build } from "esbuild";
import { readFile, writeFile, rm } from "node:fs/promises";
import { createElement, Fragment } from "react";
import { renderToString } from "react-dom/server";

const here = import.meta.dirname;
const root = `${here}/..`;
const shared = {
  bundle: true, jsx: "automatic", logLevel: "warning", absWorkingDir: here,
  define: { "process.env.NODE_ENV": '"production"' },
  alias: { "@": `${here}/app/apps/web`, "@engine": `${here}/app/packages/engine` },
};
const load = async (entry) => {
  const out = `${here}/node_modules/.${entry.replace(/\W/g, "-")}.mjs`;
  await build({ ...shared, entryPoints: [entry], outfile: out, format: "esm", platform: "node", external: ["react", "react-dom", "zod"] });
  const module = await import(out);
  await rm(out);
  return module;
};
const { data } = await load("src/data.ts");
const { figures } = await load("src/figures.tsx");

const { card } = await load("src/card.ts");
await writeFile(`${root}/assets/images/thumbs/runwayradar-card.svg`, card(data, await readFile(`${here}/src/geist-mono-latin.woff2`, "base64")));

const inline = { name: "figure-data", setup(b) {
  b.onResolve({ filter: /^figure-data$/ }, () => ({ path: "data", namespace: "figure-data" }));
  b.onLoad({ filter: /.*/, namespace: "figure-data" }, () => ({ contents: JSON.stringify(data), loader: "json" }));
} };
await build({ ...shared, entryPoints: ["src/main.tsx"], outfile: `${root}/assets/js/runway-figures.js`, minify: true, format: "iife", target: "es2020", legalComments: "none", plugins: [inline] });

// The portfolio has one light theme, so the app's dark rules are left out.
const styles = await Promise.all(["src/base.css", "app/apps/web/app/_components/figures/figures.css", "app/apps/web/app/_components/engineering/engineering.css", "src/product/product.css"].map((f) => readFile(`${here}/${f}`, "utf8")));
const css = styles.join("\n").replace(/@media \(prefers-color-scheme: dark\) \{\s*[^{}]*\{[^{}]*\}\s*\}\n?/g, "");
if (css.includes("prefers-color-scheme")) throw new Error("A dark rule was not removed");
await writeFile(`${root}/assets/css/runway-figures.css`, css);

// Each figure has one slot, on the project page or on the figures page.
const pages = await Promise.all(["runway-radar", "runway-radar-figures"].map(async (name) => {
  const path = `${root}/work/${name}.html`;
  return { path, html: await readFile(path, "utf8") };
}));
const all = figures(data);
for (const [name, figure] of Object.entries(all)) {
  const slot = new RegExp(`(<div data-figure="${name}">)[\\s\\S]*?(</div><!-- /${name} -->)`);
  const page = pages.find((p) => slot.test(p.html));
  if (!page) throw new Error(`No slot for ${name}`);
  page.html = page.html.replace(slot, (_, open, close) => open + renderToString(createElement(Fragment, null, figure)) + close);
}
for (const { path, html } of pages) await writeFile(path, html);
console.log("Built", Object.keys(all).join(", "));
