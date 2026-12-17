#!/usr/bin/env node
/**
 * Độ chính xác gợi ý bản dịch trên bộ mẫu (Bản cam kết, Mục 3, AI): >= 90%.
 *
 * Bộ mẫu: 30 câu tiếng Anh cố định, một người ngoài nhóm chấm. Câu đạt khi bản dịch đúng nghĩa, dùng được ngay
 * hoặc chỉ cần sửa nhỏ. `rating` nhận `good`, `minor` (sửa nhỏ) hoặc `wrong`; `good` và `minor` là đạt.
 *
 *   node perf/accuracy/translation-accuracy.js collect   (cần PERF_TEACHER_EMAIL, PERF_TEACHER_PASSWORD, PERF_TEACHER_LESSON_ID; điền sentenceId trước bằng fill-translation-ids.js)
 *   node perf/accuracy/translation-accuracy.js score
 */
"use strict";
const { SITE_URL, API_BASE, requireCredentials, logProgress, openBrowserWithApiAuth, browserJsonFetch } = require("../browser/lib/ai-runner");
const { loadDataset, saveDataset, filled, requireReady, applyLimit, writeAccuracyReport } = require("./lib/common");

const NAME = "translation";
const THRESHOLD = 0.9;
const RATINGS = ["good", "minor", "wrong"];

const prepared = (it) => filled(it.textEn) && filled(it.sentenceId);
const rated = (it) => prepared(it) && it.ai && filled(it.ai.textVi) && RATINGS.includes(it.rating);

async function collect() {
  const dataset = loadDataset(NAME);
  const items = applyLimit(requireReady(NAME, dataset, prepared, "collect"));
  const lessonId = process.env.PERF_TEACHER_LESSON_ID;
  if (!lessonId) { console.error("Cần PERF_TEACHER_LESSON_ID: bài học của giáo viên chứa đúng 30 câu trong bộ mẫu (khớp sentenceId)."); process.exit(2); }
  const { email, password } = requireCredentials("PERF_TEACHER_EMAIL", "PERF_TEACHER_PASSWORD");
  const { browser, page, token } = await openBrowserWithApiAuth({ siteUrl: SITE_URL, apiBase: API_BASE, email, password });
  try {
    const res = await browserJsonFetch(page, `${API_BASE}/teacher/lessons/${lessonId}/suggestions`, {
      method: "POST", token, timeoutMs: 180_000,
      body: { sentences: items.map((it) => ({ id: it.sentenceId, textEn: it.textEn })), translation: true, ipa: false },
    });
    const data = res.json && res.json.data ? res.json.data : null;
    if (!res.ok || !data) throw new Error(`Gợi ý dịch lỗi: HTTP ${res.status} ${res.error || ""}`);
    logProgress(`Outcome ${data.translationOutcome}, ${data.translatedCount}/${items.length} câu có gợi ý.`);
    for (const it of items) {
      const hit = data.sentences.find((s) => s.id === it.sentenceId);
      it.ai = { textVi: hit ? hit.textVi : null, collectedAt: new Date().toISOString() };
    }
    saveDataset(NAME, dataset);
  } finally {
    await browser.close();
  }
}

function score() {
  const dataset = loadDataset(NAME);
  const items = requireReady(NAME, dataset, rated, "score");
  let ok = 0;
  const rows = items.map((it) => {
    const pass = it.rating !== "wrong";
    if (pass) ok += 1;
    return [it.id, it.textEn, it.ai.textVi, { good: "Dùng ngay", minor: "Sửa nhỏ", wrong: "Sai nghĩa" }[it.rating], pass ? "Đạt" : "Không đạt"];
  });
  return writeAccuracyReport({
    name: NAME,
    title: "Gợi ý bản dịch trên bộ mẫu",
    unit: "Câu",
    threshold: THRESHOLD,
    numerator: ok,
    denominator: items.length,
    source: "Bản dịch AI thật (POST /teacher/lessons/{id}/suggestions), người ngoài nhóm chấm",
    notes: [`**Người chấm (ngoài nhóm):** ${dataset.ratedBy || "chưa ghi"}`],
    headers: ["Câu", "Tiếng Anh", "Bản dịch AI", "Đánh giá", "Kết quả"],
    rows,
  });
}

const cmd = process.argv[2];
if (cmd === "collect") collect().catch((e) => { console.error(e); process.exit(1); });
else if (cmd === "score") process.exit(score() ? 0 : 1);
else { console.error("Dùng: node perf/accuracy/translation-accuracy.js collect|score"); process.exit(2); }
