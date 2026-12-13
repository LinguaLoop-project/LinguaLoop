import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeApi, PASSED_STATUSES, type RequestCase } from "@/test/mocks/axios";
import { subscriptionService } from "./subscriptionService";

vi.mock("@/api/axiosClient", async () => (await import("@/test/mocks/axios")).fakeAxiosModule());

beforeEach(() => fakeApi.reset());

describe("subscriptionService", () => {
  it.each<RequestCase>([
    ["getMyPlan", () => subscriptionService.getMyPlan(), { method: "get", url: "/subscriptions/me" }],
    ["getPlans", () => subscriptionService.getPlans(), { method: "get", url: "/subscriptions/plans" }],
    ["checkout", () => subscriptionService.checkout("P1", "upgrade" as never), { method: "post", url: "/subscriptions/orders", body: { planId: "P1", kind: "upgrade" } }],
    ["getOrders", () => subscriptionService.getOrders(), { method: "get", url: "/subscriptions/orders" }],
    ["getOrder", () => subscriptionService.getOrder("O1"), { method: "get", url: "/subscriptions/orders/O1" }],
    ["confirmReturn", () => subscriptionService.confirmReturn({ vnp_TxnRef: "O1" }), { method: "get", url: "/subscriptions/orders/vnpay-return", params: { vnp_TxnRef: "O1" } }],
    ["getCredit", () => subscriptionService.getCredit(), { method: "get", url: "/credits/balance" }],
    ["getPrices", () => subscriptionService.getPrices(), { method: "get", url: "/credits/prices" }],
    ["devSetPlan", () => subscriptionService.devSetPlan("PRO" as never), { method: "put", url: "/dev/plan", body: { plan: "PRO" } }],
  ])("%s gửi đúng yêu cầu và trả phần data", async (_name, run, expected) => {
    fakeApi.reply({ marker: 1 });
    await expect(run()).resolves.toEqual({ marker: 1 });
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it("devSetCredits gửi số dư mới, kể cả 0 (biên)", async () => {
    await subscriptionService.devSetCredits(0);
    expect(fakeApi.last()).toMatchObject({ method: "put", url: "/dev/credits", body: { balance: 0 } });
  });

  it.each(PASSED_STATUSES)("lỗi %i tới được nơi gọi nguyên mã trạng thái và thân lỗi", async (status) => {
    fakeApi.fail(status, { code: "SOME_CODE" });
    await expect(subscriptionService.checkout("P1", "upgrade" as never)).rejects.toMatchObject({ response: { status, data: { code: "SOME_CODE" } } });
  });

  it("mất mạng thì lỗi không có phản hồi", async () => {
    fakeApi.offline();
    await expect(subscriptionService.checkout("P1", "upgrade" as never)).rejects.toMatchObject({ code: "ERR_NETWORK" });
  });
});
