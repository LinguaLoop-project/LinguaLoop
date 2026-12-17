# Test hiệu năng (phi chức năng)

Thư mục chứa toàn bộ kịch bản kiểm thử hiệu năng Website, tải API lõi và đo độ trễ / độ tin cậy các luồng AI, đối chiếu trực tiếp với `docs/test/TEST-PLAN.md` (mục 6.3) và Bản cam kết sản phẩm.

## Cấu trúc kịch bản & báo cáo

```text
perf/
  README.md
  fixtures/
    sample-speech.wav            # Tệp WAV mẫu TTS tiếng Anh (PCM 16kHz mono, ~4,3s) dùng chung cho Shadowing/Tutor
  k6/
    lib/
      config.js                  # Cấu hình BASE_URL, đăng nhập lấy JWT, tự tìm bài/câu mẫu, xuất Markdown/JSON
    core-5-apis.js               # [Bản cam kết - Website] 5 API thường dùng × 20 lần (p95 ≤ 1s)
    auth-login.js                # [TC2.5 - local/staging] Tải đăng nhập BCrypt đồng thời (10 VU, p95 ≤ 1,5s, AC-TK-07)
    dictation-attempt.js         # [TC2.5 - local/staging] Tải đường ghi DB nghe chép Dictation (10 VU, p95 ≤ 1s, AC-DI-01)
  browser/
    lib/
      ai-runner.js               # Module dùng chung cho đo hiệu năng AI tuần tự từ trình duyệt Chromium (có log tiến độ)
    lcp-pages.js                 # [Bản cam kết - Website] LCP Chromium không cache × 5 lần trên / và /auth/login (trung vị ≤ 2,5s)
    ai-shadowing-scoring.js      # [Bản cam kết - AI #1 & KPI-02] Chấm phát âm Shadowing (≥ 20 lượt tuần tự, p95 ≤ 15s)
    ai-lesson-chat.js            # [Bản cam kết - AI #2] Thực hành AI theo bài - chat chữ (≥ 20 lượt tuần tự, p95 ≤ 15s)
    ai-shadowing-feedback.js     # [Bản cam kết - AI #3] Nhận xét AI lượt đọc qua SSE (≥ 20 lượt tuần tự, p95 ≤ 15s)
    ai-tutor-start.js            # [Bản cam kết - AI #4] Phiên gia sư AI theo câu bắt đầu nói (≥ 20 phiên, ≥ 95% ≤ 15s)
    ai-lesson-translate.js       # [Bản cam kết - AI #5] Gợi ý bản dịch 20 câu khi soạn bài (≥ 20 lượt, p95 ≤ 3 phút & ≥ 95% câu có dịch)
    ai-error-rate-report.js      # [Bản cam kết - AI #6] Tổng hợp tỉ lệ yêu cầu AI lỗi / timeout ≤ 2% (từ ai_usage_logs & JSON đo AI)

docs/test/reports/perf/
  website/                       # Minh chứng Website (Bản cam kết): LCP, 5 API (trước & sau tối ưu)
  load/                          # Minh chứng tải local (TC2.5): auth-login, dictation-attempt, core-5-apis-local
  ai/                            # Minh chứng AI (Bản cam kết): báo cáo .md & .json của 6 chỉ tiêu AI
```

## Quy tắc

- **Luôn chạy từ thư mục gốc repo** (`D:\Learning\TLCN\LinguaLoopApp`) để đường dẫn script (`perf/...`) và nơi lưu báo cáo (`docs/test/reports/perf/...`) chính xác.
- **Không hardcode secret:** Truyền tài khoản mẫu qua biến môi trường (`PERF_EMAIL`, `PERF_PASSWORD`, `PERF_TEACHER_EMAIL`, `PERF_TEACHER_PASSWORD`). Không commit mật khẩu hay token vào repo (CI chạy Gitleaks).
- **Tách biệt môi trường & tránh tải đồng thời vào AI:**
  - `auth-login.js` và `dictation-attempt.js` **chỉ chạy trên local/staging riêng**, tuyệt đối không chạy vào production đang có người dùng thật.
  - Các kịch bản AI (`perf/browser/ai-*.js`) **luôn chạy tuần tự 1 lượt/lần** có giãn cách (`AI_DELAY_MS`) để không vượt giới hạn Azure Speech F0 (1 yêu cầu đồng thời), giới hạn 20 lượt chấm/phút và hạn mức Gemini.
  - Nên dùng **tài khoản học viên test riêng** (không dùng tài khoản của người tham gia thực nghiệm) để không làm lệch thống kê KPI.
