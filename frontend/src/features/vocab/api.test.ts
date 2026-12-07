import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeApi, PASSED_STATUSES, type RequestCase } from "@/test/mocks/axios";
import { vocabApi } from "./api";

vi.mock("@/api/axiosClient", async () => (await import("@/test/mocks/axios")).fakeAxiosModule());

beforeEach(() => fakeApi.reset());

describe("vocabApi", () => {
  it.each<RequestCase>([
    ["listSaved", () => vocabApi.listSaved(), { method: "get", url: "/vocab/saved-words", timeout: 15_000 }],
    ["saveWord", () => vocabApi.saveWord({ word: "run" } as never), { method: "put", url: "/vocab/saved-words", body: { word: "run" } }],
    ["listDecks", () => vocabApi.listDecks(), { method: "get", url: "/vocab/decks" }],
    ["getDeck (mã hóa slug)", () => vocabApi.getDeck("a b"), { method: "get", url: "/vocab/decks/a%20b" }],
    ["getPart", () => vocabApi.getPart("ielts", 2), { method: "get", url: "/vocab/decks/ielts/parts/2" }],
    ["getReview không lọc", () => vocabApi.getReview(), { method: "get", url: "/vocab/review", params: undefined }],
    ["getReview theo bộ và số thẻ", () => vocabApi.getReview("ielts", 5), { method: "get", url: "/vocab/review", params: { deck: "ielts", limit: 5 } }],
    ["sendAnswer", () => vocabApi.sendAnswer("S1", { cardId: "C1" } as never), { method: "post", url: "/vocab/sessions/S1/answers", body: { cardId: "C1" } }],
  ])("%s gửi đúng yêu cầu và trả phần data", async (_name, run, expected) => {
    fakeApi.reply({ marker: 1 });
    await expect(run()).resolves.toEqual({ marker: 1 });
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it.each<RequestCase>([
    ["openSession", () => vocabApi.openSession("ielts", 1), { method: "post", url: "/vocab/decks/ielts/parts/1/sessions" }],
    ["openReviewSession", () => vocabApi.openReviewSession("ielts"), { method: "post", url: "/vocab/review/sessions", params: { deck: "ielts" } }],
  ])("%s trả id phiên", async (_name, run, expected) => {
    fakeApi.reply({ id: "SESSION" });
    await expect(run()).resolves.toBe("SESSION");
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it("unsaveWord coi 404 là đã bỏ lưu (biên)", async () => {
    fakeApi.fail(404);
    await expect(vocabApi.unsaveWord("W1")).resolves.toBeUndefined();
    expect(fakeApi.last()).toMatchObject({ method: "delete", url: "/vocab/saved-words/W1" });
  });

  it("unsaveWord vẫn báo các lỗi khác (âm)", async () => {
    fakeApi.fail(500);
    await expect(vocabApi.unsaveWord("W1")).rejects.toMatchObject({ response: { status: 500 } });
  });

  it.each(PASSED_STATUSES)("lỗi %i tới được nơi gọi nguyên mã trạng thái và thân lỗi", async (status) => {
    fakeApi.fail(status, { code: "SOME_CODE" });
    await expect(vocabApi.saveWord({} as never)).rejects.toMatchObject({ response: { status, data: { code: "SOME_CODE" } } });
  });

  it("mất mạng thì lỗi không có phản hồi", async () => {
    fakeApi.offline();
    await expect(vocabApi.saveWord({} as never)).rejects.toMatchObject({ code: "ERR_NETWORK" });
  });
});
