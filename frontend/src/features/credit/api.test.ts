import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeApi, ERROR_KINDS, type RequestCase } from "@/test/mocks/axios";
import { creditAdminApi } from "./api";

vi.mock("@/api/axiosClient", async () => (await import("@/test/mocks/axios")).fakeAxiosModule());
// index của feature user kéo theo component và i18n; ở đây chỉ cần hàm đổi lỗi
vi.mock("@/features/user", () => import("@/features/user/api"));

beforeEach(() => fakeApi.reset());

describe("creditAdminApi", () => {
  it.each<RequestCase>([
    ["get", () => creditAdminApi.get(), { method: "get", url: "/admin/credit-config", timeout: 15_000 }],
    ["update", () => creditAdminApi.update({ trialCredits: 5 } as never), { method: "put", url: "/admin/credit-config", body: { trialCredits: 5 }, timeout: 15_000 }],
  ])("%s gửi đúng yêu cầu và trả phần data", async (_name, run, expected) => {
    fakeApi.reply({ marker: 1 });
    await expect(run()).resolves.toEqual({ marker: 1 });
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it.each(ERROR_KINDS)("lỗi %i được đổi thành loại %s", async (status, kind) => {
    fakeApi.fail(status, { code: "SOME_CODE" });
    await expect(creditAdminApi.get()).rejects.toMatchObject({ kind, status, code: "SOME_CODE" });
  });

  it("mất mạng thì loại lỗi là network, không có mã trạng thái", async () => {
    fakeApi.offline();
    await expect(creditAdminApi.get()).rejects.toMatchObject({ kind: "network", status: null });
  });
});
