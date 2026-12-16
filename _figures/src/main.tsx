import { hydrateRoot } from "react-dom/client";
import data from "figure-data";
import type { Data } from "./data";
import { figures } from "./figures";

for (const [name, figure] of Object.entries(figures(data as Data))) {
  const node = document.querySelector(`[data-figure="${name}"]`);
  if (node) hydrateRoot(node, figure);
}
