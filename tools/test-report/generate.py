#!/usr/bin/env python3
"""Đồng bộ bảng truy vết AC -> test và sinh báo cáo kiểm thử theo rubric.

Chạy từ thư mục gốc của repo:

    python tools/test-report/generate.py sync              # thêm AC mới vào bảng truy vết, làm mới mục lục
    python tools/test-report/generate.py report            # sinh docs/test/reports/BAO-CAO-<ngày>.md
    python tools/test-report/generate.py report --ci-status pass
    python tools/test-report/generate.py check             # kiểm tra mọi test được ghi trong bảng truy vết còn tồn tại
    python tools/test-report/generate.py lint              # kiểm tra tên và vị trí file test theo TESTING-CONVENTION.md

Có thể trỏ tới SRS hoặc thư mục test ở nơi khác (ví dụ worktree khác):
    python tools/test-report/generate.py sync  --srs-dir ../OtherWorktree/docs/srs
    python tools/test-report/generate.py check --tests-dir ../OtherWorktree/backend/src/test

Chỉ dùng thư viện chuẩn của Python 3.9+. Không gọi mạng.
"""
from __future__ import annotations

import argparse
import datetime as dt
import glob
import json
import os
import re
import sys
import xml.etree.ElementTree as ET

sys.stdout.reconfigure(encoding="utf-8")

STATUS_HAVE = "Đã có"
STATUS_PART = "Một phần"
STATUS_MISS = "Thiếu"
STATUS_MANUAL = "Thủ công"
STATUS_NA = "Không áp dụng"

LEGEND = (
    "> Nguồn AC: `docs/srs/{m}/usecase.md`. **Loại**: D (dương), A (âm), B (biên). "
    "**Trạng thái**: `Đã có`, `Một phần`, `Thiếu`, `Thủ công`, `Không áp dụng` "
    "(định nghĩa ở [mục lục](../TRACEABILITY-AC-TEST.md#định-nghĩa-trạng-thái))."
)
STATUS_DEFS = [
    (STATUS_HAVE, "AC đã có test tự động (JUnit, Vitest hoặc Playwright) kiểm tra đầy đủ. "
                  "Nếu kết quả của AC do máy chủ quyết định (dữ liệu, phân quyền, credit, nội dung thông báo lỗi) "
                  "thì test backend là đủ."),
    (STATUS_PART, "Đã có test nhưng chưa phủ hết AC. Ví dụ thiếu trường hợp lỗi hoặc biên, hoặc AC đòi một thành phần "
                  "giao diện (nút, liên kết, lỗi dưới ô, giữ dữ liệu đã nhập, màn hình riêng) mà chưa có test giao diện. "
                  "Cần bổ sung test."),
    (STATUS_MISS, "Chưa có test nào cho AC này và cần viết."),
    (STATUS_MANUAL, "AC chỉ kiểm tra bằng tay, vì khó hoặc không đáng tự động hoá. Ví dụ phát âm với Azure Speech thật, "
                    "nghe chất lượng audio, cảm nhận giao diện, thanh toán thật. Kết quả ghi trong biên bản test tay hoặc nghiệm thu."),
    (STATUS_NA, "AC không cần test case. Ví dụ ràng buộc phi chức năng hoặc yêu cầu chỉ mang tính tài liệu, "
                "hoặc AC thuộc phạm vi đã bỏ hay do dịch vụ bên thứ ba đảm nhiệm."),
]
TABLE_HEAD = ["| AC | Tên | UC | Loại | Test | Trạng thái |", "|---|---|---|:---:|---|---|"]


def read(path: str) -> str:
    with open(path, encoding="utf-8") as f:
        return f.read()


def write(path: str, text: str) -> None:
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


# --------------------------------------------------------------------------- AC trong SRS
def srs_acs(root: str, srs_dir: str | None = None) -> dict[str, list[tuple[str, str, str]]]:
    """Trả về {module: [(mã AC, tên, mã UC)]} đọc từ <srs_dir>/*/usecase.md (mặc định docs/srs)."""
    result: dict[str, list[tuple[str, str, str]]] = {}
    base = srs_dir or os.path.join(root, "docs", "srs")
    for f in sorted(glob.glob(os.path.join(base, "*", "usecase.md"))):
        module = os.path.basename(os.path.dirname(f))
        parts = re.split(r"\n### (UC-[A-Z]+-\d+): [^\n]+\n", read(f))
        rows = []
        for i in range(1, len(parts), 2):
            uc, body = parts[i], parts[i + 1]
            for m in re.finditer(r"\*\*(AC-[A-Z]+-\d+) — ([^*]+)\*\*", body):
                rows.append((m.group(1), m.group(2).strip().replace("|", "/"), uc))
        result[module] = rows
    return result


