import { createRoot, hydrateRoot } from "react-dom/client";
import { FIGURES } from "./figures";

for (const [name, Component] of Object.entries(FIGURES)) {
  const node = document.querySelector(`[data-figure="${name}"]`);
  if (!node) continue;
  if (node.firstElementChild) hydrateRoot(node, <Component />);
  else createRoot(node).render(<Component />);
}
