import { describe, expect, it, vi } from "vitest";
import enAuth from "@/i18n/locales/en/auth.json";
import viAuth from "@/i18n/locales/vi/auth.json";
import { getPasswordChecks } from "./passwordChecks";
import { buildPasswordSchema } from "./validations";

vi.mock("@/i18n", () => ({
  default: { t: (key: string) => key },
}));

describe("passwordChecks (BUG-006 #95 · AC-TK-42, AC-TK-45, BR-TK-02)", () => {
  it("mật khẩu ≥ 8 ký tự gồm cả chữ và số đạt toàn bộ 3 tiêu chí hiển thị và schema (AC-TK-42, AC-TK-45)", async () => {
    const checks = getPasswordChecks("abcdef12", "abcdef12");
    expect(checks.map((c) => c.key)).toEqual(["length", "mix", "match"]);
    expect(checks.every((c) => c.met)).toBe(true);

    const schema = buildPasswordSchema(true);
    await expect(
      schema.isValid({
        currentPassword: "oldpassword1",
        newPassword: "abcdef12",
        confirmPassword: "abcdef12",
      }),
    ).resolves.toBe(true);
    await expect(
      schema.isValid({
        currentPassword: "oldpassword1",
        newPassword: "abcdefgh",
        confirmPassword: "abcdefgh",
      }),
    ).resolves.toBe(false);
    await expect(
      schema.isValid({
        currentPassword: "oldpassword1",
        newPassword: "12345678",
        confirmPassword: "12345678",
      }),
    ).resolves.toBe(false);
    await expect(
      schema.isValid({
        currentPassword: "oldpassword1",
        newPassword: "        ",
        confirmPassword: "        ",
      }),
    ).resolves.toBe(false);
    await expect(
      schema.isValid({
        currentPassword: "oldpassword1",
        newPassword: "ế1".repeat(30),
        confirmPassword: "ế1".repeat(30),
      }),
    ).resolves.toBe(false);
  });

  it("mật khẩu dưới 8 ký tự, thiếu chữ/số hoặc chưa khớp báo chưa đạt đúng mục (AC-TK-45)", () => {
    expect(getPasswordChecks("abc1234", "abc1234")).toEqual([
      { key: "length", met: false, labelKey: "settings.password.ruleLength" },
      { key: "mix", met: true, labelKey: "settings.password.ruleMix" },
      { key: "match", met: true, labelKey: "settings.password.ruleMatch" },
    ]);
    expect(getPasswordChecks("abcdefgh", "abcdefgh")).toEqual([
      { key: "length", met: true, labelKey: "settings.password.ruleLength" },
      { key: "mix", met: false, labelKey: "settings.password.ruleMix" },
      { key: "match", met: true, labelKey: "settings.password.ruleMatch" },
    ]);
    expect(getPasswordChecks("abcdef12", "abcdef13")).toEqual([
      { key: "length", met: true, labelKey: "settings.password.ruleLength" },
      { key: "mix", met: true, labelKey: "settings.password.ruleMix" },
      { key: "match", met: false, labelKey: "settings.password.ruleMatch" },
    ]);
  });

  it("mật khẩu chỉ gồm 8 dấu cách không đạt tiêu chí hiển thị (BUG-015 #152 · AC-TK-02, AC-TK-45)", () => {
    expect(getPasswordChecks("        ", "        ")).toEqual([
      { key: "length", met: false, labelKey: "settings.password.ruleLength" },
      { key: "mix", met: false, labelKey: "settings.password.ruleMix" },
      { key: "match", met: false, labelKey: "settings.password.ruleMatch" },
    ]);
  });

  it("gợi ý mật khẩu đồng nhất ở Đăng ký và Đổi mật khẩu tại cả vi và en (BR-TK-02)", () => {
    expect(viAuth.register.passwordHint).toMatch(/chữ và số/i);
    expect(viAuth.settings.password.newHint).toMatch(/chữ và số/i);
    expect(viAuth.settings.password.ruleMix.trim().length).toBeGreaterThan(0);
    expect(enAuth.register.passwordHint).toMatch(/letters and numbers/i);
    expect(enAuth.settings.password.newHint).toMatch(/letters and numbers/i);
    expect(enAuth.settings.password.ruleMix.trim().length).toBeGreaterThan(0);
  });
});
