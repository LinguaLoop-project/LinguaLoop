export interface KeyLikeEvent {
  key: string;
  code: string;
  altKey?: boolean;
  ctrlKey?: boolean;
  metaKey?: boolean;
  shiftKey?: boolean;
  repeat?: boolean;
  isComposing?: boolean;
  target?: unknown;
}

export interface DictationReviewHotkeyState {
  hasResult: boolean;
  suspended: boolean;
  canPlay: boolean;
  busy: boolean;
}

export type DictationReviewAction = "listen" | "retry" | "next" | "skip";

export interface ShadowingReviewHotkeyState {
  hasRecord: boolean;
  recording: boolean;
  scoring: boolean;
  suspended: boolean;
  canPlay: boolean;
}

export type ShadowingReviewAction = "listen" | "record" | "next" | "skip";

const TYPING_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT"]);
const INTERACTIVE_TAGS = new Set(["INPUT", "TEXTAREA", "SELECT", "BUTTON", "A"]);

function readTargetTag(target: unknown): { tag: string; editable: boolean } {
  if (!target || typeof target !== "object") return { tag: "", editable: false };
  const candidate = target as { tagName?: unknown; isContentEditable?: unknown };
  const tag = typeof candidate.tagName === "string" ? candidate.tagName.toUpperCase() : "";
  return { tag, editable: candidate.isContentEditable === true };
}

export function isTypingTarget(target: unknown): boolean {
  const { tag, editable } = readTargetTag(target);
  return editable || TYPING_TAGS.has(tag);
}

export function isInteractiveTarget(target: unknown): boolean {
  const { tag, editable } = readTargetTag(target);
  return editable || INTERACTIVE_TAGS.has(tag);
}

/**
 * Theo dõi thao tác nhấn-nhả phím `Ctrl` đơn lẻ (không kèm phím khác như `Ctrl+C`/`Ctrl+A`)
 * để phát lại âm thanh mẫu mà không xung đột với phím tắt sao chép/dán của trình duyệt.
 */
export function createCtrlTapTracker() {
  let ctrlDown = false;
  let ctrlUsed = false;

  return {
    onKeyDown(event: Pick<KeyLikeEvent, "key" | "repeat">) {
      if (event.key === "Control") {
        if (!event.repeat) {
          ctrlDown = true;
          ctrlUsed = false;
        }
        return;
      }
      if (ctrlDown) ctrlUsed = true;
    },
    onKeyUp(event: Pick<KeyLikeEvent, "key">): boolean {
      if (event.key !== "Control") return false;
      const tapped = ctrlDown && !ctrlUsed;
      ctrlDown = false;
      ctrlUsed = false;
      return tapped;
    },
    reset() {
      ctrlDown = false;
      ctrlUsed = false;
    },
  };
}

/**
 * Ánh xạ phím tắt `keydown` cho bước Nghe chép trong phiên Luyện tập hôm nay / Ôn câu:
 * - `Ctrl` (nhấn-nhả đơn lẻ, xử lý qua `createCtrlTapTracker`): nghe / nghe lại câu
 * - `Enter` (trong ô gõ do `FullInput` xử lý): kiểm tra; ở màn kết quả: câu tiếp theo
 * - `R` hoặc `Alt+R` ở màn kết quả: thử lại
 * - `Alt+→`: bỏ qua câu (đang làm) hoặc sang câu tiếp theo (đã có kết quả)
 */
export function matchDictationReviewKey(
  event: KeyLikeEvent,
  state: DictationReviewHotkeyState,
): DictationReviewAction | null {
  if (state.suspended || event.isComposing) return null;

  if (event.altKey && !event.ctrlKey && !event.metaKey && event.key === "ArrowRight") {
    if (state.hasResult) return "next";
    return state.busy ? null : "skip";
  }

  if (
    state.hasResult &&
    event.key === "Enter" &&
    !event.shiftKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.metaKey &&
    !isInteractiveTarget(event.target)
  ) {
    return "next";
  }

  if (
    state.hasResult &&
    event.code === "KeyR" &&
    !event.ctrlKey &&
    !event.metaKey &&
    !event.shiftKey &&
    (event.altKey || !isTypingTarget(event.target))
  ) {
    return "retry";
  }

  return null;
}

/**
 * Ánh xạ phím tắt `keydown` cho bước Shadowing trong phiên Luyện tập hôm nay / Ôn câu:
 * - `Ctrl` (nhấn-nhả đơn lẻ, xử lý qua `createCtrlTapTracker`): nghe mẫu (khi không ghi/chấm)
 * - `Space`: bắt đầu ghi âm hoặc dừng và chấm (không kích hoạt khi đang chấm hay focus ở nút/ô nhập)
 * - `Enter` (sau khi đã có kết quả): câu tiếp theo
 * - `Alt+→`: bỏ qua câu (khi chưa có kết quả) hoặc sang câu tiếp theo (đã có kết quả)
 */
export interface KeyboardEventTarget {
  addEventListener: (type: string, listener: EventListenerOrEventListenerObject) => void;
  removeEventListener: (type: string, listener: EventListenerOrEventListenerObject) => void;
}

export interface ReviewKeyboardHandlers<TAction extends string> {
  match: (event: KeyLikeEvent) => TAction | null;
  onAction: (action: TAction) => void;
  onCtrlTap?: () => void;
}

/**
 * Đăng ký listener `keydown` / `keyup` / `blur` vào `target` (thường là `window`) và trả về hàm gỡ.
 * Đọc handler qua `getHandlers()` để luôn dùng trạng thái mới nhất mà không cần gắn lại listener.
 */
export function attachReviewKeyboard<TAction extends string>(
  target: KeyboardEventTarget,
  getHandlers: () => ReviewKeyboardHandlers<TAction>,
): () => void {
  const ctrl = createCtrlTapTracker();

  const onKeyDown = (raw: Event) => {
    const event = raw as unknown as KeyLikeEvent & { preventDefault?: () => void };
    ctrl.onKeyDown(event);
    const handlers = getHandlers();
    const action = handlers.match(event);
    if (!action) return;
    event.preventDefault?.();
    handlers.onAction(action);
  };

  const onKeyUp = (raw: Event) => {
    const event = raw as unknown as KeyLikeEvent;
    if (ctrl.onKeyUp(event)) getHandlers().onCtrlTap?.();
  };

  const onBlur = () => ctrl.reset();

  target.addEventListener("keydown", onKeyDown);
  target.addEventListener("keyup", onKeyUp);
  target.addEventListener("blur", onBlur);
  return () => {
    target.removeEventListener("keydown", onKeyDown);
    target.removeEventListener("keyup", onKeyUp);
    target.removeEventListener("blur", onBlur);
  };
}

export function matchShadowingReviewKey(
  event: KeyLikeEvent,
  state: ShadowingReviewHotkeyState,
): ShadowingReviewAction | null {
  if (state.suspended || event.isComposing) return null;

  if (
    event.code === "Space" &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.metaKey &&
    !event.repeat &&
    !state.scoring &&
    !isInteractiveTarget(event.target)
  ) {
    return "record";
  }

  if (state.recording || state.scoring) return null;

  if (event.altKey && !event.ctrlKey && !event.metaKey && event.key === "ArrowRight") {
    return state.hasRecord ? "next" : "skip";
  }

  if (
    state.hasRecord &&
    event.key === "Enter" &&
    !event.shiftKey &&
    !event.ctrlKey &&
    !event.altKey &&
    !event.metaKey &&
    !isInteractiveTarget(event.target)
  ) {
    return "next";
  }

  return null;
}
