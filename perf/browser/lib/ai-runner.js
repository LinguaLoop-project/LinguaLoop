/**
 * Tiện ích dùng chung cho các kịch bản đo hiệu năng AI tuần tự từ trình duyệt Chromium.
 *
 * Quy tắc theo Bản cam kết & perf/README.md:
 * - Luôn chạy tuần tự (1 phiên/lượt tại một thời điểm) để không đụng giới hạn Azure Speech F0 và Gemini.
 * - Đo thời gian từ trình duyệt (performance.now()), ít nhất 20 lượt mỗi loại, báo cáo p50 (trung vị), p95 và tỉ lệ lỗi.
 * - Không hardcode mật khẩu hay token trong repo; đọc qua biến môi trường.
 */
"use strict";

const fs = require("node:fs");
const path = require("node:path");

const SITE_URL = (process.env.SITE_URL || "https://www.lingualoop.tech").replace(/\/+$/, "");
const API_BASE = (process.env.BASE_URL || `${SITE_URL}/api/v1`).replace(/\/+$/, "");

function loadChromium() {
  const candidates = [
    "playwright",
    "@playwright/test",
    path.resolve(__dirname, "../../../e2e/node_modules/playwright"),
    path.resolve(__dirname, "../../../e2e/node_modules/@playwright/test"),
  ];
  for (const mod of candidates) {
    try {
      const loaded = require(mod);
      if (loaded && loaded.chromium) return loaded.chromium;
    } catch {
      // Thử đường dẫn kế tiếp
    }
  }
  console.error(
    "Không tìm thấy Playwright. Hãy cài đặt trước (ví dụ trong e2e/):\n" +
      "  cd e2e && npm init -y && npm i -D @playwright/test && npx playwright install chromium",
  );
  process.exit(2);
}

function requireCredentials(emailEnv = "PERF_EMAIL", passwordEnv = "PERF_PASSWORD") {
  const email = process.env[emailEnv];
  const password = process.env[passwordEnv];
  if (!email || !password) {
    console.error(`Thiếu biến môi trường ${emailEnv} hoặc ${passwordEnv}. Không hardcode mật khẩu trong script.`);
    process.exit(2);
  }
  return { email, password };
}

function logProgress(message) {
  const ts = new Date().toTimeString().slice(0, 8);
  process.stderr.write(`[${ts}] ${message}\n`);
}

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function percentile(values, p) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  if (sorted.length === 1) return sorted[0];
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, Math.min(sorted.length - 1, idx))];
}

function median(values) {
  if (!values.length) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

function computeStats(samples) {
  const total = samples.length;
  const okSamples = samples.filter((s) => s.ok);
  const durations = okSamples.map((s) => s.durationMs);
  const failed = total - okSamples.length;
  const avg = durations.length ? durations.reduce((a, b) => a + b, 0) / durations.length : null;
  return {
    total,
    okCount: okSamples.length,
    failCount: failed,
    errorRate: total > 0 ? failed / total : 1,
    p50Ms: median(durations),
    p95Ms: percentile(durations, 95),
    avgMs: avg,
    minMs: durations.length ? Math.min(...durations) : null,
    maxMs: durations.length ? Math.max(...durations) : null,
  };
}

function fmtMs(v) {
  return typeof v === "number" && Number.isFinite(v) ? `${v.toFixed(1)} ms` : "n/a";
}

function fmtSec(v) {
  return typeof v === "number" && Number.isFinite(v) ? `${(v / 1000).toFixed(2)} s` : "n/a";
}

function fmtPct(ratio) {
  return typeof ratio === "number" && Number.isFinite(ratio) ? `${(ratio * 100).toFixed(2)}%` : "n/a";
}

/**
 * Mở Chromium, tải trang origin để mọi request chạy trong ngữ cảnh trình duyệt thật (TLS, cookie, CORS),
 * rồi đăng nhập lấy accessToken qua fetch().
 */
async function openBrowserWithApiAuth({
  siteUrl = SITE_URL,
  apiBase = API_BASE,
  email,
  password,
  withFakeMic = false,
} = {}) {
  const chromium = loadChromium();
  const launchArgs = withFakeMic
    ? ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"]
    : [];
  const browser = await chromium.launch({ headless: process.env.HEADLESS !== "false", args: launchArgs });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    permissions: withFakeMic ? ["microphone"] : [],
  });
  const page = await context.newPage();

  logProgress(`Khởi động Chromium và đăng nhập ${apiBase}/auth/login ...`);
  await page.goto(`${siteUrl}/auth/login`, { waitUntil: "domcontentloaded", timeout: 30_000 });

  const login = await browserJsonFetch(page, `${apiBase}/auth/login`, {
    method: "POST",
    body: { email, password },
    timeoutMs: 30_000,
  });

  const token = login.json && login.json.data ? login.json.data.accessToken : null;
  if (!login.ok || !token) {
    await browser.close();
    throw new Error(`Đăng nhập thất bại: HTTP ${login.status} — ${login.error || login.rawText}`);
  }
  logProgress(`Đăng nhập thành công (${email}).`);

  return { browser, context, page, token };
}

