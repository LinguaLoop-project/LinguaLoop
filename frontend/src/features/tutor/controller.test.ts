import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import * as api from "./api";
import { TutorSessionController } from "./controller";
import type { CreatedSession } from "./types";

// Gemini, micro và loa là thật khi chạy app; ở đây thay bằng bản giả để kiểm các nhánh lỗi của controller.
const h = vi.hoisted(() => ({
  live: { sendRealtimeInput: vi.fn(), sendToolResponse: vi.fn(), close: vi.fn() },
  callbacks: null as null | { onmessage: (m: unknown) => void; onclose: () => void },
  onChunk: null as null | ((pcm: Int16Array) => void),
  stt: { start: vi.fn(), stop: vi.fn(), reset: vi.fn() },
}));

vi.mock("@/lib/browserTranscriber", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/lib/browserTranscriber")>()),
  BrowserTranscriber: { create: () => h.stt },
}));

vi.mock("@google/genai", () => ({
  Modality: { AUDIO: "AUDIO" },
  GoogleGenAI: class {
    live = {
      connect: async (opts: { callbacks: NonNullable<typeof h.callbacks> }) => {
        h.callbacks = opts.callbacks;
        return h.live;
      },
    };
  },
}));
vi.mock("@/lib/pcmRecorder", () => ({
  MIC_RATE: 16000,
  MicCapture: {
    create: async (onChunk: (pcm: Int16Array) => void) => {
      h.onChunk = onChunk;
      return { stop: vi.fn() };
    },
  },
  encodeWav: () => new Blob(),
  int16Level: () => 0,
  totalSamples: (chunks: Int16Array[]) => chunks.reduce((n, c) => n + c.length, 0),
}));
vi.mock("./audio", () => ({
  PcmPlayer: class {
    resume = async () => undefined;
    flush() {}
    enqueue() {}
    close() {}
    level() {
      return 0;
    }
    whenIdle = async () => undefined;
  },
  int16ToBase64: () => "",
}));
// api.ts kéo theo axiosClient (store đăng nhập, i18n cần document); giữ lại TutorApiError và toTutorError thật
vi.mock("@/api/axiosClient", () => ({ axiosClient: {} }));
vi.mock("./api", async (importOriginal) => ({
  ...(await importOriginal<typeof import("./api")>()),
  createSession: vi.fn(),
  markStarted: vi.fn(),
  uploadAttempt: vi.fn(),
  getSession: vi.fn(),
  endSession: vi.fn(),
  reportUsage: vi.fn(),
  postTopic: vi.fn(),
  switchWord: vi.fn(),
}));

const session: CreatedSession = {
  sessionId: "s1",
  token: "tok",
  model: "live-model",
  tokenExpiresAt: "2026-10-21T10:00:00Z",
  words: [{ word: "things", phoneme: "θ", baseline: 54, attempts: 0, status: "pending" }],
  currentWord: "things",
  limits: {
    maxSeconds: 600,
    wrapUpAtSeconds: 540,
    startTimeoutSeconds: 15,
    maxAttemptsPerWord: 3,
    maxSentenceAttempts: 3,
    idleAskSeconds: 60,
    idleEndSeconds: 90,
    offTopicEndStreak: 3,
  },
};

const tutorSpeaks = () =>
  h.callbacks!.onmessage({ serverContent: { modelTurn: { parts: [{ inlineData: { data: "AAAA" } }] } } });

/** Mở phiên đến khi gia sư đang trò chuyện (phase live). */
async function openLive(): Promise<TutorSessionController> {
  const controller = new TutorSessionController({ attemptId: 7, offerId: null });
  await controller.start();
  expect(controller.getState().phase).toBe("live");
  return controller;
}

/** Người học giữ nút đọc một giây rồi thả: gửi một Lượt chấm cả câu. */
async function holdAndRelease(controller: TutorSessionController) {
  controller.startScoring("sentence");
  controller.startHolding();
  h.onChunk!(new Int16Array(16000));
  await controller.stopHolding();
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.clearAllMocks();
  vi.mocked(api.createSession).mockResolvedValue(session);
  vi.mocked(api.markStarted).mockResolvedValue();
  vi.mocked(api.endSession).mockImplementation(async (_id, outcome) => outcome);
  vi.mocked(api.reportUsage).mockResolvedValue();
});

