import { createContext, useContext } from "react";

/**
 * Loopi chỉ xuất hiện ở khu học viên. Khung giáo viên/quản trị đặt false để trạng thái trống
 * và lỗi dùng icon gọn thay cho mascot (DESIGN.md §6.3).
 */
export const MascotContext = createContext(true);

export const useMascotEnabled = () => useContext(MascotContext);
