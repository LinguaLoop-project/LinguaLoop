import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeApi, PASSED_STATUSES, type RequestCase } from "@/test/mocks/axios";
import { dictionaryApi } from "./api";

vi.mock("@/api/axiosClient", async () => (await import("@/test/mocks/axios")).fakeAxiosModule());

beforeEach(() => fakeApi.reset());

describe("dictionaryApi", () => {
  it.each<RequestCase>([
    ["lookup (mã hóa từ)", () => dictionaryApi.lookup("ice cream"), { method: "get", url: "/dictionary/word/ice%20cream", timeout: 10_000 }],
    ["search mặc định 10 kết quả", () => dictionaryApi.search("run"), { method: "get", url: "/dictionary/search", params: { word: "run", limit: 10 } }],
    ["search với giới hạn riêng", () => dictionaryApi.search("run", 3), { method: "get", url: "/dictionary/search", params: { word: "run", limit: 3 } }],
  ])("%s gửi đúng yêu cầu và trả phần data", async (_name, run, expected) => {
    fakeApi.reply({ marker: 1 });
    await expect(run()).resolves.toEqual({ marker: 1 });
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it("từ không có trong từ điển thì lỗi giữ mã DICTIONARY_WORD_NOT_FOUND (AC-TC-23, âm)", async () => {
    fakeApi.fail(404, { code: "DICTIONARY_WORD_NOT_FOUND" });
    await expect(dictionaryApi.lookup("zzz")).rejects.toMatchObject({
      response: { status: 404, data: { code: "DICTIONARY_WORD_NOT_FOUND" } },
    });
  });

  it.each(PASSED_STATUSES)("lỗi %i tới được nơi gọi nguyên mã trạng thái và thân lỗi", async (status) => {
    fakeApi.fail(status, { code: "SOME_CODE" });
    await expect(dictionaryApi.lookup("run")).rejects.toMatchObject({ response: { status, data: { code: "SOME_CODE" } } });
  });

  it("mất mạng thì lỗi không có phản hồi", async () => {
    fakeApi.offline();
    await expect(dictionaryApi.lookup("run")).rejects.toMatchObject({ code: "ERR_NETWORK" });
  });
});