afterEach(() => vi.useRealTimers());

describe("TutorSessionController.leave (BR-GA-12)", () => {
  it("hết lượt giữa chừng vẫn báo số token Gemini đã dùng", async () => {
    vi.mocked(api.markStarted).mockRejectedValue(new api.TutorApiError("hết lượt", 429, "QUOTA_EXCEEDED"));
    await openLive();
    h.callbacks!.onmessage({ usageMetadata: { promptTokenCount: 250, responseTokenCount: 80 } });

    tutorSpeaks();
    await vi.advanceTimersByTimeAsync(0);

    expect(api.reportUsage).toHaveBeenCalledTimes(1);
    expect(api.reportUsage).toHaveBeenCalledWith("s1", { inputTokens: 250, outputTokens: 80 });
  });
});

describe("TutorSessionController.start (started)", () => {
  it("hết lượt giữa chừng: dừng, vào dự phòng kèm mã lỗi và không nói chuyện tiếp", async () => {
    vi.mocked(api.markStarted).mockRejectedValue(new api.TutorApiError("hết lượt", 429, "QUOTA_EXCEEDED"));
    const controller = await openLive();

    tutorSpeaks();
    await vi.advanceTimersByTimeAsync(0);

    const state = controller.getState();
    expect(state.phase).toBe("fallback");
    expect(state.outcome).toBe("connect_failed");
    expect(state.fallbackCode).toBe("QUOTA_EXCEEDED");
    expect(h.live.close).toHaveBeenCalled();
    expect(api.endSession).not.toHaveBeenCalled(); // server đã tự đóng phiên
  });

  it("lỗi mạng khi báo started chỉ cảnh báo, phiên vẫn tiếp tục", async () => {
    vi.mocked(api.markStarted).mockRejectedValue(new api.TutorApiError("offline", 0, "NETWORK_ERROR"));
    const controller = await openLive();

    tutorSpeaks();
    await vi.advanceTimersByTimeAsync(0);

    expect(controller.getState().phase).toBe("live");
  });
});

describe("TutorSessionController.stopHolding (409)", () => {
  const conflict = () => new api.TutorApiError("Phiên đã kết thúc", 409, "TUTOR_SESSION_CONFLICT", "Chỉ dẫn");

  it("phiên đã bị server đóng (hết giờ phía backend): kết thúc với kết quả của server", async () => {
    vi.mocked(api.uploadAttempt).mockRejectedValue(conflict());
    vi.mocked(api.getSession).mockResolvedValue({ outcome: "timeout" });
    const controller = await openLive();
    tutorSpeaks();

    await holdAndRelease(controller);
    await vi.advanceTimersByTimeAsync(0);

    expect(api.endSession).toHaveBeenCalledWith("s1", "timeout");
    expect(controller.getState().phase).toBe("ended");
    expect(controller.getState().outcome).toBe("timeout");
  });

  it("phiên còn mở (đổi từ trong lúc chấm): quay lại trò chuyện, không kết thúc", async () => {
    vi.mocked(api.uploadAttempt).mockRejectedValue(conflict());
    vi.mocked(api.getSession).mockResolvedValue({ outcome: null });
    const controller = await openLive();
    tutorSpeaks();

    await holdAndRelease(controller);
    await vi.advanceTimersByTimeAsync(0);

    const state = controller.getState();
    expect(state.phase).toBe("live");
    expect(state.notice).toEqual({ code: "server", message: "Phiên đã kết thúc" });
    expect(api.endSession).not.toHaveBeenCalled();
    expect(h.live.sendRealtimeInput).toHaveBeenLastCalledWith({
      text: expect.stringContaining("Chỉ dẫn"),
    });
  });
});

