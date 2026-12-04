import { describe, expect, it } from "vitest";

const sources = import.meta.glob<string>("../**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true });

describe("liên kết nâng cấp Pro (AC-TC-32)", () => {
  it("không nơi nào còn dẫn tới /pricing, đường dẫn không có trong router", () => {
    const broken = Object.entries(sources)
      .filter(([path, code]) => !path.endsWith(".test.ts") && /["'`]\/pricing\b/.test(code))
      .map(([path]) => path);
    expect(broken).toEqual([]);
    expect(Object.keys(sources).length).toBeGreaterThan(100);
  });
});
