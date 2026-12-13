import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeApi, PASSED_STATUSES, type RequestCase } from "@/test/mocks/axios";
import { reviewApi } from "./api";

vi.mock("@/api/axiosClient", async () => (await import("@/test/mocks/axios")).fakeAxiosModule());

beforeEach(() => fakeApi.reset());

describe("reviewApi", () => {
  it.each<RequestCase>([
    ["getDailyPlan", () => reviewApi.getDailyPlan(), { method: "get", url: "/review/daily-plan", timeout: 15_000 }],
    ["getDailyCards", () => reviewApi.getDailyCards(true), { method: "get", url: "/review/daily-cards", params: { extra: true } }],
    ["getSentencePlan mặc định", () => reviewApi.getSentencePlan(), { method: "get", url: "/review/sentence-plan", params: { perMode: 2, sentenceId: undefined, mode: undefined } }],
    ["getSentencePlan cho một câu", () => reviewApi.getSentencePlan(1, "S1", "dictation"), { method: "get", url: "/review/sentence-plan", params: { perMode: 1, sentenceId: "S1", mode: "dictation" } }],
  ])("%s gửi đúng yêu cầu và trả phần data", async (_name, run, expected) => {
    fakeApi.reply({ marker: 1 });
    await expect(run()).resolves.toEqual({ marker: 1 });
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it.each<RequestCase>([
    ["skipSentence", () => reviewApi.skipSentence("dictation", "S1"), { method: "post", url: "/review/dictation/sentences/S1/skipped" }],
    ["markReviewed", () => reviewApi.markReviewed("shadowing", "S1"), { method: "post", url: "/review/shadowing/sentences/S1/reviewed" }],
  ])("%s gửi đúng yêu cầu", async (_name, run, expected) => {
    await run();
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it.each(PASSED_STATUSES)("lỗi %i tới được nơi gọi nguyên mã trạng thái và thân lỗi", async (status) => {
    fakeApi.fail(status, { code: "SOME_CODE" });
    await expect(reviewApi.getDailyPlan()).rejects.toMatchObject({ response: { status, data: { code: "SOME_CODE" } } });
  });

  it("mất mạng thì lỗi không có phản hồi", async () => {
    fakeApi.offline();
    await expect(reviewApi.getDailyPlan()).rejects.toMatchObject({ code: "ERR_NETWORK" });
  });
});
