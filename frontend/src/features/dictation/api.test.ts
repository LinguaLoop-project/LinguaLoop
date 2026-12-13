import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeApi, PASSED_STATUSES, type RequestCase } from "@/test/mocks/axios";
import { dictationApi } from "./api";

vi.mock("@/api/axiosClient", async () => (await import("@/test/mocks/axios")).fakeAxiosModule());

beforeEach(() => fakeApi.reset());

describe("dictationApi", () => {
  it.each<RequestCase>([
    ["getLesson (mã hóa id)", () => dictationApi.getLesson("a/b"), { method: "get", url: "/dictation/lessons/a%2Fb", timeout: 15_000 }],
    ["getPrompt", () => dictationApi.getPrompt("S1", "easy" as never), { method: "get", url: "/dictation/sentences/S1/prompt", params: { level: "easy" }, timeout: 15_000 }],
    ["revealWord", () => dictationApi.revealWord("S1", { position: 2 } as never), { method: "post", url: "/dictation/sentences/S1/reveal", body: { position: 2 }, timeout: 15_000 }],
    ["getLatestAttempt", () => dictationApi.getLatestAttempt("S1"), { method: "get", url: "/dictation/sentences/S1/attempts/latest" }],
    ["getAttemptHistory", () => dictationApi.getAttemptHistory("S1"), { method: "get", url: "/dictation/sentences/S1/attempts" }],
    ["getAttempt", () => dictationApi.getAttempt("S1", 7), { method: "get", url: "/dictation/sentences/S1/attempts/7" }],
    ["submitAttempt", () => dictationApi.submitAttempt("S1", { answer: "x" } as never), { method: "post", url: "/dictation/sentences/S1/attempts", body: { answer: "x" }, timeout: 15_000 }],
  ])("%s gửi đúng yêu cầu và trả phần data", async (_name, run, expected) => {
    fakeApi.reply({ marker: 1 });
    await expect(run()).resolves.toEqual({ marker: 1 });
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it.each(PASSED_STATUSES)("lỗi %i tới được nơi gọi nguyên mã trạng thái và thân lỗi", async (status) => {
    fakeApi.fail(status, { code: "SOME_CODE" });
    await expect(dictationApi.submitAttempt("S1", {} as never)).rejects.toMatchObject({ response: { status, data: { code: "SOME_CODE" } } });
  });

  it("mất mạng thì lỗi không có phản hồi", async () => {
    fakeApi.offline();
    await expect(dictationApi.submitAttempt("S1", {} as never)).rejects.toMatchObject({ code: "ERR_NETWORK" });
  });
});
