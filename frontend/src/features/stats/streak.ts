import type { DayMark, Streak } from "./types";

/** Số ngày bảo vệ tối đa được giữ cùng lúc (BR-TH-20). */
export const MAX_SHIELDS = 2;

/** Số giờ còn lại đến hạn học bù, làm tròn lên, không âm (BR-TH-22). */
export function hoursLeft(deadlineIso: string, now: number): number {
  const ms = new Date(deadlineIso).getTime() - now;
  return Number.isFinite(ms) ? Math.max(0, Math.ceil(ms / 3_600_000)) : 0;
}

/** Phần trăm tiến độ học bù, trong khoảng 0 đến 100. */
export function recoveryPercent(done: number, required: number): number {
  return required <= 0 ? 0 : Math.min(100, Math.round((Math.max(0, done) * 100) / required));
}

/** Trạng thái ngày thứ `index` của tuần; thiếu dữ liệu thì dựa vào `week`. */
export function dayMark(streak: Pick<Streak, "week" | "weekMarks">, index: number): DayMark {
  return streak.weekMarks?.[index] ?? (streak.week[index] === true ? "studied" : "none");
}

/** Ngày được giữ chuỗi (bảo vệ, học bù hoặc sự cố) nhưng không tính vào chuỗi. */
export function isHeldDay(mark: DayMark): boolean {
  return mark === "protected" || mark === "recovered" || mark === "incident";
}

/** Lời nhắc ở thẻ chuỗi: khóa i18n và tham số, theo trạng thái hiện tại (BR-TH-23, BR-TH-25). */
export function streakMessage(streak: Streak): { key: string; values?: Record<string, number> } {
  if (streak.studiedToday) return { key: "streak.doneToday" };
  if (streak.current > 0) {
    return streak.shields > 0
      ? { key: "streak.keepItShielded", values: { count: streak.current, shields: streak.shields } }
      : { key: "streak.keepIt", values: { count: streak.current } };
  }
  if (streak.lostStreak !== null && streak.lostStreak > 0) {
    return { key: "streak.lost", values: { count: streak.lostStreak } };
  }
  return { key: "streak.start" };
}
