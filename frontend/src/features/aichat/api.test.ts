import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeApi, PASSED_STATUSES, type RequestCase } from "@/test/mocks/axios";
import { aiChatApi } from "./api";

vi.mock("@/api/axiosClient", async () => (await import("@/test/mocks/axios")).fakeAxiosModule());

beforeEach(() => fakeApi.reset());

describe("aiChatApi", () => {
  it.each<RequestCase>([
    ["startLive", () => aiChatApi.startLive("L1", "friendly" as never), { method: "post", url: "/lessons/L1/ai-chat/live-sessions", body: { style: "friendly" } }],
    ["liveStarted", () => aiChatApi.liveStarted("L1", "S1"), { method: "post", url: "/lessons/L1/ai-chat/live-sessions/S1/started" }],
    ["liveQuestion", () => aiChatApi.liveQuestion("L1", "S1", "Why?"), { method: "post", url: "/lessons/L1/ai-chat/live-sessions/S1/questions", body: { question: "Why?" } }],
    ["liveFeedback", () => aiChatApi.liveFeedback("L1", "S1", { answer: "a", feedback: "f", better: "b" }), { method: "post", url: "/lessons/L1/ai-chat/live-sessions/S1/feedback", body: { answer: "a", feedback: "f", better: "b" } }],
    ["liveFinish", () => aiChatApi.liveFinish("L1", "S1"), { method: "post", url: "/lessons/L1/ai-chat/live-sessions/S1/finish" }],
    ["start", () => aiChatApi.start("L1"), { method: "post", url: "/lessons/L1/ai-chat/sessions" }],
    ["answer", () => aiChatApi.answer("L1", "S1", "hi"), { method: "post", url: "/lessons/L1/ai-chat/sessions/S1/answers", body: { text: "hi" } }],
    ["finish", () => aiChatApi.finish("L1", "S1"), { method: "post", url: "/lessons/L1/ai-chat/sessions/S1/finish" }],
    ["hint", () => aiChatApi.hint("L1", "S1"), { method: "post", url: "/lessons/L1/ai-chat/sessions/S1/hint" }],
    ["history", () => aiChatApi.history("L1"), { method: "get", url: "/lessons/L1/ai-chat/sessions" }],
    ["detail", () => aiChatApi.detail("L1", "S1"), { method: "get", url: "/lessons/L1/ai-chat/sessions/S1" }],
  ])("%s gửi đúng yêu cầu và trả phần data", async (_name, run, expected) => {
    fakeApi.reply({ marker: 1 });
    await expect(run()).resolves.toEqual({ marker: 1 });
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it("liveUsage gửi số token đã dùng và không trả dữ liệu", async () => {
    const usage = { inputTokens: 10, outputTokens: 20 } as never;
    await expect(aiChatApi.liveUsage("L1", "S1", usage)).resolves.toBeUndefined();
    expect(fakeApi.last()).toMatchObject({ method: "post", url: "/lessons/L1/ai-chat/live-sessions/S1/usage", body: usage });
  });

  it.each(PASSED_STATUSES)("lỗi %i tới được nơi gọi nguyên mã trạng thái và thân lỗi", async (status) => {
    fakeApi.fail(status, { code: "SOME_CODE" });
    await expect(aiChatApi.start("L1")).rejects.toMatchObject({ response: { status, data: { code: "SOME_CODE" } } });
  });

  it("mất mạng thì lỗi không có phản hồi", async () => {
    fakeApi.offline();
    await expect(aiChatApi.start("L1")).rejects.toMatchObject({ code: "ERR_NETWORK" });
  });
});
