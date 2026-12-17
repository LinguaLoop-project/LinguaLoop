#!/usr/bin/env node
/**
 * Độ chính xác khi thực hành với AI theo bài trên bộ câu hỏi mẫu (Bản cam kết, Mục 3, AI): >= 80%.
 *
 * Bộ mẫu: 30 bộ (câu hỏi, câu trả lời, nhãn). AI tự sinh câu hỏi của phiên nên không soạn sẵn được câu hỏi; ba lệnh con:
 *
 *   live     (chạy một lần, tương tác) Mở phiên chat, in câu hỏi AI vừa hỏi; người gõ câu trả lời và nhãn `c` (đúng) / `i` (sai) theo
 *            lời thoại TRƯỚC khi thấy nhận xét. Bộ (question = câu hỏi của AI, answer, label, ai.feedback) được lưu vào bộ mẫu.
 *            Chạy lại được: mục đã có ai.mode = "live" được bỏ qua. Số mục mỗi bài lấy theo số mục của bài đó trong bộ mẫu.
 *   collect  Phát lại các bộ đã lưu (các lần đo sau): gửi câu trả lời kèm câu hỏi đã lưu ("Question: ... Answer: ..."). Mặc định không kèm
 *            câu hỏi; đặt ACC_CHAT_PREFIX_QUESTION=1 để kèm.
 *   score    Người đọc `ai.feedback` điền `aiVerdict` (`correct`/`incorrect`/`unclear`). `unclear` (nhận xét không chấm đúng sai
 *            thông tin) tính là không trùng nhãn. Một mục trùng khi `aiVerdict` bằng `label`.
 *
 *   node perf/accuracy/lesson-chat-accuracy.js live      (cần PERF_EMAIL, PERF_PASSWORD; mỗi lượt trừ credit AI)
 *   node perf/accuracy/lesson-chat-accuracy.js collect   (cần PERF_EMAIL, PERF_PASSWORD; mỗi lượt trừ credit AI; ACC_LIMIT=3 để chạy thử 3 mục đầu)
 *   node perf/accuracy/lesson-chat-accuracy.js score
 */
"use strict";
const readline = require("readline");
const { SITE_URL, API_BASE, requireCredentials, logProgress, sleep, openBrowserWithApiAuth, browserJsonFetch } = require("../browser/lib/ai-runner");
const { loadDataset, saveDataset, filled, requireReady, applyLimit, writeAccuracyReport } = require("./lib/common");

const NAME = "lesson-chat";
const THRESHOLD = 0.8;
const DELAY_MS = Number(process.env.AI_DELAY_MS || 1500);
const PREFIX = process.env.ACC_CHAT_PREFIX_QUESTION === "1";
const LABELS = ["correct", "incorrect"];
const VERDICTS = ["correct", "incorrect", "unclear"];

const prepared = (it) => filled(it.lessonId) && filled(it.question) && filled(it.answer) && LABELS.includes(it.label);
const rated = (it) => prepared(it) && it.ai && filled(it.ai.feedback) && VERDICTS.includes(it.aiVerdict);

function ask(rl, text) {
  return new Promise((resolve) => rl.question(text, (a) => resolve(a.trim())));
}

