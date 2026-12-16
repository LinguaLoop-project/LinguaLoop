/**
 * Kịch bản kiểm thử tải đăng nhập đồng thời (AC-TK-07, tầng phi chức năng TC2.5).
 *
 * Mục đích: đo độ chịu tải CPU-bound của BCrypt password hashing & cấp JWT khi nhiều
 * phiên đăng nhập cùng lúc. Chỉ chạy trên môi trường local/staging, không chạy vào production.
 * Ngưỡng: p95 <= 1500 ms, tỉ lệ lỗi < 1%.
 */
import http from "k6/http";
import { check, sleep } from "k6";
import { API_BASE, buildSummary, requireCredentials, safeJson } from "./lib/config.js";

const VUS = Number(__ENV.PERF_VUS || 10);

export const options = {
  stages: [
    { duration: "10s", target: VUS },
    { duration: "20s", target: VUS },
    { duration: "5s", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<1500"],
  },
};

export function setup() {
  return requireCredentials();
}

export default function (creds) {
  const res = http.post(
    `${API_BASE}/auth/login`,
    JSON.stringify({ email: creds.email, password: creds.password }),
    {
      headers: { "Content-Type": "application/json" },
      tags: { endpoint: "auth_login" },
    },
  );

  const body = safeJson(res);
  check(res, {
    "đăng nhập trả HTTP 200 (AC-TK-07)": (r) => r.status === 200,
    "có accessToken trong response": () => Boolean(body && body.data && body.data.accessToken),
  });

  sleep(1);
}

export function handleSummary(data) {
  return buildSummary(`Đăng nhập đồng thời (${VUS} VUs)`, data);
}
