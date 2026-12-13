import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeApi, PASSED_STATUSES, type RequestCase } from "@/test/mocks/axios";
import { watchApi } from "./api";

vi.mock("@/api/axiosClient", async () => (await import("@/test/mocks/axios")).fakeAxiosModule());

beforeEach(() => fakeApi.reset());

describe("watchApi", () => {
  it.each<RequestCase>([
    ["getFeed", () => watchApi.getFeed("s", 2, "L1"), { method: "get", url: "/watch/feed", params: { seed: "s", page: 2, start: "L1" }, timeout: 15_000 }],
    ["setLiked thích", () => watchApi.setLiked("L1", true), { method: "put", url: "/watch/lessons/L1/like" }],
    ["setLiked bỏ thích", () => watchApi.setLiked("L1", false), { method: "delete", url: "/watch/lessons/L1/like" }],
  ])("%s gửi đúng yêu cầu và trả phần data", async (_name, run, expected) => {
    fakeApi.reply({ marker: 1 });
    await expect(run()).resolves.toEqual({ marker: 1 });
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it.each<RequestCase>([
    ["setSaved lưu câu", () => watchApi.setSaved("S1", true), { method: "put", url: "/watch/sentences/S1/saved" }],
    ["setSaved bỏ lưu", () => watchApi.setSaved("S1", false), { method: "delete", url: "/watch/sentences/S1/saved" }],
  ])("%s gửi đúng yêu cầu", async (_name, run, expected) => {
    await run();
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it.each(PASSED_STATUSES)("lỗi %i tới được nơi gọi nguyên mã trạng thái và thân lỗi", async (status) => {
    fakeApi.fail(status, { code: "SOME_CODE" });
    await expect(watchApi.setLiked("L1", true)).rejects.toMatchObject({ response: { status, data: { code: "SOME_CODE" } } });
  });

  it("mất mạng thì lỗi không có phản hồi", async () => {
    fakeApi.offline();
    await expect(watchApi.setLiked("L1", true)).rejects.toMatchObject({ code: "ERR_NETWORK" });
  });
});