async function live() {
  const dataset = loadDataset(NAME);
  const { email, password } = requireCredentials();
  const slotsOf = (lessonId) => dataset.items.filter((it) => it.lessonId === lessonId && !(it.ai && it.ai.mode === "live"));
  const lessonIds = [...new Set(dataset.items.map((it) => it.lessonId).filter(filled))];
  const done = () => dataset.items.filter((it) => it.ai && it.ai.mode === "live");
  const tally = () => `${done().filter((i) => i.label === "correct").length} đúng / ${done().filter((i) => i.label === "incorrect").length} sai`;
  console.log(`Đã có ${done().length}/${dataset.items.length} bộ (${tally()}). Còn ${lessonIds.map((l) => `${slotsOf(l).length} (${l.slice(0, 8)})`).join(", ")}.`);
  console.log('Gõ câu trả lời tiếng Anh cho câu hỏi AI vừa hỏi, rồi gõ nhãn c/i theo lời thoại. Gõ "q" ở bước trả lời để dừng, "s" để bỏ qua câu hỏi này (không tính).');
  console.log("Nên trả lời đúng khoảng một nửa và cố ý đổi một chi tiết (số, người, nơi chốn, hành động) ở nửa còn lại.");

  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const { browser, page, token } = await openBrowserWithApiAuth({ siteUrl: SITE_URL, apiBase: API_BASE, email, password });
  const opts = { method: "POST", token, timeoutMs: 60_000 };
  const lastTutor = (session) => [...session.messages].reverse().find((m) => m.role === "tutor" && m.text)?.text || null;
  let stop = false;
  try {
    for (const lessonId of lessonIds) {
      while (!stop && slotsOf(lessonId).length > 0) {
        const open = await browserJsonFetch(page, `${API_BASE}/lessons/${lessonId}/ai-chat/sessions`, opts);
        let session = open.json && open.json.data ? open.json.data.session : null;
        if (!open.ok || !session) throw new Error(`Không mở được phiên chat bài ${lessonId}: HTTP ${open.status} ${open.error || ""}`);
        console.log(`\n=== Phiên mới, bài ${lessonId} (lời thoại: perf/accuracy/transcripts/${lessonId}.md) ===`);
        while (!stop && session && session.status === "active" && session.answered < session.maxQuestions && slotsOf(lessonId).length > 0) {
          const question = lastTutor(session);
          if (!question) break;
          console.log(`\n[${done().length + 1}/${dataset.items.length}] AI hỏi: ${question}`);
          const answer = await ask(rl, "Câu trả lời của bạn (q = dừng, s = bỏ qua): ");
          if (answer.toLowerCase() === "q") { stop = true; break; }
          if (answer.toLowerCase() === "s" || answer === "") continue;
          let label = "";
          while (!["c", "i"].includes(label)) label = (await ask(rl, "Nhãn theo lời thoại: c = đúng, i = sai: ")).toLowerCase();
          const res = await browserJsonFetch(page, `${API_BASE}/lessons/${lessonId}/ai-chat/sessions/${session.id}/answers`, { ...opts, body: { text: answer } });
          const turn = res.json && res.json.data ? res.json.data : null;
          if (!res.ok || !turn || !turn.session || turn.expired) {
            console.log(`Lỗi gửi câu trả lời (HTTP ${res.status} ${turn && turn.expired ? "phiên hết hạn" : res.error || ""}). Câu này không được lưu; mở phiên mới.`);
            session = null;
            break;
          }
          session = turn.session;
          const reply = [...session.messages].reverse().find((m) => m.feedback);
          const slot = slotsOf(lessonId)[0];
          slot.draft = slot.draft || { question: slot.question, answer: slot.answer, label: slot.label };
          Object.assign(slot, { question, answer, label: label === "c" ? "correct" : "incorrect", aiVerdict: null });
          slot.ai = { mode: "live", askedQuestion: question, feedback: reply?.feedback || null, better: reply?.better || null, collectedAt: new Date().toISOString() };
          saveDataset(NAME, dataset);
          console.log(`AI nhận xét: ${slot.ai.feedback || "(trống)"}\nĐã lưu (${tally()}).`);
          await sleep(DELAY_MS);
        }
        if (session && session.status === "active") {
          await browserJsonFetch(page, `${API_BASE}/lessons/${lessonId}/ai-chat/sessions/${session.id}/finish`, opts).catch(() => {});
        }
      }
    }
  } finally {
    rl.close();
    await browser.close();
  }
  console.log(`\nXong: ${done().length}/${dataset.items.length} bộ (${tally()}). Mở ${`datasets/${NAME}.json`} để điền aiVerdict rồi chạy score.`);
}

