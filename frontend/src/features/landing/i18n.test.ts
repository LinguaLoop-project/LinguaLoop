import { describe, expect, it } from "vitest";
import en from "@/i18n/locales/en/landing.json";
import vi from "@/i18n/locales/vi/landing.json";

function leafKeys(obj: unknown, prefix = ""): string[] {
  if (Array.isArray(obj)) {
    return obj.flatMap((item, index) => leafKeys(item, `${prefix}[${index}]`));
  }
  if (obj && typeof obj === "object") {
    return Object.entries(obj).flatMap(([k, v]) => leafKeys(v, prefix ? `${prefix}.${k}` : k));
  }
  return [prefix];
}

describe("landing i18n parity", () => {
  it("khóa dịch trang chủ ở hai ngôn ngữ vi và en khớp nhau", () => {
    expect(leafKeys(vi).sort()).toEqual(leafKeys(en).sort());
  });
});
