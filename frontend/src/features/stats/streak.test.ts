import { describe, expect, it } from "vitest";
import { dayMark, hoursLeft, isHeldDay, recoveryPercent, streakMessage } from "./streak";
import type { Streak } from "./types";

const base: Streak = {
  current: 0,
  longest: 0,
  studiedToday: false,
  week: [false, false, false, false, false, false, false],
  todayIndex: 2,
  shields: 0,
  weekMarks: ["none", "none", "none", "none", "none", "none", "none"],
  totalDays: 0,
  lostStreak: null,
  nextMilestone: null,
  recovery: null,
};

describe("hoursLeft (BR-TH-22)", () => {
  const deadline = "2026-12-19T00:00:00Z";

  it("làm tròn lên số giờ còn lại đến hạn học bù (AC-TH-40)", () => {
    expect(hoursLeft(deadline, Date.parse("2026-12-18T00:00:00Z"))).toBe(24);
    expect(hoursLeft(deadline, Date.parse("2026-12-18T23:30:00Z"))).toBe(1);
  });

  it("hết hạn hoặc ngày không hợp lệ thì trả về 0 (AC-TH-42, biên)", () => {
    expect(hoursLeft(deadline, Date.parse("2026-12-19T00:00:00Z"))).toBe(0);
    expect(hoursLeft(deadline, Date.parse("2026-12-20T00:00:00Z"))).toBe(0);
    expect(hoursLeft("không phải ngày", 0)).toBe(0);
  });
});

describe("recoveryPercent (BR-TH-22)", () => {
  it("tính phần trăm số câu đã luyện trên số câu cần luyện (AC-TH-41)", () => {
    expect(recoveryPercent(4, 10)).toBe(40);
    expect(recoveryPercent(0, 10)).toBe(0);
  });

  it("không vượt 100 và chịu được số liệu lạ (AC-TH-41, biên)", () => {
    expect(recoveryPercent(12, 10)).toBe(100);
    expect(recoveryPercent(3, 0)).toBe(0);
    expect(recoveryPercent(-2, 10)).toBe(0);
  });
});

describe("dayMark, isHeldDay (BR-TH-21)", () => {
  it("lấy trạng thái từ weekMarks, thiếu thì suy ra từ week (AC-TH-37)", () => {
    expect(dayMark({ week: base.week, weekMarks: ["studied", "protected"] }, 1)).toBe("protected");
    expect(dayMark({ week: [true, false], weekMarks: undefined as never }, 0)).toBe("studied");
    expect(dayMark({ week: [true, false], weekMarks: undefined as never }, 1)).toBe("none");
  });

  it("ngày bảo vệ, học bù và sự cố là ngày được giữ chuỗi; ngày học và ngày trống thì không (AC-TH-37, AC-TH-39)", () => {
    expect(["protected", "recovered", "incident"].every((m) => isHeldDay(m as never))).toBe(true);
    expect(isHeldDay("studied")).toBe(false);
    expect(isHeldDay("none")).toBe(false);
  });
});

describe("streakMessage (BR-TH-23, BR-TH-25)", () => {
  it("hôm nay đã học thì khen (AC-TH-44)", () => {
    expect(streakMessage({ ...base, studiedToday: true, current: 5 }).key).toBe("streak.doneToday");
  });

  it("còn ngày bảo vệ thì nói rõ số ngày bảo vệ còn lại (AC-TH-44)", () => {
    expect(streakMessage({ ...base, current: 9, shields: 2 })).toEqual({
      key: "streak.keepItShielded",
      values: { count: 9, shields: 2 },
    });
    expect(streakMessage({ ...base, current: 9 })).toEqual({ key: "streak.keepIt", values: { count: 9 } });
  });

  it("chuỗi đã mất thì nhắc chuỗi vừa mất, chưa từng có chuỗi thì mời bắt đầu (AC-TH-44)", () => {
    expect(streakMessage({ ...base, lostStreak: 12 })).toEqual({ key: "streak.lost", values: { count: 12 } });
    expect(streakMessage(base).key).toBe("streak.start");
  });
});
