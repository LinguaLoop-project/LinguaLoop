import { describe, expect, it } from "vitest";
import type { DeckApiError } from "./deckManageTypes";
import { myDeckFailure, sortMyDecks, validateMyDeckName, type MyDeck } from "./myDecks";

const apiError = (over: Partial<DeckApiError>): DeckApiError =>
  ({ kind: "unknown", status: null, message: null, fieldErrors: [], code: null, details: {}, ...over }) as DeckApiError;

describe("validateMyDeckName (BR-HT-25, AC-HT-57)", () => {
  it("chấp nhận tên từ 1 đến 100 ký tự", () => {
    expect(validateMyDeckName("Từ vựng công sở")).toBeNull();
    expect(validateMyDeckName("a")).toBeNull();
    expect(validateMyDeckName("a".repeat(100))).toBeNull();
  });

  it("từ chối tên rỗng hoặc chỉ gồm dấu cách", () => {
    expect(validateMyDeckName("")).toBe("NotBlank");
    expect(validateMyDeckName("   ")).toBe("NotBlank");
  });

  it("từ chối tên dài hơn 100 ký tự sau khi cắt khoảng trắng, đếm theo ký tự chứ không theo code unit", () => {
    expect(validateMyDeckName("a".repeat(101))).toBe("Size");
    expect(validateMyDeckName(`  ${"a".repeat(100)}  `)).toBeNull();
    expect(validateMyDeckName("😀".repeat(100))).toBeNull();
    expect(validateMyDeckName("😀".repeat(101))).toBe("Size");
  });
});

describe("myDeckFailure (AC-HT-57)", () => {
  it("đưa lỗi trùng tên (409) vào trường tên", () => {
    expect(myDeckFailure(apiError({ kind: "conflict", status: 409 }))).toEqual({ kind: "name", error: "Duplicate" });
  });

  it("đưa lỗi tên do server trả về vào trường tên", () => {
    const size = apiError({ kind: "validation", fieldErrors: [{ field: "name", code: "Size" }] });
    const blank = apiError({ kind: "validation", fieldErrors: [{ field: "name", code: "NotBlank" }] });
    expect(myDeckFailure(size)).toEqual({ kind: "name", error: "Size" });
    expect(myDeckFailure(blank)).toEqual({ kind: "name", error: "NotBlank" });
  });

  it("coi bộ thẻ không tồn tại là đã mất và người gọi không có quyền là bị cấm", () => {
    expect(myDeckFailure(apiError({ kind: "notFound", status: 404 }))).toEqual({ kind: "gone" });
    expect(myDeckFailure(apiError({ kind: "forbidden", status: 403 }))).toEqual({ kind: "forbidden" });
  });

  it("giữ tên đã nhập để thử lại khi lỗi mạng hoặc lỗi server", () => {
    expect(myDeckFailure(apiError({ kind: "network" }))).toEqual({ kind: "retry" });
    expect(myDeckFailure(apiError({ kind: "server", status: 500 }))).toEqual({ kind: "retry" });
    expect(myDeckFailure(apiError({ kind: "validation", fieldErrors: [{ field: "other", code: "X" }] }))).toEqual({ kind: "retry" });
  });
});

describe("sortMyDecks", () => {
  const deck = (id: string, createdAt: string | null): MyDeck => ({ id, name: id, cardCount: 0, dueCount: 0, createdAt });

  it("xếp bộ thẻ mới nhất lên đầu và bộ thẻ không có ngày xuống cuối", () => {
    const sorted = sortMyDecks([deck("old", "2026-11-01T00:00:00Z"), deck("none", null), deck("new", "2026-11-18T00:00:00Z")]);
    expect(sorted.map((d) => d.id)).toEqual(["new", "old", "none"]);
  });
});
