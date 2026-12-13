import { describe, expect, it } from "vitest";
import {
  cardCount,
  cardSourceParts,
  hasFilledCards,
  hasSuggestions,
  planDescriptionKey,
  phaseAfterCards,
  startPhase,
  stepStates,
  summarizeSentences,
} from "./flow";

/** `cardsMore` là số thẻ của lượt "Ôn thêm"; mặc định bằng số thẻ của phiên. */
const plan = (cardsInPlan: number, sentences: number, cardsMore = cardsInPlan) => ({
  cardsInPlan,
  cardsMore,
  sentences: new Array<unknown>(sentences).fill(0),
});

describe("startPhase (UC-HT-05, AC-HT-37, AC-HT-40, AC-HT-60)", () => {
  it("bắt đầu bằng thẻ khi có thẻ đến hạn", () => {
    expect(startPhase(plan(20, 4), false)).toBe("cards");
  });

  it("vào thẳng phần câu khi không có thẻ đến hạn (2a)", () => {
    expect(startPhase(plan(0, 4), false)).toBe("sentences");
  });

  it("báo không có gì để ôn khi cả hai phần đều trống (2c)", () => {
    expect(startPhase(plan(0, 0), false)).toBe("empty");
  });

  it("bỏ qua phần câu trong lượt ôn thêm (AC-HT-37)", () => {
    expect(startPhase(plan(0, 4), true)).toBe("empty");
    expect(startPhase(plan(15, 4), true)).toBe("cards");
  });

  it("mở lượt ôn thêm trên các thẻ còn đến hạn khi đã đủ định mức trong ngày (BR-HT-36)", () => {
    // đã đủ định mức: phiên thường trống, nhưng "Ôn thêm" vẫn có 5 thẻ còn đến hạn
    expect(startPhase(plan(0, 0, 5), false)).toBe("empty");
    expect(startPhase(plan(0, 0, 5), true)).toBe("cards");
  });
});

describe("cardCount (AC-HT-37, AC-HT-60)", () => {
  it("bình thường dùng định mức còn lại, còn lượt ôn thêm dùng các thẻ còn đến hạn", () => {
    expect(cardCount(plan(8, 0, 20), false)).toBe(8);
    expect(cardCount(plan(8, 0, 20), true)).toBe(20);
  });
});

describe("phaseAfterCards", () => {
  it("chuyển sang phần câu mà không hiện màn tổng kết ở giữa", () => {
    expect(phaseAfterCards(plan(20, 4), false)).toBe("bridge");
  });

  it("kết thúc sau phần thẻ khi không có câu (2b) hoặc trong lượt ôn tiếp", () => {
    expect(phaseAfterCards(plan(20, 0), false)).toBe("summary");
    expect(phaseAfterCards(plan(15, 4), true)).toBe("summary");
  });
});

describe("stepStates", () => {
  it("đánh dấu phần đang làm, phần đã xong và phần sắp tới", () => {
    expect(stepStates("cards", true, true)).toEqual({ cards: "active", sentences: "todo" });
    expect(stepStates("bridge", true, true)).toEqual({ cards: "done", sentences: "todo" });
    expect(stepStates("sentences", true, true)).toEqual({ cards: "done", sentences: "active" });
    expect(stepStates("summary", true, true)).toEqual({ cards: "done", sentences: "done" });
  });

  it("bỏ phần mà phiên không có", () => {
    expect(stepStates("sentences", false, true)).toEqual({ cards: null, sentences: "active" });
    expect(stepStates("cards", true, false)).toEqual({ cards: "active", sentences: null });
  });
});

describe("hasSuggestions", () => {
  const lesson = { id: "l", title: "t", cefrLevel: "A1", sentenceCount: 3 };

  it("trả về đúng khi có bất kỳ gợi ý nào", () => {
    expect(hasSuggestions({ newWords: null, dictationLesson: null, shadowingLesson: lesson })).toBe(true);
    expect(hasSuggestions({ newWords: null, dictationLesson: lesson, shadowingLesson: null })).toBe(true);
  });

  it("trả về sai khi không có gì để gợi ý hoặc không có gợi ý nào", () => {
    expect(hasSuggestions({ newWords: null, dictationLesson: null, shadowingLesson: null })).toBe(false);
    expect(hasSuggestions(null)).toBe(false);
  });
});

describe("planDescriptionKey", () => {
  it("nêu cả hai phần khi phiên có cả thẻ và câu", () => {
    expect(planDescriptionKey(10, 4, false)).toBe("today.reviewDesc");
    expect(planDescriptionKey(10, 4, true)).toBe("today.reviewDescRemaining");
  });

  it("chỉ nêu phần có việc, không bao giờ nêu phần bằng 0 (AC-HT-84)", () => {
    expect(planDescriptionKey(20, 0, false)).toBe("today.reviewDescCards");
    expect(planDescriptionKey(0, 4, false)).toBe("today.reviewDescSentences");
    expect(planDescriptionKey(8, 0, true)).toBe("today.reviewDescRemainingCards");
    expect(planDescriptionKey(0, 3, true)).toBe("today.reviewDescRemainingSentences");
  });
});

describe("summarizeSentences", () => {
  it("chỉ tính trung bình các câu đã thật sự ôn", () => {
    const outcomes = [
      { sentenceId: "a", mode: "dictation", score: 80, skipped: false },
      { sentenceId: "b", mode: "shadowing", score: 61, skipped: false },
      { sentenceId: "c", mode: "shadowing", score: null, skipped: true },
    ] as const;
    expect(summarizeSentences(outcomes)).toEqual({ reviewed: 2, skipped: 1, average: 71 });
  });

  it("không có điểm trung bình khi chưa ôn câu nào", () => {
    expect(summarizeSentences([])).toEqual({ reviewed: 0, skipped: 0, average: null });
  });
});

describe("cardSourceParts (BR-HT-29, AC-HT-76)", () => {
  it("liệt kê nguồn của phiên theo thứ tự đến hạn, từ mới, củng cố", () => {
    expect(cardSourceParts({ due: 3, newWords: 7, reinforce: 10 })).toEqual([
      { key: "due", count: 3 },
      { key: "newWords", count: 7 },
      { key: "reinforce", count: 10 },
    ]);
  });

  it("bỏ các nguồn không đóng góp thẻ nào", () => {
    expect(cardSourceParts({ due: 0, newWords: 5, reinforce: 0 })).toEqual([{ key: "newWords", count: 5 }]);
    expect(cardSourceParts({ due: 0, newWords: 0, reinforce: 0 })).toEqual([]);
  });

  it("chịu được trường hợp thiếu bảng phân tách nguồn", () => {
    expect(cardSourceParts(null)).toEqual([]);
    expect(cardSourceParts(undefined)).toEqual([]);
  });
});

describe("hasFilledCards (BR-HT-29)", () => {
  it("chỉ ghi chú nguồn khi khung đã thêm từ mới hoặc thẻ củng cố", () => {
    expect(hasFilledCards({ due: 20, newWords: 0, reinforce: 0 })).toBe(false);
    expect(hasFilledCards({ due: 3, newWords: 7, reinforce: 0 })).toBe(true);
    expect(hasFilledCards({ due: 3, newWords: 0, reinforce: 17 })).toBe(true);
    expect(hasFilledCards(undefined)).toBe(false);
  });
});
