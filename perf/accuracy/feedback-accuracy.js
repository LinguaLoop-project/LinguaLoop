#!/usr/bin/env node
/**
 * Độ chính xác nhận xét AI cho lượt đọc trên bộ mẫu (Bản cam kết, Mục 3, AI): >= 80%.
 *
 * Bộ mẫu: 30 lượt đọc, mỗi lượt có một lỗi phát âm chính ghi sẵn trong `mainError` TRƯỚC khi chấm.
 * Nhận xét đạt khi nêu đúng lỗi đó (`ratings.namesMainError`) và gợi ý cách sửa phù hợp (`ratings.suggestsFix`).
 * Hai đánh giá này do người điền sau khi đọc trường `ai.content` mà `collect` ghi ra.
 *
 *   node perf/accuracy/feedback-accuracy.js collect   (cần PERF_EMAIL, PERF_PASSWORD; mỗi mục trừ credit AI)
 *   node perf/accuracy/feedback-accuracy.js score
 */
"use strict";
const fs = require("fs");
const { SITE_URL, API_BASE, requireCredentials, logProgress, sleep, openBrowserWithApiAuth, browserUploadAudio, browserSsePost } = require("../browser/lib/ai-runner");
const { loadDataset, saveDataset, audioPath, hasAudio, filled, requireReady, applyLimit, writeAccuracyReport } = require("./lib/common");

const NAME = "shadowing-feedback";
const THRESHOLD = 0.8;
const DELAY_MS = Number(process.env.AI_DELAY_MS || 3500);

const prepared = (it) => filled(it.sentenceId) && hasAudio(it) && it.mainError && filled(it.mainError.description);
const rated = (it) => prepared(it) && it.ai && filled(it.ai.content) && typeof it.ratings?.namesMainError === "boolean" && typeof it.ratings?.suggestsFix === "boolean";

async function collect() {
  const dataset = loadDataset(NAME);
  const items = applyLimit(requireReady(NAME, dataset, prepared, "collect"));
  const { email, password } = requireCredentials();
  const { browser, page, token } = await openBrowserWithApiAuth({ siteUrl: SITE_URL, apiBase: API_BASE, email, password });
  try {
    for (const [i, item] of items.entries()) {
      const base64 = fs.readFileSync(audioPath(item)).toString("base64");
      const up = await browserUploadAudio(page, `${API_BASE}/sentences/${item.sentenceId}/shadowing-attempts`, {
        token, audioBase64: base64, filename: item.audioFile, timeoutMs: 30_000,
      });
      const attempt = up.json && up.json.data ? up.json.data : null;
      if (!up.ok || !attempt || !attempt.attemptId) {
        item.ai = { error: `Tạo lượt đọc lỗi: HTTP ${up.status}`, collectedAt: new Date().toISOString() };
        logProgress(`[${i + 1}/${items.length}] ${item.id}: ${item.ai.error}`);
      } else {
        await sleep(500);
        const sse = await browserSsePost(page, `${API_BASE}/shadowing-attempts/${attempt.attemptId}/ai-feedback/stream`, { token, timeoutMs: 60_000 });
        const done = sse.donePayload || null;
        item.ai = done && done.content
          ? { attemptId: attempt.attemptId, overall: attempt.overallScore, recognizedText: attempt.recognizedText, words: (attempt.words || []).map((w) => ({ position: w.position, word: w.word, accuracy: w.accuracy, outcome: w.outcome })), content: done.content, cached: Boolean(done.cached), collectedAt: new Date().toISOString() }
          : { attemptId: attempt.attemptId, error: sse.error || "Thiếu nội dung nhận xét", collectedAt: new Date().toISOString() };
        logProgress(`[${i + 1}/${items.length}] ${item.id}: ${item.ai.error ? `LỖI ${item.ai.error}` : `${item.ai.content.length} ký tự`}`);
      }
      saveDataset(NAME, dataset);
      if (i < items.length - 1) await sleep(DELAY_MS);
    }
  } finally {
    await browser.close();
  }
}

function score() {
  const dataset = loadDataset(NAME);
  const items = requireReady(NAME, dataset, rated, "score");
  let ok = 0;
  const rows = items.map((it) => {
    const pass = it.ratings.namesMainError && it.ratings.suggestsFix;
    if (pass) ok += 1;
    return [it.id, it.mainError.description, it.ratings.namesMainError ? "Có" : "Không", it.ratings.suggestsFix ? "Có" : "Không", pass ? "Đạt" : "Không đạt"];
  });
  return writeAccuracyReport({
    name: NAME,
    title: "Nhận xét AI cho lượt đọc trên bộ mẫu",
    unit: "Nhận xét",
    threshold: THRESHOLD,
    numerator: ok,
    denominator: items.length,
    source: "Nhận xét AI thật (SSE ai-feedback/stream), người đánh giá đối chiếu với lỗi chính ghi sẵn",
    notes: [`**Người đánh giá:** ${dataset.ratedBy || "chưa ghi"}`],
    headers: ["Lượt", "Lỗi chính ghi sẵn", "Nêu đúng lỗi", "Gợi ý cách sửa phù hợp", "Kết quả"],
    rows,
  });
}

const cmd = process.argv[2];
if (cmd === "collect") collect().catch((e) => { console.error(e); process.exit(1); });
else if (cmd === "score") process.exit(score() ? 0 : 1);
else { console.error("Dùng: node perf/accuracy/feedback-accuracy.js collect|score"); process.exit(2); }
