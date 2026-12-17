import { describe, expect, it } from "vitest";
import type { SentenceRecord, WordResult } from "./types";
import {
  alignWords,
  badPhonemeChips,
  fmtClock,
  fmtDuration,
  litTokenIndex,
  maskText,
  recordFromAttempt,
  sentenceAt,
  toneOf,
  ukEquivalent,
  weakPhonemes,
  wordIpa,
  youtubeId,
  youtubeStart,
} from "./utils";

const word = (position: number, text: string, extra: Partial<WordResult> = {}): WordResult => ({
  position,
  word: text,
  accuracy: 90,
  outcome: "correct",
  phonemes: [],
  ...extra,
});

describe("toneOf", () => {
  it.each([
    [100, "good"],
    [80, "good"],
    [79.9, "mid"],
    [60, "mid"],
    [59.9, "bad"],
    [0, "bad"],
  ])("điểm %s thuộc nhóm %s", (score, tone) => {
    expect(toneOf(score)).toBe(tone);
  });
});

describe("alignWords", () => {
  it("câu chưa chấm: trả từng từ của câu, chưa có kết quả", () => {
    const out = alignWords("If things don't work", []);
    expect(out.map((d) => d.text)).toEqual(["If", "things", "don't", "work"]);
    expect(out.every((d) => d.result === null)).toBe(true);
    expect(out.map((d) => d.tokenIndex)).toEqual([0, 1, 2, 3]);
  });

  it("số từ khớp: hiện lại chữ gốc (hoa thường, dấu câu) thay cho chữ của Azure", () => {
    const out = alignWords("Hello, World.", [word(0, "hello"), word(1, "world")]);
    expect(out.map((d) => d.text)).toEqual(["Hello,", "World."]);
    expect(out.map((d) => d.tokenIndex)).toEqual([0, 1]);
  });

  it("từ thừa không ghép với từ nào của câu và không làm lệch các từ sau", () => {
    const out = alignWords("go home", [
      word(0, "go"),
      word(1, "um", { outcome: "inserted" }),
      word(2, "home"),
    ]);
    expect(out.map((d) => d.text)).toEqual(["go", "um", "home"]);
    expect(out.map((d) => d.tokenIndex)).toEqual([0, -1, 1]);
  });

  it("từ bỏ sót vẫn nằm đúng chỗ của nó trong câu", () => {
    const out = alignWords("I really like it", [
      word(0, "i"),
      word(1, "really", { outcome: "omitted", accuracy: 0 }),
      word(2, "like"),
      word(3, "it"),
    ]);
    expect(out.map((d) => d.text)).toEqual(["I", "really", "like", "it"]);
    expect(out[1].result?.outcome).toBe("omitted");
  });

  it("số từ lệch (vd số, o'clock): giữ chữ của Azure và không gán phiên âm", () => {
    const out = alignWords("It is 5 o'clock", [word(0, "it"), word(1, "is"), word(2, "five")]);
    expect(out.map((d) => d.text)).toEqual(["it", "is", "five"]);
    expect(out.every((d) => d.tokenIndex === -1)).toBe(true);
  });

  it("khoá của mỗi từ lấy theo vị trí nên duy nhất", () => {
    const out = alignWords("a a a", [word(0, "a"), word(1, "a"), word(2, "a")]);
    expect(new Set(out.map((d) => d.key)).size).toBe(3);
  });
});