# --------------------------------------------------------------------------- bảng truy vết
def parse_row(line: str) -> list[str]:
    cells = line.strip().strip("|").split(" | ")
    cells = [c.strip() for c in cells]
    while len(cells) < 6:
        cells.append("")
    return cells[:6]


def load_trace(root: str) -> dict[str, list[list[str]]]:
    trace: dict[str, list[list[str]]] = {}
    for f in sorted(glob.glob(os.path.join(root, "docs", "test", "traceability", "*.md"))):
        module = os.path.splitext(os.path.basename(f))[0]
        trace[module] = [parse_row(l) for l in read(f).splitlines() if l.startswith("| AC-")]
    return trace


def status_key(cell: str) -> str:
    return cell.split(" (")[0].strip()


def counts(rows: list[list[str]]) -> dict[str, int]:
    c = {STATUS_HAVE: 0, STATUS_PART: 0, STATUS_MISS: 0, STATUS_MANUAL: 0, STATUS_NA: 0}
    for r in rows:
        c[status_key(r[5])] = c.get(status_key(r[5]), 0) + 1
    return c


def automation_rate(c: dict[str, int]) -> float:
    """Tỉ lệ test tự động theo rubric: AC có test tự động (Đã có + Một phần) / (AC tự động + AC Thủ công)."""
    auto = c[STATUS_HAVE] + c[STATUS_PART]
    return round(100 * auto / (auto + c[STATUS_MANUAL]), 1) if auto + c[STATUS_MANUAL] else 0.0


def module_file(root: str, module: str, rows: list[list[str]]) -> str:
    c = counts(rows)
    summary = (
        f"Tổng hợp: {len(rows)} AC, {c[STATUS_HAVE]} đã có test, "
        f"{c[STATUS_PART]} một phần, {c[STATUS_MISS]} thiếu"
        + (f", {c[STATUS_MANUAL]} thủ công" if c[STATUS_MANUAL] else "")
        + (f", {c[STATUS_NA]} không áp dụng" if c[STATUS_NA] else "")
        + "."
    )
    body = [f"# Truy vết AC → test: {module}", "", LEGEND.format(m=module), "", summary, "", *TABLE_HEAD]
    body += ["| " + " | ".join(r) + " |" for r in rows]
    return "\n".join(body) + "\n"


def fmt_auto(c: dict[str, int]) -> str:
    """'—' khi chưa có AC nào được kiểm tra (tự động hay thủ công), tránh hiện 0% gây hiểu nhầm."""
    if c[STATUS_HAVE] + c[STATUS_PART] + c[STATUS_MANUAL] == 0:
        return "—"
    return f"{automation_rate(c):g}%"


