import { describe, expect, it, vi } from "vitest";
import {
  attachReviewKeyboard,
  createCtrlTapTracker,
  isInteractiveTarget,
  isTypingTarget,
  matchDictationReviewKey,
  matchShadowingReviewKey,
} from "./hotkeys";

describe("review/hotkeys", () => {
  it("nhận diện đúng vùng đang gõ chữ và phần tử tương tác", () => {
    expect(isTypingTarget(null)).toBe(false);
    expect(isTypingTarget({ tagName: "textarea" })).toBe(true);
    expect(isTypingTarget({ tagName: "INPUT" })).toBe(true);
    expect(isTypingTarget({ tagName: "div", isContentEditable: true })).toBe(true);
    expect(isTypingTarget({ tagName: "BUTTON" })).toBe(false);
    expect(isInteractiveTarget({ tagName: "BUTTON" })).toBe(true);
    expect(isInteractiveTarget({ tagName: "A" })).toBe(true);
    expect(isInteractiveTarget({ tagName: "DIV" })).toBe(false);
  });

  it("createCtrlTapTracker chỉ kích hoạt khi nhấn-nhả Ctrl đơn lẻ, bỏ qua Ctrl+C và blur", () => {
    const tracker = createCtrlTapTracker();

    // Nhấn rồi nhả Ctrl một mình -> kích hoạt
    tracker.onKeyDown({ key: "Control", repeat: false });
    tracker.onKeyDown({ key: "Control", repeat: true });
    expect(tracker.onKeyUp({ key: "Control" })).toBe(true);

    // Nhấn Ctrl+C -> không kích hoạt khi nhả Ctrl
    tracker.onKeyDown({ key: "Control", repeat: false });
    tracker.onKeyDown({ key: "c", repeat: false });
    expect(tracker.onKeyUp({ key: "c" })).toBe(false);
    expect(tracker.onKeyUp({ key: "Control" })).toBe(false);

    // Mất tiêu điểm cửa sổ khi đang giữ Ctrl -> huỷ trạng thái
    tracker.onKeyDown({ key: "Control", repeat: false });
    tracker.reset();
    expect(tracker.onKeyUp({ key: "Control" })).toBe(false);
  });

  it("matchDictationReviewKey xử lý Alt+→, Enter và R/Alt+R đúng theo trạng thái", () => {
    const working = { hasResult: false, suspended: false, canPlay: true, busy: false };
    const viewing = { hasResult: true, suspended: false, canPlay: true, busy: false };

    // Khi đang trả lời: Alt+→ bỏ qua, nhưng bị chặn nếu đang gửi
    expect(matchDictationReviewKey({ key: "ArrowRight", code: "ArrowRight", altKey: true }, working)).toBe("skip");
    expect(matchDictationReviewKey({ key: "ArrowRight", code: "ArrowRight", altKey: true }, { ...working, busy: true })).toBeNull();
    // Khi đang trả lời: Enter và R không tranh quyền gõ chữ
    expect(matchDictationReviewKey({ key: "Enter", code: "Enter" }, working)).toBeNull();
    expect(matchDictationReviewKey({ key: "r", code: "KeyR" }, working)).toBeNull();

    // Khi đang xem kết quả: Enter / Alt+→ sang câu tiếp, R / Alt+R thử lại
    expect(matchDictationReviewKey({ key: "Enter", code: "Enter" }, viewing)).toBe("next");
    expect(matchDictationReviewKey({ key: "Enter", code: "Enter", target: { tagName: "BUTTON" } }, viewing)).toBeNull();
    expect(matchDictationReviewKey({ key: "ArrowRight", code: "ArrowRight", altKey: true }, viewing)).toBe("next");
    expect(matchDictationReviewKey({ key: "r", code: "KeyR" }, viewing)).toBe("retry");
    expect(matchDictationReviewKey({ key: "r", code: "KeyR", altKey: true, target: { tagName: "INPUT" } }, viewing)).toBe("retry");
    expect(matchDictationReviewKey({ key: "r", code: "KeyR", target: { tagName: "INPUT" } }, viewing)).toBeNull();

    // Tạm ngưng khi mở hộp thoại hoặc đang gõ tổ hợp IME
    expect(matchDictationReviewKey({ key: "Enter", code: "Enter" }, { ...viewing, suspended: true })).toBeNull();
    expect(matchDictationReviewKey({ key: "Enter", code: "Enter", isComposing: true }, viewing)).toBeNull();
  });

  it("matchShadowingReviewKey xử lý Space, Enter và Alt+→ đúng theo trạng thái ghi/chấm", () => {
    const idle = { hasRecord: false, recording: false, scoring: false, suspended: false, canPlay: true };
    const recording = { ...idle, recording: true };
    const scoring = { ...idle, scoring: true };
    const done = { ...idle, hasRecord: true };

    // Space bắt đầu ghi khi rảnh và dừng ghi khi đang ghi
    expect(matchShadowingReviewKey({ key: " ", code: "Space" }, idle)).toBe("record");
    expect(matchShadowingReviewKey({ key: " ", code: "Space" }, recording)).toBe("record");
    // Bỏ qua Space lặp (giữ phím), đang chấm, hoặc đang focus nút
    expect(matchShadowingReviewKey({ key: " ", code: "Space", repeat: true }, idle)).toBeNull();
    expect(matchShadowingReviewKey({ key: " ", code: "Space" }, scoring)).toBeNull();
    expect(matchShadowingReviewKey({ key: " ", code: "Space", target: { tagName: "BUTTON" } }, idle)).toBeNull();

    // Alt+→: bỏ qua khi chưa có kết quả, câu tiếp khi đã có kết quả, khoá khi đang ghi/chấm
    expect(matchShadowingReviewKey({ key: "ArrowRight", code: "ArrowRight", altKey: true }, idle)).toBe("skip");
    expect(matchShadowingReviewKey({ key: "ArrowRight", code: "ArrowRight", altKey: true }, done)).toBe("next");
    expect(matchShadowingReviewKey({ key: "ArrowRight", code: "ArrowRight", altKey: true }, recording)).toBeNull();
    expect(matchShadowingReviewKey({ key: "ArrowRight", code: "ArrowRight", altKey: true }, scoring)).toBeNull();

    // Enter: chỉ sang câu tiếp khi đã có kết quả và không focus nút/ô nhập
    expect(matchShadowingReviewKey({ key: "Enter", code: "Enter" }, idle)).toBeNull();
    expect(matchShadowingReviewKey({ key: "Enter", code: "Enter" }, done)).toBe("next");
    expect(matchShadowingReviewKey({ key: "Enter", code: "Enter", target: { tagName: "BUTTON" } }, done)).toBeNull();
    expect(matchShadowingReviewKey({ key: "Enter", code: "Enter" }, { ...done, suspended: true })).toBeNull();
  });

  it("attachReviewKeyboard gắn/gỡ sự kiện keydown, keyup và blur đầy đủ", () => {
    const listeners = new Map<string, EventListenerOrEventListenerObject>();
    const target = {
      addEventListener: (type: string, fn: EventListenerOrEventListenerObject) => listeners.set(type, fn),
      removeEventListener: (type: string) => listeners.delete(type),
    };
    const onAction = vi.fn();
    const onCtrlTap = vi.fn();
    const preventDefault = vi.fn();

    const detach = attachReviewKeyboard(target, () => ({
      match: (e) => (e.key === "Enter" ? "next" : null),
      onAction,
      onCtrlTap,
    }));

    const emit = (type: string, payload: Record<string, unknown>) => {
      const fn = listeners.get(type);
      if (typeof fn === "function") fn(payload as unknown as Event);
    };

    emit("keydown", { key: "Enter", code: "Enter", preventDefault });
    expect(preventDefault).toHaveBeenCalledTimes(1);
    expect(onAction).toHaveBeenCalledWith("next");

    emit("keydown", { key: "Control", code: "ControlLeft", repeat: false });
    emit("keyup", { key: "Control", code: "ControlLeft" });
    expect(onCtrlTap).toHaveBeenCalledTimes(1);

    emit("keydown", { key: "Control", code: "ControlLeft", repeat: false });
    emit("blur", {});
    emit("keyup", { key: "Control", code: "ControlLeft" });
    expect(onCtrlTap).toHaveBeenCalledTimes(1);

    detach();
    expect(listeners.size).toBe(0);
  });
});
