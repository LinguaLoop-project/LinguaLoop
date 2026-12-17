import type { MeResponse } from "./types";

/** Trang đích sau khi đăng nhập theo vai trò; học viên chưa thiết lập hồ sơ thì vào /onboarding (AC-TK-10). */
export function homePathFor(user: Pick<MeResponse, "role" | "onboarded">): string {
  switch (user.role) {
    case "teacher":
      return "/teacher";
    case "admin":
      return "/admin";
    default:
      return user.onboarded ? "/student" : "/onboarding";
  }
}

/** Người dùng học trên app (học viên); giáo viên và quản trị viên chỉ quản lý. Chưa có hồ sơ người dùng thì coi như học viên. */
export function isLearner(user: Pick<MeResponse, "role"> | null | undefined): boolean {
  return !user || user.role === "student";
}

/**
 * Trả về "/onboarding" khi học viên chưa thiết lập hồ sơ học tập mà đang ở trang khác (BR-TK-12); ngược lại trả `null`.
 * Giáo viên và quản trị viên không bị ép thiết lập.
 */
export function onboardingRedirectFor(user: Pick<MeResponse, "role" | "onboarded">, pathname: string): "/onboarding" | null {
  if (user.role !== "student" || user.onboarded) return null;
  return pathname === "/onboarding" ? null : "/onboarding";
}

/** Vị trí AuthGuard lưu lại khi đẩy người chưa đăng nhập về /auth/login (`location.state.from`). */
export type FromLocation = { pathname?: string; search?: string; hash?: string };

/**
 * Trang đích sau khi đăng nhập: quay lại trang đang mở dở nếu có, ngược lại về trang chủ theo vai trò.
 * Chỉ nhận đường dẫn nội bộ (bắt đầu bằng một dấu "/", không phải "//") và không quay lại /auth/*.
 * Nếu vai trò không được vào trang đó thì AuthGuard sẽ đưa về trang chủ của vai trò.
 */
export function resolvePostLoginPath(user: Pick<MeResponse, "role" | "onboarded">, from?: FromLocation | null): string {
  const path = from?.pathname;
  if (path && path.startsWith("/") && !path.startsWith("//") && !path.startsWith("/auth")) {
    return `${path}${from?.search ?? ""}${from?.hash ?? ""}`;
  }
  return homePathFor(user);
}
