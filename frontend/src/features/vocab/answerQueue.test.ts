import { afterEach, describe, expect, it, vi } from "vitest";
import { queryClient } from "@/api/queryClient";
import { vocabApi } from "./api";
import { answerQueue } from "./answerQueue";
import type { AnswerInput } from "./types";

// Môi trường test là node: không nạp axiosClient (kéo theo i18n cần document) và giả `window` cho hẹn giờ gửi lại.
vi.mock("./api", () => ({ vocabApi: { sendAnswer: vi.fn() } }));
vi.stubGlobal("window", { addEventListener: vi.fn(), setTimeout: vi.fn(), clearTimeout: vi.fn() });

const answer = { answerId: "a-1" } as AnswerInput;

afterEach(() => {
  answerQueue.reset();
  vi.clearAllMocks();
});

describe("answerQueue", () => {
  it("gửi xong câu trả lời thì đánh dấu tiến độ bộ cũ để trang bộ thẻ không cần tải lại", async () => {
    vi.mocked(vocabApi.sendAnswer).mockResolvedValue(undefined as never);
    const invalidate = vi.spyOn(queryClient, "invalidateQueries").mockResolvedValue();

    answerQueue.enqueue("s-1", answer);
    await answerQueue.flush();
    await vi.waitFor(() => expect(answerQueue.size()).toBe(0));

    const keys = invalidate.mock.calls.map(([filters]) => filters?.queryKey);
    expect(keys).toEqual(
      expect.arrayContaining([["vocab", "decks"], ["vocab", "deck"], ["vocab", "my-decks"], ["review"]]),
    );
  });

  it("gửi lỗi tạm thời thì giữ câu trả lời và chưa làm mới tiến độ", async () => {
    vi.mocked(vocabApi.sendAnswer).mockRejectedValue(Object.assign(new Error("offline"), { isAxiosError: true }));
    const invalidate = vi.spyOn(queryClient, "invalidateQueries").mockResolvedValue();

    answerQueue.enqueue("s-1", answer);
    await answerQueue.flush();

    expect(answerQueue.size()).toBe(1);
    expect(invalidate).not.toHaveBeenCalled();
  });
});
