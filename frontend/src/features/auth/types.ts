// Kiểu dữ liệu khớp DTO của backend (PR1a). Xem docs/convention/API-CONVENTION.md §4–5.

export type Role = "student" | "teacher" | "admin";

/** `GET /users/me` và trường `user` trong `AuthResponse`. */
export type MeResponse = {
  id: string;
  email: string;
  displayName: string | null;
  avatarUrl: string | null;
  /** true khi học viên tự tải ảnh đại diện lên (khác ảnh Google). */
  customAvatar: boolean;
  role: Role;
  emailVerified: boolean;
  onboarded: boolean;
  hasPassword: boolean;
  googleLinked: boolean;
  /** Mục tiêu học mỗi ngày (10, 15, 20 hoặc 30 phút). */
  dailyMinutes: DailyMinutes;
  uiLanguage: "vi" | "en";
  /** Múi giờ IANA; "hôm nay" của học viên tính theo múi giờ này. */
  timezone: string;
  /** Đã đồng ý điều khoản; chưa thì biểu mẫu hồ sơ học tập phải có ô đồng ý (BR-TK-14). */
  termsAccepted: boolean;
  /** Trình độ CEFR học viên tự chọn (BR-TK-26); null khi chưa chọn hoặc chưa chắc. */
  cefrLevel: CefrLevel | null;
  /** Học viên đã trả lời câu hỏi trình độ; chưa thì trang Hôm nay nhắc. */
  levelAsked: boolean;
};

export const CEFR_LEVELS = ["A1", "A2", "B1", "B2", "C1", "C2"] as const;
export type CefrLevel = (typeof CEFR_LEVELS)[number];
/** Lựa chọn trình độ gửi lên máy chủ; `unsure` là "Tôi chưa chắc". */
export type LevelChoice = CefrLevel | "unsure";

export const DAILY_MINUTES = [10, 15, 20, 30] as const;
export type DailyMinutes = (typeof DAILY_MINUTES)[number];

/** Access token chỉ giữ trong bộ nhớ; refresh token nằm trong cookie httpOnly. */
export type AuthResponse = {
  accessToken: string;
  expiresAt: string;
  user: MeResponse;
};

export type RegisterPayload = {
  email: string;
  password: string;
  displayName: string;
  acceptTerms: boolean;
};

export type RegisterResponse = {
  email: string;
  mailSent: boolean;
};

export type LoginPayload = {
  email: string;
  password: string;
};

export type VerifyEmailResult = "VERIFIED" | "ALREADY_VERIFIED";

/** Lỗi của từng field khi validate (`VALIDATION_FAILED`). */
export type FieldError = {
  field: string;
  code: string;
  params: Record<string, unknown>;
  message: string;
};

/** Body lỗi chung của backend. `details` luôn là object, rỗng nếu không có. */
export type ApiErrorBody = {
  status: number;
  code: string;
  message: string;
  path: string;
  traceId?: string;
  timestamp: string;
  errors: FieldError[];
  details: Record<string, unknown>;
};

/** Lỗi đã chuẩn hoá từ phản hồi của backend, để UI dịch theo `code` + `details`. */
export type ApiError = {
  status: number;
  code: string;
  message: string;
  errors: FieldError[];
  details: Record<string, unknown>;
};

/** Phong bì thành công của backend (`ApiResponse<T>`). */
export type ApiResponse<T> = {
  success: boolean;
  data: T;
};