- **Theo dõi tiến độ:** Mọi script trong `perf/browser/` đều in log tiến độ `[HH:MM:SS] [i/20] ...` trực tiếp ra `stderr` khi đang chạy; bảng báo cáo Markdown xuất ra `stdout` và lưu vào `REPORT_MD` / `REPORT_JSON`.

## Cách chạy (PowerShell 1 dòng từ thư mục gốc repo)

### 1. Website — 5 API thường dùng (`p95 ≤ 1s`, 20 lần × 1 VU)

```powershell
docker run --rm -i -v "${PWD}:/work" -w /work grafana/k6 run -e BASE_URL=https://www.lingualoop.tech/api/v1 -e PERF_EMAIL='student@example.com' -e PERF_PASSWORD='***' -e REPORT_MD=docs/test/reports/perf/website/perf-core-5-apis-after.md perf/k6/core-5-apis.js
```

### 2. Website — LCP trang chủ & trang đăng nhập (`≤ 2,5s`, Chromium không cache × 5 lần)

Cài Playwright 1 lần trong `e2e/` (`cd e2e; npm init -y; npm i -D @playwright/test; npx playwright install chromium`), sau đó chạy từ thư mục gốc repo:

```powershell
$env:SITE_URL="https://www.lingualoop.tech"; $env:REPORT_MD="docs/test/reports/perf/website/perf-lcp.md"; node perf/browser/lcp-pages.js
```

### 3. Tải API lõi tầng TC2.5 (chỉ chạy local / staging riêng)

Bật PostgreSQL và backend local ở cổng `8080` trước (dùng `clean` nếu vừa đổi nhánh):

```powershell
docker compose -f backend/compose.yaml up -d
cd backend; .\mvnw.cmd clean spring-boot:run "-Dspring-boot.run.profiles=dev"
```

Mở terminal khác tại thư mục gốc repo rồi chạy k6 (dùng tài khoản học viên **tồn tại trong DB local**):

```powershell
# Tải đăng nhập BCrypt đồng thời (10 VU, p95 <= 1,5s)
docker run --rm -i -v "${PWD}:/work" -w /work grafana/k6 run -e BASE_URL=http://host.docker.internal:8080/api/v1 -e PERF_EMAIL='hocvien.demo2@example.com' -e PERF_PASSWORD='***' -e REPORT_MD=docs/test/reports/perf/load/perf-auth-login-local.md perf/k6/auth-login.js

# Tải đường ghi DB Dictation (10 VU, p95 <= 1s)
docker run --rm -i -v "${PWD}:/work" -w /work grafana/k6 run -e BASE_URL=http://host.docker.internal:8080/api/v1 -e PERF_EMAIL='hocvien.demo2@example.com' -e PERF_PASSWORD='***' -e REPORT_MD=docs/test/reports/perf/load/perf-dictation-attempt-local.md perf/k6/dictation-attempt.js
```

### 4. Hiệu năng & Độ tin cậy AI (đo tuần tự từ trình duyệt Chromium, mặc định `AI_RUNS=20`)

> **Chuẩn bị trước khi chạy:**
> - Tài khoản học viên đo AI cần **đủ credit AI** và đã **đồng ý quyền xử lý giọng nói/AI**.
> - Các kịch bản cần audio (`ai-shadowing-scoring.js`, `ai-shadowing-feedback.js`, `ai-tutor-start.js`) tự dùng `perf/fixtures/sample-speech.wav` có sẵn trong repo (hoặc truyền `PERF_AUDIO_PATH` để dùng tệp `.wav` 16kHz mono riêng).
> - Khi đổi từ kịch bản này sang kịch bản khác trong cùng cửa sổ PowerShell, nên xóa các biến tạm cũ (`Remove-Item Env:AI_RUNS, Env:HEADLESS, Env:PERF_ATTEMPTS_JSON, Env:PG_CONTAINER -ErrorAction SilentlyContinue`).

