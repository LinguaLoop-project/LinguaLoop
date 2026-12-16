# Test hiệu năng (phi chức năng)

Thư mục chứa các kịch bản đo thời gian phản hồi API, đo LCP trang chính và kiểm thử tải cục bộ, đối chiếu với `docs/test/TEST-PLAN.md` (mục 6.3) và Bản cam kết sản phẩm.

## Cấu trúc

```text
perf/
  README.md
  k6/
    lib/
      config.js              # Cấu hình BASE_URL, đăng nhập lấy JWT, tự tìm bài/câu mẫu, xuất báo cáo Markdown/JSON
    core-5-apis.js           # [Bản cam kết - chỉ đọc] 5 API thường dùng × 20 lần (p95 ≤ 1s)
    auth-login.js            # [TC2.5 - local/staging] Tải đăng nhập BCrypt đồng thời (10 VU, p95 ≤ 1,5s, AC-TK-07)
    dictation-attempt.js     # [TC2.5 - local/staging] Tải đường ghi DB nghe chép Dictation (10 VU, p95 ≤ 1s, AC-DI-01)
  browser/
    lcp-pages.js             # [Bản cam kết - chỉ đọc] LCP Chromium không cache × 5 lần trên / và /auth/login (trung vị ≤ 2,5s)
```

## Quy tắc

- **Ngưỡng rõ ràng:** Mọi kịch bản đều khai báo ngưỡng pass/fail khớp `docs/test/TEST-PLAN.md` mục 6.3.
- **Luôn chạy từ thư mục gốc repo** (`D:\Learning\TLCN\LinguaLoopApp`) để đường dẫn script (`perf/k6/...`) và đường dẫn xuất báo cáo (`docs/test/reports/...`) chính xác.
- **Tách biệt môi trường đo:**
  - Trên môi trường đang có người dùng thực nghiệm (`https://www.lingualoop.tech`), **chỉ chạy 2 kịch bản chỉ-đọc, tải nhẹ**: `perf/browser/lcp-pages.js` và `perf/k6/core-5-apis.js` (1 VU, dùng 1 tài khoản học viên test riêng đã xác thực email).
  - Các kịch bản chịu tải (`auth-login.js`, `dictation-attempt.js`) **chỉ chạy ở local hoặc staging riêng**, tuyệt đối không chạy vào production đang có người dùng thật (tránh tăng tải và ghi dữ liệu mẫu vào `sentence_attempts`).
- **Không hardcode secret:** Truyền tài khoản học viên mẫu qua biến môi trường `PERF_EMAIL` và `PERF_PASSWORD`. Không commit mật khẩu hay token vào repo (CI chạy Gitleaks).
- **Không đưa dịch vụ ngoài tính phí vào kịch bản tải:** Azure Speech bậc F0 (giới hạn 1 yêu cầu đồng thời) và Gemini không được bắn tải đồng thời bằng k6.
- **Lưu minh chứng:** Xuất báo cáo tóm tắt vào `docs/test/reports/` bằng biến `REPORT_MD` (và `REPORT_JSON` nếu cần).

## Cách chạy

### 1. Đo chỉ tiêu Bản cam kết — 5 API thường dùng (chỉ đọc, 1 VU × 20 lần)

#### Cách A: Chạy bằng Docker (không cần cài `k6`, khuyên dùng)

Yêu cầu Docker Desktop đang chạy. Thực thi từ **thư mục gốc repo**:

```powershell
docker run --rm -i `
  -v "${PWD}:/work" -w /work `
  grafana/k6 run `
  -e BASE_URL=https://www.lingualoop.tech/api/v1 `
  -e PERF_EMAIL=student-perf@example.com `
  -e PERF_PASSWORD='***' `
  -e REPORT_MD=docs/test/reports/perf-core-5-apis.md `
  perf/k6/core-5-apis.js
```

> **Lưu ý khi chạy bằng Docker trỏ về backend local trên Windows/macOS:** thay `localhost` thành `host.docker.internal` (ví dụ `-e BASE_URL=http://host.docker.internal:8080/api/v1`).

#### Cách B: Cài `k6` trực tiếp trên máy

Cài bằng `winget` (Windows):

```powershell
winget install k6 --source winget
```

Đóng mở lại terminal, rồi chạy từ **thư mục gốc repo**:

```powershell
k6 run `
  -e BASE_URL=https://www.lingualoop.tech/api/v1 `
  -e PERF_EMAIL=student-perf@example.com `
  -e PERF_PASSWORD='***' `
  -e REPORT_MD=docs/test/reports/perf-core-5-apis.md `
  perf/k6/core-5-apis.js
```

### 2. Đo chỉ tiêu Bản cam kết — LCP trang chủ & đăng nhập (Chromium, không cache)

Yêu cầu Node.js và Playwright (xem `e2e/README.md` để cài `@playwright/test` và Chromium):

```powershell
$env:SITE_URL="https://www.lingualoop.tech"
$env:REPORT_MD="docs/test/reports/perf-lcp.md"
node perf/browser/lcp-pages.js
```

Các biến tùy chọn: `LCP_RUNS` (mặc định `5`), `LCP_THRESHOLD_MS` (mặc định `2500`), `REPORT_JSON`.

### 3. Kiểm thử tải tầng phi chức năng (chỉ chạy local / staging riêng)

Dùng `host.docker.internal:8080` nếu chạy k6 qua Docker, hoặc `localhost:8080` nếu cài k6 trực tiếp:

```powershell
# Tải đăng nhập BCrypt đồng thời (mặc định PERF_VUS=10)
docker run --rm -i -v "${PWD}:/work" -w /work grafana/k6 run `
  -e BASE_URL=http://host.docker.internal:8080/api/v1 `
  -e PERF_EMAIL=student-perf@example.com `
  -e PERF_PASSWORD='***' `
  -e REPORT_MD=docs/test/reports/perf-auth-login.md `
  perf/k6/auth-login.js

# Tải đường ghi DB Dictation (mặc định PERF_VUS=10; tự tìm bài/câu mở khóa hoặc truyền PERF_LESSON_ID & PERF_SENTENCE_ID)
docker run --rm -i -v "${PWD}:/work" -w /work grafana/k6 run `
  -e BASE_URL=http://host.docker.internal:8080/api/v1 `
  -e PERF_EMAIL=student-perf@example.com `
  -e PERF_PASSWORD='***' `
  -e REPORT_MD=docs/test/reports/perf-dictation-attempt.md `
  perf/k6/dictation-attempt.js
```
