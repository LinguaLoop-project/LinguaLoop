import type { TFunction } from "i18next";
import { describe, expect, it } from "vitest";
import { suggestErrorMessage } from "./errors";

const t = ((key: string) => key) as unknown as TFunction;

describe("suggestErrorMessage", () => {
  it("BUG-011 #79 · AC-BH-91: không nhận được phản hồi thì nhắc xem số dư, không báo 'chưa lưu'", () => {
    expect(suggestErrorMessage(t, { kind: "network" })).toBe("suggest.noResponse");
  });

  it("lỗi có mã từ server vẫn dùng câu báo lỗi chung", () => {
    expect(suggestErrorMessage(t, { kind: "server", code: null, message: "Lỗi hệ thống" })).toBe("Lỗi hệ thống");
  });
});
