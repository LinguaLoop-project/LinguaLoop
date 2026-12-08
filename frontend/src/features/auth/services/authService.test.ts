import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeApi, PASSED_STATUSES, type RequestCase } from "@/test/mocks/axios";
import { authService } from "./authService";

vi.mock("@/api/axiosClient", async () => (await import("@/test/mocks/axios")).fakeAxiosModule());

beforeEach(() => fakeApi.reset());

describe("authService", () => {
  it.each<RequestCase>([
    ["login", () => authService.login({ email: "a@b.vn", password: "p" }), { method: "post", url: "/auth/login", client: "public", body: { email: "a@b.vn", password: "p" } }],
    ["googleLogin", () => authService.googleLogin("c1"), { method: "post", url: "/auth/google", client: "public", body: { code: "c1" } }],
    ["register", () => authService.register({ email: "a@b.vn" } as never), { method: "post", url: "/auth/register", client: "public", body: { email: "a@b.vn" } }],
    ["refresh", () => authService.refresh(), { method: "post", url: "/auth/refresh", client: "public" }],
    ["logout", () => authService.logout(), { method: "post", url: "/auth/logout", client: "public" }],
    ["verifyEmail", () => authService.verifyEmail("t"), { method: "post", url: "/auth/verify-email", client: "public", body: { token: "t" } }],
    ["resendVerification", () => authService.resendVerification("a@b.vn"), { method: "post", url: "/auth/verify-email/resend", client: "public", body: { email: "a@b.vn" } }],
    ["forgotPassword", () => authService.forgotPassword({ email: "a@b.vn" }), { method: "post", url: "/auth/forgot-password", client: "public", body: { email: "a@b.vn" } }],
    ["validateResetToken", () => authService.validateResetToken("t"), { method: "post", url: "/auth/reset-password/validate", client: "public", body: { token: "t" } }],
    ["resetPassword", () => authService.resetPassword({ token: "t", newPassword: "n" }), { method: "post", url: "/auth/reset-password", client: "public", body: { token: "t", newPassword: "n" } }],
    ["getMe (kèm token)", () => authService.getMe(), { method: "get", url: "/users/me", client: "private" }],
  ])("%s gửi đúng yêu cầu", async (_name, run, expected) => {
    await run();
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it.each(PASSED_STATUSES)("lỗi %i tới được nơi gọi nguyên mã trạng thái và thân lỗi", async (status) => {
    fakeApi.fail(status, { code: "SOME_CODE" });
    await expect(authService.login({ email: "a@b.vn", password: "p" })).rejects.toMatchObject({ response: { status, data: { code: "SOME_CODE" } } });
  });

  it("mất mạng thì lỗi không có phản hồi", async () => {
    fakeApi.offline();
    await expect(authService.login({ email: "a@b.vn", password: "p" })).rejects.toMatchObject({ code: "ERR_NETWORK" });
  });
});
