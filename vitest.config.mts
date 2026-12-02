import { defineConfig } from "vitest/config";
import path from "path";

export default defineConfig({
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./"),
    },
  },
  test: {
    coverage: {
      provider: "v8",
      include: ["schemaTypes/**/*.ts", "utils/**/*.ts"],
      exclude: ["utils/testUtils.ts"],
      reporter: ["text", "html"],
    },
  },
});
