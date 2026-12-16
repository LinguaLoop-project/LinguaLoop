/**
 * Kịch bản đo chỉ tiêu cam kết Website — Thời gian phản hồi 5 API thường dùng.
 *
 * Chỉ tiêu Bản cam kết (Mục 3, Website):
 * - p95 <= 1 giây (1000 ms) trên 5 API thường dùng, 20 lần gọi mỗi API:
 *   1. Danh sách bài học:  GET /api/v1/lessons?page=0&size=20  (AC-TC-01)
 *   2. Thống kê học tập:   GET /api/v1/stats/overview          (UC-TH-01)
 *   3. Kế hoạch ôn tập:    GET /api/v1/review/daily-plan       (UC-HT-05)
 *   4. Gói dịch vụ:        GET /api/v1/subscriptions/plans     (AC-PR-01)
 *   5. Từ đã lưu:          GET /api/v1/vocab/saved-words       (AC-HT-42)
 */
import http from "k6/http";
import { check, sleep } from "k6";
import { Trend } from "k6/metrics";
import { API_BASE, authHeaders, buildSummary, loginAsStudent } from "./lib/config.js";

const ITERATIONS = Number(__ENV.PERF_ITERATIONS || 20);
const VUS = Number(__ENV.PERF_VUS || 1);

const lessonsTrend = new Trend("api_lessons_ms", true);
const statsTrend = new Trend("api_stats_overview_ms", true);
const reviewPlanTrend = new Trend("api_review_daily_plan_ms", true);
const plansTrend = new Trend("api_subscription_plans_ms", true);
const savedWordsTrend = new Trend("api_saved_words_ms", true);

export const options = {
  scenarios: {
    core_five_apis: {
      executor: "per-vu-iterations",
      vus: VUS,
      iterations: ITERATIONS,
      maxDuration: "5m",
    },
  },
  thresholds: {
    http_req_failed: ["rate<0.01"],
    "http_req_duration{scenario:core_five_apis}": ["p(95)<1000"],
    api_lessons_ms: ["p(95)<1000"],
    api_stats_overview_ms: ["p(95)<1000"],
    api_review_daily_plan_ms: ["p(95)<1000"],
    api_subscription_plans_ms: ["p(95)<1000"],
    api_saved_words_ms: ["p(95)<1000"],
  },
};

export function setup() {
  const token = loginAsStudent();
  return { token };
}

export default function (data) {
  const headers = authHeaders(data.token);

  const endpoints = [
    {
      name: "GET /lessons (AC-TC-01)",
      url: `${API_BASE}/lessons?page=0&size=20`,
      tag: "lessons_list",
      trend: lessonsTrend,
    },
    {
      name: "GET /stats/overview (UC-TH-01)",
      url: `${API_BASE}/stats/overview`,
      tag: "stats_overview",
      trend: statsTrend,
    },
    {
      name: "GET /review/daily-plan (UC-HT-05)",
      url: `${API_BASE}/review/daily-plan`,
      tag: "review_daily_plan",
      trend: reviewPlanTrend,
    },
    {
      name: "GET /subscriptions/plans (AC-PR-01)",
      url: `${API_BASE}/subscriptions/plans`,
      tag: "subscription_plans",
      trend: plansTrend,
    },
    {
      name: "GET /vocab/saved-words (AC-HT-42)",
      url: `${API_BASE}/vocab/saved-words`,
      tag: "saved_words",
      trend: savedWordsTrend,
    },
  ];

  for (const ep of endpoints) {
    const res = http.get(ep.url, { headers, tags: { endpoint: ep.tag } });
    ep.trend.add(res.timings.duration);
    check(res, {
      [`${ep.name} trả HTTP 200`]: (r) => r.status === 200,
    });
  }

  sleep(0.2);
}

export function handleSummary(data) {
  return buildSummary(`5 API thường dùng (${ITERATIONS} lần × ${VUS} VU)`, data, [
    { label: "1. Danh sách bài học (`GET /lessons`)", metric: "api_lessons_ms" },
    { label: "2. Thống kê học tập (`GET /stats/overview`)", metric: "api_stats_overview_ms" },
    { label: "3. Kế hoạch ôn tập (`GET /review/daily-plan`)", metric: "api_review_daily_plan_ms" },
    { label: "4. Gói dịch vụ (`GET /subscriptions/plans`)", metric: "api_subscription_plans_ms" },
    { label: "5. Từ đã lưu (`GET /vocab/saved-words`)", metric: "api_saved_words_ms" },
  ]);
}
