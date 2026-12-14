/// <reference path="./shims.d.ts" />
import DOMPurify, { type DOMPurify as Purifier } from "dompurify";
import { diagramKind, diagramLang, DIAGRAM_LANGS, type DiagramKind, type DiagramOptions } from "./kinds";

// ---------- 図を描く入り口 ----------
// 種類（言語名か種別）と元の文字を受け取り、SVG（数式は HTML）かエラーを返す。
// アプリの設定・テーマ・DOM の配置は読まず、テーマとオプション機能のオン・オフは引数で受け取る。
// ただし mermaid は文字の寸法を測るためにブラウザの DOM を使う（画面外に一時的な要素を置く）。
// 図ライブラリは重いので、最初に必要になったときに読み込む

type Mermaid = typeof import("mermaid").default;
type Viz = Awaited<ReturnType<typeof import("@viz-js/viz").instance>>;
type Katex = typeof import("katex").default;

export type DiagramTheme = "light" | "dark";

export interface RenderOptions {
  /** 図の明暗。mermaid とガントチャートの配色が変わる。既定は light */
  theme?: DiagramTheme;
  /** オプション機能の図のオン・オフ（renderDiagram で言語名から種別を決めるときだけ使う）。"all" ですべてオン */
  options?: DiagramOptions | "all";
  /** ガントチャートの「今日」（1970-01-01 からの日数、UTC）。既定は端末の今日（todayDay()） */
  today?: number;
  /**
   * mermaid が寸法を測る一時的な要素を置く場所。既定は body の末尾に作る画面外の固定要素
   * （body がグリッドなどの画面で、レイアウトが一瞬崩れてちらつかないように）
   */
  mermaidContainer?: HTMLElement;
}

/** 描画の結果。例外は投げず、失敗は ok: false で返す */
export type DiagramResult =
  | {
      ok: true;
      kind: DiagramKind;
      /** svg: SVG の文字列。html: 数式（KaTeX の HTML と MathML） */
      format: "svg" | "html";
      /** サニタイズ済みの SVG / HTML。そのまま innerHTML に入れてよい */
      output: string;
    }
  | {
      ok: false;
      /** 種別が分かったときはその種別 */
      kind?: DiagramKind;
      /** 図でない言語名か、オフのオプション機能の図なら true */
      unsupported?: boolean;
      error: string;
    };

let mermaidP: Promise<Mermaid> | null = null;
let mermaidTheme = "";
let vizP: Promise<Viz> | null = null;
let katexP: Promise<Katex> | null = null;
let seq = 0;

let sandbox: HTMLElement | null = null;
function mermaidSandbox(): HTMLElement {
  if (!sandbox?.isConnected) {
    sandbox = document.createElement("div");
    sandbox.setAttribute("aria-hidden", "true");
    sandbox.style.cssText = "position:fixed;left:-100000px;top:0;width:1600px;visibility:hidden;pointer-events:none";
    document.body.append(sandbox);
  }
  return sandbox;
}

async function getMermaid(dark: boolean): Promise<Mermaid> {
  mermaidP ??= import("mermaid").then((m) => m.default);
  const mermaid = await mermaidP;
  const theme = dark ? "dark" : "default";
  if (theme !== mermaidTheme) {
    mermaid.initialize({ startOnLoad: false, securityLevel: "strict", theme });
    mermaidTheme = theme;
  }
  return mermaid;
}

// DOMPurify は window が要るので、初めてサニタイズするときに作る（Node で読み込んでも落ちないように）
let purifier: Purifier | null = null;
function getPurifier(): Purifier {
  if (purifier) return purifier;
  purifier = DOMPurify();
  // wavedrom は <use xlink:href="#..."> で波形を組み立てるので use を許可する。
  // 参照先は SVG 内のフラグメントに限る
  purifier.addHook("afterSanitizeAttributes", (node) => {
    for (const name of ["href", "xlink:href"]) {
      const v = node.getAttribute(name);
      if (node.nodeName.toLowerCase() === "use" && v && !v.startsWith("#")) node.removeAttribute(name);
    }
  });
  return purifier;
}

const sanitizeSvg = (svg: string) =>
  getPurifier().sanitize(svg, {
    USE_PROFILES: { svg: true, svgFilters: true },
    ADD_TAGS: ["use"],
    ADD_ATTR: ["xlink:href"],
  });

// KaTeX は SVG でなく HTML（と読み上げ用の MathML）を出す。文字の位置は style 属性で決めるので残す
const sanitizeMath = (html: string) =>
  getPurifier().sanitize(html, { USE_PROFILES: { html: true, mathMl: true, svg: true } });

/** 数式を描画する。KaTeX と CSS（フォント）は初めて描くときに読み込む */
async function renderMath(src: string, displayMode: boolean): Promise<string> {
  katexP ??= Promise.all([import("katex"), import("katex/dist/katex.min.css")]).then(([m]) => m.default);
  const katex = await katexP;
  // 文中の数式は誤りがあっても段落を崩さないよう、KaTeX に赤字で出させる
  return sanitizeMath(katex.renderToString(src, { displayMode, throwOnError: displayMode, output: "htmlAndMathml" }));
}

