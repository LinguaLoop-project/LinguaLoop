#!/usr/bin/env node
/**
 * Kịch bản đo chỉ tiêu cam kết AI #3 — Thời gian phản hồi nhận xét AI cho lượt đọc (UC-AI-03, F-13).
 *
 * Ngưỡng Bản cam kết (Mục 3, AI):
 * - Từ lúc yêu cầu đến lúc nhận đủ nhận xét (SSE `POST /shadowing-attempts/{attemptId}/ai-feedback/stream` tới sự kiện `done`)
 * - Đo từ trình duyệt, tuần tự >= 20 lượt KHÔNG dùng bản cache (`cached === false`)
 * - p95 <= 15 giây (15000 ms), tỉ lệ lỗi / timeout <= 2%
 *
 * Nguồn attemptId chưa có nhận xét AI (chọn 1 trong 3):
 * 1. PERF_ATTEMPTS_JSON=<file.json> sinh bởi ai-shadowing-scoring.js (chứa mảng `attemptIds`).
 * 2. PERF_ATTEMPT_IDS=101,102,... (danh sách attemptId chưa từng gọi nhận xét AI).
 * 3. Mặc định (tự động): trước mỗi lượt đo, tự gửi 1 lượt chấm shadowing mới (cần PERF_AUDIO_PATH) để lấy
 *    attemptId mới rồi chỉ bấm giờ riêng bước gọi `ai-feedback/stream`.
 */
"use strict";

const fs = require("node:fs");
const {
  SITE_URL,
  API_BASE,
  requireCredentials,
  logProgress,
  sleep,
  computeStats,
  fmtMs,
  fmtSec,
  fmtPct,
  openBrowserWithApiAuth,
  browserUploadAudio,
  browserSsePost,
  discoverLessonAndSentences,
  resolveAudioFile,
  writeAiReport,
} = require("./lib/ai-runner");

const RUNS = Number(process.env.AI_RUNS || 20);
const DELAY_MS = Number(process.env.AI_DELAY_MS || 2000);
const TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS || 30_000);
const P95_LIMIT_MS = Number(process.env.AI_P95_LIMIT_MS || 15_000);
const ERROR_LIMIT = Number(process.env.AI_ERROR_LIMIT || 0.02);

function loadProvidedAttemptIds() {
  if (process.env.PERF_ATTEMPT_IDS) {
    return process.env.PERF_ATTEMPT_IDS.split(",")
      .map((s) => Number(s.trim()))
      .filter((n) => Number.isFinite(n) && n > 0);
  }
  if (process.env.PERF_ATTEMPTS_JSON && fs.existsSync(process.env.PERF_ATTEMPTS_JSON)) {
    const parsed = JSON.parse(fs.readFileSync(process.env.PERF_ATTEMPTS_JSON, "utf8"));
    if (Array.isArray(parsed.attemptIds)) {
      return parsed.attemptIds.filter((n) => Number.isFinite(n) && n > 0);
    }
  }
  return [];
}