def index_file(trace: dict[str, list[list[str]]]) -> str:
    lines = [
        "# Bảng truy vết: tiêu chí chấp nhận (AC) → test case",
        "",
        "> Mỗi module có một file riêng trong thư mục `traceability/`. Nguồn AC: `docs/srs/*/usecase.md`.",
        "> Bảng tổng hợp bên dưới do `python tools/test-report/generate.py sync` tự tính lại; không sửa tay.",
        "",
        "> Cột **Test** ghi `LớpTest.phươngThức` (backend) hoặc file Vitest/Playwright. **Loại**: D (dương), A (âm), B (biên). "
        "**Trạng thái**: xem định nghĩa bên dưới.",
        "",
        "## Định nghĩa trạng thái",
        "",
        "| Trạng thái | Ý nghĩa |",
        "|---|---|",
        *[f"| **{s}** | {d} |" for s, d in STATUS_DEFS],
        "",
        "## Tổng hợp theo module",
        "",
        "Hai tỉ lệ ở cột cuối đo hai việc khác nhau:",
        "",
        "- **% phủ đủ AC** = Đã có / Số AC: bao nhiêu AC đã được test kiểm tra đầy đủ.",
        "- **% tự động** = (Đã có + Một phần) / (Đã có + Một phần + Thủ công): trong các AC đã được kiểm tra, "
        "bao nhiêu phần trăm kiểm bằng test tự động (chỉ tiêu rubric ≥ 70%). AC `Thiếu` và `Không áp dụng` không tính.",
        "",
        "| Module | Số AC | Đã có test | Một phần | Thiếu | Thủ công | Không áp dụng | % phủ đủ AC | % tự động |",
        "|---|---:|---:|---:|---:|---:|---:|---:|---:|",
    ]
    keys = [STATUS_HAVE, STATUS_PART, STATUS_MISS, STATUS_MANUAL, STATUS_NA]
    tot_n, tot = 0, dict.fromkeys(keys, 0)
    for module, rows in trace.items():
        c = counts(rows)
        n = len(rows)
        pct = round(100 * c[STATUS_HAVE] / n) if n else 0
        cells = " | ".join(str(c[k]) for k in keys)
        lines.append(f"| [{module}](traceability/{module}.md) | {n} | {cells} | {pct}% | {fmt_auto(c)} |")
        tot_n += n
        for k in keys:
            tot[k] += c[k]
    pct = round(100 * tot[STATUS_HAVE] / tot_n) if tot_n else 0
    cells = " | ".join(f"**{tot[k]}**" for k in keys)
    lines.append(f"| **Tổng** | **{tot_n}** | {cells} | **{pct}%** | **{fmt_auto(tot)}** |")
    return "\n".join(lines) + "\n"


def cmd_check(root: str, tests_dir: str | None) -> int:
    """Mỗi tham chiếu `LớpTest.phươngThức` trong bảng truy vết phải có thật trong thư mục test."""
    base = tests_dir or os.path.join(root, "backend", "src", "test")
    src: dict[str, str] = {}
    for f in glob.glob(os.path.join(base, "**", "*.java"), recursive=True):
        src[os.path.basename(f)[:-5]] = read(f)
    bad = total = 0
    for module, rows in load_trace(root).items():
        for r in rows:
            for cls, method in re.findall(r"(\w+Test)\.(\w+)", r[4]):
                total += 1
                if cls not in src or f"void {method}(" not in src[cls]:
                    bad += 1
                    print(f"[THIẾU] {module} {r[0]}: {cls}.{method}")
    print(f"Đã kiểm tra {total} tham chiếu test, {bad} không tìm thấy.")
    return 1 if bad else 0


def cmd_sync(root: str, srs_dir: str | None = None) -> int:
    srs = srs_acs(root, srs_dir)
    trace = load_trace(root)
    warnings = 0
    for module, acs in srs.items():
        rows = trace.get(module, [])
        known = {r[0]: r for r in rows}
        merged: list[list[str]] = []
        for ac, name, uc in acs:
            if ac in known:
                r = known[ac]
                r[1], r[2] = name, uc  # tên và UC luôn theo SRS
                merged.append(r)
            else:
                merged.append([ac, name, uc, "", "", STATUS_MISS])
                print(f"[thêm]  {module}: {ac}")
        in_srs = {a[0] for a in acs}
        for ac, r in known.items():
            if ac not in in_srs:
                if r[4] or status_key(r[5]) != STATUS_MISS:
                    merged.append(r)
                    warnings += 1
                    print(f"[CẢNH BÁO] {module}: {ac} không còn trong SRS nhưng đã có test/ghi chú, hãy xem lại")
                else:
                    print(f"[bỏ]    {module}: {ac} (không còn trong SRS)")
        trace[module] = merged
        write(os.path.join(root, "docs", "test", "traceability", f"{module}.md"), module_file(root, module, merged))
    for module in list(trace):
        if module not in srs:
            print(f"[CẢNH BÁO] file truy vết {module}.md không có module tương ứng trong docs/srs")
            warnings += 1
    write(os.path.join(root, "docs", "test", "TRACEABILITY-AC-TEST.md"), index_file(trace))
    print(f"Đã đồng bộ {len(srs)} module, {warnings} cảnh báo.")
    return 0