/** DOT を描画する。post で、サニタイズ前の SVG に手を加えられる */
async function renderDot(src: string, post: (svg: string) => string = (svg) => svg): Promise<string> {
  vizP ??= import("@viz-js/viz").then((m) => m.instance());
  const viz = await vizP;
  return sanitizeSvg(post(viz.renderSVGElement(src).outerHTML));
}

/**
 * 部品が組み立てた DOT を描画する。Graphviz は構文の誤りがあっても一部を描いて成功とするので、
 * 誤りがあれば描かずに知らせる（変換の不具合で図の一部が黙って消えないように）
 */
async function renderGeneratedDot(src: string): Promise<string> {
  vizP ??= import("@viz-js/viz").then((m) => m.instance());
  const viz = await vizP;
  const r = viz.render(src, { format: "svg" });
  const err = r.errors.find((e) => e.level === "error");
  if (r.status !== "success" || err) throw new Error(err?.message ?? "Graphviz で描けませんでした");
  return sanitizeSvg(r.output.slice(r.output.indexOf("<svg")));
}

async function renderOne(kind: DiagramKind, src: string, opts: RenderOptions): Promise<string> {
  const dark = opts.theme === "dark";
  switch (kind) {
    case "mermaid": {
      const mermaid = await getMermaid(dark);
      const id = `mmd-${++seq}`;
      try {
        // mermaid は strict モードでラベルを自前でサニタイズする
        return (await mermaid.render(id, src, opts.mermaidContainer ?? mermaidSandbox())).svg;
      } finally {
        // 失敗時に body 直下へ残る一時要素を掃除する
        document.getElementById(id)?.remove();
        document.getElementById(`d${id}`)?.remove();
      }
    }
    case "graphviz":
      return renderDot(src);
    case "c4": {
      // C4 の書き方を DOT に変換して Graphviz で描く（線の経路は Graphviz に任せる）
      // 自由配置（Pos）のときは、Graphviz が描かない囲みも描き足す
      const [{ modelToDot, drawPersonIcons, drawBoundaries }, { parseC4 }] = await Promise.all([
        import("./c4dot"),
        import("./c4model"),
      ]);
      const model = parseC4(src, true);
      return renderDot(modelToDot(model), (svg) => drawBoundaries(drawPersonIcons(svg), model));
    }
    case "erd": {
      const { parseErd, erdToDot } = await import("./erd");
      return renderGeneratedDot(erdToDot(parseErd(src)));
    }
    case "mindmap": {
      const { parseMindmap, mindmapToDot } = await import("./mindmap");
      return renderGeneratedDot(mindmapToDot(parseMindmap(src)));
    }
    case "flow": {
      const { parseFlow, flowToDot } = await import("./flow");
      return renderGeneratedDot(flowToDot(parseFlow(src)));
    }
    case "screen": {
      const { parseScreens, screensToDot } = await import("./screen");
      return renderGeneratedDot(screensToDot(parseScreens(src)));
    }
    case "gantt": {
      const [{ parseGantt, scheduleGantt }, { ganttToSvg, todayDay }] = await Promise.all([import("./gantt"), import("./ganttsvg")]);
      return sanitizeSvg(ganttToSvg(scheduleGantt(parseGantt(src)), { dark, today: opts.today ?? todayDay() }));
    }
    case "svgbob": {
      const { renderBob } = await import("./svgbob");
      return sanitizeSvg(await renderBob(src));
    }
    case "math":
      return renderMath(src, true);
    case "math-inline":
      return renderMath(src, false);
    case "wavedrom": {
      const [wd, { default: JSON5 }] = await Promise.all([import("wavedrom"), import("json5")]);
      const jsonml = wd.renderAny(++seq, JSON5.parse(src), wd.waveSkin);
      return sanitizeSvg(wd.onml.stringify(jsonml));
    }
    default:
      throw new Error(`未対応の図: ${kind satisfies never}`);
  }
}

const KINDS = new Set<string>([...Object.values(DIAGRAM_LANGS).map((d) => d.kind), "math-inline"]);

/**
 * 種別（DiagramKind）を指定して描く。オプション機能のオン・オフは見ない
 * （種別を決めた側が、もう判断しているとき用。アプリのプレビューは data-kind からこちらを呼ぶ）
 */
export async function renderKind(kind: DiagramKind, src: string, opts: RenderOptions = {}): Promise<DiagramResult> {
  if (!KINDS.has(kind)) return { ok: false, unsupported: true, error: `未対応の図: ${kind}` };
  try {
    const output = await renderOne(kind, src, opts);
    return { ok: true, kind, format: kind === "math" || kind === "math-inline" ? "html" : "svg", output };
  } catch (err) {
    return { ok: false, kind, error: err instanceof Error ? err.message : String(err) };
  }
}

/** 言語名（```mermaid の mermaid）と元の文字から図を描く。オプション機能の図は opts.options でオンにしたときだけ描く */
export async function renderDiagram(lang: string, src: string, opts: RenderOptions = {}): Promise<DiagramResult> {
  const kind = diagramKind(lang, opts.options);
  if (!kind) {
    const d = diagramLang(lang);
    return {
      ok: false,
      kind: d?.kind,
      unsupported: true,
      error: d ? `オプション機能「${d.option}」がオフです` : `未対応の図: ${lang}`,
    };
  }
  return renderKind(kind, src, opts);
}
