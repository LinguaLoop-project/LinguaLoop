import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeApi, ERROR_KINDS, type RequestCase } from "@/test/mocks/axios";
import { reportApi, toReportApiError } from "./api";

vi.mock("@/api/axiosClient", async () => (await import("@/test/mocks/axios")).fakeAxiosModule());

beforeEach(() => fakeApi.reset());

describe("reportApi", () => {
  it.each<RequestCase>([
    ["detail của giáo viên", () => reportApi.detail("teacher", "R1"), { method: "get", url: "/teacher/reports/R1", timeout: 15_000 }],
    ["takedownStatus", () => reportApi.takedownStatus("lesson" as never, "L1"), { method: "get", url: "/teacher/republish-requests/status", params: { targetType: "lesson", targetId: "L1" } }],
    ["owners", () => reportApi.owners(), { method: "get", url: "/admin/reports/owners" }],
    ["republishList", () => reportApi.republishList(2), { method: "get", url: "/admin/republish-requests", params: { page: 2 } }],
    ["republishDetail", () => reportApi.republishDetail("Q1"), { method: "get", url: "/admin/republish-requests/Q1" }],
  ])("%s gửi đúng yêu cầu và trả phần data", async (_name, run, expected) => {
    fakeApi.reply({ marker: 1 });
    await expect(run()).resolves.toEqual({ marker: 1 });
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it.each<RequestCase>([
    ["submit", () => reportApi.submit({ reason: "other" } as never), { method: "post", url: "/reports", body: { reason: "other" } }],
    ["resolve", () => reportApi.resolve("R1", "n"), { method: "post", url: "/teacher/reports/R1/resolve", body: { note: "n" } }],
    ["applyFix", () => reportApi.applyFix("R1", "E1"), { method: "post", url: "/teacher/reports/R1/apply-fix", body: { entryId: "E1" } }],
    ["reject của quản trị viên", () => reportApi.reject("admin", "R1", "n"), { method: "post", url: "/admin/reports/R1/reject", body: { note: "n" } }],
    ["takedown", () => reportApi.takedown("R1", "n"), { method: "post", url: "/admin/reports/R1/takedown", body: { note: "n" } }],
    ["requestRepublish không ghi chú", () => reportApi.requestRepublish("lesson" as never, "L1"), { method: "post", url: "/teacher/republish-requests", body: { targetType: "lesson", targetId: "L1", note: null } }],
    ["approveRepublish", () => reportApi.approveRepublish("Q1"), { method: "post", url: "/admin/republish-requests/Q1/approve", body: {} }],
    ["rejectRepublish", () => reportApi.rejectRepublish("Q1", "n"), { method: "post", url: "/admin/republish-requests/Q1/reject", body: { note: "n" } }],
  ])("%s gửi đúng yêu cầu", async (_name, run, expected) => {
    await run();
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it("list gọi đường dẫn theo vai trò", async () => {
    const filter = { status: "default", type: "", reason: "", overdue: false, q: "", sort: "newest" } as never;
    await reportApi.list("admin", filter, 1);
    expect(fakeApi.last()).toMatchObject({ method: "get", url: "/admin/reports", params: { page: 1 } });
  });

  it("offensiveCount và rejectAllByReporter trả con số trong data", async () => {
    fakeApi.reply({ count: 3 });
    await expect(reportApi.offensiveCount("lesson" as never, "L1")).resolves.toBe(3);

    fakeApi.reply({ rejected: 2 });
    await expect(reportApi.rejectAllByReporter("U1", "n")).resolves.toBe(2);
    expect(fakeApi.last()).toMatchObject({ method: "post", url: "/admin/reports/reporters/U1/reject", body: { note: "n" } });
  });

  it.each(["REPORT_NOT_FIXED", "REPUBLISH_NOT_FIXED"])("mã %s thì loại lỗi là notFixed", async (code) => {
    fakeApi.fail(409, { code });
    await expect(reportApi.resolve("R1", "n")).rejects.toMatchObject({ kind: "notFixed", code });
  });

  it("lỗi không phải của axios thì loại unknown (biên)", () => {
    expect(toReportApiError(new Error("x"))).toMatchObject({ kind: "unknown", status: null });
  });

  it.each(ERROR_KINDS)("lỗi %i được đổi thành loại %s", async (status, kind) => {
    fakeApi.fail(status, { code: "SOME_CODE" });
    await expect(reportApi.submit({} as never)).rejects.toMatchObject({ kind, status, code: "SOME_CODE" });
  });

  it("mất mạng thì loại lỗi là network, không có mã trạng thái", async () => {
    fakeApi.offline();
    await expect(reportApi.submit({} as never)).rejects.toMatchObject({ kind: "network", status: null });
  });
});
