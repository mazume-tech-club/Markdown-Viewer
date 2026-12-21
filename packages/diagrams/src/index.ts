// @mazume-tech-club/diagrams の入り口。使い方は README.md
export { renderDiagram, renderKind, type DiagramResult, type DiagramTheme, type RenderOptions } from "./render";
export {
  diagramKind,
  diagramLang,
  DIAGRAM_LANGS,
  DIAGRAM_OPTION_IDS,
  type DiagramKind,
  type DiagramLang,
  type DiagramOptionId,
  type DiagramOptions,
} from "./kinds";
export {
  adjacencyFromSvg,
  buildAdjacency,
  clearGraphFocus,
  isGraphvizSvg,
  splitEdgeTitle,
  tapGraph,
  type Adjacency,
  type TapResult,
} from "./graphfocus";
