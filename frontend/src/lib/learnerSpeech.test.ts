import { describe, expect, it } from "vitest";
import { LearnerSpeech } from "./learnerSpeech";

describe("LearnerSpeech", () => {
  it("ưu tiên chữ của Gemini khi nó chỉ có chữ Latin, kể cả tiếng Việt", () => {
    const speech = new LearnerSpeech();
    speech.setBrowser("kicking is a young which");
    speech.addGemini("Kiki is a ");
    expect(speech.addGemini("young witch")).toBe("Kiki is a young witch");

    const vietnamese = new LearnerSpeech();
    vietnamese.setBrowser("am come home");
    expect(vietnamese.addGemini("Em không hiểu")).toBe("Em không hiểu");
  });

  it("Gemini lẫn chữ Hàn, Nhật thì lấy chữ của trình duyệt", () => {
    const speech = new LearnerSpeech();
    speech.setBrowser("kiki is with me");
    expect(speech.addGemini("kiki 이영 with me")).toBe("kiki is with me");
  });

  it("không có chữ trình duyệt thì dùng chữ của Gemini như trước", () => {
    expect(new LearnerSpeech().addGemini("可愛い か")).toBe("可愛い か");
  });

  it("Gemini mới chép được một đoạn ngắn thì chưa thay chữ trình duyệt", () => {
    const speech = new LearnerSpeech();
    speech.setBrowser("I think she is very brave");
    expect(speech.addGemini("I think")).toBe("I think she is very brave");
    expect(speech.addGemini(" she is")).toBe("I think she is");
  });

  it("gia sư xong lượt: chữ vẫn còn, lời nói tiếp theo mở lượt mới", () => {
    const speech = new LearnerSpeech();
    speech.addGemini("first answer");
    speech.tutorTurnComplete();
    expect([speech.text, speech.turn]).toEqual(["first answer", 0]);
    expect(speech.addGemini("second answer")).toBe("second answer");
    expect(speech.turn).toBe(1);
  });

  it("người học cắt lời gia sư thì lượt đang nói không bị mất", () => {
    const speech = new LearnerSpeech();
    speech.interrupt();
    speech.addGemini("wait ");
    speech.tutorTurnComplete();
    expect(speech.addGemini("a moment")).toBe("wait a moment");
  });
});
