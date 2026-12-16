#!/usr/bin/env node
/**
 * Kịch bản tổng hợp chỉ tiêu cam kết AI #6 — Tỉ lệ yêu cầu AI lỗi hoặc quá thời gian chờ (<= 2%).
 *
 * Hỗ trợ 2 nguồn minh chứng (dùng 1 hoặc cả 2):
 * 1. Từ bảng log backend `ai_usage_logs` (PostgreSQL):
 *    - Truyền `PG_CONTAINER=backend-postgres-1` (hoặc container Postgres trên VPS) + tùy chọn `PG_USER` (lingualoop),
 *      `PG_DB` (lingualoop), `SINCE_ISO` (ví dụ `2026-12-01T00:00:00Z`), HOẶC
 *    - Truyền `DATABASE_URL=postgres://...` (khi máy có lệnh `psql`), HOẶC
 *    - Truyền `AI_LOGS_CSV=<file.csv>` (xuất từ truy vấn SQL bên dưới trên VPS: feature,status,cnt).
 * 2. Từ các tệp báo cáo JSON sinh bởi 5 kịch bản đo AI trình duyệt (`AI_JSON_FILES` hoặc tự quét `docs/test/reports/perf-ai-*.json`).
 *
 * Lưu ý định nghĩa tỉ lệ lỗi:
 * - Trên `ai_usage_logs`: `status = 'rejected_no_credit'` là từ chối hết credit theo quy tắc nghiệp vụ, KHÔNG phải lỗi dịch vụ AI.
 *   Tỉ lệ lỗi AI = `failed / (success + failed)` (báo cáo vẫn hiển thị đầy đủ cả 3 cột để đối chiếu minh bạch).
 */
"use strict";

const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");

const ERROR_LIMIT = Number(process.env.AI_ERROR_LIMIT || 0.02);
const SINCE_ISO = process.env.SINCE_ISO || "";

function fmtPct(ratio) {
  return typeof ratio === "number" && Number.isFinite(ratio) ? `${(ratio * 100).toFixed(2)}%` : "n/a";
}

function buildSql() {
  const where = SINCE_ISO ? `WHERE created_at >= '${SINCE_ISO.replace(/'/g, "''")}'::timestamptz` : "";
  return `SELECT feature, status, count(*) AS cnt FROM ai_usage_logs ${where} GROUP BY feature, status ORDER BY feature, status;`;
}

function parseCsvRows(text) {
  const rows = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("feature,")) continue;
    const parts = line.split(",");
    if (parts.length >= 3) {
      rows.push({ feature: parts[0].trim(), status: parts[1].trim(), count: Number(parts[2].trim()) || 0 });
    }
  }
  return rows;
}

function loadFromBackendLogs() {
  const sql = buildSql();
  if (process.env.AI_LOGS_CSV) {
    const csv = fs.readFileSync(process.env.AI_LOGS_CSV, "utf8");
    return { source: `CSV xuất từ ai_usage_logs (${process.env.AI_LOGS_CSV})`, rows: parseCsvRows(csv) };
  }
  if (process.env.PG_CONTAINER) {
    const user = process.env.PG_USER || "lingualoop";
    const db = process.env.PG_DB || "lingualoop";
    const out = execFileSync(
      "docker",
      ["exec", process.env.PG_CONTAINER, "psql", "-U", user, "-d", db, "-t", "-A", "-F", ",", "-c", sql],
      { encoding: "utf8" },
    );
    return { source: `PostgreSQL container ${process.env.PG_CONTAINER} (bảng ai_usage_logs)`, rows: parseCsvRows(out) };
  }
  if (process.env.DATABASE_URL) {
    const out = execFileSync("psql", [process.env.DATABASE_URL, "-t", "-A", "-F", ",", "-c", sql], {
      encoding: "utf8",
    });
    return { source: "PostgreSQL (DATABASE_URL, bảng ai_usage_logs)", rows: parseCsvRows(out) };
  }
  return null;
}

function loadFromBenchmarkJsons() {
  let files = [];
  if (process.env.AI_JSON_FILES) {
    files = process.env.AI_JSON_FILES.split(",").map((f) => f.trim()).filter(Boolean);
  } else {
    const reportsDir = path.resolve(process.env.REPORTS_DIR || "docs/test/reports/perf/ai");
    if (fs.existsSync(reportsDir)) {
      files = fs
        .readdirSync(reportsDir)
        .filter((f) => f.startsWith("perf-ai-") && f.endsWith(".json"))
        .map((f) => path.join(reportsDir, f));
    }
  }

  const rows = [];
  for (const file of files) {
    if (!fs.existsSync(file)) continue;
    const data = JSON.parse(fs.readFileSync(file, "utf8"));
    if (data && data.stats && typeof data.stats.total === "number") {
      rows.push({
        feature: data.feature || path.basename(file, ".json"),
        okCount: data.stats.okCount || 0,
        failCount: data.stats.failCount || 0,
        total: data.stats.total || 0,
        measuredAt: data.measuredAt || "n/a",
        file: path.basename(file),
      });
    }
  }
  return rows;
}

