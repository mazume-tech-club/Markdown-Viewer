import { renderKind, type DiagramKind } from "@mazume-tech-club/diagrams";

// プレビューの図の描画。描き方そのものは図の部品（packages/diagrams）にあり、
// ここでは DOM への埋め込み・キャッシュ・失敗の表示・mermaid の C4 の余白詰めだけを行う

/** 種別・テーマ・ソースをキーにした描画済み SVG のキャッシュ */
const cache = new Map<string, string>();
const CACHE_MAX = 200;

function remember(key: string, svg: string) {
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value!);
  cache.set(key, svg);
}

/** 図を 1 つ描く。失敗は例外にする（showError で出す） */
async function renderOne(kind: string, src: string, dark: boolean): Promise<string> {
  const r = await renderKind(kind as DiagramKind, src, { theme: dark ? "dark" : "light" });
  if (!r.ok) throw new Error(r.error);
  return r.output;
}

function showError(el: HTMLElement, kind: string, err: unknown) {
  const box = document.createElement("div");
  box.className = "diagram-error";
  box.textContent = `${kind} の描画に失敗しました: ${err instanceof Error ? err.message : String(err)}`;
  el.replaceChildren(box, el.querySelector(".diagram-src")!.cloneNode(true));
  el.classList.add("failed");
}

/** mermaid の C4 は固定の余白を大きく取るので、実際の描画範囲まで viewBox を詰める */
function tighten(el: HTMLElement) {
  const svg = el.querySelector("svg");
  if (!svg || svg.getAttribute("aria-roledescription") !== "c4") return;
  // タイトルは図形から離れた固定位置に置かれるので、図形のすぐ上へ寄せる
  const title = [...svg.children].reverse().find((c) => c.tagName === "text") as SVGTextElement | undefined;
  const ctm = svg.getScreenCTM();
  if (title && ctm) {
    let top = Infinity;
    for (const c of svg.children) {
      if (c === title || c.tagName !== "g") continue;
      const r = c.getBoundingClientRect();
      if (r.height > 0) top = Math.min(top, r.top);
    }
    const t = title.getBoundingClientRect();
    if (top !== Infinity && top - t.bottom > 24) {
      const dy = (top - 16 - t.bottom) / ctm.d;
      title.setAttribute("transform", `translate(0 ${dy})`);
    }
  }
  const b = svg.getBBox();
  if (!b.width || !b.height) return;
  const pad = 16;
  svg.setAttribute("viewBox", `${b.x - pad} ${b.y - pad} ${b.width + pad * 2} ${b.height + pad * 2}`);
  svg.style.maxWidth = `${b.width + pad * 2}px`;
}

// ガントチャートは今日の線を引くので、日付が変わったら描き直す
const keyOf =(el: HTMLElement, dark: boolean) =>
  `${el.dataset.kind}\u0000${dark ? 1 : 0}\u0000${el.dataset.kind === "gantt" ? new Date().toDateString() : ""}\u0000${el.querySelector(".diagram-src")?.textContent ?? ""}`;

/** キャッシュ済みの図を同期的に埋める（DOM に入れる前のちらつき防止用） */
export function fillCached(root: ParentNode, dark: boolean) {
  for (const el of root.querySelectorAll<HTMLElement>(".diagram")) {
    const svg = cache.get(keyOf(el, dark));
    if (svg !== undefined) {
      el.innerHTML = svg;
      el.classList.add("done");
    }
  }
}

/** 未描画の図を順番に描画する。isCurrent が false になったら中断する */
export async function renderDiagrams(root: ParentNode, dark: boolean, isCurrent: () => boolean) {
  for (const el of root.querySelectorAll<HTMLElement>(".diagram:not(.done):not(.failed)")) {
    if (!isCurrent()) return;
    const kind = el.dataset.kind!;
    const key = keyOf(el, dark);
    const src = el.querySelector(".diagram-src")!.textContent ?? "";
    try {
      const svg = await renderOne(kind, src, dark);
      if (!isCurrent() || !el.isConnected) {
        remember(key, svg);
        return;
      }
      el.innerHTML = svg;
      el.classList.add("done");
      // 余白の調整は DOM 上で寸法を測る必要があるので、挿入後に行ってからキャッシュする
      tighten(el);
      remember(key, el.innerHTML);
    } catch (err) {
      if (!isCurrent() || !el.isConnected) return;
      showError(el, kind, err);
    }
  }
}
