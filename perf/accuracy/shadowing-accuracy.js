#!/usr/bin/env node
/**
 * Độ chính xác chấm phát âm Shadowing trên bộ mẫu (Bản cam kết, Mục 3, AI): >= 80%.
 *
 * Bộ mẫu: 30 câu ghi âm có cả từ cố ý đọc sai. Người đánh giá gán nhãn `correct` hoặc `incorrect` cho từng từ TRƯỚC khi xem điểm.
 * Một từ tính là trùng khi kết quả chấm (điểm từ >= 60 là đọc đúng) cùng loại với nhãn.
 *
 *   node perf/accuracy/shadowing-accuracy.js collect   (cần PERF_EMAIL, PERF_PASSWORD, SITE_URL tùy chọn)
 *   node perf/accuracy/shadowing-accuracy.js score
 */
"use strict";
const fs = require("fs");
const { SITE_URL, API_BASE, requireCredentials, logProgress, sleep, openBrowserWithApiAuth, browserUploadAudio } = require("../browser/lib/ai-runner");
const { loadDataset, saveDataset, audioPath, hasAudio, filled, requireReady, applyLimit, writeAccuracyReport } = require("./lib/common");

const NAME = "shadowing";
const PASS_SCORE = Number(process.env.ACC_WORD_PASS_SCORE || 60);
const THRESHOLD = 0.8;
const DELAY_MS = Number(process.env.AI_DELAY_MS || 3500);
const LABELS = ["correct", "incorrect"];

const labelled = (item) =>
  filled(item.sentenceId) && hasAudio(item) && Array.isArray(item.words) && item.words.length > 0 && item.words.every((w) => LABELS.includes(w.label));

async function collect() {
  const dataset = loadDataset(NAME);
  const items = applyLimit(requireReady(NAME, dataset, labelled, "collect"));
  const { email, password } = requireCredentials();
  const { browser, page, token } = await openBrowserWithApiAuth({ siteUrl: SITE_URL, apiBase: API_BASE, email, password });
  try {
    for (const [i, item] of items.entries()) {
      const base64 = fs.readFileSync(audioPath(item)).toString("base64");
      const res = await browserUploadAudio(page, `${API_BASE}/sentences/${item.sentenceId}/shadowing-attempts`, {
        token, audioBase64: base64, filename: item.audioFile, timeoutMs: 30_000,
      });
      const data = res.json && res.json.data ? res.json.data : null;
      if (!res.ok || !data) {
        item.ai = { error: `HTTP ${res.status} ${res.error || ""}`.trim(), collectedAt: new Date().toISOString() };
        logProgress(`[${i + 1}/${items.length}] ${item.id}: LỖI ${item.ai.error}`);
      } else {
        item.ai = {
          attemptId: data.attemptId,
          score: data.score,
          recognizedText: data.recognizedText,
          words: (data.words || []).map((w) => ({ position: w.position, word: w.word, accuracy: w.accuracy, outcome: w.outcome })),
          collectedAt: new Date().toISOString(),
        };
        logProgress(`[${i + 1}/${items.length}] ${item.id}: điểm ${data.score}, ${item.ai.words.length} từ`);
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
  const items = requireReady(NAME, dataset, (it) => labelled(it) && it.ai && Array.isArray(it.ai.words), "score");
  let ok = 0, total = 0;
  let badTotal = 0, badCaught = 0, goodTotal = 0, goodFlagged = 0; // chỉ số phụ: phát hiện từ đọc sai
  const rows = [];
  for (const item of items) {
    let itemOk = 0;
    for (const w of item.words) {
      const ai = item.ai.words.find((x) => x.position === w.position);
      const predicted = ai && ai.accuracy >= PASS_SCORE ? "correct" : "incorrect";
      const match = predicted === w.label;
      total += 1;
      if (w.label === "incorrect") { badTotal += 1; if (predicted === "incorrect") badCaught += 1; }
      else { goodTotal += 1; if (predicted === "incorrect") goodFlagged += 1; }
      if (match) { ok += 1; itemOk += 1; }
      if (!match) rows.push([item.id, w.position, w.word, w.label, predicted, ai ? ai.accuracy : "không có", "Lệch"]);
    }
    rows.push([item.id, "—", "(tổng câu)", "—", "—", "—", `${itemOk}/${item.words.length} từ trùng`]);
  }
  return writeAccuracyReport({
    name: NAME,
    title: "Chấm phát âm Shadowing trên bộ mẫu",
    unit: "Từ",
    threshold: THRESHOLD,
    numerator: ok,
    denominator: total,
    source: "Điểm từ do Azure Speech trả về qua API shadowing-attempts, đối chiếu nhãn từng từ có sẵn từ lúc tạo bản ghi (trước khi chấm)",
    notes: [
      `**Số câu tính:** ${items.length}`,
      `**Quy tắc:** điểm từ >= ${PASS_SCORE} là đọc đúng`,
      `**Chỉ số phụ, phát hiện từ đọc sai:** ${badCaught}/${badTotal} từ cố ý đọc sai được chấm dưới ${PASS_SCORE} điểm (${badTotal ? ((badCaught / badTotal) * 100).toFixed(2) : "n/a"}%)`,
      `**Chỉ số phụ, báo nhầm:** ${goodFlagged}/${goodTotal} từ đọc đúng bị chấm dưới ${PASS_SCORE} điểm (${goodTotal ? ((goodFlagged / goodTotal) * 100).toFixed(2) : "n/a"}%)`,
      "**Lưu ý:** ngưỡng cam kết tính trên độ chính xác chung; các từ đọc sai chiếm tỉ lệ nhỏ nên hai chỉ số phụ cho thấy rõ hơn khả năng phát hiện lỗi",
    ],
    headers: ["Câu", "Vị trí", "Từ", "Nhãn", "AI chấm", "Điểm từ", "Kết quả"],
    rows,
    extraJson: { sentenceCount: items.length, wordPassScore: PASS_SCORE, detection: { mispronouncedWords: badTotal, caught: badCaught, recall: badTotal ? badCaught / badTotal : null, correctWords: goodTotal, falseAlarms: goodFlagged, falseAlarmRate: goodTotal ? goodFlagged / goodTotal : null } },
  });
}

const cmd = process.argv[2];
if (cmd === "collect") collect().catch((e) => { console.error(e); process.exit(1); });
else if (cmd === "score") process.exit(score() ? 0 : 1);
else { console.error("Dùng: node perf/accuracy/shadowing-accuracy.js collect|score"); process.exit(2); }
