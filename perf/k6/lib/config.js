import http from "k6/http";
import { check } from "k6";

export const API_BASE = (__ENV.BASE_URL || "http://localhost:8080/api/v1").replace(/\/+$/, "");

/**
 * Yêu cầu biến môi trường tài khoản học viên mẫu (không hardcode mật khẩu trong repo).
 */
export function requireCredentials() {
  const email = __ENV.PERF_EMAIL;
  const password = __ENV.PERF_PASSWORD;
  if (!email || !password) {
    throw new Error(
      "Thiếu biến môi trường PERF_EMAIL hoặc PERF_PASSWORD. " +
        "Ví dụ: k6 run -e BASE_URL=https://www.lingualoop.tech/api/v1 -e PERF_EMAIL=student@example.com -e PERF_PASSWORD=... perf/k6/core-5-apis.js",
    );
  }
  return { email, password };
}

/**
 * Đăng nhập lấy accessToken dùng cho các kịch bản API cần xác thực (AC-TK-07).
 */
export function loginAsStudent() {
  const { email, password } = requireCredentials();
  const res = http.post(
    `${API_BASE}/auth/login`,
    JSON.stringify({ email, password }),
    {
      headers: { "Content-Type": "application/json" },
      tags: { endpoint: "auth_login" },
    },
  );

  const body = safeJson(res);
  const token = body && body.data ? body.data.accessToken : null;
  const ok = check(res, {
    "đăng nhập thành công (HTTP 200)": (r) => r.status === 200,
    "trả về accessToken": () => Boolean(token),
  });

  if (!ok || !token) {
    throw new Error(`Đăng nhập thất bại: HTTP ${res.status} — ${res.body}`);
  }
  return token;
}

