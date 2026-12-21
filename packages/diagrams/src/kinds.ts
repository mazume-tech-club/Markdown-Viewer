// ---------- 図の種類 ----------
// コードブロックの言語名（```mermaid の mermaid）から、どの描き方（種別）で描くかを決める表。
// オプション機能の図（option があるもの）は、呼ぶ側が options でオンにしたときだけ図として扱う。
// 部品はアプリの設定を読まないので、オン・オフは必ず引数で受け取る

/** 図の種別（描き方）。math-inline は文中の数式（$ … $）で、言語名からは選ばれない */
export type DiagramKind =
  | "mermaid"
  | "graphviz"
  | "c4"
  | "wavedrom"
  | "math"
  | "math-inline"
  | "erd"
  | "svgbob"
  | "mindmap"
  | "flow"
  | "screen"
  | "gantt";

/** オプション機能の図の識別子（アプリの設定「オプション機能」の id と同じ） */
export type DiagramOptionId = "math" | "erd" | "svgbob" | "mindmap" | "flow" | "screen" | "gantt";

/** オプション機能の図のオン・オフ。書かなかったものはオフ */
export type DiagramOptions = Partial<Record<DiagramOptionId, boolean>>;

export const DIAGRAM_OPTION_IDS: readonly DiagramOptionId[] = ["math", "erd", "svgbob", "mindmap", "flow", "screen", "gantt"];

export interface DiagramLang {
  kind: DiagramKind;
  /** オプション機能の図なら、その識別子。無ければいつでも描く */
  option?: DiagramOptionId;
}

/** 言語名（小文字）→ 種別 */
export const DIAGRAM_LANGS: Readonly<Record<string, DiagramLang>> = {
  mermaid: { kind: "mermaid" },
  dot: { kind: "graphviz" },
  graphviz: { kind: "graphviz" },
  c4: { kind: "c4" },
  wavedrom: { kind: "wavedrom" },
  math: { kind: "math", option: "math" },
  erd: { kind: "erd", option: "erd" },
  bob: { kind: "svgbob", option: "svgbob" },
  svgbob: { kind: "svgbob", option: "svgbob" },
  markmap: { kind: "mindmap", option: "mindmap" },
  flow: { kind: "flow", option: "flow" },
  screen: { kind: "screen", option: "screen" },
  gantt: { kind: "gantt", option: "gantt" },
};

/** 言語名の図の種類。図でない言語名なら undefined（オプション機能のオン・オフは見ない） */
export const diagramLang = (lang: string): DiagramLang | undefined => {
  const key = lang.toLowerCase();
  return Object.hasOwn(DIAGRAM_LANGS, key) ? DIAGRAM_LANGS[key] : undefined;
};

/**
 * 言語名の図の種別。図でない言語名と、オフのオプション機能の図は undefined。
 * options に "all" を渡すと、オプション機能の図もすべて図として扱う（ヘルプの例や、図のビルダーのプレビュー用）
 */
export function diagramKind(lang: string, options: DiagramOptions | "all" = {}): DiagramKind | undefined {
  const d = diagramLang(lang);
  if (!d) return undefined;
  if (!d.option || options === "all" || options[d.option]) return d.kind;
  return undefined;
}
