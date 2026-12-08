import { describe, expect, it } from "vitest";
import { incidentFormError, INCIDENT_NOTE_MAX } from "./incidents";

describe("incidentFormError (UC-NK-05, BR-TH-24)", () => {
  const today = "2026-12-10";

  it("ngày hôm nay hoặc ngày đã qua, ghi chú ngắn hoặc để trống thì hợp lệ (AC-NK-28, dương)", () => {
    expect(incidentFormError("2026-12-10", "", today)).toBeNull();
    expect(incidentFormError("2026-12-01", "Máy chủ ngừng hoạt động", today)).toBeNull();
  });

  it("chưa chọn ngày thì báo thiếu ngày (AC-NK-28, âm)", () => {
    expect(incidentFormError("", "", today)).toBe("dayRequired");
  });

  it("không đánh dấu ngày tương lai (AC-NK-28, âm)", () => {
    expect(incidentFormError("2026-12-11", "", today)).toBe("dayInFuture");
  });

  it("ghi chú đúng 200 ký tự thì hợp lệ, 201 ký tự thì không; khoảng trắng hai đầu không tính (AC-NK-28, biên)", () => {
    expect(incidentFormError("2026-12-10", "x".repeat(INCIDENT_NOTE_MAX), today)).toBeNull();
    expect(incidentFormError("2026-12-10", "x".repeat(INCIDENT_NOTE_MAX + 1), today)).toBe("noteTooLong");
    expect(incidentFormError("2026-12-10", `  ${"x".repeat(INCIDENT_NOTE_MAX)}  `, today)).toBeNull();
  });
});