describe("TutorSessionController.stopHolding (BR-SH-24)", () => {
  it.each([
    ["SHADOWING_RATE_LIMITED", "day", "scoreLimitDay"],
    ["SHADOWING_RATE_LIMITED", "minute", "scoreLimitMinute"],
    ["SHADOWING_SCORING_IN_PROGRESS", undefined, "scoreInProgress"],
  ])("AC-SH-32 %s %s: hiện lời nhắn dịch theo giao diện, phiên vẫn mở", async (code, limit, notice) => {
    vi.mocked(api.uploadAttempt).mockRejectedValue(
      new api.TutorApiError("câu của backend", 429, code, "Chỉ dẫn", undefined, limit),
    );
    const controller = await openLive();
    tutorSpeaks();

    await holdAndRelease(controller);
    await vi.advanceTimersByTimeAsync(0);

    expect(controller.getState().phase).toBe("live");
    expect(controller.getState().notice).toEqual({ code: notice });
  });
});

describe("TutorSessionController.setMuted (AC-AI-32)", () => {
  const sentAudio = () => h.live.sendRealtimeInput.mock.calls.filter(([input]) => "audio" in input).length;
  /** Lời gọi gần nhất lên bộ chép lời của trình duyệt là chạy hay dừng. */
  const listening = () =>
    Math.max(...h.stt.start.mock.invocationCallOrder, 0) > Math.max(...h.stt.stop.mock.invocationCallOrder, 0);

  it("tắt thì không gửi tiếng, dừng chép lời và báo hết luồng; bật lại thì tiếp tục", async () => {
    const controller = await openLive();
    h.onChunk!(new Int16Array(160));
    expect(sentAudio()).toBe(1);
    expect(listening()).toBe(true);

    controller.setMuted(true);
    h.onChunk!(new Int16Array(160));
    expect(sentAudio()).toBe(1);
    expect(listening()).toBe(false);
    expect(h.live.sendRealtimeInput).toHaveBeenCalledWith({ audioStreamEnd: true });

    controller.setMuted(false);
    h.onChunk!(new Int16Array(160));
    expect(sentAudio()).toBe(2);
    expect(listening()).toBe(true);
  });

  it("Lượt chấm vẫn ghi âm khi đang tắt micro, không chép lời, và quay lại vẫn tắt", async () => {
    vi.mocked(api.uploadAttempt).mockRejectedValue(new api.TutorApiError("lỗi", 500, "ERR"));
    const controller = await openLive();
    controller.setMuted(true);

    await holdAndRelease(controller);

    expect(api.uploadAttempt).toHaveBeenCalledTimes(1);
    expect(controller.getState().phase).toBe("live");
    expect(controller.getState().muted).toBe(true);
    expect(listening()).toBe(false);
  });

  it("trong Lượt chấm không chép lời bằng trình duyệt; huỷ lượt chấm thì chép lại", async () => {
    const controller = await openLive();

    controller.startScoring("sentence");
    expect(listening()).toBe(false);
    controller.setMuted(true); // không đổi được ngoài chế độ trò chuyện
    expect(controller.getState().muted).toBe(false);

    controller.cancelScoring();
    expect(listening()).toBe(true);
  });
});

describe("TutorSessionController.start (connect_failed)", () => {
  it("gia sư không nói trong thời gian chờ bắt đầu: đóng phiên connect_failed và vào dự phòng với mẹo chữ", async () => {
    const controller = await openLive();

    await vi.advanceTimersByTimeAsync(session.limits.startTimeoutSeconds * 1000);

    const state = controller.getState();
    expect(api.endSession).toHaveBeenCalledWith("s1", "connect_failed");
    expect(state.phase).toBe("fallback");
    expect(state.fallbackWords.map((w) => w.word)).toEqual(["things"]);
  });
});

describe("TutorSessionController.turns", () => {
  it("chữ người học đến sau khi gia sư đã trả lời được chèn trước, không cắt đôi dòng của gia sư", async () => {
    const controller = await openLive();
    const says = (serverContent: Record<string, unknown>) => h.callbacks!.onmessage({ serverContent });

    says({ outputTranscription: { text: "Nice " } });
    says({ inputTranscription: { text: "I am " } });
    says({ outputTranscription: { text: "try." } });
    says({ inputTranscription: { text: "ready" }, turnComplete: true });
    says({ inputTranscription: { text: "again" } });

    expect(controller.getState().turns.map((t) => [t.role, t.text])).toEqual([
      ["learner", "I am ready"],
      ["tutor", "Nice try."],
      ["learner", "again"],
    ]);
  });
});
