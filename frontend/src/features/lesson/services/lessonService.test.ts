import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeApi, PASSED_STATUSES, type RequestCase } from "@/test/mocks/axios";
import { lessonService } from "./lessonService";

vi.mock("@/api/axiosClient", async () => (await import("@/test/mocks/axios")).fakeAxiosModule());

beforeEach(() => fakeApi.reset());

describe("lessonService", () => {
  it.each<RequestCase>([
    ["getOverview", () => lessonService.getOverview(), { method: "get", url: "/lessons/overview" }],
    ["searchLessons", () => lessonService.searchLessons({ q: "tea", free: true, page: 1 }), { method: "get", url: "/lessons", params: { q: "tea", free: true, page: 1 } }],
    ["getLessonDetail", () => lessonService.getLessonDetail("L1"), { method: "get", url: "/lessons/L1" }],
    ["getSentences", () => lessonService.getSentences("L1"), { method: "get", url: "/lessons/L1/sentences" }],
    ["getTopics", () => lessonService.getTopics(), { method: "get", url: "/topics" }],
    ["getTopic", () => lessonService.getTopic("T1"), { method: "get", url: "/topics/T1" }],
  ])("%s gửi đúng yêu cầu và trả phần data", async (_name, run, expected) => {
    fakeApi.reply({ marker: 1 });
    await expect(run()).resolves.toEqual({ marker: 1 });
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it.each(PASSED_STATUSES)("lỗi %i tới được nơi gọi nguyên mã trạng thái và thân lỗi", async (status) => {
    fakeApi.fail(status, { code: "SOME_CODE" });
    await expect(lessonService.getLessonDetail("L1")).rejects.toMatchObject({ response: { status, data: { code: "SOME_CODE" } } });
  });

  it("mất mạng thì lỗi không có phản hồi", async () => {
    fakeApi.offline();
    await expect(lessonService.getLessonDetail("L1")).rejects.toMatchObject({ code: "ERR_NETWORK" });
  });
});
