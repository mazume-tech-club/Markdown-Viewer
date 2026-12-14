import { defaultClientConditions, defineConfig, type Plugin } from "vite";

/**
 * KaTeX の CSS はフォントごとに woff2・woff・ttf を並べるので、3 つとも同梱されてしまう。
 * WebView2 は woff2 を読めるので、woff と ttf を CSS から外してインストーラーを小さくする。
 * Vite が CSS の url() を資産として拾う前に外すため、enforce: "pre" にする
 */
const katexWoff2Only = (): Plugin => ({
  name: "katex-woff2-only",
  enforce: "pre",
  transform(code, id) {
    if (!/[\\/]katex[\\/]dist[\\/][^?]*\.css(\?|$)/.test(id)) return;
    return code.replace(/,\s*url\([^)]*\.woff\)\s*format\("woff"\)\s*,\s*url\([^)]*\.ttf\)\s*format\("truetype"\)/g, "");
  },
});

/**
 * 図の部品（packages/diagrams）は、ビルド済みの dist ではなく src を直接読む（package.json の exports の条件）。
 * 部品を直してもビルドし直さずに dev で確かめられ、本体の分割・圧縮もこれまでと同じになる
 */
export const SOURCE_CONDITION = "@mazume-tech-club/source";

// Tauri から使う前提の設定
export default defineConfig({
  plugins: [katexWoff2Only()],
  clearScreen: false,
  resolve: { conditions: [SOURCE_CONDITION, ...defaultClientConditions] },
  // svgbob の WASM を ?inline で JS に埋め込むため（CSP で fetch できないので URL では読めない。packages/diagrams/src/svgbob.ts）
  assetsInclude: ["**/*.wasm"],
  server: {
    port: 1420,
    strictPort: true,
    watch: { ignored: ["**/src-tauri/**", "**/collab-plugin/**", "**/relay/**"] },
  },
  build: {
    target: "es2022",
    chunkSizeWarningLimit: 4000,
    rolldownOptions: {
      input: { main: "index.html", help: "help.html" },
    },
  },
});
