import type { Route } from "@playwright/test";

/**
 * Helper tạo response giả lập khớp 100% cấu trúc `ApiResponse<T>` và `ErrorResponse`
 * của backend Spring Boot (`com.lingualoop.backend.common.response.ApiResponse`,
 * `com.lingualoop.backend.common.exception.ErrorResponse`).
 *
 * Chỉ dùng cho các điểm phụ thuộc dịch vụ bên ngoài (Azure Speech, Gemini, YouTube, VNPAY)
 * hoặc ca mô phỏng lỗi mạng / 5xx không thể ép trực tiếp từ trình duyệt.
 */

export interface ApiResponseEnvelope<T> {
  success: true;
  data: T;
  timestamp: string;
}

export interface ApiFieldError {
  field: string;
  message: string;
}

export interface ApiErrorEnvelope {
  status: number;
  code: string;
  message: string;
  path: string;
  traceId: string;
  timestamp: string;
  errors: ApiFieldError[];
  details: Record<string, unknown>;
}

export function apiOk<T>(data: T): ApiResponseEnvelope<T> {
  return {
    success: true,
    data,
    timestamp: new Date().toISOString(),
  };
}

export function apiError(
  status: number,
  code: string,
  message: string,
  options: {
    path?: string;
    errors?: ApiFieldError[];
    details?: Record<string, unknown>;
  } = {},
): ApiErrorEnvelope {
  return {
    status,
    code,
    message,
    path: options.path ?? "",
    traceId: `e2e-${Date.now().toString(36)}`,
    timestamp: new Date().toISOString(),
    errors: options.errors ?? [],
    details: options.details ?? {},
  };
}

export async function fulfillApiOk<T>(route: Route, data: T, status = 200): Promise<void> {
  await route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(apiOk(data)),
  });
}

export async function fulfillApiError(
  route: Route,
  status: number,
  code: string,
  message: string,
  options: {
    errors?: ApiFieldError[];
    details?: Record<string, unknown>;
  } = {},
): Promise<void> {
  const path = new URL(route.request().url()).pathname;
  await route.fulfill({
    status,
    contentType: "application/json",
    body: JSON.stringify(apiError(status, code, message, { path, ...options })),
  });
}