# --------------------------------------------------------------------------- số liệu cho báo cáo
VI_CHARS = re.compile("[àáảãạăắằẳẵặâấầẩẫậèéẻẽẹêếềểễệìíỉĩịòóỏõọôốồổỗộơớờởỡợùúủũụưứừửữựỳýỷỹỵđ]", re.I)
# Lớp hạ tầng của test backend (không phải test, không phải dữ liệu mẫu); xem TESTING-CONVENTION.md mục 2.1.
BACKEND_TEST_INFRA = {"TestBackendApplication", "TestcontainersConfiguration", "MutableClock", "TestClockConfiguration", "TestData"}
BACKEND_METHOD_NAME_EXEMPT = {"BackendApplicationTests"}  # contextLoads do Spring Initializr sinh
BOOTS_SPRING = re.compile(r"@(?:SpringBootTest|DataJpaTest|JdbcTest|WebMvcTest)|TestcontainersConfiguration")
BACKEND_TEST_SUFFIXES =("IntegrationTest", "ExternalTest", "Tests", "Test", "TestData")


def cmd_lint(root: str) -> int:
    """Tên và vị trí file test theo docs/convention/TESTING-CONVENTION.md (mục 2 và 3)."""
    problems: list[str] = []
    java_root = os.path.join(root, "backend", "src", "test", "java")
    for f in glob.glob(os.path.join(java_root, "**", "*.java"), recursive=True):
        name = os.path.basename(f)[:-5]
        if name.endswith(("Test", "IntegrationTest", "ExternalTest")) and name not in BACKEND_METHOD_NAME_EXEMPT:
            for m in re.finditer(r"@Test[^\n]*\n(?:\s*@\w+[^\n]*\n)*\s*(?:public )?void (\w+)\(", read(f)):
                core = re.sub(r"(_AC_[A-Z]+_\d+)+$", "", m.group(1))
                if len([p for p in core.split("_") if p]) < 2:
                    problems.append(f"{os.path.relpath(f, root)}: tên phương thức {m.group(1)} phải có dạng hànhĐộng_điềuKiện_kếtQuả (ít nhất hànhĐộng_mô tả)")
        if (name.endswith("Test") and not name.endswith(("IntegrationTest", "ExternalTest"))
                and BOOTS_SPRING.search(read(f))):
            problems.append(f"{os.path.relpath(f, root)}: unit test không được khởi động Spring hay CSDL; đổi tên lớp thành IntegrationTest")
        if name not in BACKEND_TEST_INFRA and not name.endswith(BACKEND_TEST_SUFFIXES):
            problems.append(f"{os.path.relpath(f, root)}: tên lớp phải kết thúc bằng Test, IntegrationTest, ExternalTest hoặc TestData")
    src_root = os.path.join(root, "frontend", "src")
    for f in glob.glob(os.path.join(src_root, "**", "*.test.ts*"), recursive=True):
        rel = os.path.relpath(f, root).replace(os.sep, "/")
        code = read(f)
        if "/__tests__/" in rel:
            problems.append(f"{rel}: không dùng thư mục __tests__")
        base = f[: f.rindex(".test.")]
        shared = "/frontend/src/test/" in f.replace(os.sep, "/")
        i18n = os.path.basename(base).lower().endswith("i18n")
        if not shared and not i18n and not any(os.path.exists(base + ext) for ext in (".ts", ".tsx", "")):
            problems.append(f"{rel}: không có file nguồn cùng tên ở cạnh (test chung nhiều file đặt ở frontend/src/test/)")
        for m in re.finditer(r"\bdescribe\(\s*([\"'`])(.+?)\1", code):
            if VI_CHARS.search(m.group(2)):
                problems.append(f"{rel}: describe phải là tên hàm hoặc module, không viết tiếng Việt: {m.group(2)!r}")
        for m in re.finditer(r"\bit\(\s*([\"'`])(.+?)\1", code):
            if not VI_CHARS.search(m.group(2)):
                problems.append(f"{rel}: it phải nêu hành vi bằng tiếng Việt: {m.group(2)!r}")
    # Mã AC cũ (AC-AUTH-*, AC_TUTOR_*, _AC08) không còn trong SRS; không để trong test lẫn mã nguồn.
    old_ac = re.compile(r"AC[-_](?:AUTH|TUTOR|SHADOW|LESSON|DICT)[-_]\d+|_AC\d{2}\b|AC[-_][A-Z]{2}[-_][A-Z]+[-_]\d+")
    for base in (java_root, src_root, os.path.join(root, "backend", "src", "main")):
        for f in glob.glob(os.path.join(base, "**", "*.*"), recursive=True):
            if f.endswith((".java", ".ts", ".tsx")):
                for n, line in enumerate(read(f).splitlines(), 1):
                    if old_ac.search(line):
                        problems.append(f"{os.path.relpath(f, root)}:{n}: còn mã AC cũ, dùng mã AC mới theo SRS")
    # Dòng AC trong bảng truy vết phải đủ 6 cột; thừa cột thì sync không đếm được trạng thái.
    for f in glob.glob(os.path.join(root, "docs", "test", "traceability", "*.md")):
        for n, line in enumerate(read(f).splitlines(), 1):
            if not re.match(r"\| AC-[A-Z]+-\d+ \|", line):
                continue
            cells = [c.strip() for c in line.strip()[1:-1].split("|")]
            if len(cells) != 6 or not cells[5].startswith(("Đã có", "Một phần", "Thiếu", "Thủ công", "Không áp dụng")):
                problems.append(f"{os.path.relpath(f, root)}:{n}: dòng AC phải có 6 cột và trạng thái hợp lệ")
    for p in problems:
        print(f"[LỆCH] {p}")
    print(f"Đã kiểm tra quy ước đặt tên và vị trí test, {len(problems)} chỗ lệch.")
    return 1 if problems else 0


