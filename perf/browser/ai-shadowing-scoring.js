#!/usr/bin/env node
/**
 * Kịch bản đo chỉ tiêu cam kết AI #1 & KPI-02 — Thời gian chấm phát âm Shadowing (UC-SH-01/02, F-09).
 *
 * Ngưỡng Bản cam kết (Mục 3, AI & Mục 2, KPI-02):
 * - Đo từ trình duyệt, tuần tự >= 20 lượt (cách nhau mặc định 3,5 giây để dưới giới hạn 20 lượt/phút và Azure F0)
 * - p95 <= 15 giây (15000 ms); báo cáo thêm đối chiếu mốc KPI-02 (<= 5 giây)
 * - Tỉ lệ lỗi / timeout <= 2%
 *
 * Biến môi trường:
 * - SITE_URL (mặc định https://www.lingualoop.tech), BASE_URL (mặc định <SITE_URL>/api/v1)
 * - PERF_EMAIL, PERF_PASSWORD (bắt buộc — tài khoản học viên đã bật đồng ý gửi giọng cho AI)
 * - PERF_AUDIO_PATH (tệp .wav PCM 16kHz mono; mặc định dùng perf/fixtures/sample-speech.wav có sẵn trong repo)
 * - PERF_LESSON_ID, PERF_SENTENCE_ID (tùy chọn; để trống sẽ tự chọn bài mở khóa và câu đầu tiên)
 * - AI_RUNS (mặc định 20), AI_DELAY_MS (mặc định 3500), AI_TIMEOUT_MS (mặc định 30000)
 * - REPORT_MD, REPORT_JSON (tùy chọn — REPORT_JSON còn lưu danh sách attemptIds để dùng tiếp cho ai-shadowing-feedback.js)
 */
"use strict";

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
  discoverLessonAndSentences,
  resolveAudioFile,
  writeAiReport,
} = require("./lib/ai-runner");

const RUNS = Number(process.env.AI_RUNS || 20);
const DELAY_MS = Number(process.env.AI_DELAY_MS || 3500);
const TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS || 30_000);
const P95_LIMIT_MS = Number(process.env.AI_P95_LIMIT_MS || 15_000);
const KPI02_LIMIT_MS = 5_000;
const ERROR_LIMIT = Number(process.env.AI_ERROR_LIMIT || 0.02);

async function main() {
  const { email, password } = requireCredentials();
  const audio = resolveAudioFile();
  const measuredAt = new Date().toISOString();

  const { browser, page, token } = await openBrowserWithApiAuth({
    siteUrl: SITE_URL,
    apiBase: API_BASE,
    email,
    password,
  });

  const samples = [];
  let lessonId = process.env.PERF_LESSON_ID || "";
  let sentence = null;

  try {
    const discovered = await discoverLessonAndSentences(page, API_BASE, token, {
      lessonId,
      sentenceId: process.env.PERF_SENTENCE_ID || "",
    });
    lessonId = discovered.lessonId;
    sentence = discovered.sentence;
    logProgress(`Bắt đầu đo ${RUNS} lượt chấm phát âm trên bài ${lessonId}, câu ${sentence.id} (audio: ${audio.filename}) ...`);

    const url = `${API_BASE}/sentences/${sentence.id}/shadowing-attempts`;
    for (let i = 1; i <= RUNS; i += 1) {
      const res = await browserUploadAudio(page, url, {
        token,
        audioBase64: audio.base64,
        filename: audio.filename,
        timeoutMs: TIMEOUT_MS,
      });

      const data = res.json && res.json.data ? res.json.data : null;
      const valid = res.ok && data !== null && typeof data.attemptId === "number" && typeof data.score === "number";
      const sample = {
        run: i,
        ok: valid,
        status: res.status,
        durationMs: Number(res.durationMs.toFixed(1)),
        attemptId: data ? data.attemptId : null,
        score: data ? data.score : null,
        timedOut: res.timedOut,
        error: valid ? null : res.error || "Thiếu attemptId/score trong phản hồi",
      };
      samples.push(sample);
      logProgress(
        `[${i}/${RUNS}] HTTP ${sample.status} | ${sample.durationMs} ms | attempt=${sample.attemptId ?? "-"} | score=${sample.score !== null ? sample.score.toFixed(1) : "-"} | ${sample.ok ? "OK" : `LỖI: ${sample.error}`}`,
      );

      if (i < RUNS && DELAY_MS > 0) await sleep(DELAY_MS);
    }
  } finally {
    await browser.close();
  }

  const stats = computeStats(samples);
  const attemptIds = samples.filter((s) => s.attemptId !== null).map((s) => s.attemptId);

  const checks = [
    {
      label: "Thời gian chấm phát âm (p95, mục AI)",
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
    {
      label: "Tham chiếu KPI-02 (mục tiêu ≤ 5 giây, log backend)",
      threshold: `≤ ${fmtSec(KPI02_LIMIT_MS)} (tham chiếu)`,
      actual: `${fmtSec(stats.p95Ms)} (đo từ trình duyệt, gồm RTT mạng)`,
      passed: true,
    },
  ];

  const passed = writeAiReport({
    feature: "shadowing_scoring",
    title: `Chấm phát âm Shadowing (${RUNS} lượt tuần tự)`,
    measuredAt,
    stats,
    checks,
    extraSummary: [
      `- **Bài học / Câu đo:** \`${lessonId}\` / \`${sentence ? sentence.id : "n/a"}\``,
      `- **Tệp ghi âm mẫu:** \`${audio.filename}\` (${audio.sizeBytes} bytes), giãn cách ${DELAY_MS} ms/lượt`,
    ],
    perRunHeaders: ["Lượt", "HTTP", "Thời gian (ms)", "attemptId", "Điểm", "Kết quả"],
    perRunRows: samples.map((s) => [
      s.run,
      s.status,
      s.durationMs,
      s.attemptId ?? "—",
      s.score !== null ? s.score.toFixed(1) : "—",
      s.ok ? "Đạt" : `Lỗi: ${s.error}`,
    ]),
    rawSamples: samples,
    extraJson: { lessonId, sentenceId: sentence ? sentence.id : null, attemptIds },
  });

  process.exit(passed ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
