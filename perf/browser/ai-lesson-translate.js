#!/usr/bin/env node
/**
 * Kịch bản đo chỉ tiêu cam kết AI #5 — Thời gian và tỉ lệ gợi ý bản dịch khi soạn bài (UC-BH-10, F-18).
 *
 * Ngưỡng Bản cam kết (Mục 3, AI):
 * - Từ lúc chọn "Tạo gợi ý" cho 20 câu đến lúc các ô được điền (`POST /api/v1/teacher/lessons/{lessonId}/suggestions`)
 * - p95 <= 3 phút (180000 ms), đo tuần tự >= 20 lượt trên trình duyệt
 * - Tỉ lệ câu nhận được gợi ý bản dịch >= 95% (tổng câu có bản dịch / tổng câu đã gửi)
 * - Tỉ lệ lỗi / timeout <= 2%
 *
 * Lưu ý: endpoint `/suggestions` chỉ trả bản dịch gợi ý cho UI điền vào ô, KHÔNG ghi đè dữ liệu bài học đã lưu.
 *
 * Biến môi trường:
 * - PERF_TEACHER_EMAIL, PERF_TEACHER_PASSWORD (tài khoản giáo viên hoặc quản trị viên sở hữu bài học)
 * - PERF_TEACHER_LESSON_ID (tùy chọn; để trống sẽ tự chọn bài của giáo viên có >= 20 câu)
 * - SENTENCE_BATCH_SIZE (mặc định 20), AI_RUNS (mặc định 20), AI_DELAY_MS (mặc định 2000)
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
  browserJsonFetch,
  writeAiReport,
} = require("./lib/ai-runner");

const RUNS = Number(process.env.AI_RUNS || 20);
const BATCH_SIZE = Number(process.env.SENTENCE_BATCH_SIZE || 20);
const DELAY_MS = Number(process.env.AI_DELAY_MS || 2000);
const TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS || 210_000);
const P95_LIMIT_MS = Number(process.env.AI_P95_LIMIT_MS || 180_000);
const FILL_RATE_LIMIT = Number(process.env.AI_FILL_RATE_LIMIT || 0.95);
const ERROR_LIMIT = Number(process.env.AI_ERROR_LIMIT || 0.02);

async function discoverTeacherLesson(page, apiBase, token, explicitLessonId) {
  let lessonId = explicitLessonId;
  if (!lessonId) {
    const res = await browserJsonFetch(page, `${apiBase}/teacher/lessons?page=0`, { token });
    const items = res.json && res.json.data && Array.isArray(res.json.data.items) ? res.json.data.items : [];
    const candidate = items.find((it) => !it.deletedAt && Number(it.sentenceCount) >= BATCH_SIZE) || items[0];
    if (!candidate || !candidate.id) {
      throw new Error(
        `Không tìm thấy bài học của giáo viên từ GET /teacher/lessons (HTTP ${res.status}). Hãy truyền PERF_TEACHER_LESSON_ID.`,
      );
    }
    lessonId = candidate.id;
  }

  const detailRes = await browserJsonFetch(page, `${apiBase}/teacher/lessons/${lessonId}`, { token });
  const detail = detailRes.json && detailRes.json.data ? detailRes.json.data : null;
  const sentences = detail && Array.isArray(detail.sentences) ? detail.sentences : [];
  if (sentences.length < BATCH_SIZE) {
    throw new Error(
      `Bài ${lessonId} chỉ có ${sentences.length} câu, cần tối thiểu ${BATCH_SIZE} câu theo Bản cam kết. Hãy chọn bài khác qua PERF_TEACHER_LESSON_ID.`,
    );
  }

  return {
    lessonId,
    title: detail.title || lessonId,
    batch: sentences.slice(0, BATCH_SIZE).map((s) => ({ id: s.id, textEn: s.textEn })),
  };
}

async function main() {
  const { email, password } = requireCredentials("PERF_TEACHER_EMAIL", "PERF_TEACHER_PASSWORD");
  const measuredAt = new Date().toISOString();

  const { browser, page, token } = await openBrowserWithApiAuth({
    siteUrl: SITE_URL,
    apiBase: API_BASE,
    email,
    password,
  });

  const samples = [];
  let lesson = null;

  try {
    lesson = await discoverTeacherLesson(page, API_BASE, token, process.env.PERF_TEACHER_LESSON_ID || "");
    const url = `${API_BASE}/teacher/lessons/${lesson.lessonId}/suggestions`;
    logProgress(`Bắt đầu đo ${RUNS} lượt gợi ý bản dịch (${BATCH_SIZE} câu/lượt) cho bài ${lesson.lessonId} ...`);

    for (let i = 1; i <= RUNS; i += 1) {
      const res = await browserJsonFetch(page, url, {
        method: "POST",
        token,
        body: { sentences: lesson.batch, translation: true, ipa: false },
        timeoutMs: TIMEOUT_MS,
      });

      const data = res.json && res.json.data ? res.json.data : null;
      const translatedCount = data && typeof data.translatedCount === "number" ? data.translatedCount : 0;
      const outcome = data ? data.translationOutcome : null;
      const valid = Boolean(res.ok && data && outcome !== "AI_FAILED" && translatedCount > 0);

      const sample = {
        run: i,
        ok: valid,
        status: res.status,
        durationMs: Number(res.durationMs.toFixed(1)),
        sentCount: lesson.batch.length,
        translatedCount,
        outcome: outcome || "ERROR",
        timedOut: res.timedOut,
        error: valid ? null : res.error || `translationOutcome=${outcome}`,
      };
      samples.push(sample);
      logProgress(
        `[${i}/${RUNS}] HTTP ${sample.status} | ${sample.durationMs} ms | ${sample.translatedCount}/${sample.sentCount} câu | ${sample.outcome} | ${sample.ok ? "OK" : `LỖI: ${sample.error}`}`,
      );

      if (i < RUNS && DELAY_MS > 0) await sleep(DELAY_MS);
    }
  } finally {
    await browser.close();
  }

  const stats = computeStats(samples);
  const totalSent = samples.reduce((sum, s) => sum + s.sentCount, 0);
  const totalTranslated = samples.reduce((sum, s) => sum + s.translatedCount, 0);
  const fillRate = totalSent > 0 ? totalTranslated / totalSent : 0;

  const checks = [
    {
      label: `Thời gian gợi ý bản dịch cho ${BATCH_SIZE} câu (p95)`,
      threshold: `≤ ${fmtSec(P95_LIMIT_MS)} (3 phút)`,
      actual: `${fmtSec(stats.p95Ms)} (${fmtMs(stats.p95Ms)})`,
      passed: stats.p95Ms !== null && stats.p95Ms <= P95_LIMIT_MS,
    },
    {
      label: "Tỉ lệ câu nhận được gợi ý bản dịch",
      threshold: `≥ ${fmtPct(FILL_RATE_LIMIT)}`,
      actual: `${fmtPct(fillRate)} (${totalTranslated}/${totalSent} câu)`,
      passed: fillRate >= FILL_RATE_LIMIT,
    },
    {
      label: "Tỉ lệ yêu cầu lỗi / quá thời gian chờ",
      threshold: `≤ ${fmtPct(ERROR_LIMIT)}`,
      actual: `${fmtPct(stats.errorRate)} (${stats.failCount}/${stats.total})`,
      passed: stats.errorRate <= ERROR_LIMIT,
    },
  ];

  const passed = writeAiReport({
    feature: "lesson_suggest",
    title: `Gợi ý bản dịch AI khi soạn bài (${BATCH_SIZE} câu × ${RUNS} lượt tuần tự)`,
    measuredAt,
    stats,
    checks,
    extraSummary: [
      `- **Bài học đo:** \`${lesson ? lesson.lessonId : "n/a"}\` (${lesson ? lesson.title : "n/a"})`,
      `- **Tổng số câu có gợi ý:** ${totalTranslated}/${totalSent} (${fmtPct(fillRate)})`,
    ],
    perRunHeaders: ["Lượt", "HTTP", "Thời gian (ms)", "Số câu có dịch", "Outcome", "Kết quả"],
    perRunRows: samples.map((s) => [
      s.run,
      s.status,
      s.durationMs,
      `${s.translatedCount}/${s.sentCount}`,
      s.outcome,
      s.ok ? "Đạt" : `Lỗi: ${s.error}`,
    ]),
    rawSamples: samples,
    extraJson: {
      lessonId: lesson ? lesson.lessonId : null,
      batchSize: BATCH_SIZE,
      totalSent,
      totalTranslated,
      fillRate,
    },
  });

  process.exit(passed ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