def backend_tests(root: str) -> dict[str, int] | None:
    files = glob.glob(os.path.join(root, "backend", "target", "surefire-reports", "TEST-*.xml"))
    if not files:
        return None
    t = {"tests": 0, "failures": 0, "errors": 0, "skipped": 0}
    for f in files:
        r = ET.parse(f).getroot()
        for k in t:
            t[k] += int(r.get(k, 0))
    return t


def jacoco(root: str) -> dict[str, float] | None:
    p = os.path.join(root, "backend", "target", "site", "jacoco", "jacoco.xml")
    if not os.path.exists(p):
        return None
    out = {}
    for c in ET.parse(p).getroot().findall("counter"):
        if c.get("type") in ("LINE", "BRANCH"):
            m, cv = int(c.get("missed")), int(c.get("covered"))
            out[c.get("type")] = round(100 * cv / (cv + m), 1) if cv + m else 0.0
            out[c.get("type") + "_n"] = cv + m
    return out


def frontend_cov(root: str) -> float | None:
    p = os.path.join(root, "frontend", "coverage", "coverage-summary.json")
    if not os.path.exists(p):
        return None
    return json.load(open(p, encoding="utf-8"))["total"]["lines"]["pct"]


def layers(root: str) -> dict[str, int]:
    bt = os.path.join(root, "backend", "src", "test")
    java = [f for f in glob.glob(os.path.join(bt, "**", "*.java"), recursive=True)]
    names = [os.path.basename(f) for f in java]
    unit = [n for n in names if n.endswith("Test.java") and "Integration" not in n and "External" not in n]
    integ = [n for n in names if n.endswith("IntegrationTest.java")]
    api = [f for f in java if f.endswith("IntegrationTest.java") and os.sep + "controller" + os.sep in f]
    fe = glob.glob(os.path.join(root, "frontend", "src", "**", "*.test.ts*"), recursive=True)
    e2e = [
        f for f in glob.glob(os.path.join(root, "e2e", "**", "*.spec.ts"), recursive=True)
        if os.sep + "node_modules" + os.sep not in f
    ]
    perf = [f for f in glob.glob(os.path.join(root, "perf", "**", "*"), recursive=True)
            if f.endswith((".js", ".jmx", ".ts"))]
    sec = [n for n in names if "Security" in n]
    return {
        "Unit (backend)": len(unit),
        "Unit (frontend)": len(fe),
        "Integration": len(integ),
        "API": len(api),
        "E2E / UI": len(e2e),
        "Phi chức năng (hiệu năng)": len(perf),
        "Phi chức năng (bảo mật)": len(sec),
    }


