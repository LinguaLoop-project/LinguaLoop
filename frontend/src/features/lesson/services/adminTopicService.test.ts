import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeApi, ERROR_KINDS, type RequestCase } from "@/test/mocks/axios";
import { adminTopicService } from "./adminTopicService";

vi.mock("@/api/axiosClient", async () => (await import("@/test/mocks/axios")).fakeAxiosModule());
// index của feature user kéo theo component và i18n; ở đây chỉ cần hàm đổi lỗi
vi.mock("@/features/user", () => import("@/features/user/api"));

beforeEach(() => fakeApi.reset());

describe("adminTopicService", () => {
  it.each<RequestCase>([
    ["list", () => adminTopicService.list({ q: " du lịch ", visibility: "visible" } as never), { method: "get", url: "/admin/topics", params: { q: "du lịch", visible: true }, timeout: 15_000 }],
    ["create", () => adminTopicService.create("Travel"), { method: "post", url: "/admin/topics", body: { name: "Travel" } }],
    ["rename", () => adminTopicService.rename("T1", "Food"), { method: "put", url: "/admin/topics/T1", body: { name: "Food" } }],
  ])("%s gửi đúng yêu cầu và trả phần data", async (_name, run, expected) => {
    fakeApi.reply({ marker: 1 });
    await expect(run()).resolves.toEqual({ marker: 1 });
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it.each(ERROR_KINDS)("lỗi %i được đổi thành loại %s", async (status, kind) => {
    fakeApi.fail(status, { code: "SOME_CODE" });
    await expect(adminTopicService.create("Travel")).rejects.toMatchObject({ kind, status, code: "SOME_CODE" });
  });

  it("mất mạng thì loại lỗi là network, không có mã trạng thái", async () => {
    fakeApi.offline();
    await expect(adminTopicService.create("Travel")).rejects.toMatchObject({ kind: "network", status: null });
  });
});
