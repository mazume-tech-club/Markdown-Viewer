// ---------- オプション機能 ----------
// 必要な人だけが設定でオンにする機能。既定はオフで、オフのあいだは何もしない。
// 設定画面の「オプション機能」欄は、この一覧から作る。
// 図の機能（group が diagram のもの）は、オンにした人だけその fence を図として描く。
// どの言語名がどの機能の図かは、図の部品（packages/diagrams の DIAGRAM_LANGS）が持つ。
// ライブラリは描くときにだけ読み込むので、同梱していてもオフの人の起動・動作は重くならない

export interface OptionFeature {
  id: string;
  label: string;
  /** 設定画面でマウスを乗せたときの説明 */
  title: string;
  /** 設定画面の見出し */
  group: "diagram" | "other";
}

export const OPTION_GROUPS = { diagram: "図", other: "その他" } as const;

export const OPTION_FEATURES = [
  {
    id: "math",
    label: "数式（KaTeX）",
    title: "```math のブロック、$$ … $$、文中の $ … $ を数式として描画します（GitHub と同じ書き方）",
    group: "diagram",
  },
  {
    id: "erd",
    label: "ER 図（テーブル定義の表から）",
    title: "```erd に書いたテーブル定義の表から ER 図を描きます。FK の列から参照先のテーブルへ線を引きます",
    group: "diagram",
  },
  {
    id: "svgbob",
    label: "AA を図に（svgbob）",
    title: "```bob に罫線や記号で描いた図（ASCII アート）を、線と矢印のきれいな図にします",
    group: "diagram",
  },
  {
    id: "mindmap",
    label: "マインドマップ（見出し・箇条書きから）",
    title: "```markmap に書いた見出しと箇条書きを、左から右へ枝分かれするマインドマップにします（markmap と同じ書き方）",
    group: "diagram",
  },
  {
    id: "flow",
    label: "業務フロー（担当ごとのレーン）",
    title: "```flow に「担当: 処理」を順に書くと、担当ごとのレーンに分けた業務フロー図を描きます",
    group: "diagram",
  },
  {
    id: "screen",
    label: "画面遷移図",
    title: "```screen に「画面A -> 画面B : 操作」を書くと、画面遷移図を描きます",
    group: "diagram",
  },
  {
    id: "gantt",
    label: "ガントチャート（表から・GUI で編集）",
    title:
      "```gantt に書いたタスクの表から、日付の横棒のガントチャートを描きます。プレビューの図をダブルクリックするか、挿入 → ガントチャート で表とドラッグで編集できます",
    group: "diagram",
  },
  {
    id: "judgeColors",
    label: "表の ○ / △ / ✕ を色付け",
    title: "表のセルが ○・あり・OK などだけなら緑、△・一部なら黄、✕・なし・NG などなら赤の太字にします",
    group: "other",
  },
] as const satisfies readonly OptionFeature[];

export type OptionId = (typeof OPTION_FEATURES)[number]["id"];

/** 識別子の機能（設定画面の名前を出すため） */
export const optionFeature = (id: OptionId): OptionFeature => OPTION_FEATURES.find((f) => f.id === id)!;

const key = (id: OptionId) => `option.${id}`;

// localStorage の無い所（render.ts を読み込む Node のテスト）ではすべてオフとして扱う
export const isOptionEnabled = (id: OptionId) => globalThis.localStorage?.getItem(key(id)) === "1";

export function setOptionEnabled(id: OptionId, on: boolean) {
  if (on) localStorage.setItem(key(id), "1");
  else localStorage.removeItem(key(id));
}
