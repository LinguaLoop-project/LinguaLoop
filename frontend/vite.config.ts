import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";
import tailwindcss from "@tailwindcss/vite";
import path from "path";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  test: {
    environment: "node",
    include: ["src/**/*.test.{ts,tsx}"],
    coverage: {
      provider: "v8",
      reporter: ["text", "html", "json", "json-summary", "lcovonly"],
      reportsDirectory: "./coverage",
      include: [
        "src/features/**/*.ts",
        "src/stores/**/*.ts",
        "src/hooks/**/*.ts",
      ],
      exclude: ["**/*.test.ts", "**/*.d.ts", "**/types.ts"],
      thresholds: { lines: 70 },
    },
  },
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
});