/**
 * Đăng nhập qua form giao diện /auth/login để authStore (Zustand) của React sẵn sàng cho luồng UI (như Phiên gia sư).
 */
async function openBrowserWithUiLogin({
  siteUrl = SITE_URL,
  apiBase = API_BASE,
  email,
  password,
  withFakeMic = true,
} = {}) {
  const chromium = loadChromium();
  const launchArgs = withFakeMic
    ? ["--use-fake-device-for-media-stream", "--use-fake-ui-for-media-stream", "--autoplay-policy=no-user-gesture-required"]
    : [];
  const browser = await chromium.launch({ headless: process.env.HEADLESS !== "false", args: launchArgs });
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    permissions: withFakeMic ? ["microphone"] : [],
  });
  const page = await context.newPage();

  logProgress(`Khởi động Chromium và đăng nhập giao diện ${siteUrl}/auth/login ...`);
  await page.goto(`${siteUrl}/auth/login`, { waitUntil: "networkidle", timeout: 30_000 });

  const loginRespPromise = page.waitForResponse(
    (resp) => resp.url().includes("/auth/login") && resp.request().method() === "POST",
    { timeout: 30_000 },
  );

  await page.locator('input[type="email"], input[name="email"]').first().fill(email);
  await page.locator('input[type="password"], input[name="password"]').first().fill(password);
  await page.locator('button[type="submit"]').first().click();

  const loginResp = await loginRespPromise;
  const loginJson = await loginResp.json().catch(() => null);
  const token = loginJson && loginJson.data ? loginJson.data.accessToken : null;
  if (!loginResp.ok() || !token) {
    await browser.close();
    throw new Error(`Đăng nhập UI thất bại: HTTP ${loginResp.status()}`);
  }

  await page.waitForURL((url) => !url.pathname.includes("/auth/login"), { timeout: 20_000 });
  logProgress(`Đăng nhập giao diện thành công (${email}).`);
  return { browser, context, page, token, apiBase };
}

/**
 * Gọi API JSON ngay trong ngữ cảnh trình duyệt và đo thời gian đầu-cuối bằng performance.now().
 */
async function browserJsonFetch(page, url, { method = "GET", token = null, body = undefined, timeoutMs = 60_000 } = {}) {
  return page.evaluate(
    async ({ reqUrl, reqMethod, reqToken, reqBody, reqTimeout }) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), reqTimeout);
      const headers = { Accept: "application/json" };
      if (reqToken) headers.Authorization = `Bearer ${reqToken}`;
      if (reqBody !== undefined) headers["Content-Type"] = "application/json";

      const started = performance.now();
      try {
        const res = await fetch(reqUrl, {
          method: reqMethod,
          headers,
          body: reqBody !== undefined ? JSON.stringify(reqBody) : undefined,
          credentials: "include",
          signal: controller.signal,
        });
        const rawText = await res.text();
        const durationMs = performance.now() - started;
        let json = null;
        try {
          json = JSON.parse(rawText);
        } catch {
          json = null;
        }
        return {
          ok: res.ok,
          status: res.status,
          durationMs,
          json,
          rawText: rawText.slice(0, 400),
          timedOut: false,
          error: res.ok ? null : (json && json.message) || `HTTP ${res.status}`,
        };
      } catch (err) {
        const durationMs = performance.now() - started;
        const timedOut = err && err.name === "AbortError";
        return {
          ok: false,
          status: 0,
          durationMs,
          json: null,
          rawText: "",
          timedOut,
          error: timedOut ? `Timeout sau ${reqTimeout} ms` : String(err && err.message ? err.message : err),
        };
      } finally {
        clearTimeout(timer);
      }
    },
    { reqUrl: url, reqMethod: method, reqToken: token, reqBody: body, reqTimeout: timeoutMs },
  );
}

