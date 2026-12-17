const HAS_LETTER_RE = /[A-Za-z]/;
const HAS_DIGIT_RE = /\d/;

/** Mật khẩu đạt yêu cầu gồm cả chữ cái (A–Z, a–z) và chữ số (0–9) theo BR-TK-02. */
export function hasLetterAndDigit(v: string): boolean {
  return HAS_LETTER_RE.test(v) && HAS_DIGIT_RE.test(v);
}

/** Điểm độ mạnh 1–4 cho thanh đo mật khẩu (0 khi chưa nhập). Chỉ gợi ý hiển thị, không thay cho validate. */
export function getPwScore(v: string): number {
  if (!v) return 0;
  if (v.trim().length === 0) return 1;
  let s = 0;
  if (v.length >= 8) s++;
  if (hasLetterAndDigit(v)) s++;
  if (/[^a-z0-9\s]/i.test(v)) s++;
  if (v.length >= 12) s++;
  return Math.max(1, s);
}

export interface PasswordCheckItem {
  key: "length" | "mix" | "match";
  met: boolean;
  labelKey: "settings.password.ruleLength" | "settings.password.ruleMix" | "settings.password.ruleMatch";
}

export function isPwValid(v: string): boolean {
  return v.length >= 8 && v.trim().length > 0 && hasLetterAndDigit(v);
}

/**
 * Danh sách tiêu chí trực quan dùng chung ở biểu mẫu Đăng ký, Đặt lại và Tạo/Đổi mật khẩu (BR-TK-02).
 */
export function getPasswordChecks(password: string, confirmPassword: string): PasswordCheckItem[] {
  const hasContent = password.trim().length > 0;
  return [
    {
      key: "length",
      met: password.length >= 8 && hasContent,
      labelKey: "settings.password.ruleLength",
    },
    {
      key: "mix",
      met: hasLetterAndDigit(password),
      labelKey: "settings.password.ruleMix",
    },
    {
      key: "match",
      met: hasContent && confirmPassword.length > 0 && password === confirmPassword,
      labelKey: "settings.password.ruleMatch",
    },
  ];
}
