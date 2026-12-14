import { defineConfig } from "vitest/config";

// 部品を配るためのビルド（ライブラリモード）とテスト。
// 重い図ライブラリ（peerDependencies）は同梱せず、使う側の node_modules から読み込ませる。
// svgbob の WASM だけは JS に埋め込んで同梱する（使う側のバンドラーの設定を要らなくするため）
const PEERS = ["@viz-js/viz", "dompurify", "json5", "katex", "markdown-it", "mermaid", "wavedrom"];

export default defineConfig({
  // svgbob の WASM を ?inline で JS に埋め込むため（src/svgbob.ts）
  assetsInclude: ["**/*.wasm"],
  build: {
    target: "es2022",
    outDir: "dist",
    emptyOutDir: true,
    minify: false,
    lib: {
      entry: { index: "src/index.ts", gantt: "src/gantt-entry.ts", c4: "src/c4-entry.ts", "markdown-it": "src/markdown-it-entry.ts" },
      formats: ["es"],
    },
    rolldownOptions: {
      // katex/dist/katex.min.css のような下の階層も外に出す
      external: (id) => PEERS.some((p) => id === p || id.startsWith(`${p}/`)),
    },
  },
  test: {
    include: ["src/**/*.test.ts"],
  },
});
