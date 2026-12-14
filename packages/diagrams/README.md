# @mazume-tech-club/diagrams

Markdown Preview と swiftnote で共有する、**図**の描き方の部品です。種類（コードブロックの言語名）と元の文字を渡すと、サニタイズ済みの SVG（数式は HTML）か、エラーを返します。

テーマ（ライト / ダーク）とオプション機能の図のオン・オフは引数で渡します。部品はアプリの設定（localStorage など）を読みません。

## 対応する図

| 言語名 | 種別（`kind`） | 図 | オプション機能 | 使うライブラリ |
|---|---|---|---|---|
| `mermaid` | `mermaid` | フローチャート・シーケンス図・クラス図・mermaid の C4 など | いつでも描く | mermaid |
| `dot` / `graphviz` | `graphviz` | Graphviz（DOT）の図 | いつでも描く | @viz-js/viz |
| `c4` | `c4` | C4 モデル（Mermaid の C4 の書き方を Graphviz で描く。`Pos` で自由配置） | いつでも描く | @viz-js/viz |
| `wavedrom` | `wavedrom` | タイミングチャート・レジスタ図 | いつでも描く | wavedrom・json5 |
| `math` | `math` | 数式のブロック（KaTeX） | `math` | katex |
| （文中の `$ … $`） | `math-inline` | 文中の数式。誤りがあっても例外にせず赤字で出す | `math` | katex |
| `erd` | `erd` | テーブル定義の表から ER 図 | `erd` | @viz-js/viz |
| `markmap` | `mindmap` | 見出しと箇条書きからマインドマップ | `mindmap` | @viz-js/viz |
| `flow` | `flow` | 「担当: 処理」から担当ごとのレーンの業務フロー図 | `flow` | @viz-js/viz |
| `screen` | `screen` | 「画面A -> 画面B : 操作」から画面遷移図 | `screen` | @viz-js/viz |
| `gantt` | `gantt` | タスクの表からガントチャート（mermaid の gantt とは別物。docs/adr/0005） | `gantt` | なし（自前の SVG） |
| `bob` / `svgbob` | `svgbob` | 罫線・記号で描いた AA を線の図に | `svgbob` | svgbob（WASM を同梱） |

各図の書き方は、Markdown Preview の書き方ヘルプ（`src/help/help.md`）にあります。

## 取り込む

### swiftnote など、別のリポジトリから

GitHub Release に添付した tgz の URL を、使う側の `package.json` に書きます。Markdown-Viewer は public なので、CI でもトークンは要りません。

```json
{
  "dependencies": {
    "@mazume-tech-club/diagrams": "https://github.com/mazume-tech-club/Markdown-Viewer/releases/download/diagrams-v0.1.0/mazume-tech-club-diagrams-0.1.0.tgz",
    "@viz-js/viz": "^3.31.0",
    "dompurify": "^3.4.16",
    "json5": "^2.2.3",
    "katex": "^0.16.47",
    "mermaid": "^12.0.0",
    "wavedrom": "^3.7.0"
  }
}
```

版を上げるときは、URL の 2 か所の版（タグ `diagrams-vX.Y.Z` とファイル名）を書き換えて `npm install` します。`package-lock.json` に tgz の integrity が記録されるので、`npm ci` は同じものを取り込みます。

重い図ライブラリは **peerDependencies** なので、使う側が上のように自分の依存に入れます（npm 7 以降は自動でも入りますが、版を固定するために書いておくのがおすすめです）。`markdown-it` は `@mazume-tech-club/diagrams/markdown-it` を使うときだけ要ります。

| 前提 | 内容 |
|---|---|
| 実行環境 | ブラウザ（WebView を含む）。mermaid が文字の寸法を測るために DOM を使い、サニタイズ（DOMPurify）も `window` を使う |
| バンドラー | Vite など、`import("katex/dist/katex.min.css")` の CSS の動的読み込みを扱えるもの。数式を初めて描くときに KaTeX の CSS を読み込む |
| Vitest | Node で動かすテストから描くときは、CSS を Vite に通すため `test.server.deps.inline: ["@mazume-tech-club/diagrams"]` を設定し、`jsdom` 環境で動かす |

### Markdown Preview の中から

ルートの `package.json` の npm ワークスペースとして参照しています。本体は `dist` ではなく `src` を直接読みます（`package.json` の `exports` の条件 `@mazume-tech-club/source` を、ルートの `vite.config.ts`・`vitest.config.ts`・`tsconfig.json` で有効にしている）。部品を直したら、ビルドし直さずに `npm run tauri dev` で確かめられます。

## 使い方

### 言語名から描く

```ts
import { renderDiagram } from "@mazume-tech-club/diagrams";

const r = await renderDiagram("erd", source, {
  theme: "dark",
  options: { erd: true, math: true }, // オプション機能の図のオン・オフ。書かなかったものはオフ。"all" ですべてオン
});
if (r.ok) {
  el.innerHTML = r.output; // サニタイズ済み。r.format は "svg"（数式だけ "html"）
} else {
  console.warn(r.error); // 例外は投げない。図でない言語名・オフのオプション機能の図は r.unsupported が true
}
```

### 引数と戻り値

