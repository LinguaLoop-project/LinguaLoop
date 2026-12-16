#!/usr/bin/env node
/**
 * Kịch bản đo chỉ tiêu cam kết AI #2 — Thời gian phản hồi khi thực hành với AI theo bài, chế độ chat chữ (UC-AI-01, F-11).
 *
 * Ngưỡng Bản cam kết (Mục 3, AI):
 * - Từ lúc gửi câu trả lời/câu hỏi đến lúc nhận đủ câu trả lời trên trình duyệt; đo tuần tự >= 20 lượt
 * - p95 <= 15 giây (15000 ms), tỉ lệ lỗi / timeout <= 2%
 *
 * Lưu ý nghiệp vụ: mỗi phiên chat chữ có tối đa `maxQuestions` lượt (mặc định 8) và hết hạn sau 15 phút;
 * kịch bản tự động kết thúc phiên cũ và mở phiên mới khi chạm giới hạn để gom đủ 20 lượt đo.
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
  discoverLessonAndSentences,
  writeAiReport,
} = require("./lib/ai-runner");

const RUNS = Number(process.env.AI_RUNS || 20);
const DELAY_MS = Number(process.env.AI_DELAY_MS || 1500);
const TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS || 30_000);
const P95_LIMIT_MS = Number(process.env.AI_P95_LIMIT_MS || 15_000);
const ERROR_LIMIT = Number(process.env.AI_ERROR_LIMIT || 0.02);

const SAMPLE_ANSWERS = [
  "I think the speaker is describing an important daily experience from the video.",
  "Yes, the main idea is about understanding people better over time.",
  "In the video, they mention a memorable moment that changed their perspective.",
  "I agree with that point because it happens often in everyday life.",
  "They felt surprised at first, then realized what really mattered.",
  "Another detail from the lesson is how communication helps solve misunderstandings.",
  "If I were in that situation, I would try to listen carefully and stay calm.",
  "Overall, the lesson teaches us to appreciate simple moments with others.",
];

async function main() {
  const { email, password } = requireCredentials();
  const measuredAt = new Date().toISOString();

  const { browser, page, token } = await openBrowserWithApiAuth({
    siteUrl: SITE_URL,
    apiBase: API_BASE,
    email,
    password,
  });

  const samples = [];
  let lessonId = process.env.PERF_LESSON_ID || "";
  let sessionId = null;
  let sessionCount = 0;

  async function openNewSession() {
    const res = await browserJsonFetch(page, `${API_BASE}/lessons/${lessonId}/ai-chat/sessions`, {
      method: "POST",
      token,
      timeoutMs: TIMEOUT_MS,
    });
    const turn = res.json && res.json.data ? res.json.data : null;
    if (!res.ok || !turn || !turn.session || !turn.session.id) {
      throw new Error(`Không mở được phiên chat chữ: HTTP ${res.status} — ${res.error || res.rawText}`);
    }
    sessionCount += 1;
    sessionId = turn.session.id;
    return turn.session;
  }

  async function finishCurrentSession() {
    if (!sessionId) return;
    await browserJsonFetch(page, `${API_BASE}/lessons/${lessonId}/ai-chat/sessions/${sessionId}/finish`, {
      method: "POST",
      token,
      timeoutMs: TIMEOUT_MS,
    }).catch(() => {});
    sessionId = null;
  }

  try {
    const discovered = await discoverLessonAndSentences(page, API_BASE, token, { lessonId });
    lessonId = discovered.lessonId;
    logProgress(`Bắt đầu đo ${RUNS} lượt chat chữ AI trên bài ${lessonId} ...`);

    let session = await openNewSession();
    logProgress(`Đã mở phiên chat #${sessionCount} (${sessionId}).`);

    for (let i = 1; i <= RUNS; i += 1) {
      if (!session || session.status !== "active" || session.answered >= session.maxQuestions) {
        await finishCurrentSession();
        if (DELAY_MS > 0) await sleep(DELAY_MS);
        session = await openNewSession();
        logProgress(`Đã mở phiên chat #${sessionCount} (${sessionId}).`);
      }

      const answerText = SAMPLE_ANSWERS[(i - 1) % SAMPLE_ANSWERS.length];
      const res = await browserJsonFetch(
        page,
        `${API_BASE}/lessons/${lessonId}/ai-chat/sessions/${sessionId}/answers`,
        {
          method: "POST",
          token,
          body: { text: answerText },
          timeoutMs: TIMEOUT_MS,
        },
      );

      const turn = res.json && res.json.data ? res.json.data : null;
      const valid = Boolean(res.ok && turn && turn.session && !turn.expired);
      if (turn && turn.session) {
        session = turn.session;
      }

      const sample = {
        run: i,
        sessionNo: sessionCount,
        ok: valid,
        status: res.status,
        durationMs: Number(res.durationMs.toFixed(1)),
        timedOut: res.timedOut,
        error: valid ? null : res.error || (turn && turn.expired ? "Phiên hết hạn" : "Phản hồi không hợp lệ"),
      };
      samples.push(sample);
      logProgress(
        `[${i}/${RUNS}] phiên #${sample.sessionNo} | HTTP ${sample.status} | ${sample.durationMs} ms | ${sample.ok ? "OK" : `LỖI: ${sample.error}`}`,
      );

      if (i < RUNS && DELAY_MS > 0) await sleep(DELAY_MS);
    }

    await finishCurrentSession();
  } finally {
    await browser.close();
  }

  const stats = computeStats(samples);
  const checks = [
    {
      label: "Thời gian phản hồi chat chữ AI (p95)",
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
    feature: "lesson_chat",
    title: `Thực hành với AI theo bài — chat chữ (${RUNS} lượt tuần tự)`,
    measuredAt,
    stats,
    checks,
    extraSummary: [
      `- **Bài học đo:** \`${lessonId}\` (tổng số phiên đã mở: ${sessionCount})`,
    ],
    perRunHeaders: ["Lượt", "Phiên", "HTTP", "Thời gian (ms)", "Kết quả"],
    perRunRows: samples.map((s) => [
      s.run,
      s.sessionNo,
      s.status,
      s.durationMs,
      s.ok ? "Đạt" : `Lỗi: ${s.error}`,
    ]),
    rawSamples: samples,
    extraJson: { lessonId, sessionCount },
  });

  process.exit(passed ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