describe("ukEquivalent", () => {
  it("cho ký hiệu Anh gần nhất của các âm giọng Mỹ khác ký hiệu", () => {
    expect(ukEquivalent("oʊ")).toBe("əʊ");
    expect(ukEquivalent("ɝ")).toBe("ɜː");
    expect(ukEquivalent("ɚ")).toBe("ə");
    expect(ukEquivalent("ɛ")).toBe("e");
    expect(ukEquivalent("i")).toBe("iː");
    expect(ukEquivalent("ɪɹ")).toBe("ɪə");
    expect(ukEquivalent("ɛɹ")).toBe("eə");
    expect(ukEquivalent("ʊɹ")).toBe("ʊə");
  });

  it("ɑ có thể là ɑː hoặc ɒ nên nêu cả hai thay vì đoán", () => {
    expect(ukEquivalent("ɑ")).toBe("ɑː / ɒ");
  });

  it("âm hai giọng cùng ký hiệu (hoặc chỉ khác cách viết như ɹ) thì không có gợi ý", () => {
    for (const symbol of ["θ", "ð", "k", "ɹ", "æ", "ɪ", "ʌ", "eɪ", "aɪ", "ə"]) {
      expect(ukEquivalent(symbol)).toBeNull();
    }
  });
});

describe("wordIpa", () => {
  it("tách phiên âm theo từng từ và bỏ dấu gạch chéo, dấu câu ở cuối", () => {
    expect(wordIpa("Hello world", "/həˈləʊ/ /wɜːld/")).toEqual(["həˈləʊ", "wɜːld"]);
    expect(wordIpa("Hello, world.", "həˈləʊ, wɜːld.")).toEqual(["həˈləʊ", "wɜːld"]);
  });

  it("token chỉ có dấu câu không có cụm phiên âm và không làm lệch chỉ số các từ sau nó", () => {
    expect(wordIpa("Pierre - called", "piɛɹ kɔld")).toEqual(["piɛɹ", "", "kɔld"]);
  });

  it("số từ phiên âm lệch số từ của câu thì trả null", () => {
    expect(wordIpa("Are you ready", "ju redi")).toBeNull();
  });

  it("không có phiên âm thì trả null", () => {
    expect(wordIpa("Hello", null)).toBeNull();
    expect(wordIpa("Hello", undefined)).toBeNull();
    expect(wordIpa("Hello", "")).toBeNull();
  });
});

describe("litTokenIndex", () => {
  const text = "a bb ccc";

  it("đầu câu là từ đầu, cuối câu là từ cuối", () => {
    expect(litTokenIndex(text, 0)).toBe(0);
    expect(litTokenIndex(text, 1)).toBe(2);
  });

  it("đi theo độ dài từ: từ dài chiếm nhiều thời gian hơn", () => {
    // tổng 2 + 3 + 4 = 9 đơn vị: từ 1 tới 2/9, từ 2 tới 5/9, từ 3 tới hết
    expect(litTokenIndex(text, 0.2)).toBe(0);
    expect(litTokenIndex(text, 0.4)).toBe(1);
    expect(litTokenIndex(text, 0.7)).toBe(2);
  });

  it("vượt quá 1 vẫn trả từ cuối", () => {
    expect(litTokenIndex(text, 5)).toBe(2);
  });
});

describe("sentenceAt", () => {
  const segments = [
    { startMs: 0, endMs: 3000 },
    { startMs: 4000, endMs: 7000 },
    { startMs: 9000, endMs: 12000 },
  ];

  it("mốc nằm trong câu thì trả câu đó, kể cả hai đầu mút", () => {
    expect(sentenceAt(segments, 1500)).toBe(0);
    expect(sentenceAt(segments, 4000)).toBe(1);
    expect(sentenceAt(segments, 7000)).toBe(1);
    expect(sentenceAt(segments, 11000)).toBe(2);
  });

  it("mốc trong khoảng lặng thì lấy câu gần nhất", () => {
    expect(sentenceAt(segments, 3200)).toBe(0);
    expect(sentenceAt(segments, 3800)).toBe(1);
    expect(sentenceAt(segments, 7900)).toBe(1);
    expect(sentenceAt(segments, 8200)).toBe(2);
  });

  it("trước câu đầu và sau câu cuối", () => {
    expect(sentenceAt(segments, 0)).toBe(0);
    expect(sentenceAt(segments, 60_000)).toBe(2);
  });

  it("danh sách rỗng thì trả 0", () => {
    expect(sentenceAt([], 1000)).toBe(0);
  });
});

