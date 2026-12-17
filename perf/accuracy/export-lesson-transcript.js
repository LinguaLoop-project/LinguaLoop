#!/usr/bin/env node
/**
 * Xuất lời thoại (các câu tiếng Anh) của một hay nhiều bài học ra tệp Markdown, để soạn bộ hỏi–đáp cho
 * lesson-chat.json bám đúng nội dung bài.
 *
 *   $env:SITE_URL (tùy chọn), PERF_EMAIL, PERF_PASSWORD   (tài khoản học viên mở khóa được các bài)
 *   $env:PERF_LESSON_IDS="<id1>,<id2>,<id3>"
 *   node perf/accuracy/export-lesson-transcript.js
 *
 * Tệp ra: perf/accuracy/transcripts/<lessonId>.md (đọc) và <lessonId>.json (kèm sentenceId, dùng cho make-tts-samples) (thư mục này nằm trong .gitignore, không commit lời thoại).
 * Đổi thư mục ra bằng OUT_DIR.
 */
"use strict";
const fs = require("fs");
const path = require("path");
const { SITE_URL, API_BASE, requireCredentials, logProgress, openBrowserWithApiAuth, browserJsonFetch } = require("../browser/lib/ai-runner");

const ids = (process.env.PERF_LESSON_IDS || "").split(",").map((s) => s.trim()).filter(Boolean);
const outDir = path.resolve(process.env.OUT_DIR || path.join(__dirname, "transcripts"));

async function main() {
  if (!ids.length) { console.error("Cần PERF_LESSON_IDS, ví dụ: $env:PERF_LESSON_IDS=\"id1,id2,id3\""); process.exit(2); }
  const { email, password } = requireCredentials();
  const { browser, page, token } = await openBrowserWithApiAuth({ siteUrl: SITE_URL, apiBase: API_BASE, email, password });
  fs.mkdirSync(outDir, { recursive: true });
  let failed = 0;
  try {
    for (const id of ids) {
      const [detailRes, sentRes] = await Promise.all([
        browserJsonFetch(page, `${API_BASE}/lessons/${id}`, { token }),
        browserJsonFetch(page, `${API_BASE}/lessons/${id}/sentences`, { token }),
      ]);
      const sentences = sentRes.json && Array.isArray(sentRes.json.data) ? sentRes.json.data : null;
      if (!sentRes.ok || !sentences || !sentences.length) {
        failed += 1;
        console.error(`Bài ${id}: không lấy được câu (HTTP ${sentRes.status} ${sentRes.error || ""}). Bài có thể bị khóa với tài khoản này.`);
        continue;
      }
      const title = detailRes.json && detailRes.json.data && detailRes.json.data.title ? detailRes.json.data.title : id;
      const lines = [
        `# ${title}`,
        "",
        `- **lessonId:** \`${id}\``,
        `- **Số câu:** ${sentences.length}`,
        `- **Xuất lúc (UTC):** ${new Date().toISOString()}`,
        "",
        "## Lời thoại",
        "",
        ...sentences.map((s, i) => `${i + 1}. ${s.textEn}`),
        "",
      ];
      const file = path.join(outDir, `${id}.md`);
      fs.writeFileSync(file, lines.join("\n"), "utf8");
      fs.writeFileSync(
        path.join(outDir, `${id}.json`),
        `${JSON.stringify({ lessonId: id, title, sentences: sentences.map((s, i) => ({ no: i + 1, id: s.id, textEn: s.textEn })) }, null, 2)}\n`,
        "utf8",
      );
      logProgress(`Bài "${title}": ${sentences.length} câu -> ${file}`);
    }
  } finally {
    await browser.close();
  }
  if (failed) process.exit(1);
}

main().catch((e) => { console.error(e); process.exit(1); });
