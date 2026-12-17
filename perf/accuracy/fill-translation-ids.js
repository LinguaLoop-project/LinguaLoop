#!/usr/bin/env node
/**
 * Điền sentenceId của một bài học giáo viên vào bộ mẫu dịch (datasets/translation.json).
 * Backend chỉ yêu cầu id thuộc bài của giáo viên; nội dung câu lấy từ textEn trong bộ mẫu.
 *
 *   $env:PERF_TEACHER_EMAIL / PERF_TEACHER_PASSWORD / PERF_TEACHER_LESSON_ID  (SITE_URL tùy chọn)
 *   node perf/accuracy/fill-translation-ids.js          # ghi vào bộ mẫu
 *   node perf/accuracy/fill-translation-ids.js --dry    # chỉ in, không ghi
 *
 * Mục đã có sentenceId (khác TODO) được giữ nguyên. Bộ mẫu đã khóa ("frozen": true) bị từ chối.
 */
"use strict";
const { SITE_URL, API_BASE, requireCredentials, logProgress, openBrowserWithApiAuth, browserJsonFetch } = require("../browser/lib/ai-runner");
const { loadDataset, saveDataset, filled, REQUIRED_SIZE } = require("./lib/common");

const NAME = "translation";
const dry = process.argv.includes("--dry");

async function main() {
  const lessonId = process.env.PERF_TEACHER_LESSON_ID;
  if (!lessonId) { console.error("Cần PERF_TEACHER_LESSON_ID (id bài học của giáo viên, có ít nhất 30 câu)."); process.exit(2); }
  const dataset = loadDataset(NAME);
  if (dataset.frozen) { console.error("Bộ mẫu đã khóa (frozen = true), không ghi đè sentenceId."); process.exit(2); }

  const { email, password } = requireCredentials("PERF_TEACHER_EMAIL", "PERF_TEACHER_PASSWORD");
  const { browser, page, token } = await openBrowserWithApiAuth({ siteUrl: SITE_URL, apiBase: API_BASE, email, password });
  let sentences = [];
  try {
    const res = await browserJsonFetch(page, `${API_BASE}/teacher/lessons/${lessonId}`, { token });
    const detail = res.json && res.json.data ? res.json.data : null;
    if (!res.ok || !detail) throw new Error(`Không đọc được bài ${lessonId}: HTTP ${res.status} ${res.error || ""}`);
    sentences = Array.isArray(detail.sentences) ? detail.sentences : [];
    logProgress(`Bài "${detail.title || lessonId}" có ${sentences.length} câu.`);
  } finally {
    await browser.close();
  }

  const pending = dataset.items.filter((it) => !filled(it.sentenceId));
  const used = new Set(dataset.items.filter((it) => filled(it.sentenceId)).map((it) => it.sentenceId));
  const free = sentences.filter((s) => !used.has(s.id));
  if (free.length < pending.length) {
    console.error(`Bài chỉ còn ${free.length} câu chưa dùng, cần ${pending.length} (bộ mẫu cần ${REQUIRED_SIZE} câu). Chọn bài có nhiều câu hơn.`);
    process.exit(3);
  }
  pending.forEach((it, i) => { it.sentenceId = free[i].id; });
  pending.forEach((it) => console.log(`${it.id}  ${it.sentenceId}`));
  if (dry) { console.log("--dry: chưa ghi tệp."); return; }
  dataset.lessonId = lessonId;
  saveDataset(NAME, dataset);
  console.log(`Đã ghi ${pending.length} sentenceId và lessonId vào datasets/${NAME}.json`);
}

main().catch((e) => { console.error(e); process.exit(1); });