describe("weakPhonemes", () => {
  const rec = (words: WordResult[]): SentenceRecord => ({
    aiFeedback: null,
    attemptId: 1,
    score: 70,
    best: 70,
    count: 1,
    accuracy: null,
    fluency: null,
    completeness: null,
    prosody: null,
    words,
  });
  const ph = (symbol: string, accuracy: number, expected?: string) => ({
    symbol,
    expected,
    accuracy,
    needsFix: accuracy < 60 || (expected != null && expected !== symbol),
  });

  it("chỉ tính âm dưới 60 điểm, sắp theo số lần sai giảm dần", () => {
    const records = {
      a: rec([word(0, "think", { phonemes: [ph("θ", 30), ph("ɪ", 90), ph("ŋ", 59)] })]),
      b: rec([word(0, "three", { phonemes: [ph("θ", 40), ph("r", 20)] })]),
      c: rec([word(0, "ok", { phonemes: [ph("k", 60)] })]),
    };
    // θ sai 2 lần; ŋ và r mỗi âm 1 lần (giữ thứ tự gặp)
    expect(weakPhonemes(records)).toEqual(["θ", "ŋ", "r"]);
  });

  it("âm khác âm mẫu dù điểm cao vẫn tính, và tính cho âm mẫu", () => {
    const records = { a: rec([word(0, "if", { phonemes: [ph("ɪ", 100, "ɪ"), ph("v", 100, "f")] })]) };
    expect(weakPhonemes(records)).toEqual(["f"]);
  });

  it("giới hạn số âm trả về", () => {
    const records = {
      a: rec([word(0, "x", { phonemes: [ph("a", 1), ph("b", 1), ph("c", 1), ph("d", 1)] })]),
    };
    expect(weakPhonemes(records, 2)).toHaveLength(2);
  });

  it("lượt khôi phục từ lịch sử không có âm vị thì không trả gì", () => {
    expect(weakPhonemes({ a: rec([word(0, "hello")]) })).toEqual([]);
  });
});

describe("badPhonemeChips (BUG-003, AC-SH-15)", () => {
  const ph = (symbol: string, needsFix: boolean, expected?: string) => ({ symbol, expected, accuracy: needsFix ? 40 : 90, needsFix });

  it("liệt kê đủ mọi âm chưa chuẩn, không cắt còn 3, nhiều lần nhất trước", () => {
    const words = [
      word(0, "think", { phonemes: [ph("t", true), ph("ɪ", true), ph("ŋ", true)] }),
      word(1, "this", { phonemes: [ph("ð", true), ph("ɪ", true), ph("s", true)] }),
      word(2, "ok", { phonemes: [ph("k", false)] }),
    ];
    const chips = badPhonemeChips(words);
    expect(chips).toHaveLength(5);
    expect(chips[0]).toEqual(["ɪ", 2]);
    expect(chips.map(([s]) => s)).not.toContain("k");
  });

  it("gộp theo âm mẫu khi Azure báo một biến thể", () => {
    const words = [word(0, "if", { phonemes: [ph("v", true, "f")] }), word(1, "off", { phonemes: [ph("f", true, "f")] })];
    expect(badPhonemeChips(words)).toEqual([["f", 2]]);
  });

  it("không có âm nào cần sửa thì rỗng", () => {
    expect(badPhonemeChips([word(0, "hi", { phonemes: [ph("h", false)] })])).toEqual([]);
  });
});

