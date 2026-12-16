import * as yup from "yup";
import i18n from "@/i18n";
import { hasLetterAndDigit } from "../passwordStrength";

// Message là hàm để dịch lúc validate, theo ngôn ngữ đang chọn, không cố định lúc nạp module
const msg = (key: string) => () => i18n.t(`auth:validation.${key}`);

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// ─── Login Schema ─────────────────────────────────────────────────────────────
export const loginSchema = yup.object().shape({
  email: yup
    .string()
    .trim()
    .required(msg("loginEmailRequired"))
    .matches(EMAIL_RE, msg("emailFormat")),
  password: yup
    .string()
    .required(msg("loginPasswordRequired")),
});

export type LoginFormData = yup.InferType<typeof loginSchema>;

// ─── Register Schema ──────────────────────────────────────────────────────────
export const registerSchema = yup.object().shape({
  displayName: yup
    .string()
    .trim()
    .required(msg("displayNameRequired"))
    .max(50, msg("displayNameMax")),
  email: yup
    .string()
    .trim()
    .required(msg("registerEmailRequired"))
    .matches(EMAIL_RE, msg("emailFormat")),
  password: yup
    .string()
    .required(msg("passwordCreate"))
    // BUG-015 #152: từ chối mật khẩu chỉ gồm khoảng trắng (vẫn cho phép passphrase có dấu cách ở giữa)
    .test("not-blank", msg("passwordBlank"), (value) => !value || value.trim().length > 0)
    .min(8, msg("passwordMin"))
    // BR-TK-02: đồng nhất yêu cầu gồm cả chữ và số ở Đăng ký, Đặt lại và Đổi mật khẩu
    .test("letter-and-digit", msg("passwordMix"), (value) => !value || hasLetterAndDigit(value))
    // BCrypt chỉ nhận 72 byte (backend kiểm @MaxBytes), ký tự có dấu chiếm 2-3 byte nên không đếm theo ký tự
    .test("max-bytes", msg("passwordMaxBytes"), (value) => !value || new TextEncoder().encode(value).length <= 72),
  confirmPassword: yup
    .string()
    .required(msg("confirmPasswordRequired"))
    .oneOf([yup.ref("password")], msg("passwordMismatch")),
  acceptTerms: yup
    .boolean()
    .oneOf([true], msg("termsRequired"))
    .required(msg("termsRequired")),
});

export type RegisterFormData = yup.InferType<typeof registerSchema>;

// ─── Forgot Password Schema ───────────────────────────────────────────────────
export const forgotPasswordSchema = yup.object().shape({
  email: yup
    .string()
    .trim()
    .required(msg("forgotEmailRequired"))
    .matches(EMAIL_RE, msg("emailFormat")),
});

export type ForgotPasswordFormData = yup.InferType<typeof forgotPasswordSchema>;

// ─── Reset Password Schema ────────────────────────────────────────────────────
// Ô nhập lại chỉ kiểm tra ở frontend; backend chỉ nhận mật khẩu mới (AC-TK-40)
export const resetPasswordSchema = yup.object().shape({
  newPassword: yup
    .string()
    .required(msg("newPasswordRequired"))
    .test("not-blank", msg("passwordBlank"), (value) => !value || value.trim().length > 0)
    .min(8, msg("passwordMin"))
    .test("letter-and-digit", msg("passwordMix"), (value) => !value || hasLetterAndDigit(value))
    // BCrypt chỉ nhận 72 byte (backend kiểm @MaxBytes), giống registerSchema
    .test("max-bytes", msg("passwordMaxBytes"), (value) => !value || new TextEncoder().encode(value).length <= 72),
  confirmPassword: yup
    .string()
    .required(msg("confirmPasswordRequired"))
    .oneOf([yup.ref("newPassword")], msg("passwordMismatch")),
});

export type ResetPasswordFormData = yup.InferType<typeof resetPasswordSchema>;