export function authHeaders(token) {
  return {
    Authorization: `Bearer ${token}`,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
}

/**
 * Tự động tìm một bài học mở khóa và một câu mẫu nếu không truyền PERF_LESSON_ID / PERF_SENTENCE_ID.
 */
export function discoverSampleLessonAndSentence(token) {
  let lessonId = __ENV.PERF_LESSON_ID || "";
  let sentenceId = __ENV.PERF_SENTENCE_ID || "";
  let sentenceText = __ENV.PERF_SENTENCE_TEXT || "";

  const headers = authHeaders(token);

  if (!lessonId) {
    const res = http.get(`${API_BASE}/lessons?page=0&size=20`, {
      headers,
      tags: { endpoint: "setup_lessons" },
    });
    const body = safeJson(res);
    const items = body && body.data && Array.isArray(body.data.items) ? body.data.items : [];
    const candidate =
      items.find((it) => !it.locked && (it.sentenceCount === undefined || it.sentenceCount > 0)) ||
      items.find((it) => !it.locked) ||
      items[0];
    if (!candidate || !candidate.id) {
      throw new Error(`Không tìm thấy bài học mẫu từ GET /lessons (HTTP ${res.status}). Hãy truyền PERF_LESSON_ID.`);
    }
    lessonId = candidate.id;
  }

  if (!sentenceId || !sentenceText) {
    const res = http.get(`${API_BASE}/lessons/${lessonId}/sentences`, {
      headers,
      tags: { endpoint: "setup_sentences" },
    });
    const body = safeJson(res);
    const sentences = body && Array.isArray(body.data) ? body.data : [];
    const target = sentenceId
      ? sentences.find((s) => s.id === sentenceId) || sentences[0]
      : sentences[0];
    if (!target || !target.id) {
      throw new Error(
        `Không tìm thấy câu mẫu trong bài ${lessonId} (HTTP ${res.status}). Hãy truyền PERF_SENTENCE_ID và PERF_SENTENCE_TEXT.`,
      );
    }
    sentenceId = target.id;
    sentenceText = target.textEn || "Hello world";
  }

  return { lessonId, sentenceId, sentenceText };
}

export function safeJson(res) {
  try {
    return res.json();
  } catch {
    return null;
  }
}

/**
 * Tạo UUID v4 thuần JS (không phụ thuộc thư viện ngoài để chạy được cả khi không có mạng).
 */
export function uuidv4() {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = Math.floor(Math.random() * 16);
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function fmtMs(value) {
  return typeof value === "number" && Number.isFinite(value) ? `${value.toFixed(1)} ms` : "n/a";
}

function fmtPct(value) {
  return typeof value === "number" && Number.isFinite(value) ? `${(value * 100).toFixed(2)}%` : "n/a";
}

/**
 * Sinh bảng tóm tắt Markdown chuẩn để lưu vào docs/test/reports/ làm minh chứng.
 * Truyền -e REPORT_MD=docs/test/reports/perf-...md hoặc -e REPORT_JSON=... khi cần xuất file.
 */
export function buildSummary(title, data, extraTrends = []) {
  const now = new Date().toISOString();
  const reqs = data.metrics.http_reqs ? data.metrics.http_reqs.values : {};
  const dur = data.metrics.http_req_duration ? data.metrics.http_req_duration.values : {};
  const failed = data.metrics.http_req_failed ? data.metrics.http_req_failed.values : {};

  const iters = data.metrics.iterations ? data.metrics.iterations.values.count : 0;
  const thresholdRows = [];
  let allPassed = iters > 0;
  for (const [metricName, metric] of Object.entries(data.metrics || {})) {
    if (!metric.thresholds) continue;
    for (const [expr, result] of Object.entries(metric.thresholds)) {
      if (!result.ok) allPassed = false;
      thresholdRows.push(`| \`${metricName}\` | \`${expr}\` | **${result.ok ? "Đạt" : "Không đạt"}** |`);
    }
  }

  const lines = [
    `# Báo cáo hiệu năng: ${title}`,
    "",
    `- **Thời điểm đo (UTC):** ${now}`,
    `- **Môi trường (\`BASE_URL\`):** ${API_BASE}`,
    `- **Số vòng lặp hoàn tất:** ${iters}`,
    `- **Kết luận ngưỡng:** **${allPassed ? "ĐẠT" : "KHÔNG ĐẠT"}**`,
  ];

  if (iters === 0) {
    lines.push(
      "",
      "> **Cảnh báo:** Không có vòng lặp đo nào được thực thi (thường do bước `setup()` đăng nhập thất bại — kiểm tra lại `BASE_URL`, `PERF_EMAIL`, `PERF_PASSWORD`).",
    );
  }

  lines.push(
    "",
    "## Tổng quan HTTP",
    "",
    "| Chỉ số | Giá trị |",
    "|---|---:|",
    `| Tổng số request | ${reqs.count ?? 0} |`,
    `| Thông lượng | ${typeof reqs.rate === "number" ? `${reqs.rate.toFixed(2)} req/s` : "n/a"} |`,
    `| Trung vị (p50) | ${fmtMs(dur.med)} |`,
    `| p95 | ${fmtMs(dur["p(95)"])} |`,
    `| Tối đa (max) | ${fmtMs(dur.max)} |`,
    `| Tỉ lệ lỗi | ${fmtPct(failed.rate)} |`,
  );

  if (extraTrends.length > 0) {
    lines.push("", "## Chi tiết theo từng API", "", "| API | Trung vị (p50) | p95 | Trung bình | Tối đa |", "|---|---:|---:|---:|---:|");
    for (const item of extraTrends) {
      const m = data.metrics[item.metric];
      const v = m ? m.values : {};
      const empty = iters === 0 || (v.max === 0 && v.med === 0);
      lines.push(
        empty
          ? `| ${item.label} | chưa chạy | chưa chạy | chưa chạy | chưa chạy |`
          : `| ${item.label} | ${fmtMs(v.med)} | ${fmtMs(v["p(95)"])} | ${fmtMs(v.avg)} | ${fmtMs(v.max)} |`,
      );
    }
  }

  if (thresholdRows.length > 0) {
    lines.push("", "## Đánh giá ngưỡng cam kết", "", "| Metric | Ngưỡng | Kết quả |", "|---|---|---|", ...thresholdRows);
  }

  const md = `${lines.join("\n")}\n`;
  const out = { stdout: md };

  if (__ENV.REPORT_MD) {
    out[__ENV.REPORT_MD] = md;
  }
  if (__ENV.REPORT_JSON) {
    out[__ENV.REPORT_JSON] = JSON.stringify(
      {
        title,
        measuredAt: now,
        baseUrl: API_BASE,
        passed: allPassed,
        metrics: data.metrics,
      },
      null,
      2,
    );
  }
  return out;
}