describe("recordFromAttempt", () => {
  const attempt = {
    attemptId: 1,
    score: 70,
    accuracy: 71,
    fluency: 72,
    completeness: 73,
    prosody: null,
    words: [],
  };

  it("lượt đầu: điểm cao nhất bằng điểm lượt, số lần là 1", () => {
    expect(recordFromAttempt(undefined, attempt)).toMatchObject({ score: 70, best: 70, count: 1, prosody: null });
  });

  it("ghi nhớ lượt gần nhất để xin nhận xét AI đúng lượt", () => {
    const first = recordFromAttempt(undefined, attempt);
    expect(recordFromAttempt(first, { ...attempt, attemptId: 2 }).attemptId).toBe(2);
  });

  it("lượt sau thấp hơn: giữ điểm cao nhất cũ, cộng số lần", () => {
    const first = recordFromAttempt(undefined, { ...attempt, score: 90 });
    expect(recordFromAttempt(first, attempt)).toMatchObject({ score: 70, best: 90, count: 2 });
  });

  it("lượt sau cao hơn: điểm cao nhất được nâng lên", () => {
    const first = recordFromAttempt(undefined, attempt);
    expect(recordFromAttempt(first, { ...attempt, score: 95 })).toMatchObject({ best: 95, count: 2 });
  });

  it("server gửi số lượt và điểm cao nhất thì dùng số đó (bước ôn câu chưa biết các lượt cũ)", () => {
    expect(recordFromAttempt(undefined, { ...attempt, attemptCount: 5, bestScore: 88 })).toMatchObject({
      score: 70,
      best: 88,
      count: 5,
    });
  });
});

describe("maskText", () => {
  it("thay chữ và số bằng dấu sao, giữ dấu câu và khoảng trắng", () => {
    expect(maskText("Don't stop, ok?")).toBe("***** ****, **?");
  });
});

describe("youtubeStart", () => {
  it.each([
    ["https://www.youtube.com/watch?v=QxQUapA-2w4&t=4490s", 4490],
    ["https://youtu.be/QxQUapA-2w4?t=75", 75],
    ["https://www.youtube.com/watch?v=QxQUapA-2w4&start=12", 12],
  ])("lấy được giây bắt đầu từ %s", (url, sec) => {
    expect(youtubeStart(url)).toBe(sec);
  });

  it("không có thời điểm thì trả null", () => {
    expect(youtubeStart("https://youtu.be/QxQUapA-2w4")).toBeNull();
    expect(youtubeStart(null)).toBeNull();
  });
});

describe("youtubeId", () => {
  const id = "dQw4w9WgXcQ";

  it.each([
    `https://www.youtube.com/watch?v=${id}`,
    `https://www.youtube.com/watch?feature=share&v=${id}`,
    `https://youtu.be/${id}`,
    `https://www.youtube.com/embed/${id}`,
    `https://www.youtube.com/shorts/${id}`,
    `https://www.youtube.com/live/${id}`,
  ])("lấy được ID từ %s", (url) => {
    expect(youtubeId(url)).toBe(id);
  });

  it("không phải YouTube thì trả null", () => {
    expect(youtubeId("https://example.com/video.mp4")).toBeNull();
    expect(youtubeId(null)).toBeNull();
    expect(youtubeId(undefined)).toBeNull();
    expect(youtubeId("")).toBeNull();
  });
});

describe("fmtClock / fmtDuration", () => {
  it("đồng hồ có một chữ số thập phân", () => {
    expect(fmtClock(0)).toBe("00:00.0");
    expect(fmtClock(2000)).toBe("00:02.0");
    expect(fmtClock(65_400)).toBe("01:05.4");
  });

  it("số âm coi như 0", () => {
    expect(fmtClock(-500)).toBe("00:00.0");
    expect(fmtDuration(-500)).toBe("00:00");
  });

  it("gần chạm phút tiếp theo không hiện 60 giây", () => {
    expect(fmtClock(59_960)).toBe("01:00.0");
  });

  it("tổng thời lượng làm tròn tới giây", () => {
    expect(fmtDuration(50_000)).toBe("00:50");
    expect(fmtDuration(59_600)).toBe("01:00");
    expect(fmtDuration(3_725_000)).toBe("62:05");
  });
});
