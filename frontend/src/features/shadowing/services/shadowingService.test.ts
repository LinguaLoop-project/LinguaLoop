import { beforeEach, describe, expect, it, vi } from "vitest";
import { fakeApi, PASSED_STATUSES, type RequestCase } from "@/test/mocks/axios";
import { shadowingService } from "./shadowingService";

vi.mock("@/api/axiosClient", async () => (await import("@/test/mocks/axios")).fakeAxiosModule());

beforeEach(() => fakeApi.reset());

describe("shadowingService", () => {
  it.each<RequestCase>([
    ["getAiFeedback", () => shadowingService.getAiFeedback(7), { method: "post", url: "/shadowing-attempts/7/ai-feedback" }],
    ["getHistory", () => shadowingService.getHistory("S1"), { method: "get", url: "/sentences/S1/shadowing-attempts" }],
    ["getAttempt", () => shadowingService.getAttempt(7), { method: "get", url: "/shadowing-attempts/7" }],
    ["getLatest", () => shadowingService.getLatest("L1"), { method: "get", url: "/lessons/L1/shadowing-attempts/latest" }],
  ])("%s gửi đúng yêu cầu và trả phần data", async (_name, run, expected) => {
    fakeApi.reply({ marker: 1 });
    await expect(run()).resolves.toEqual({ marker: 1 });
    expect(fakeApi.last()).toMatchObject(expected);
  });

  it("assess gửi bản ghi dạng multipart ở trường audio", async () => {
    await shadowingService.assess("S1", new Blob(["abc"], { type: "audio/wav" }));
    const request = fakeApi.last();
    expect(request).toMatchObject({ method: "post", url: "/sentences/S1/shadowing-attempts" });
    const audio = (request.body as FormData).get("audio") as File;
    expect(audio.name).toBe("recording.wav");
    expect(audio.size).toBe(3);
  });

  it("streamAiFeedback đưa từng đoạn chữ một lần, kể cả khi sự kiện bị cắt đôi, rồi trả kết quả", async () => {
    const pieces: string[] = [];
    fakeApi.replyStream([
      'event: delta\ndata: {"text":"Bạn "}\n\nevent: del',
      'ta\ndata: {"text":"đọc tốt"}\n\n',
      'event: done\ndata: {"overview":"ok"}\n\n',
    ]);

    await expect(shadowingService.streamAiFeedback(7, (piece) => pieces.push(piece))).resolves.toEqual({ overview: "ok" });
    expect(pieces).toEqual(["Bạn ", "đọc tốt"]);
    expect(fakeApi.last()).toMatchObject({ method: "post", url: "/shadowing-attempts/7/ai-feedback/stream" });
  });

  it("streamAiFeedback gặp sự kiện error thì báo lỗi 502 kèm mã (âm)", async () => {
    fakeApi.replyStream(['event: error\ndata: {"code":"AI_UNAVAILABLE","message":"quá tải"}\n\n']);
    await expect(shadowingService.streamAiFeedback(7, () => {})).rejects.toMatchObject({
      response: { status: 502, data: { code: "AI_UNAVAILABLE" } },
    });
  });

  it("streamAiFeedback đứt trước khi có kết quả thì báo lỗi (biên)", async () => {
    fakeApi.replyStream(['event: delta\ndata: {"text":"dở"}\n\n']);
    await expect(shadowingService.streamAiFeedback(7, () => {})).rejects.toThrow("without a result");
  });

  it.each(PASSED_STATUSES)("lỗi %i tới được nơi gọi nguyên mã trạng thái và thân lỗi", async (status) => {
    fakeApi.fail(status, { code: "SOME_CODE" });
    await expect(shadowingService.getAiFeedback(7)).rejects.toMatchObject({ response: { status, data: { code: "SOME_CODE" } } });
  });

  it("mất mạng thì lỗi không có phản hồi", async () => {
    fakeApi.offline();
    await expect(shadowingService.getAiFeedback(7)).rejects.toMatchObject({ code: "ERR_NETWORK" });
  });
});