function aggregateBackend(rows) {
  const byFeature = new Map();
  for (const r of rows) {
    if (!byFeature.has(r.feature)) {
      byFeature.set(r.feature, { feature: r.feature, success: 0, failed: 0, rejected: 0 });
    }
    const item = byFeature.get(r.feature);
    if (r.status === "success") item.success += r.count;
    else if (r.status === "failed") item.failed += r.count;
    else if (r.status === "rejected_no_credit") item.rejected += r.count;
  }
  const list = [...byFeature.values()];
  const success = list.reduce((a, b) => a + b.success, 0);
  const failed = list.reduce((a, b) => a + b.failed, 0);
  const rejected = list.reduce((a, b) => a + b.rejected, 0);
  const executed = success + failed;
  const errorRate = executed > 0 ? failed / executed : 0;
  return { list, success, failed, rejected, executed, errorRate };
}

function main() {
  const measuredAt = new Date().toISOString();
  const backend = loadFromBackendLogs();
  const benchRows = loadFromBenchmarkJsons();

  if (!backend && benchRows.length === 0) {
    console.error(
      "Chưa có nguồn dữ liệu để tổng hợp tỉ lệ lỗi AI.\n" +
        "- Cách 1 (log backend PostgreSQL): truyền PG_CONTAINER=backend-postgres-1 hoặc DATABASE_URL=... hoặc AI_LOGS_CSV=...\n" +
        "- Cách 2 (tổng hợp benchmark trình duyệt): xuất REPORT_JSON=docs/test/reports/perf-ai-*.json khi chạy các script ai-*.js rồi chạy lại script này.\n" +
        `- SQL đối chiếu trực tiếp trên VPS:\n  ${buildSql()}`,
    );
    process.exit(2);
  }

  const lines = [
    "# Báo cáo độ tin cậy AI: Tỉ lệ yêu cầu AI lỗi hoặc quá thời gian chờ",
    "",
    `- **Thời điểm tổng hợp (UTC):** ${measuredAt}`,
    `- **Ngưỡng cam kết:** ≤ ${fmtPct(ERROR_LIMIT)}`,
  ];
  if (SINCE_ISO) lines.push(`- **Mốc thời gian lọc log (` + "`SINCE_ISO`" + `):** từ ${SINCE_ISO}`);

  let allPassed = true;

  if (backend) {
    const agg = aggregateBackend(backend.rows);
    const ok = agg.executed > 0 && agg.errorRate <= ERROR_LIMIT;
    if (!ok) allPassed = false;
    lines.push(
      "",
      `## 1. Tổng hợp từ log backend — ${backend.source}`,
      "",
      `- **Kết luận:** **${ok ? "ĐẠT" : "KHÔNG ĐẠT"}** (${agg.failed}/${agg.executed} yêu cầu lỗi = **${fmtPct(agg.errorRate)}**, loại trừ ${agg.rejected} lượt từ chối hết credit)`,
      "",
      "| Tính năng (`feature`) | Thành công (`success`) | Lỗi / timeout (`failed`) | Hết credit (`rejected_no_credit`) | Tỉ lệ lỗi (`failed / (success + failed)`) |",
      "|---|---:|---:|---:|---:|",
      ...agg.list.map((f) => {
        const exec = f.success + f.failed;
        return `| \`${f.feature}\` | ${f.success} | ${f.failed} | ${f.rejected} | ${exec > 0 ? fmtPct(f.failed / exec) : "n/a"} |`;
      }),
      `| **Tổng** | **${agg.success}** | **${agg.failed}** | **${agg.rejected}** | **${fmtPct(agg.errorRate)}** |`,
    );
  }

  if (benchRows.length > 0) {
    const total = benchRows.reduce((a, b) => a + b.total, 0);
    const failed = benchRows.reduce((a, b) => a + b.failCount, 0);
    const rate = total > 0 ? failed / total : 0;
    const ok = total > 0 && rate <= ERROR_LIMIT;
    if (!ok) allPassed = false;
    lines.push(
      "",
      "## 2. Tổng hợp từ các phiên đo trình duyệt (`perf-ai-*.json`)",
      "",
      `- **Kết luận:** **${ok ? "ĐẠT" : "KHÔNG ĐẠT"}** (${failed}/${total} lượt lỗi = **${fmtPct(rate)}**)`,
      "",
      "| Tính năng | Tệp nguồn | Thành công | Lỗi / timeout | Tổng | Tỉ lệ lỗi |",
      "|---|---|---:|---:|---:|---:|",
      ...benchRows.map(
        (r) =>
          `| \`${r.feature}\` | \`${r.file}\` | ${r.okCount} | ${r.failCount} | ${r.total} | ${r.total > 0 ? fmtPct(r.failCount / r.total) : "n/a"} |`,
      ),
      `| **Tổng** | — | **${total - failed}** | **${failed}** | **${total}** | **${fmtPct(rate)}** |`,
    );
  }

  const md = `${lines.join("\n")}\n`;
  process.stdout.write(md);

  if (process.env.REPORT_MD) {
    fs.mkdirSync(path.dirname(process.env.REPORT_MD), { recursive: true });
    fs.writeFileSync(process.env.REPORT_MD, md, "utf8");
  }

  process.exit(allPassed ? 0 : 1);
}

main();
