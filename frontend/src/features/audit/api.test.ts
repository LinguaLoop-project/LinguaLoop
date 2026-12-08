import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeApi, ERROR_KINDS, type RequestCase } from "@/test/mocks/axios";
import { auditApi, incidentApi } from "./api";

vi.mock("@/api/axiosClient", async () => (await import("@/test/mocks/axios")).fakeAxiosModule());
// index của feature user kéo theo component và i18n; ở đây chỉ cần hàm đổi lỗi
vi.mock("@/features/user", () => import("@/features/user/api"));

beforeEach(() => fakeApi.reset());

describe("auditApi", () => {
  it.each<RequestCase>([
    ["list", () => auditApi.list({ period: "7d", action: "", targetType: "", actorRole: "", q: "  " } as never, 0), { method: "get", url: "/admin/audit-logs", params: { period: "7d", page: 0 }, timeout: 15_000 }],
    ["detail", () => auditApi.detail(5), { method: "get", url: "/admin/audit-logs/5", timeout: 15_000 }],
    ["incidentApi.list", () => incidentApi.list(), { method: "get", url: "/admin/streak-incidents", timeout: 15_000 }],
    ["incidentApi.add", () => incidentApi.add("2026-12-01", "  mất điện  "), { method: "post", url: "/admin/streak-incidents", body: { day: "2026-12-01", note: "mất điện" } }],
    ["incidentApi.remove", () => incidentApi.remove("2026-12-01"), { method: "delete", url: "/admin/streak-incidents/2026-12-01" }],
  ])("%s gửi đúng yêu cầu và trả phần data", async (_name, run, expected) => {
    fakeApi.reply({ marker: 1 });
    await expect(run()).resolves.toEqual({ marker: 1 });
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it("list gửi mọi điều kiện lọc đã chọn và cắt khoảng trắng ô tìm", async () => {
    await auditApi.list({ period: "30d", action: "LOCK", targetType: "USER", actorRole: "admin", q: " lan " } as never, 2);
    expect(fakeApi.last().params).toEqual({ period: "30d", page: 2, action: "LOCK", targetType: "USER", actorRole: "admin", q: "lan" });
  });

  it("ghi chú ngày sự cố chỉ có khoảng trắng thì gửi null (biên)", async () => {
    await incidentApi.add("2026-12-01", "   ");
    expect(fakeApi.last().body).toEqual({ day: "2026-12-01", note: null });
  });

  it.each(ERROR_KINDS)("lỗi %i được đổi thành loại %s", async (status, kind) => {
    fakeApi.fail(status, { code: "SOME_CODE" });
    await expect(auditApi.detail(5)).rejects.toMatchObject({ kind, status, code: "SOME_CODE" });
  });

  it("mất mạng thì loại lỗi là network, không có mã trạng thái", async () => {
    fakeApi.offline();
    await expect(auditApi.detail(5)).rejects.toMatchObject({ kind: "network", status: null });
  });
});
