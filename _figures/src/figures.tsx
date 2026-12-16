import type { ReactElement } from "react";
import { BoundaryFigure } from "@/app/_components/engineering/boundary";
import { InferenceFigure } from "@/app/_components/engineering/inference";
import { MemoryFigure } from "@/app/_components/engineering/memory";
import { OpeningFigure } from "@/app/_components/engineering/opening";
import { ParityFigure } from "@/app/_components/engineering/parity";
import { SandboxFigure } from "@/app/_components/engineering/sandboxes";
import { StackFigure } from "@/app/_components/engineering/stack";
import { SurfaceFigure } from "@/app/_components/engineering/surface";
import { TraceFigure } from "@/app/_components/engineering/trace";
import type { Data } from "./data";
import { ChainFigure } from "./product/chain";
import { DetectFigure } from "./product/detect";
import { RunwayFigure } from "./product/runway";
import { StrategiesFigure } from "./product/strategies";

export const figures = (d: Data): Record<string, ReactElement> => ({
  // the product: runway leads the project page, the rest open the figures page
  runway: <RunwayFigure brief={d.brief} />,
  cause: <ChainFigure brief={d.brief} />,
  respond: <StrategiesFigure brief={d.brief} />,
  detect: <DetectFigure brief={d.brief} event={d.event} />,
  // how it was built, on the figures page
  opening: <OpeningFigure profile={d.profile} chains={d.chains} />,
  stack: <StackFigure />,
  sandboxes: <SandboxFigure />,
  inference: <InferenceFigure />,
  memory: <MemoryFigure />,
  trace: <TraceFigure spans={d.spans} />,
  boundary: <BoundaryFigure brief={d.brief} cases={d.recorded.length} />,
  surface: <SurfaceFigure brief={d.brief} />,
  parity: <ParityFigure profile={d.profile} chains={d.chains} recorded={d.recorded} />,
});
