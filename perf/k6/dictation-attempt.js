/**
 * Kịch bản kiểm thử tải nộp bài nghe chép Dictation (AC-DI-01, tầng phi chức năng TC2.5).
 *
 * Mục đích: đo độ trễ đường ghi DB (chấm từ + lưu sentence_attempts) dưới tải đồng thời.
 * Không gọi dịch vụ ngoài tính phí. Chỉ chạy trên local/staging, không chạy vào production
 * để tránh ghi dữ liệu mẫu vào bảng sentence_attempts.
 * Ngưỡng: p95 <= 1000 ms, tỉ lệ lỗi < 1%.
 */
import http from "k6/http";
import { check, sleep } from "k6";
import { Trend } from "k6/metrics";
import {
  API_BASE,
  authHeaders,
  buildSummary,
  discoverSampleLessonAndSentence,
  loginAsStudent,
  safeJson,
  uuidv4,
} from "./lib/config.js";

const VUS = Number(__ENV.PERF_VUS || 10);

const promptTrend = new Trend("dictation_prompt_ms", true);
const submitTrend = new Trend("dictation_submit_ms", true);

export const options = {
  stages: [
    { duration: "10s", target: VUS },
    { duration: "20s", target: VUS },
    { duration: "5s", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<1000"],
    dictation_prompt_ms: ["p(95)<1000"],
    dictation_submit_ms: ["p(95)<1000"],
  },
};

export function setup() {
  const token = loginAsStudent();
  const { lessonId, sentenceId, sentenceText } = discoverSampleLessonAndSentence(token);
  return { token, lessonId, sentenceId, sentenceText };
}

export default function (data) {
  const headers = authHeaders(data.token);

  const promptRes = http.get(`${API_BASE}/dictation/sentences/${data.sentenceId}/prompt?level=hard`, {
    headers,
    tags: { endpoint: "dictation_prompt" },
  });
  promptTrend.add(promptRes.timings.duration);
  check(promptRes, {
    "lấy đề dictation HTTP 200": (r) => r.status === 200,
  });

  const payload = JSON.stringify({
    level: "hard",
    typedText: data.sentenceText,
    gaveUp: false,
    retry: false,
    playbackRate: 1.0,
    replayCount: 1,
    durationMs: 4200,
    clientRequestId: uuidv4(),
  });

  const submitRes = http.post(`${API_BASE}/dictation/sentences/${data.sentenceId}/attempts`, payload, {
    headers,
    tags: { endpoint: "dictation_submit" },
  });
  submitTrend.add(submitRes.timings.duration);

  const body = safeJson(submitRes);
  check(submitRes, {
    "nộp bài dictation HTTP 200 (AC-DI-01)": (r) => r.status === 200,
    "trả về điểm chấm": () => body !== null && body.data !== undefined && typeof body.data.score === "number",
  });

  sleep(0.5);
}

export function handleSummary(data) {
  return buildSummary(`Nộp bài nghe chép Dictation (${VUS} VUs)`, data, [
    { label: "Lấy đề (`GET /dictation/sentences/{id}/prompt`)", metric: "dictation_prompt_ms" },
    { label: "Nộp bài (`POST /dictation/sentences/{id}/attempts`)", metric: "dictation_submit_ms" },
  ]);
}