```powershell
# AI #1 & KPI-02: Chấm phát âm Shadowing (p95 <= 15s; xuất JSON để tái sử dụng 20 attemptId cho AI #3)
$env:SITE_URL="https://www.lingualoop.tech"; $env:PERF_EMAIL="student@example.com"; $env:PERF_PASSWORD="***"; $env:REPORT_MD="docs/test/reports/perf/ai/perf-ai-shadowing-scoring.md"; $env:REPORT_JSON="docs/test/reports/perf/ai/perf-ai-shadowing-scoring.json"; node perf/browser/ai-shadowing-scoring.js

# AI #2: Thực hành với AI theo bài - chat chữ (p95 <= 15s)
$env:SITE_URL="https://www.lingualoop.tech"; $env:PERF_EMAIL="student@example.com"; $env:PERF_PASSWORD="***"; $env:REPORT_MD="docs/test/reports/perf/ai/perf-ai-lesson-chat.md"; $env:REPORT_JSON="docs/test/reports/perf/ai/perf-ai-lesson-chat.json"; node perf/browser/ai-lesson-chat.js

# AI #3: Nhận xét AI cho lượt đọc qua SSE (p95 <= 15s, không cache; tái sử dụng attemptIds từ bước AI #1)
$env:SITE_URL="https://www.lingualoop.tech"; $env:PERF_EMAIL="student@example.com"; $env:PERF_PASSWORD="***"; $env:PERF_ATTEMPTS_JSON="docs/test/reports/perf/ai/perf-ai-shadowing-scoring.json"; $env:REPORT_MD="docs/test/reports/perf/ai/perf-ai-shadowing-feedback.md"; $env:REPORT_JSON="docs/test/reports/perf/ai/perf-ai-shadowing-feedback.json"; node perf/browser/ai-shadowing-feedback.js

# AI #4: Phiên gia sư AI theo câu bắt đầu nói (>= 95% trong <= 15s, mở /student/shadowing/:id?sentence=...)
$env:SITE_URL="https://www.lingualoop.tech"; $env:PERF_EMAIL="student@example.com"; $env:PERF_PASSWORD="***"; $env:REPORT_MD="docs/test/reports/perf/ai/perf-ai-tutor-start.md"; $env:REPORT_JSON="docs/test/reports/perf/ai/perf-ai-tutor-start.json"; node perf/browser/ai-tutor-start.js

# AI #5: Gợi ý bản dịch 20 câu khi soạn bài (tài khoản giáo viên; p95 <= 3 phút & >= 95% câu có dịch)
$env:SITE_URL="https://www.lingualoop.tech"; $env:PERF_TEACHER_EMAIL="teacher@example.com"; $env:PERF_TEACHER_PASSWORD="***"; $env:REPORT_MD="docs/test/reports/perf/ai/perf-ai-lesson-translate.md"; $env:REPORT_JSON="docs/test/reports/perf/ai/perf-ai-lesson-translate.json"; node perf/browser/ai-lesson-translate.js

# AI #6 (cách 1): Tổng hợp tỉ lệ lỗi AI <= 2% từ toàn bộ file docs/test/reports/perf/ai/perf-ai-*.json
$env:REPORT_MD="docs/test/reports/perf/ai/perf-ai-error-rate.md"; node perf/browser/ai-error-rate-report.js

# AI #6 (cách 2): Tổng hợp kèm log backend ai_usage_logs (từ container Postgres hoặc CSV xuất từ VPS qua AI_LOGS_CSV)
$env:PG_CONTAINER="backend-postgres-1"; $env:REPORT_MD="docs/test/reports/perf/ai/perf-ai-error-rate.md"; node perf/browser/ai-error-rate-report.js
```

> **Mẹo chạy thử & quan sát:**
> - Truyền `$env:AI_RUNS="2"` để chạy thử nhanh 2 lượt kiểm tra tài khoản/credit trước khi bỏ biến này để đo đủ 20 lượt.
> - Riêng `ai-tutor-start.js`, có thể thêm `$env:HEADLESS="false"` nếu muốn hiện cửa sổ Chromium xem trực tiếp thao tác mở phiên gia sư.

> **Độ chính xác AI (bộ mẫu 30 mục):** xem [accuracy/README.md](accuracy/README.md).
