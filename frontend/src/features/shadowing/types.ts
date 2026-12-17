import type { CreditBalance } from "@/features/subscription/types";

/** Khớp với DTO backend (feature shadowing). Đổi DTO thì đổi cả file này. */

export type WordOutcome = "correct" | "mispronounced" | "omitted" | "inserted";

/** Ký hiệu âm vị đã đổi sang bảng phonemes (ADR 0004, cùng hệ với IPA mẫu); âm chưa đổi được giữ ký hiệu Azure. */
export interface PhonemeResult {
  /** Cách đọc Azure báo: thường là âm mẫu, nhưng Azure có thể báo một biến thể và vẫn chấm cao (`if` -> `ɪv`). */
  symbol: string;
  /** Âm mẫu ở vị trí đó; null khi không ghép được (câu thiếu phiên âm, hoặc lệch số âm). */
  expected?: string | null;
  accuracy: number;
  /** Cần sửa: điểm dưới 60, hoặc phụ âm khác âm mẫu dù điểm cao (quy tắc ở backend). */
  needsFix: boolean;
  /** Mẹo sửa của âm cần đọc (`expected`, hoặc `symbol` khi không có) khi bảng mẹo có dữ liệu. */
  tip?: string | null;
  mouthVideo?: MouthVideo | null;
}

/** Video khẩu hình (nội dung Pro): Free nhận `url` null kèm `locked: true`. */
export interface MouthVideo {
  url: string | null;
  locked: boolean;
}

export interface WordResult {
  position: number;
  word: string;
  accuracy: number;
  outcome: WordOutcome;
  /** Rỗng khi từ bị bỏ sót hoặc từ thừa (không có âm để chấm). */
  phonemes: PhonemeResult[];
}

export interface AttemptResponse {
  attemptId: number;
  sentenceId: string;
  score: number;
  accuracy: number;
  fluency: number;
  completeness: number;
  prosody: number | null;
  recognizedText: string;
  words: WordResult[];
  /** Thống kê của câu tính cả lượt này, từ server; null khi server không đọc được. */
  bestScore: number | null;
  attemptCount: number | null;
}

export interface LatestAttempt {
  sentenceId: string;
  attemptId: number;
  score: number;
  accuracy: number | null;
  fluency: number | null;
  completeness: number | null;
  prosody: number | null;
  attemptedAt: string;
  bestScore: number;
  attemptCount: number;
  /** Đủ từng từ và từng âm (kèm mẹo sửa, video khẩu hình) như lúc vừa chấm. */
  words: WordResult[];
  /** Nhận xét AI đã lưu của lượt, null nếu chưa có. */
  aiFeedback: { content: string; createdAt: string } | null;
}

/** Một lượt đọc trong lịch sử của câu: điểm tổng và bốn điểm thành phần, chưa kèm từng từ. */
export interface HistoryItem {
  attemptId: number;
  score: number;
  accuracy: number | null;
  fluency: number | null;
  completeness: number | null;
  prosody: number | null;
  attemptedAt: string;
}

/** Kết quả của một câu trong trang luyện: lượt gần nhất + điểm cao nhất + số lần đọc. */
export interface SentenceRecord {
  /** Nhận xét AI đã lưu của lượt gần nhất (khôi phục lúc mở lại bài); null nếu chưa có. */
  aiFeedback: string | null;
  /** Lượt gần nhất của câu (để xin Nhận xét AI cho đúng lượt này). */
  attemptId: number;
  score: number;
  best: number;
  count: number;
  accuracy: number | null;
  fluency: number | null;
  completeness: number | null;
  prosody: number | null;
  words: WordResult[];
}

/** Nhận xét AI của một lượt; `cached` là true khi lượt đã có nhận xét từ trước (không trừ thêm lượt). */
export interface AiFeedback {
  attemptId: number;
  content: string;
  createdAt: string;
  cached: boolean;
  /** Số dư sau lượt này; trống khi server không đọc được ví. */
  credit: CreditBalance | null;
}
