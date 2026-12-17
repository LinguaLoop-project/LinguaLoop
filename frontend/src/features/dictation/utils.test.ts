import { describe, expect, it, vi } from "vitest";
import type { DictationSentence } from "./types";

vi.mock("@/features/auth", () => ({ NETWORK_ERROR: "NETWORK_ERROR", toApiError: vi.fn() }));

const { firstUndoneIndex, listedText } = await import("./utils");

const sentence = (id: string, text: string | null): DictationSentence => ({
  id,
  sortOrder: 0,
  startMs: 0,
  endMs: 1000,
  wordCount: 3,
  text,
  textVi: null,
  latest: text
    ? { attemptId: 1, level: "normal", score: 90, gaveUp: false, retry: false, attemptedAt: "2026-12-17T00:00:00Z" }
    : null,
  inReview: false,
  note: null,
  attemptCount: text ? 1 : 0,
});

describe("listedText", () => {
  it("hiện chữ gốc của câu đã làm", () => {
    expect(listedText(sentence("a", "Could I get that to go?"), new Set())).toBe("Could I get that to go?");
  });

  it("che chữ gốc của câu đang làm lại để Bản chép không lộ đáp án (AC-DI-30)", () => {
    expect(listedText(sentence("a", "Could I get that to go?"), new Set(["a"]))).toBeNull();
  });

  it("câu chưa làm vẫn bị che", () => {
    expect(listedText(sentence("b", null), new Set())).toBeNull();
  });
});

describe("firstUndoneIndex", () => {
  it("làm lại cả bài thì bắt đầu từ câu 1 dù mọi câu đã có kết quả", () => {
    const all = [sentence("a", "x"), sentence("b", "y")];
    expect(firstUndoneIndex(all, -1, new Set(["a", "b"]))).toBe(0);
  });
});
