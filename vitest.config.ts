import { defaultServerConditions } from "vite";
import { defineConfig } from "vitest/config";
import { SOURCE_CONDITION } from "./vite.config";

// フロントエンドのテスト（図の部品 packages/diagrams のテストも含める）。relay/ は Workers のランタイムで動くので、そちらで npm test する
export default defineConfig({
  resolve: { conditions: [SOURCE_CONDITION, ...defaultServerConditions] },
  ssr: { resolve: { conditions: [SOURCE_CONDITION, ...defaultServerConditions] } },
  // svgbob の WASM を ?inline で JS に埋め込むため（packages/diagrams/src/svgbob.ts）
  assetsInclude: ["**/*.wasm"],
  test: {
    include: ["src/**/*.test.ts", "packages/*/src/**/*.test.ts"],
  },
});
