"use strict";
/**
 * Thư viện dùng chung cho các kịch bản đo độ chính xác AI (Bản cam kết, Mục 3, nhóm "AI").
 *
 * Mỗi bộ mẫu là một tệp JSON cố định trong perf/accuracy/datasets/. Kịch bản có hai lệnh con:
 *   collect  gọi AI thật trên production, ghi kết quả vào trường `ai` của từng mục (cần PERF_EMAIL, PERF_PASSWORD)
 *   score    đọc nhãn và đánh giá đã điền, tính tỉ lệ đạt và ghi báo cáo vào docs/test/reports/perf/ai/
 * Kịch bản không tự điền nhãn hay đánh giá. Chỉ mục đã đủ nhãn mới được tính.
 */
const fs = require("fs");
const path = require("path");

const DATASET_DIR = path.resolve(__dirname, "../datasets");
const AUDIO_DIR = path.resolve(__dirname, "../audio");
const REPORT_DIR = path.resolve(__dirname, "../../../docs/test/reports/perf/ai");
const REQUIRED_SIZE = Number(process.env.ACC_REQUIRED_SIZE || 30);

function datasetPath(name) {
  return path.join(DATASET_DIR, `${name}.json`);
}

function loadDataset(name) {
  const file = datasetPath(name);
  if (!fs.existsSync(file)) {
    console.error(`Không thấy bộ mẫu ${file}`);
    process.exit(2);
  }
  return JSON.parse(fs.readFileSync(file, "utf8"));
}

function saveDataset(name, dataset) {
  fs.writeFileSync(datasetPath(name), `${JSON.stringify(dataset, null, 2)}\n`, "utf8");
}

function audioPath(item) {
  return item.audioFile ? path.join(AUDIO_DIR, item.audioFile) : null;
}

function hasAudio(item) {
  const p = audioPath(item);
  return Boolean(p && fs.existsSync(p));
}

const filled = (v) => typeof v === "string" && v.trim() !== "" && !v.startsWith("TODO");

/** Chọn các mục đã sẵn sàng; thoát với mã 3 nếu chưa đủ số mục cam kết, trừ khi ACC_ALLOW_PARTIAL=1. */
function requireReady(name, dataset, isReady, action) {
  const ready = dataset.items.filter(isReady);
  console.log(`[${name}] ${ready.length}/${dataset.items.length} mục đã đủ dữ liệu cho bước "${action}" (cần ${REQUIRED_SIZE}).`);
  if (ready.length < REQUIRED_SIZE && process.env.ACC_ALLOW_PARTIAL !== "1") {
    console.error(
      `Chưa đủ ${REQUIRED_SIZE} mục. Hoàn thiện bộ mẫu theo perf/accuracy/README.md, ` +
        "hoặc đặt ACC_ALLOW_PARTIAL=1 để chạy thử (báo cáo sẽ ghi rõ là chạy thử).",
    );
    process.exit(3);
  }
  return ready;
}

/** ACC_LIMIT=n: chỉ chạy n mục đầu của bước collect (chạy thử, đỡ tốn credit); không đặt thì chạy hết. */
function applyLimit(items) {
  const n = Number(process.env.ACC_LIMIT || 0);
  if (!Number.isFinite(n) || n <= 0 || n >= items.length) return items;
  console.log(`ACC_LIMIT=${n}: chỉ chạy ${n}/${items.length} mục đầu.`);
  return items.slice(0, n);
}

const pct = (r) => (Number.isFinite(r) ? `${(r * 100).toFixed(2)}%` : "n/a");

function writeAccuracyReport({ name, title, unit, threshold, numerator, denominator, source, notes = [], headers, rows, extraJson = {} }) {
  const rate = denominator > 0 ? numerator / denominator : NaN;
  const passed = Number.isFinite(rate) && rate >= threshold;
  const partial = process.env.ACC_ALLOW_PARTIAL === "1";
  const measuredAt = new Date().toISOString();
  const lines = [
    `# Báo cáo độ chính xác AI: ${title}`,
    "",
    `- **Thời điểm tính (UTC):** ${measuredAt}`,
    `- **Nguồn số liệu:** ${source}`,
    `- **Bộ mẫu:** \`perf/accuracy/datasets/${name}.json\``,
    ...notes.map((n) => `- ${n}`),
    ...(partial ? ["- **Chạy thử:** bộ mẫu chưa đủ số mục cam kết, kết quả không dùng làm minh chứng."] : []),
    `- **Kết luận ngưỡng:** **${passed ? "ĐẠT" : "KHÔNG ĐẠT"}**${partial ? " (chạy thử)" : ""}`,
    "",
    "## Tổng hợp",
    "",
    "| Chỉ số | Giá trị |",
    "|---|---:|",
    `| ${unit} đạt / tổng | ${numerator} / ${denominator} |`,
    `| Độ chính xác | ${pct(rate)} |`,
    `| Ngưỡng cam kết | ≥ ${pct(threshold)} |`,
    "",
    "## Chi tiết",
    "",
    `| ${headers.join(" | ")} |`,
    `|${headers.map(() => "---").join("|")}|`,
    ...rows.map((r) => `| ${r.map((c) => String(c).replace(/\|/g, "\\|").replace(/\n/g, " ")).join(" | ")} |`),
    "",
  ];
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  const md = process.env.REPORT_MD || path.join(REPORT_DIR, `perf-ai-accuracy-${name}.md`);
  const json = process.env.REPORT_JSON || path.join(REPORT_DIR, `perf-ai-accuracy-${name}.json`);
  fs.writeFileSync(md, lines.join("\n"), "utf8");
  fs.writeFileSync(
    json,
    `${JSON.stringify({ feature: `accuracy_${name}`, title, measuredAt, partial, numerator, denominator, rate: Number.isFinite(rate) ? rate : null, threshold, passed, ...extraJson }, null, 2)}\n`,
    "utf8",
  );
  console.log(`Độ chính xác ${pct(rate)} (${numerator}/${denominator}), ngưỡng ≥ ${pct(threshold)}: ${passed ? "ĐẠT" : "KHÔNG ĐẠT"}`);
  console.log(`Đã ghi ${md}`);
  return passed;
}

module.exports = { loadDataset, saveDataset, audioPath, hasAudio, filled, requireReady, applyLimit, writeAccuracyReport, REQUIRED_SIZE };