async function collect() {
  const dataset = loadDataset(NAME);
  const items = applyLimit(requireReady(NAME, dataset, prepared, "collect"));
  const { email, password } = requireCredentials();
  const { browser, page, token } = await openBrowserWithApiAuth({ siteUrl: SITE_URL, apiBase: API_BASE, email, password });
  const opts = { method: "POST", token, timeoutMs: 60_000 };
  let session = null, lessonId = null;
  const finish = async () => {
    if (session) await browserJsonFetch(page, `${API_BASE}/lessons/${lessonId}/ai-chat/sessions/${session.id}/finish`, opts).catch(() => {});
    session = null;
  };
  try {
    for (const [i, item] of items.entries()) {
      if (!session || lessonId !== item.lessonId || session.status !== "active" || session.answered >= session.maxQuestions) {
        await finish();
        lessonId = item.lessonId;
        const res = await browserJsonFetch(page, `${API_BASE}/lessons/${lessonId}/ai-chat/sessions`, opts);
        session = res.json && res.json.data ? res.json.data.session : null;
        if (!res.ok || !session) throw new Error(`Không mở được phiên chat bài ${lessonId}: HTTP ${res.status} ${res.error || ""}`);
      }
      const askedQuestion = [...session.messages].reverse().find((m) => m.role !== "student" && m.text)?.text || null;
      const text = PREFIX ? `Question: ${item.question}\nAnswer: ${item.answer}` : item.answer;
      const res = await browserJsonFetch(page, `${API_BASE}/lessons/${lessonId}/ai-chat/sessions/${session.id}/answers`, { ...opts, body: { text } });
      const turn = res.json && res.json.data ? res.json.data : null;
      if (!res.ok || !turn || !turn.session || turn.expired) {
        item.ai = { error: `HTTP ${res.status} ${turn && turn.expired ? "phiên hết hạn" : res.error || ""}`.trim(), collectedAt: new Date().toISOString() };
        session = null;
      } else {
        session = turn.session;
        const reply = [...session.messages].reverse().find((m) => m.feedback);
        item.ai = { askedQuestion, questionMatches: askedQuestion ? askedQuestion.trim().toLowerCase() === item.question.trim().toLowerCase() : false, feedback: reply?.feedback || null, better: reply?.better || null, prefixedQuestion: PREFIX, collectedAt: new Date().toISOString() };
      }
      logProgress(`[${i + 1}/${items.length}] ${item.id}: ${item.ai.error ? `LỖI ${item.ai.error}` : "đã lưu nhận xét"}`);
      saveDataset(NAME, dataset);
      if (i < items.length - 1) await sleep(DELAY_MS);
    }
  } finally {
    await finish();
    await browser.close();
  }
}

function score() {
  const dataset = loadDataset(NAME);
  const items = requireReady(NAME, dataset, rated, "score");
  let ok = 0;
  const rows = items.map((it) => {
    const match = it.aiVerdict === it.label;
    if (match) ok += 1;
    return [it.id, it.question, it.label === "correct" ? "Đúng" : "Sai", ({ correct: "Đúng", incorrect: "Sai", unclear: "Không rõ" })[it.aiVerdict], match ? "Trùng" : "Lệch"];
  });
  const live = items.filter((it) => it.ai.mode === "live").length;
  const prefixed = items.some((it) => it.ai.prefixedQuestion);
  return writeAccuracyReport({
    name: NAME,
    title: "Thực hành với AI theo bài trên bộ câu hỏi mẫu",
    unit: "Nhận xét",
    threshold: THRESHOLD,
    numerator: ok,
    denominator: items.length,
    source: "Nhận xét AI thật trong phiên chat chữ, đối chiếu nhãn gán theo lời thoại",
    notes: [`**Người đánh giá:** ${dataset.ratedBy || "chưa ghi"}`, `**Cách thu thập:** ${live === items.length ? "người trả lời trực tiếp câu hỏi AI vừa hỏi, gán nhãn trước khi thấy nhận xét" : prefixed ? "phát lại, kèm câu hỏi đã lưu trong nội dung trả lời" : "phát lại, chỉ gửi câu trả lời"}`, `**Nhận xét không rõ đúng sai (unclear):** ${items.filter((it) => it.aiVerdict === "unclear").length}, tính là không trùng nhãn`],
    headers: ["Mục", "Câu hỏi", "Nhãn", "AI đánh giá", "Kết quả"],
    rows,
  });
}

const cmd = process.argv[2];
if (cmd === "live") live().catch((e) => { console.error(e); process.exit(1); });
else if (cmd === "collect") collect().catch((e) => { console.error(e); process.exit(1); });
else if (cmd === "score") process.exit(score() ? 0 : 1);
else { console.error("Dùng: node perf/accuracy/lesson-chat-accuracy.js live|collect|score"); process.exit(2); }