| 名前 | 内容 |
|---|---|
| `renderDiagram(lang, src, opts?)` | 言語名から描く。オフのオプション機能の図は描かずに `unsupported: true` を返す |
| `renderKind(kind, src, opts?)` | 種別から描く。オプション機能のオン・オフは見ない（呼ぶ側で判断済みのとき。文中の数式は `"math-inline"`） |
| `opts.theme` | `"light"`（既定）か `"dark"`。mermaid とガントチャートの配色が変わる |
| `opts.options` | オプション機能の図のオン・オフ（`math`・`erd`・`svgbob`・`mindmap`・`flow`・`screen`・`gantt`）か `"all"`。`renderDiagram` だけが使う |
| `opts.today` | ガントチャートの「今日」の線の日（1970-01-01 からの日数、UTC）。既定は端末の今日 |
| `opts.mermaidContainer` | mermaid が寸法を測る一時的な要素を置く場所。既定は body の末尾に作る画面外の要素 |
| 戻り値（成功） | `{ ok: true, kind, format: "svg" \| "html", output }` |
| 戻り値（失敗） | `{ ok: false, kind?, unsupported?, error }` |
| `diagramKind(lang, options?)` | 言語名の種別。図でない・オフなら `undefined`（Markdown の変換で、図にするかコードのまま出すかを決めるとき用） |
| `diagramLang(lang)` / `DIAGRAM_LANGS` | 言語名 → 種別とオプション機能の識別子の表 |

描いた SVG を何度も出す画面では、`種別・テーマ・元の文字`をキーにして呼ぶ側でキャッシュしてください（ガントチャートは日付が変わると今日の線が動くので、日付もキーに入れる）。

### そのほかの入り口

| import 元 | 中身 | 使う場面 |
|---|---|---|
| `@mazume-tech-club/diagrams` | `tapGraph`・`clearGraphFocus` など | Graphviz で描いた図（dot・c4・erd・flow・screen・markmap）のノードをクリックして、つながりを強調する。強調は SVG に `gf-active`・`gf-on`・`gf-origin`・`gf-same` のクラスを付け外しするだけなので、見た目は使う側の CSS で決める（Markdown Preview の `src/styles.css` を参照） |
| `@mazume-tech-club/diagrams/markdown-it` | `mathSyntax(md, enabled)`・`findInlineMathEnd` | markdown-it で `$ … $`・`$$ … $$` を数式のプレースホルダ（`<span class="diagram math-inline" data-kind="math-inline">` など）にする |
| `@mazume-tech-club/diagrams/gantt` | ガントチャートの表の読み書き・日程の計算・SVG・mermaid の gantt への変換 | ガントチャートを GUI で編集する画面 |
| `@mazume-tech-club/diagrams/c4` | C4 の書き方の読み書き・DOT への変換 | C4 をフォームで編集する画面 |

## 依存の持ち方

| 依存 | 持ち方 | 理由 |
|---|---|---|
| mermaid・@viz-js/viz・katex・wavedrom・json5・dompurify | peerDependencies（同梱しない） | 合わせて数 MB あり、使う側のバンドラーが動的 import で分割して、描くときだけ読み込めるようにするため。使う側に同じライブラリが 2 つ入らず、DOMPurify などの更新も使う側で取り込める |
| markdown-it | peerDependencies（optional） | `/markdown-it` の入り口を使うときだけ要る |
| svgbob（WASM） | 同梱（JS に埋め込み） | WASM をそのまま配ると使う側のバンドラーに設定が要り、Tauri の CSP では URL から fetch できないため |

## 開発

リポジトリのルートで実行します。

```powershell
npm test                                          # 本体と部品のテスト
npm test -w @mazume-tech-club/diagrams            # 部品のテストだけ
npm run typecheck -w @mazume-tech-club/diagrams   # 部品の型チェック
npm run build:diagrams                            # dist（JS と .d.ts）を作る
npm run pack:diagrams                             # dist を作って tgz にまとめる（配る前の確認用）
```

アプリ（DOM・設定・プレビュー画面）に依存するもの（キャッシュ、失敗の表示、mermaid の C4 の余白詰め、図のビルダー）は部品に入れず、本体の `src/` に置いています。

## 新しい版を出す

タグを打つと GitHub Actions（`.github/workflows/diagrams-release.yml`）がテスト・ビルドして、tgz を添付した Release を作ります。

1. `packages/diagrams/package.json` の `version` を上げる（壊れる変更は major、図や機能の追加は minor、直しは patch）。PR を出して main にマージする
2. main で、部品の版のタグを付けて push する

   ```powershell
   git switch main
   git pull
   git tag diagrams-v0.1.0
   git push origin diagrams-v0.1.0
   ```

3. Actions が終わると、Release「図の部品 diagrams-v0.1.0」に `mazume-tech-club-diagrams-0.1.0.tgz` が添付される。使う側の URL の版を書き換える

| 注意 | 内容 |
|---|---|
| タグの形 | `diagrams-v` で始める。`v1.2.3` の形はアプリ本体のリリース（`release.yml`）が動く |
| 「最新」にしない | アプリの自動更新は「最新の Release」の `latest.json` を見るので、部品の Release は `--latest=false` で作る。手で作り直すときも「Set as the latest release」を外す |
| 版とタグ | タグの版と `package.json` の `version` が違うと、ワークフローが止まる |
