#!/usr/bin/env node
/**
 * Kịch bản đo chỉ tiêu cam kết Website — Thời gian tải trang chính (LCP).
 *
 * Chỉ tiêu Bản cam kết (Mục 3, Website):
 * - Largest Contentful Paint (LCP) <= 2,5 giây (2500 ms)
 * - Đo bằng Chromium, không dùng cache, trung vị 5 lần tải
 * - Phạm vi: trang chủ (/) và trang đăng nhập (/auth/login)
 *
 * Cách chạy:
 *   SITE_URL=https://www.lingualoop.tech node perf/browser/lcp-pages.js
 *   SITE_URL=https://www.lingualoop.tech REPORT_MD=docs/test/reports/perf-lcp-2026-12-15.md node perf/browser/lcp-pages.js
 */
"use strict";

const fs = require("node:fs");
const path = require("node:path");

const SITE_URL = (process.env.SITE_URL || "https://www.lingualoop.tech").replace(/\/+$/, "");
const RUNS = Number(process.env.LCP_RUNS || 5);
const THRESHOLD_MS = Number(process.env.LCP_THRESHOLD_MS || 2500);
const SETTLE_MS = Number(process.env.LCP_SETTLE_MS || 1200);

const PAGES = [
  { label: "Trang chủ", path: "/" },
  { label: "Trang đăng nhập", path: "/auth/login" },
];

function loadChromium() {
  const candidates = [
    "playwright",
    "@playwright/test",
    path.resolve(__dirname, "../../e2e/node_modules/playwright"),
    path.resolve(__dirname, "../../e2e/node_modules/@playwright/test"),
  ];
  for (const mod of candidates) {
    try {
      const loaded = require(mod);
      if (loaded && loaded.chromium) return loaded.chromium;
    } catch {
      // Thử đường dẫn kế tiếp
    }
  }
  console.error(
    "Không tìm thấy Playwright. Hãy cài đặt trước (ví dụ trong e2e/):\n" +
      "  cd e2e && npm init -y && npm i -D @playwright/test && npx playwright install chromium",
  );
  process.exit(2);
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 0 ? (sorted[mid - 1] + sorted[mid]) / 2 : sorted[mid];
}

async function measureOnce(browser, url) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    serviceWorkers: "block",
  });
  try {
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });

    await page.addInitScript(() => {
      window.__lcpEntries = [];
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          window.__lcpEntries.push({
            startTime: entry.startTime,
            size: entry.size || 0,
            tag: entry.element ? entry.element.tagName : "",
          });
        }
      });
      observer.observe({ type: "largest-contentful-paint", buffered: true });
    });

    await page.goto(url, { waitUntil: "networkidle", timeout: 30_000 });
    await page.waitForTimeout(SETTLE_MS);

    // Chốt LCP bằng một tương tác nhẹ theo chuẩn Web Vitals (chỉ sau khi trang đã ổn định).
    await page.mouse.click(1, 1).catch(() => {});
    await page.waitForTimeout(100);

    const result = await page.evaluate(() => {
      const entries = Array.isArray(window.__lcpEntries) ? window.__lcpEntries : [];
      const last = entries[entries.length - 1];
      return last ? { lcpMs: last.startTime, tag: last.tag } : null;
    });

    if (!result || typeof result.lcpMs !== "number") {
      throw new Error(`Không thu được chỉ số LCP cho ${url}`);
    }
    return result;
  } finally {
    await context.close();
  }
}

async function main() {
  const chromium = loadChromium();
  const browser = await chromium.launch({ headless: true });
  const measuredAt = new Date().toISOString();
  const results = [];

  try {
    for (const target of PAGES) {
      const url = `${SITE_URL}${target.path}`;
      const samples = [];
      for (let i = 1; i <= RUNS; i += 1) {
        const sample = await measureOnce(browser, url);
        samples.push(sample);
        const ts = new Date().toTimeString().slice(0, 8);
        process.stderr.write(
          `[${ts}] [${target.label} ${i}/${RUNS}] LCP = ${sample.lcpMs.toFixed(1)} ms (${sample.tag || "n/a"})\n`,
        );
      }
      const values = samples.map((s) => s.lcpMs);
      const med = median(values);
      results.push({
        label: target.label,
        path: target.path,
        url,
        runs: samples.map((s) => Number(s.lcpMs.toFixed(1))),
        medianMs: Number(med.toFixed(1)),
        minMs: Number(Math.min(...values).toFixed(1)),
        maxMs: Number(Math.max(...values).toFixed(1)),
        element: samples[samples.length - 1].tag || "n/a",
        passed: med <= THRESHOLD_MS,
      });
    }
  } finally {
    await browser.close();
  }

  const allPassed = results.every((r) => r.passed);
  const lines = [
    "# Báo cáo hiệu năng: Thời gian tải trang chính (LCP)",
    "",
    `- **Thời điểm đo (UTC):** ${measuredAt}`,
    `- **Môi trường (\`SITE_URL\`):** ${SITE_URL}`,
    `- **Cấu hình:** Chromium headless, không cache, ${RUNS} lần tải mỗi trang, ngưỡng trung vị ≤ ${THRESHOLD_MS} ms`,
    `- **Kết luận:** **${allPassed ? "ĐẠT" : "KHÔNG ĐẠT"}**`,
    "",
    "| Trang | URL | Các lần đo (ms) | Trung vị (ms) | Min / Max (ms) | Phần tử LCP | Kết quả |",
    "|---|---|---|---:|---|---|---|",
    ...results.map(
      (r) =>
        `| ${r.label} | \`${r.path}\` | ${r.runs.join(", ")} | **${r.medianMs}** | ${r.minMs} / ${r.maxMs} | \`${r.element}\` | **${r.passed ? "Đạt" : "Không đạt"}** |`,
    ),
  ];

  const md = `${lines.join("\n")}\n`;
  process.stdout.write(md);

  if (process.env.REPORT_MD) {
    fs.mkdirSync(path.dirname(process.env.REPORT_MD), { recursive: true });
    fs.writeFileSync(process.env.REPORT_MD, md, "utf8");
  }
  if (process.env.REPORT_JSON) {
    fs.mkdirSync(path.dirname(process.env.REPORT_JSON), { recursive: true });
    fs.writeFileSync(
      process.env.REPORT_JSON,
      JSON.stringify({ measuredAt, siteUrl: SITE_URL, runs: RUNS, thresholdMs: THRESHOLD_MS, passed: allPassed, results }, null, 2),
      "utf8",
    );
  }

  process.exit(allPassed ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