/**
 * Tải lên tệp WAV (multipart/form-data, part "audio") trong trình duyệt và đo thời gian chấm phát âm.
 */
async function browserUploadAudio(page, url, { token, audioBase64, filename = "sample.wav", timeoutMs = 30_000 }) {
  return page.evaluate(
    async ({ reqUrl, reqToken, b64, fileName, reqTimeout }) => {
      const binary = atob(b64);
      const bytes = new Uint8Array(binary.length);
      for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
      const blob = new Blob([bytes], { type: "audio/wav" });
      const form = new FormData();
      form.append("audio", blob, fileName);

      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), reqTimeout);
      const started = performance.now();
      try {
        const res = await fetch(reqUrl, {
          method: "POST",
          headers: { Authorization: `Bearer ${reqToken}`, Accept: "application/json" },
          body: form,
          credentials: "include",
          signal: controller.signal,
        });
        const rawText = await res.text();
        const durationMs = performance.now() - started;
        let json = null;
        try {
          json = JSON.parse(rawText);
        } catch {
          json = null;
        }
        return {
          ok: res.ok,
          status: res.status,
          durationMs,
          json,
          rawText: rawText.slice(0, 400),
          timedOut: false,
          error: res.ok ? null : (json && json.message) || `HTTP ${res.status}`,
        };
      } catch (err) {
        const durationMs = performance.now() - started;
        const timedOut = err && err.name === "AbortError";
        return {
          ok: false,
          status: 0,
          durationMs,
          json: null,
          rawText: "",
          timedOut,
          error: timedOut ? `Timeout sau ${reqTimeout} ms` : String(err && err.message ? err.message : err),
        };
      } finally {
        clearTimeout(timer);
      }
    },
    { reqUrl: url, reqToken: token, b64: audioBase64, fileName: filename, reqTimeout: timeoutMs },
  );
}

/**
 * Đọc luồng SSE (POST .../ai-feedback/stream) trong trình duyệt cho tới sự kiện `done` hoặc `error`.
 */
