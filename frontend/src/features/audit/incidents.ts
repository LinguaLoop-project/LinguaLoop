/** Độ dài tối đa của ghi chú ngày sự cố (BR-TH-24). */
export const INCIDENT_NOTE_MAX = 200;

export type IncidentFormError = "dayRequired" | "dayInFuture" | "noteTooLong" | null;

/**
 * Kiểm tra biểu mẫu đánh dấu ngày sự cố trước khi gửi (UC-NK-05): phải có ngày, không đánh dấu ngày tương lai, ghi chú
 * không quá {@link INCIDENT_NOTE_MAX} ký tự. `day` và `today` có dạng `yyyy-mm-dd`.
 */
export function incidentFormError(day: string, note: string, today: string): IncidentFormError {
  if (!day) return "dayRequired";
  if (day > today) return "dayInFuture";
  if (note.trim().length > INCIDENT_NOTE_MAX) return "noteTooLong";
  return null;
}
