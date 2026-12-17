import { describe, expect, it } from "vitest";
import { homePathFor, isLearner, onboardingRedirectFor } from "./navigation";

describe("onboardingRedirectFor (BR-TK-12, AC-TK-46)", () => {
  it("đưa học viên chưa lập hồ sơ về /onboarding từ mọi trang khác", () => {
    const student = { role: "student", onboarded: false } as const;
    expect(onboardingRedirectFor(student, "/student")).toBe("/onboarding");
    expect(onboardingRedirectFor(student, "/student/vocab")).toBe("/onboarding");
  });

  it("không chuyển hướng lặp ngay trên trang onboarding", () => {
    expect(onboardingRedirectFor({ role: "student", onboarded: false }, "/onboarding")).toBeNull();
  });

  it("để yên học viên đã lập hồ sơ, giáo viên và quản trị viên", () => {
    expect(onboardingRedirectFor({ role: "student", onboarded: true }, "/student")).toBeNull();
    expect(onboardingRedirectFor({ role: "teacher", onboarded: false }, "/instructor")).toBeNull();
    expect(onboardingRedirectFor({ role: "admin", onboarded: false }, "/admin")).toBeNull();
  });
});

describe("homePathFor", () => {
  it("học viên mới vào onboarding trước, sau đó mới vào trang chủ học viên", () => {
    expect(homePathFor({ role: "student", onboarded: false })).toBe("/onboarding");
    expect(homePathFor({ role: "student", onboarded: true })).toBe("/student");
  });
});

describe("isLearner (nút chính trang chủ, UC-TK-02)", () => {
  it("học viên và khách là người học; giáo viên, quản trị viên thì không", () => {
    expect(isLearner({ role: "student" })).toBe(true);
    expect(isLearner(null)).toBe(true);
    expect(isLearner({ role: "teacher" })).toBe(false);
    expect(isLearner({ role: "admin" })).toBe(false);
  });
});
