#!/usr/bin/env node
/**
 * Kịch bản đo chỉ tiêu cam kết AI #4 — Thời gian phiên gia sư AI theo câu bắt đầu nói (UC-AI-02, F-12).
 *
 * Ngưỡng Bản cam kết (Mục 3, AI):
 * - Tỉ lệ phiên gia sư theo câu nói câu đầu tiên trong vòng 15 giây kể từ lúc tạo phiên >= 95%
 * - Đo trên trình duyệt Chromium thật (dùng mic giả của Chromium), tuần tự >= 20 phiên
 *
 * Cách đo:
 * - Đăng nhập UI tại /auth/login -> mở trang /student/shadowing/<lessonId>?sentence=<sentenceId> (tự tạo 1 lượt chấm shadowing nếu bài chưa có lượt nào)
 * - Mỗi lượt bấm nút "Hỏi gia sư", bắt mốc t0 khi trình duyệt gửi `POST /api/v1/tutor/sessions`,
 *   bắt mốc t1 khi TutorSessionController gửi `POST /api/v1/tutor/sessions/{id}/started` (thời điểm gia sư phát
 *   câu đầu tiên từ Gemini Live), sau đó bấm "Tiếp tục bài" để đóng phiên sạch trước khi đo phiên kế tiếp.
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
  openBrowserWithUiLogin,
  browserJsonFetch,
  browserUploadAudio,
  discoverLessonAndSentences,
  resolveAudioFile,
  writeAiReport,
} = require("./lib/ai-runner");

const RUNS = Number(process.env.AI_RUNS || 20);
const DELAY_MS = Number(process.env.AI_DELAY_MS || 2500);
const START_LIMIT_MS = Number(process.env.TUTOR_START_LIMIT_MS || 15_000);
const HARD_TIMEOUT_MS = Number(process.env.AI_TIMEOUT_MS || 25_000);
const SUCCESS_RATE_LIMIT = Number(process.env.TUTOR_RATE_LIMIT || 0.95);

async function ensureLessonHasAttempt(page, apiBase, token, lessonId, sentenceId) {
  const latest = await browserJsonFetch(page, `${apiBase}/lessons/${lessonId}/shadowing-attempts/latest`, { token });
  const list = latest.json && Array.isArray(latest.json.data) ? latest.json.data : [];
  if (list.length > 0 && list[0].sentenceId) return list[0].sentenceId;

  const audio = resolveAudioFile();
  const res = await browserUploadAudio(page, `${apiBase}/sentences/${sentenceId}/shadowing-attempts`, {
    token,
    audioBase64: audio.base64,
    filename: audio.filename,
    timeoutMs: 30_000,
  });
  if (!res.ok) {
    throw new Error(`Không thể tạo lượt chấm mẫu trước khi mở gia sư: HTTP ${res.status} — ${res.error}`);
  }
  return sentenceId;
}

async function dismissTutorAskIfVisible(page) {
  const selfStudyBtn = page.getByRole("button", { name: /Tự học|Self-study/i }).first();
  if (await selfStudyBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
    await selfStudyBtn.click();
    await sleep(300);
  }
}

async function closeTutorPanel(page) {
  const closeBtn = page.getByRole("button", { name: /Tiếp tục bài|Continue lesson|Quay lại bài|Đóng/i }).first();
  if (await closeBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
    await closeBtn.click();
    await sleep(600);
  }
}

async function main() {
  const { email, password } = requireCredentials();
  const measuredAt = new Date().toISOString();

  const { browser, page, token } = await openBrowserWithUiLogin({
    siteUrl: SITE_URL,
    apiBase: API_BASE,
    email,
    password,
    withFakeMic: true,
  });

  const samples = [];
  let lessonId = process.env.PERF_LESSON_ID || "";

  try {
    const discovered = await discoverLessonAndSentences(page, API_BASE, token, {
      lessonId,
      sentenceId: process.env.PERF_SENTENCE_ID || "",
    });
    lessonId = discovered.lessonId;

    const attemptedSentenceId = await ensureLessonHasAttempt(page, API_BASE, token, lessonId, discovered.sentence.id);
    const shadowingUrl = `${SITE_URL}/student/shadowing/${lessonId}?sentence=${attemptedSentenceId}`;

    await page.goto(shadowingUrl, { waitUntil: "networkidle", timeout: 30_000 });
    await dismissTutorAskIfVisible(page);

    const askTutorBtn = page.getByRole("button", { name: /Hỏi gia sư|Ask tutor/i }).first();
    await askTutorBtn.waitFor({ state: "visible", timeout: 15_000 });
    logProgress(`Đã mở /student/shadowing/${lessonId}?sentence=${attemptedSentenceId}, bắt đầu đo ${RUNS} phiên gia sư AI ...`);

    for (let i = 1; i <= RUNS; i += 1) {
      let createStartedAt = null;
      let createSessionId = null;

      const onRequest = (req) => {
        if (req.method() === "POST" && /\/tutor\/sessions$/.test(new URL(req.url()).pathname)) {
          createStartedAt = Date.now();
        }
      };
      page.on("request", onRequest);

      const createRespPromise = page
        .waitForResponse(
          (resp) => resp.request().method() === "POST" && /\/tutor\/sessions$/.test(new URL(resp.url()).pathname),
          { timeout: HARD_TIMEOUT_MS },
        )
        .catch(() => null);

      const startedReqPromise = page
        .waitForRequest(
          (req) => req.method() === "POST" && /\/tutor\/sessions\/[^/]+\/started$/.test(new URL(req.url()).pathname),
          { timeout: HARD_TIMEOUT_MS },
        )
        .catch(() => null);

      const clickAt = Date.now();
      await askTutorBtn.click();

      const createResp = await createRespPromise;
      const t0 = createStartedAt || clickAt;

      let ok = false;
      let durationMs = Date.now() - t0;
      let error = null;

      if (!createResp || !createResp.ok()) {
        const status = createResp ? createResp.status() : 0;
        error = `Tạo phiên thất bại (HTTP ${status})`;
      } else {
        const createJson = await createResp.json().catch(() => null);
        createSessionId = createJson && createJson.data ? createJson.data.sessionId : null;
        const startedReq = await startedReqPromise;
        durationMs = Date.now() - t0;
        if (startedReq) {
          ok = true;
        } else {
          error = `Gia sư không bắt đầu nói trong ${HARD_TIMEOUT_MS} ms`;
        }
      }

      page.off("request", onRequest);

      const withinLimit = ok && durationMs <= START_LIMIT_MS;
      const sample = {
        run: i,
        sessionId: createSessionId,
        ok,
        withinLimit,
        durationMs: Number(durationMs.toFixed(1)),
        timedOut: !ok,
        error,
      };
      samples.push(sample);
      logProgress(
        `[${i}/${RUNS}] session=${createSessionId ? createSessionId.slice(0, 8) : "-"} | ${sample.durationMs} ms | <=15s: ${withinLimit ? "Có" : "Không"} | ${ok ? "OK" : `LỖI: ${error}`}`,
      );

      await closeTutorPanel(page);
      if (i < RUNS) {
        if (!(await askTutorBtn.isVisible({ timeout: 5000 }).catch(() => false))) {
          await page.goto(shadowingUrl, { waitUntil: "networkidle", timeout: 30_000 });
          await dismissTutorAskIfVisible(page);
          await askTutorBtn.waitFor({ state: "visible", timeout: 15_000 });
        }
        if (DELAY_MS > 0) await sleep(DELAY_MS);
      }
    }
  } finally {
    await browser.close();
  }

  const stats = computeStats(samples);
  const withinCount = samples.filter((s) => s.withinLimit).length;
  const withinRate = samples.length > 0 ? withinCount / samples.length : 0;

  const checks = [
    {
      label: `Tỉ lệ phiên gia sư bắt đầu nói trong ≤ ${fmtSec(START_LIMIT_MS)}`,
      threshold: `≥ ${fmtPct(SUCCESS_RATE_LIMIT)}`,
      actual: `${fmtPct(withinRate)} (${withinCount}/${samples.length})`,
      passed: withinRate >= SUCCESS_RATE_LIMIT,
    },
    {
      label: "Thời gian bắt đầu nói p95 (báo cáo bổ sung)",
      threshold: `≤ ${fmtSec(START_LIMIT_MS)}`,
      actual: `${fmtSec(stats.p95Ms)} (${fmtMs(stats.p95Ms)})`,
      passed: stats.p95Ms !== null && stats.p95Ms <= START_LIMIT_MS,
    },
  ];

  const passed = writeAiReport({
    feature: "tutor_session",
    title: `Phiên gia sư AI theo câu bắt đầu nói (${RUNS} phiên tuần tự, Gemini Live)`,
    measuredAt,
    stats,
    checks,
    extraSummary: [
      `- **Bài học đo:** \`${lessonId}\` (trang \`/student/shadowing/${lessonId}\`)`,
      `- **Số phiên nói câu đầu ≤ ${START_LIMIT_MS} ms:** ${withinCount}/${samples.length} (${fmtPct(withinRate)})`,
    ],
    perRunHeaders: ["Phiên", "sessionId", "Thời gian nói câu đầu (ms)", "Trong ≤ 15s", "Kết quả"],
    perRunRows: samples.map((s) => [
      s.run,
      s.sessionId ? `\`${s.sessionId.slice(0, 8)}...\`` : "—",
      s.durationMs,
      s.withinLimit ? "Có" : "Không",
      s.ok ? "Đạt" : `Lỗi: ${s.error}`,
    ]),
    rawSamples: samples,
    extraJson: { lessonId, withinCount, withinRate, startLimitMs: START_LIMIT_MS },
  });

  process.exit(passed ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