async function browserSsePost(page, url, { token, timeoutMs = 30_000 }) {
  return page.evaluate(
    async ({ reqUrl, reqToken, reqTimeout }) => {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), reqTimeout);
      const started = performance.now();
      try {
        const res = await fetch(reqUrl, {
          method: "POST",
          headers: { Authorization: `Bearer ${reqToken}`, Accept: "text/event-stream" },
          credentials: "include",
          signal: controller.signal,
        });

        const contentType = res.headers.get("content-type") || "";
        if (!res.ok) {
          const text = await res.text();
          return {
            ok: false,
            status: res.status,
            durationMs: performance.now() - started,
            firstTokenMs: null,
            donePayload: null,
            timedOut: false,
            error: text.slice(0, 300) || `HTTP ${res.status}`,
          };
        }

        if (!contentType.includes("text/event-stream") || !res.body) {
          const text = await res.text();
          const durationMs = performance.now() - started;
          let json = null;
          try {
            json = JSON.parse(text);
          } catch {
            json = null;
          }
          return {
            ok: true,
            status: res.status,
            durationMs,
            firstTokenMs: durationMs,
            donePayload: json && json.data ? json.data : json,
            timedOut: false,
            error: null,
          };
        }

        const reader = res.body.getReader();
        const decoder = new TextDecoder();
        let buffer = "";
        let firstTokenMs = null;
        let donePayload = null;
        let sseError = null;
        let eventName = "message";

        while (true) {
          const { value, done } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const blocks = buffer.split(/\r?\n\r?\n/);
          buffer = blocks.pop() || "";

          for (const block of blocks) {
            eventName = "message";
            const dataLines = [];
            for (const line of block.split(/\r?\n/)) {
              if (line.startsWith("event:")) eventName = line.slice(6).trim();
              else if (line.startsWith("data:")) dataLines.push(line.slice(5).trim());
            }
            const payloadStr = dataLines.join("\n");
            if (eventName === "delta" && firstTokenMs === null) {
              firstTokenMs = performance.now() - started;
            } else if (eventName === "done") {
              try {
                donePayload = JSON.parse(payloadStr);
              } catch {
                donePayload = { raw: payloadStr };
              }
            } else if (eventName === "error") {
              sseError = payloadStr || "SSE error event";
            }
          }
        }

        const durationMs = performance.now() - started;
        if (sseError) {
          return { ok: false, status: res.status, durationMs, firstTokenMs, donePayload, timedOut: false, error: sseError };
        }
        return {
          ok: Boolean(donePayload),
          status: res.status,
          durationMs,
          firstTokenMs,
          donePayload,
          timedOut: false,
          error: donePayload ? null : "Luồng SSE kết thúc nhưng thiếu sự kiện done",
        };
      } catch (err) {
        const durationMs = performance.now() - started;
        const timedOut = err && err.name === "AbortError";
        return {
          ok: false,
          status: 0,
          durationMs,
          firstTokenMs: null,
          donePayload: null,
          timedOut,
          error: timedOut ? `Timeout sau ${reqTimeout} ms` : String(err && err.message ? err.message : err),
        };
      } finally {
        clearTimeout(timer);
      }
    },
    { reqUrl: url, reqToken: token, reqTimeout: timeoutMs },
  );
}

/**
 * Tự động tìm 1 bài học mở khóa và danh sách câu của học viên nếu không truyền PERF_LESSON_ID.
 */
async function discoverLessonAndSentences(page, apiBase, token, { lessonId = "", sentenceId = "" } = {}) {
  let targetLessonId = lessonId;
  if (!targetLessonId) {
    const res = await browserJsonFetch(page, `${apiBase}/lessons?page=0&size=20`, { token });
    const items = res.json && res.json.data && Array.isArray(res.json.data.items) ? res.json.data.items : [];
    const candidate =
      items.find((it) => !it.locked && (it.sentenceCount === undefined || it.sentenceCount > 0)) ||
      items.find((it) => !it.locked) ||
      items[0];
    if (!candidate || !candidate.id) {
      throw new Error(`Không tìm thấy bài học mẫu từ GET /lessons (HTTP ${res.status}). Hãy truyền PERF_LESSON_ID.`);
    }
    targetLessonId = candidate.id;
  }

  const sRes = await browserJsonFetch(page, `${apiBase}/lessons/${targetLessonId}/sentences`, { token });
  const sentences = sRes.json && Array.isArray(sRes.json.data) ? sRes.json.data : [];
  if (!sentences.length) {
    throw new Error(`Bài ${targetLessonId} không có câu nào (HTTP ${sRes.status}). Hãy truyền PERF_LESSON_ID khác.`);
  }
  const sentence = sentenceId ? sentences.find((s) => s.id === sentenceId) || sentences[0] : sentences[0];
  return { lessonId: targetLessonId, sentence, sentences };
}

function resolveAudioFile() {
  const explicit = process.env.PERF_AUDIO_PATH;
  const candidates = explicit
    ? [path.resolve(explicit)]
    : [
        path.resolve(__dirname, "../../fixtures/sample-speech.wav"),
        path.resolve(__dirname, "../../../.playwright-mcp/answer.wav"),
      ];
  for (const file of candidates) {
    if (fs.existsSync(file)) {
      const buf = fs.readFileSync(file);
      return { filePath: file, filename: path.basename(file), base64: buf.toString("base64"), sizeBytes: buf.length };
    }
  }
  console.error(
    "Không tìm thấy tệp ghi âm WAV mẫu (perf/fixtures/sample-speech.wav). " +
      "Hãy truyền biến môi trường PERF_AUDIO_PATH=<đường-dẫn-tệp.wav> (PCM 16kHz mono).",
  );
  process.exit(2);
}