def open_critical(root: str) -> tuple[int, int, bool]:
    """Trả về (số lỗi mở Critical/Blocker, tổng số lỗi, có file đăng ký lỗi)."""
    p = os.path.join(root, "docs", "test", "BUG-REGISTER.md")
    if not os.path.exists(p):
        return 0, 0, False
    crit = total = 0
    for line in read(p).splitlines():
        if re.match(r"\| BUG-\d+", line):
            cells = [c.strip() for c in line.strip().strip("|").split("|")]
            total += 1
            if len(cells) >= 4 and cells[2] in ("Critical", "Blocker") and cells[3] != "Đóng":
                crit += 1
    return crit, total, True


def mark(ok: bool | None) -> str:
    return "Đạt" if ok else ("Chưa đạt" if ok is False else "Chưa đo được")


def cmd_report(root: str, ci_status: str | None, today: str) -> int:
    trace = load_trace(root)
    rows = [r for v in trace.values() for r in v]
    tot = len(rows)
    c = counts(rows)
    have, manual = c[STATUS_HAVE], c[STATUS_MANUAL]
    cov_ac = round(100 * have / tot, 1) if tot else 0.0
    auto = automation_rate(c)
    neg = sum(1 for r in rows if "A" in [x.strip() for x in r[3].split(",")] and status_key(r[5]) == STATUS_HAVE)
    edge = sum(1 for r in rows if "B" in [x.strip() for x in r[3].split(",")] and status_key(r[5]) == STATUS_HAVE)
    bt, jc, fc = backend_tests(root), jacoco(root), frontend_cov(root)
    ly = layers(root)
    crit, bugs, has_reg = open_critical(root)

    tiers = {
        "Unit": ly["Unit (backend)"] + ly["Unit (frontend)"] > 0,
        "Integration": ly["Integration"] > 0,
        "API": ly["API"] > 0,
        "E2E / UI": ly["E2E / UI"] > 0,
        "Phi chức năng": ly["Phi chức năng (hiệu năng)"] + ly["Phi chức năng (bảo mật)"] > 0,
    }
    n_tiers = sum(tiers.values())
    all_pass = None
    if bt is not None:
        all_pass = bt["failures"] == 0 and bt["errors"] == 0
        if ci_status:
            all_pass = all_pass and ci_status == "pass"
    elif ci_status:
        all_pass = ci_status == "pass"

    checks = [
        ("Kế hoạch kiểm thử rõ ràng", os.path.exists(os.path.join(root, "docs", "test", "TEST-PLAN.md")), "docs/test/TEST-PLAN.md"),
        (f"≥ 4 tầng kiểm thử (hiện {n_tiers}/5)", n_tiers >= 4, ", ".join(k for k, v in tiers.items() if v) or "không có"),
        ("Coverage dòng backend ≥ 70%", (jc["LINE"] >= 70) if jc else None, f"{jc['LINE']}%" if jc else "chưa có jacoco.xml (chạy ./mvnw verify)"),
        ("Tỉ lệ test tự động ≥ 70% (tự động / (tự động + thủ công))",
         (auto >= 70) if (have + c[STATUS_PART] + manual) >= 0.8 * tot and tot else None,
         f"{auto}%" if (have + c[STATUS_PART] + manual) >= 0.8 * tot and tot
         else f"chưa đo được: bảng truy vết mới có {round(100 * (have + c[STATUS_PART] + manual) / tot, 1) if tot else 0}% AC có test (cần ≥ 80% mới có ý nghĩa)"),
        ("100% test pass lần chạy cuối", all_pass, (f"{bt['tests']} test, {bt['failures']} failure, {bt['errors']} error" if bt else "chưa có báo cáo surefire")
         + (f"; CI: {ci_status}" if ci_status else "; chưa nhập kết quả CI (--ci-status pass|fail)")),
        ("0 lỗi Critical/Blocker còn mở", (crit == 0) if has_reg else None, f"{crit} mở / {bugs} lỗi đã ghi" if has_reg else "chưa có BUG-REGISTER.md"),
        ("Có bug tracker, vòng đời lỗi và test hồi quy", has_reg and os.path.exists(os.path.join(root, ".github", "ISSUE_TEMPLATE", "bug_report.yml")), "docs/test/BUG-REGISTER.md, .github/ISSUE_TEMPLATE/bug_report.yml"),
        ("Test truy vết tới AC (tỉ lệ AC có test)", (cov_ac >= 80) if tot else None, f"{cov_ac}% ({have}/{tot}); mục tiêu đề xuất ≥ 80%"),
        ("Có ca âm và ca biên", (neg > 0 and edge > 0), f"{neg} AC có ca âm, {edge} AC có ca biên (trong số AC đã có test)"),
    ]

    L = [f"# Báo cáo kiểm thử: {today}", "",
         "> Sinh tự động bởi `tools/test-report/generate.py report`. Chạy `./mvnw verify` và `python tools/test-report/generate.py sync` trước để số liệu mới.", "",
         "## 1. Đối chiếu rubric", "", "| Yêu cầu | Kết quả | Số liệu |", "|---|---|---|"]
    for name, ok, detail in checks:
        L.append(f"| {name} | **{mark(ok)}** | {detail} |")
    L += ["", "## 2. Số liệu chi tiết", "", "### 2.1. Kết quả chạy test (backend)", ""]
    if bt:
        L += ["| Tổng | Failure | Error | Bỏ qua |", "|---:|---:|---:|---:|", f"| {bt['tests']} | {bt['failures']} | {bt['errors']} | {bt['skipped']} |"]
    else:
        L += ["Chưa có `backend/target/surefire-reports`. Chạy `./mvnw verify`."]
    L += ["", "### 2.2. Coverage", "", "| Phần | Dòng | Nhánh |", "|---|---:|---:|"]
    L.append(f"| Backend (JaCoCo) | {jc['LINE']}% ({jc['LINE_n']} dòng) | {jc['BRANCH']}% |" if jc else "| Backend (JaCoCo) | chưa đo | chưa đo |")
    L.append(f"| Frontend (Vitest) | {fc}% | n/a |" if fc is not None else "| Frontend (Vitest) | chưa đo (cần `vitest run --coverage` với reporter `json-summary`) | n/a |")
    L += ["", "### 2.3. Số file test theo tầng", "", "| Tầng | Số file |", "|---|---:|"]
    L += [f"| {k} | {v} |" for k, v in ly.items()]
    L += ["", "### 2.4. Truy vết AC → test", "", "| Trạng thái | Số AC |", "|---|---:|"]
    L += [f"| {k} | {v} |" for k, v in c.items()]
    L += [f"| **Tổng** | **{tot}** |", "", "Theo module:", "", "| Module | Số AC | Đã có | Thiếu | % |", "|---|---:|---:|---:|---:|"]
    for module, rs in trace.items():
        cc = counts(rs)
        L.append(f"| {module} | {len(rs)} | {cc[STATUS_HAVE]} | {cc[STATUS_MISS]} | {round(100 * cc[STATUS_HAVE] / len(rs)) if rs else 0}% |")
    L += ["", "## 3. Việc còn thiếu", ""]
    todo = [f"- {n}: {d}" for n, ok, d in checks if ok is not True]
    L += todo or ["Không có."]
    out = os.path.join(root, "docs", "test", "reports", f"BAO-CAO-{today}.md")
    write(out, "\n".join(L) + "\n")
    print(f"Đã ghi {os.path.relpath(out, root)}")
    for n, ok, _ in checks:
        print(f"  [{mark(ok):>12}] {n}")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("command", choices=["sync", "report", "check", "lint"])
    ap.add_argument("--srs-dir", help="thư mục chứa các module SRS (mặc định: docs/srs trong root)")
    ap.add_argument("--tests-dir", help="thư mục test backend cho lệnh check (mặc định: backend/src/test trong root)")
    ap.add_argument("--root", default=".", help="thư mục gốc repo (mặc định: thư mục hiện tại)")
    ap.add_argument("--ci-status", choices=["pass", "fail"], help="kết quả lần chạy CI cuối trên GitHub Actions")
    ap.add_argument("--date", default=dt.date.today().isoformat(), help="ngày ghi trong báo cáo (YYYY-MM-DD)")
    a = ap.parse_args()
    root = os.path.abspath(a.root)
    srs_dir = os.path.abspath(a.srs_dir) if a.srs_dir else None
    tests_dir = os.path.abspath(a.tests_dir) if a.tests_dir else None
    if a.command == "sync":
        return cmd_sync(root, srs_dir)
    if a.command == "check":
        return cmd_check(root, tests_dir)
    if a.command == "lint":
        return cmd_lint(root)
    return cmd_report(root, a.ci_status, a.date)


if __name__ == "__main__":
    sys.exit(main())
