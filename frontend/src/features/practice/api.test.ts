import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeApi, PASSED_STATUSES, type RequestCase } from "@/test/mocks/axios";
import { practiceApi } from "./api";

vi.mock("@/api/axiosClient", async () => (await import("@/test/mocks/axios")).fakeAxiosModule());

beforeEach(() => fakeApi.reset());

describe("practiceApi", () => {
  it.each<RequestCase>([
    ["listReview mọi chế độ", () => practiceApi.listReview(), { method: "get", url: "/review/sentences", params: undefined, timeout: 15_000 }],
    ["listReview theo chế độ và bài", () => practiceApi.listReview("dictation", "L1"), { method: "get", url: "/review/dictation/sentences", params: { lessonId: "L1" } }],
    ["listNotes không lọc", () => practiceApi.listNotes(), { method: "get", url: "/notes", params: {} }],
    ["listNotes theo bài và chế độ", () => practiceApi.listNotes("L1", "shadowing"), { method: "get", url: "/notes", params: { lessonId: "L1", mode: "shadowing" } }],
    ["saveNote", () => practiceApi.saveNote("dictation", "S1", "ghi chú"), { method: "put", url: "/sentences/S1/notes/dictation", body: { content: "ghi chú" } }],
  ])("%s gửi đúng yêu cầu và trả phần data", async (_name, run, expected) => {
    fakeApi.reply({ marker: 1 });
    await expect(run()).resolves.toEqual({ marker: 1 });
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it.each<RequestCase>([
    ["pinReview lý do mặc định", () => practiceApi.pinReview("dictation", "S1"), { method: "put", url: "/review/dictation/sentences/S1", params: { reason: "manual" } }],
    ["resolveReview", () => practiceApi.resolveReview("shadowing", "S1"), { method: "delete", url: "/review/shadowing/sentences/S1" }],
    ["deleteNote", () => practiceApi.deleteNote("dictation", "S1"), { method: "delete", url: "/sentences/S1/notes/dictation" }],
  ])("%s gửi đúng yêu cầu", async (_name, run, expected) => {
    await run();
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it.each(PASSED_STATUSES)("lỗi %i tới được nơi gọi nguyên mã trạng thái và thân lỗi", async (status) => {
    fakeApi.fail(status, { code: "SOME_CODE" });
    await expect(practiceApi.saveNote("dictation", "S1", "x")).rejects.toMatchObject({ response: { status, data: { code: "SOME_CODE" } } });
  });

  it("mất mạng thì lỗi không có phản hồi", async () => {
    fakeApi.offline();
    await expect(practiceApi.saveNote("dictation", "S1", "x")).rejects.toMatchObject({ code: "ERR_NETWORK" });
  });
});
