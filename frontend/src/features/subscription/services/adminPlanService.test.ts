import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeApi, ERROR_KINDS, type RequestCase } from "@/test/mocks/axios";
import { adminPlanService } from "./adminPlanService";

vi.mock("@/api/axiosClient", async () => (await import("@/test/mocks/axios")).fakeAxiosModule());
// index của feature user kéo theo component và i18n; ở đây chỉ cần hàm đổi lỗi
vi.mock("@/features/user", () => import("@/features/user/api"));

beforeEach(() => fakeApi.reset());

describe("adminPlanService", () => {
  it.each<RequestCase>([
    ["list", () => adminPlanService.list(), { method: "get", url: "/admin/pro-plans", timeout: 15_000 }],
    ["create", () => adminPlanService.create({ name: "1 tháng", months: 1, priceVnd: 99000, creditsPerMonth: 100 }), { method: "post", url: "/admin/pro-plans", body: { name: "1 tháng", months: 1, priceVnd: 99000, creditsPerMonth: 100 } }],
    ["update", () => adminPlanService.update("P1", "v3", { name: "n", months: 1, priceVnd: 1, creditsPerMonth: 1 }), { method: "put", url: "/admin/pro-plans/P1", body: { version: "v3", name: "n", months: 1, priceVnd: 1, creditsPerMonth: 1 } }],
    ["setOnSale", () => adminPlanService.setOnSale("P1", false), { method: "post", url: "/admin/pro-plans/P1/on-sale", body: { onSale: false } }],
  ])("%s gửi đúng yêu cầu và trả phần data", async (_name, run, expected) => {
    fakeApi.reply({ marker: 1 });
    await expect(run()).resolves.toEqual({ marker: 1 });
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it.each(ERROR_KINDS)("lỗi %i được đổi thành loại %s", async (status, kind) => {
    fakeApi.fail(status, { code: "SOME_CODE" });
    await expect(adminPlanService.list()).rejects.toMatchObject({ kind, status, code: "SOME_CODE" });
  });

  it("mất mạng thì loại lỗi là network, không có mã trạng thái", async () => {
    fakeApi.offline();
    await expect(adminPlanService.list()).rejects.toMatchObject({ kind: "network", status: null });
  });
});
