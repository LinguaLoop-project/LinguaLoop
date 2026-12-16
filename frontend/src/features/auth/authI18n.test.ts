import { describe, expect, it, vi } from "vitest";
import enAuth from "@/i18n/locales/en/auth.json";
import viAuth from "@/i18n/locales/vi/auth.json";
import { fieldErrorMessage } from "./errors";
import { getPwScore, hasLetterAndDigit, isPwValid } from "./passwordStrength";
import { registerSchema, resetPasswordSchema } from "./validations/authSchemas";

vi.mock("@/i18n", () => ({
  default: { t: (key: string) => key },
}));

describe("auth i18n & passwordStrength (BUG-004 #93, BUG-005 #94, BUG-015 #152 · AC-TK-02, AC-TK-03, AC-TK-50)", () => {
  it("mật khẩu phải có ít nhất 8 ký tự, không chỉ gồm dấu cách, gồm cả chữ và số (BR-TK-02, BUG-015 #152 · AC-TK-02)", async () => {
    expect(isPwValid("        ")).toBe(false);
    expect(getPwScore("        ")).toBe(1);
    expect(getPwScore("")).toBe(0);
    expect(hasLetterAndDigit("abcdefgh")).toBe(false);
    expect(hasLetterAndDigit("12345678")).toBe(false);
    expect(hasLetterAndDigit("pass phrase 1")).toBe(true);
    expect(isPwValid("abcdefgh")).toBe(false);
    expect(isPwValid("12345678")).toBe(false);
    expect(isPwValid("pass phrase 1")).toBe(true);
    expect(getPwScore("MyPass 12345!")).toBe(4);
    expect(viAuth.validation.passwordBlank.trim().length).toBeGreaterThan(0);
    expect(enAuth.validation.passwordBlank.trim().length).toBeGreaterThan(0);
    expect(viAuth.validation.passwordMix.trim().length).toBeGreaterThan(0);
    expect(enAuth.validation.passwordMix.trim().length).toBeGreaterThan(0);

    expect(
      fieldErrorMessage({ field: "password", code: "LetterAndDigit", params: {}, message: "" }),
    ).toBe("auth:fieldErrors.letterAndDigit");

    await expect(
      registerSchema.isValid({
        displayName: "Minh Anh",
        email: "minh@example.com",
        password: "        ",
        confirmPassword: "        ",
        acceptTerms: true,
      }),
    ).resolves.toBe(false);
    await expect(
      registerSchema.isValid({
        displayName: "Minh Anh",
        email: "minh@example.com",
        password: "abcdefgh",
        confirmPassword: "abcdefgh",
        acceptTerms: true,
      }),
    ).resolves.toBe(false);
    await expect(
      registerSchema.isValid({
        displayName: "Minh Anh",
        email: "minh@example.com",
        password: "pass phrase 1",
        confirmPassword: "pass phrase 2",
        acceptTerms: true,
      }),
    ).resolves.toBe(false);
    await expect(
      registerSchema.isValid({
        displayName: "Minh Anh",
        email: "minh@example.com",
        password: "pass phrase 1",
        confirmPassword: "pass phrase 1",
        acceptTerms: true,
      }),
    ).resolves.toBe(true);

    await expect(
      resetPasswordSchema.isValid({
        newPassword: "        ",
        confirmPassword: "        ",
      }),
    ).resolves.toBe(false);
    await expect(
      resetPasswordSchema.isValid({
        newPassword: "abcdefgh",
        confirmPassword: "abcdefgh",
      }),
    ).resolves.toBe(false);
    await expect(
      resetPasswordSchema.isValid({
        newPassword: "abcdef12",
        confirmPassword: "abcdef12",
      }),
    ).resolves.toBe(true);
  });

  it("phụ đề trang tạo tài khoản không hứa bài kiểm tra 10 phút đã bỏ (BUG-004 #93)", () => {
    expect(viAuth.register.subtitle).not.toMatch(/10 phút|bài kiểm tra/i);
    expect(enAuth.register.subtitle).not.toMatch(/10-minute|test/i);
  });

  it("có đủ nội dung Điều khoản sử dụng và Chính sách quyền riêng tư cho cả vi và en (BUG-005 #94 · AC-TK-03, AC-TK-50)", () => {
    for (const locale of [viAuth, enAuth]) {
      expect(locale.legal.close.trim().length).toBeGreaterThan(0);
      expect(locale.legal.terms.title.trim().length).toBeGreaterThan(0);
      expect(locale.legal.terms.intro.trim().length).toBeGreaterThan(0);
      expect(locale.legal.terms.sections.length).toBeGreaterThanOrEqual(3);
      expect(locale.legal.privacy.title.trim().length).toBeGreaterThan(0);
      expect(locale.legal.privacy.intro.trim().length).toBeGreaterThan(0);
      expect(locale.legal.privacy.sections.length).toBeGreaterThanOrEqual(3);
    }
  });
});