function writeAiReport({
  feature,
  title,
  measuredAt,
  siteUrl = SITE_URL,
  apiBase = API_BASE,
  stats,
  checks,
  extraSummary = [],
  perRunHeaders,
  perRunRows,
  rawSamples,
  extraJson = {},
}) {
  const allPassed = checks.every((c) => c.passed);
  const lines = [
    `# Báo cáo hiệu năng AI: ${title}`,
    "",
    `- **Thời điểm đo (UTC):** ${measuredAt}`,
    `- **Trang nguồn (\`SITE_URL\`):** ${siteUrl}`,
    `- **API (\`BASE_URL\`):** ${apiBase}`,
    `- **Nguồn đo:** Trình duyệt Chromium (Playwright), chạy tuần tự từng lượt`,
    ...extraSummary,
    `- **Kết luận ngưỡng:** **${allPassed ? "ĐẠT" : "KHÔNG ĐẠT"}**`,
    "",
    "## Tổng hợp số liệu",
    "",
    "| Chỉ số | Giá trị |",
    "|---|---:|",
    `| Tổng số lượt đo | ${stats.total} |`,
    `| Số lượt thành công | ${stats.okCount} |`,
    `| Số lượt lỗi / timeout | ${stats.failCount} (${fmtPct(stats.errorRate)}) |`,
    `| Trung vị (p50) | ${fmtMs(stats.p50Ms)} (${fmtSec(stats.p50Ms)}) |`,
    `| p95 | ${fmtMs(stats.p95Ms)} (${fmtSec(stats.p95Ms)}) |`,
    `| Trung bình | ${fmtMs(stats.avgMs)} |`,
    `| Min / Max | ${fmtMs(stats.minMs)} / ${fmtMs(stats.maxMs)} |`,
    "",
    "## Đánh giá ngưỡng cam kết",
    "",
    "| Tiêu chí | Ngưỡng | Giá trị đo | Kết quả |",
    "|---|---|---|---|",
    ...checks.map((c) => `| ${c.label} | ${c.threshold} | ${c.actual} | **${c.passed ? "Đạt" : "Không đạt"}** |`),
  ];

  if (perRunHeaders && perRunRows && perRunRows.length > 0) {
    lines.push(
      "",
      "## Chi tiết từng lượt đo",
      "",
      `| ${perRunHeaders.join(" | ")} |`,
      `|${perRunHeaders.map(() => "---").join("|")}|`,
      ...perRunRows.map((row) => `| ${row.join(" | ")} |`),
    );
  }

  const md = `${lines.join("\n")}\n`;
  process.stdout.write(md);

  if (process.env.REPORT_MD) {
    fs.mkdirSync(path.dirname(process.env.REPORT_MD), { recursive: true });
    fs.writeFileSync(process.env.REPORT_MD, md, "utf8");
  }
  if (process.env.REPORT_JSON) {
    fs.mkdirSync(path.dirname(process.env.REPORT_JSON), { recursive: true });
    fs.writeFileSync(
      process.env.REPORT_JSON,
      JSON.stringify(
        {
          feature,
          title,
          measuredAt,
          siteUrl,
          apiBase,
          passed: allPassed,
          stats,
          checks,
          ...extraJson,
          samples: rawSamples,
        },
        null,
        2,
      ),
      "utf8",
    );
  }
  return allPassed;
}

module.exports = {
  SITE_URL,
  API_BASE,
  loadChromium,
  requireCredentials,
  logProgress,
  sleep,
  percentile,
  median,
  computeStats,
  fmtMs,
  fmtSec,
  fmtPct,
  openBrowserWithApiAuth,
  openBrowserWithUiLogin,
  browserJsonFetch,
  browserUploadAudio,
  browserSsePost,
  discoverLessonAndSentences,
  resolveAudioFile,
  writeAiReport,
};