async function main() {
  const { email, password } = requireCredentials();
  const measuredAt = new Date().toISOString();
  const providedIds = loadProvidedAttemptIds();
  const needsFreshAttempts = providedIds.length < RUNS;
  const audio = needsFreshAttempts ? resolveAudioFile() : null;

  const { browser, page, token } = await openBrowserWithApiAuth({
    siteUrl: SITE_URL,
    apiBase: API_BASE,
    email,
    password,
  });

  const samples = [];
  let sentenceId = process.env.PERF_SENTENCE_ID || "";

  try {
    if (needsFreshAttempts && !sentenceId) {
      const discovered = await discoverLessonAndSentences(page, API_BASE, token, {
        lessonId: process.env.PERF_LESSON_ID || "",
      });
      sentenceId = discovered.sentence.id;
    }
    logProgress(`Bắt đầu đo ${RUNS} lượt nhận xét AI (SSE không cache) ...`);

    for (let i = 1; i <= RUNS; i += 1) {
      let attemptId = providedIds[i - 1] || null;

      if (!attemptId) {
        logProgress(`[${i}/${RUNS}] Đang tạo lượt đọc mới để lấy attemptId chưa có nhận xét ...`);
        const assessRes = await browserUploadAudio(
          page,
          `${API_BASE}/sentences/${sentenceId}/shadowing-attempts`,
          { token, audioBase64: audio.base64, filename: audio.filename, timeoutMs: 30_000 },
        );
        const assessData = assessRes.json && assessRes.json.data ? assessRes.json.data : null;
        if (!assessRes.ok || !assessData || !assessData.attemptId) {
          throw new Error(
            `Không tạo được lượt đọc mới ở bước chuẩn bị #${i}: HTTP ${assessRes.status} — ${assessRes.error}`,
          );
        }
        attemptId = assessData.attemptId;
        await sleep(500);
      }

      const res = await browserSsePost(
        page,
        `${API_BASE}/shadowing-attempts/${attemptId}/ai-feedback/stream`,
        { token, timeoutMs: TIMEOUT_MS },
      );

      const done = res.donePayload || null;
      const isCached = Boolean(done && done.cached === true);
      const valid = Boolean(res.ok && done && done.content && !isCached);

      const sample = {
        run: i,
        attemptId,
        ok: valid,
        status: res.status,
        durationMs: Number(res.durationMs.toFixed(1)),
        firstTokenMs: res.firstTokenMs !== null ? Number(res.firstTokenMs.toFixed(1)) : null,
        cached: isCached,
        timedOut: res.timedOut,
        error: valid
          ? null
          : isCached
            ? "Trả bản cache (attemptId đã từng xin nhận xét trước đó)"
            : res.error || "Thiếu nội dung nhận xét",
      };
      samples.push(sample);
      logProgress(
        `[${i}/${RUNS}] attempt=${attemptId} | HTTP ${sample.status} | đầu=${sample.firstTokenMs ?? "-"} ms | đủ=${sample.durationMs} ms | ${sample.ok ? "OK" : `LỖI: ${sample.error}`}`,
      );

      if (i < RUNS && DELAY_MS > 0) await sleep(DELAY_MS);
    }
  } finally {
    await browser.close();
  }

  const stats = computeStats(samples);
  const checks = [
    {
      label: "Thời gian nhận đủ nhận xét AI (p95)",
      threshold: `≤ ${fmtSec(P95_LIMIT_MS)} (${P95_LIMIT_MS} ms)`,
      actual: `${fmtSec(stats.p95Ms)} (${fmtMs(stats.p95Ms)})`,
      passed: stats.p95Ms !== null && stats.p95Ms <= P95_LIMIT_MS,
    },
    {
      label: "Tỉ lệ lỗi / quá thời gian chờ",
      threshold: `≤ ${fmtPct(ERROR_LIMIT)}`,
      actual: `${fmtPct(stats.errorRate)} (${stats.failCount}/${stats.total})`,
      passed: stats.errorRate <= ERROR_LIMIT,
    },
  ];

  const passed = writeAiReport({
    feature: "shadowing_feedback",
    title: `Nhận xét AI cho lượt đọc Shadowing (${RUNS} lượt tuần tự, SSE)`,
    measuredAt,
    stats,
    checks,
    extraSummary: [
      `- **Nguồn attemptId:** ${providedIds.length >= RUNS ? "Tái sử dụng danh sách attemptId chưa có nhận xét" : "Tạo mới lượt đọc trước mỗi lần đo (chỉ bấm giờ riêng SSE ai-feedback/stream)"}`,
    ],
    perRunHeaders: ["Lượt", "attemptId", "HTTP", "Token đầu (ms)", "Nhận đủ (ms)", "Kết quả"],
    perRunRows: samples.map((s) => [
      s.run,
      s.attemptId,
      s.status,
      s.firstTokenMs ?? "—",
      s.durationMs,
      s.ok ? "Đạt" : `Lỗi: ${s.error}`,
    ]),
    rawSamples: samples,
  });

  process.exit(passed ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
