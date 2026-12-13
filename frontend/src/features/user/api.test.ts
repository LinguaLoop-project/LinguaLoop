import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeApi, ERROR_KINDS, type RequestCase } from "@/test/mocks/axios";
import { adminUserApi, toAdminApiError, userApi } from "./api";

vi.mock("@/api/axiosClient", async () => (await import("@/test/mocks/axios")).fakeAxiosModule());

beforeEach(() => fakeApi.reset());

describe("userApi, adminUserApi", () => {
  it.each<RequestCase>([
    ["learnerLevel", () => userApi.learnerLevel(), { method: "get", url: "/learner-level" }],
    ["saveLearningProfile", () => userApi.saveLearningProfile({ displayName: "Lan" } as never), { method: "put", url: "/users/me/learning-profile", body: { displayName: "Lan" } }],
    ["setAvatar", () => userApi.setAvatar("k"), { method: "put", url: "/users/me/avatar", body: { key: "k" } }],
    ["removeAvatar", () => userApi.removeAvatar(), { method: "delete", url: "/users/me/avatar" }],
    ["changePassword", () => userApi.changePassword({ newPassword: "n" }), { method: "put", url: "/users/me/password", body: { newPassword: "n" } }],
  ])("%s gửi đúng yêu cầu", async (_name, run, expected) => {
    await run();
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it.each<RequestCase>([
    ["detail", () => adminUserApi.detail("U1"), { method: "get", url: "/admin/users/U1", timeout: 15_000 }],
    ["lock", () => adminUserApi.lock("U1", "spam"), { method: "post", url: "/admin/users/U1/lock", body: { reason: "spam" } }],
    ["unlock", () => adminUserApi.unlock("U1"), { method: "post", url: "/admin/users/U1/unlock" }],
    ["changeRole", () => adminUserApi.changeRole("U1", "teacher" as never), { method: "post", url: "/admin/users/U1/role", body: { role: "teacher" } }],
    ["grantCredit", () => adminUserApi.grantCredit("U1", 5, "bù"), { method: "post", url: "/admin/users/U1/credits", body: { credits: 5, note: "bù" } }],
    ["summary", () => adminUserApi.summary("U1"), { method: "get", url: "/admin/users/U1/content-summary" }],
    ["transferAll", () => adminUserApi.transferAll("U1", "U2", 3, 4), { method: "post", url: "/admin/users/U1/transfer-all", body: { recipientId: "U2", expectedLessons: 3, expectedDecks: 4 } }],
    ["transferOwners", () => adminUserApi.transferOwners(), { method: "get", url: "/admin/content-transfers/owners" }],
    ["transferSelected", () => adminUserApi.transferSelected("U2", [{ type: "lesson", id: "L1", ownerId: null }]), { method: "post", url: "/admin/content-transfers/selected", body: { recipientId: "U2", items: [{ type: "lesson", id: "L1", ownerId: null }] } }],
  ])("%s gửi đúng yêu cầu và trả phần data", async (_name, run, expected) => {
    fakeApi.reply({ marker: 1 });
    await expect(run()).resolves.toEqual({ marker: 1 });
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it("list và transferItems bỏ điều kiện lọc rỗng", async () => {
    await adminUserApi.list({ q: "  ", role: "teacher", plan: "", status: "" } as never, 0);
    expect(fakeApi.last().url).toBe("/admin/users");
    expect(fakeApi.last().params).toStrictEqual({ role: "teacher", page: 0 });

    await adminUserApi.transferItems({ q: " tea ", type: "", owner: "" } as never, 1);
    expect(fakeApi.last().url).toBe("/admin/content-transfers/items");
    expect(fakeApi.last().params).toStrictEqual({ q: "tea", page: 1 });
  });

  it("recipients lặp tham số exclude và bỏ ô tìm rỗng", async () => {
    await adminUserApi.recipients(" ", ["U1", "U2"]);
    expect(fakeApi.last().url).toBe("/admin/content-transfers/recipients");
    expect(String(fakeApi.last().params)).toBe("exclude=U1&exclude=U2");
  });

  it("lỗi theo ô nhập được giữ lại, thiếu message thì là null", async () => {
    fakeApi.fail(400, { code: "VALIDATION_FAILED", errors: [{ field: "reason", code: "REQUIRED" }], details: { max: 5 } });
    await expect(adminUserApi.lock("U1", "")).rejects.toMatchObject({
      kind: "validation",
      fieldErrors: [{ field: "reason", code: "REQUIRED", message: null }],
      details: { max: 5 },
    });
  });

  it("lỗi không phải của axios thì loại unknown (biên)", () => {
    expect(toAdminApiError(new Error("x"))).toMatchObject({ kind: "unknown", status: null, code: null });
  });

  it.each(ERROR_KINDS)("lỗi %i được đổi thành loại %s", async (status, kind) => {
    fakeApi.fail(status, { code: "SOME_CODE" });
    await expect(adminUserApi.detail("U1")).rejects.toMatchObject({ kind, status, code: "SOME_CODE" });
  });

  it("mất mạng thì loại lỗi là network, không có mã trạng thái", async () => {
    fakeApi.offline();
    await expect(adminUserApi.detail("U1")).rejects.toMatchObject({ kind: "network", status: null });
  });
});
