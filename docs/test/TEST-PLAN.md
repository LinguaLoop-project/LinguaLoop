# Kế hoạch kiểm thử LinguaLoop

> Tài liệu kế hoạch kiểm thử chính thức của dự án **LinguaLoop**, phục vụ triển khai kiểm thử nhiều tầng, bảo đảm chất lượng theo tiêu chí **TC2.5** của rubric và đối chiếu **Bản cam kết sản phẩm**.

| Mục | Nội dung |
|---|---|
| Phiên bản | 1.0  |
| Người phụ trách | Nguyễn Trí Lâm (23110250) và Nguyễn Văn Kế (23110234) |
| Cập nhật lần cuối | 2026-12-17 (Tuần 14) |
| Báo cáo kiểm thử | Số liệu tổng hợp tại mục 10; báo cáo hiệu năng tại [docs/test/reports/perf/](reports/README.md) |

## 1. Mục tiêu kiểm thử

1. Xác nhận từng tiêu chí chấp nhận (AC) trong `docs/srs/*/usecase.md` được thỏa mãn, bao gồm luồng chính, ca âm và ca biên.
2. Ngăn chặn lỗi hồi quy khi phát triển và sửa lỗi (mỗi lỗi đã sửa đều gắn với test hồi quy tương ứng trong [BUG-REGISTER.md](BUG-REGISTER.md)).
3. Bảo đảm toàn bộ chỉ tiêu chất lượng chức năng, độ phủ mã nguồn, tự động hóa (mục 6.2) và hiệu năng/độ tin cậy theo Bản cam kết (mục 6.3).

## 2. Phạm vi

### 2.1. Trong phạm vi

| Nhóm | Module (theo `docs/srs/`) |
|---|---|
| Học viên | TK, HT, SH, DI, TC, TH, PR, AI, NT |
| Giáo viên / nội dung | BH, BT, CD, BC, TN, XL |
| Quản trị | QT, GA, NK |
| Phi chức năng | Bảo mật (xác thực JWT/refresh cookie, phân quyền theo vai trò, xác thực chữ ký VNPAY), hiệu năng API & tải trang (LCP, k6), độ trễ & độ tin cậy AI, khả năng chịu lỗi khi dịch vụ ngoài gián đoạn |

### 2.2. Ngoài phạm vi

- Dịch vụ bên thứ ba tự nó (Azure Speech, Gemini API/Live, VNPAY sandbox/live, Google OAuth, YouTube): kiểm thử tích hợp qua WireMock/stub trên CI; chỉ gọi dịch vụ thật trong nhóm `*ExternalTest` chạy thủ công và các kịch bản đo hiệu năng AI có kiểm soát trong `perf/`.
- Ứng dụng di động native (iOS/Android): không xây dựng; giao diện web responsive được kiểm tra không vỡ/tràn bố cục trên màn hình di động nhỏ.
- Trình duyệt cũ (Internet Explorer, Safari dưới 16): chỉ hỗ trợ và kiểm thử trên Chrome, Edge và Chromium bản mới.
- Kiểm thử chịu tải quy mô lớn (> 100 người dùng đồng thời): phạm vi đồ án đo tải cơ bản (10 VU đồng thời và 20 lượt tuần tự cho mỗi kịch bản theo Bản cam kết).
- Gamification mở rộng (XP, huy hiệu, bảng xếp hạng): nằm ngoài phạm vi bản giao nộp hiện tại.

## 3. Tầng kiểm thử

Hệ thống triển khai đủ **5 tầng kiểm thử** (vượt ngưỡng ≥ 4 tầng của rubric), kết hợp nhóm test dịch vụ ngoài chạy tay:

| Tầng | Mục đích | Công cụ | Vị trí | Hiện trạng |
|---|---|---|---|---|
| **1. Unit (Backend)** | Logic nghiệp vụ thuần (chấm điểm nghe chép, chuẩn hóa âm vị, tính điểm Shadowing, quy tắc SM-2, validation mật khẩu, VAD, email HTML...) | JUnit 5, Mockito | `backend/src/test/**/*Test.java` | Đã triển khai (**79** file) |
| **1. Unit (Frontend)** | Hàm tiện ích, schema validation, store, hook, bộ điều khiển phiên AI/gia sư, phím tắt ôn tập, đối xứng i18n | Vitest (`environment: "node"`) | `frontend/src/**/*.test.ts` | Đã triển khai (**100** file, **1.019** test, coverage **82,9%**) |
| **2. Integration** | Service + Repository + Flyway migration + PostgreSQL 17 thật | Spring Boot Test, Testcontainers (PostgreSQL) | `backend/src/test/**/*IntegrationTest.java` | Đã triển khai (**92** file) |
| **3. API** | Hợp đồng REST endpoint, mã lỗi `ApiResponse`, phân quyền `401/403/404`, giới hạn tốc độ & chữ ký thanh toán | MockMvc, Spring Boot Test, WireMock | `backend/src/test/**/controller/*IntegrationTest.java` | Đã triển khai (**54** file) |
| **4. E2E / UI** | Luồng người dùng đầu-cuối trên trình duyệt thật phủ 12 UC tiêu biểu của cả 4 vai trò (Khách, Học viên, Giáo viên, Quản trị viên) | Playwright (Chromium), Mailpit | `e2e/tests/{auth,student,teacher,admin}/*.spec.ts` | Đã triển khai (**9** file, **25** test case), chạy tự động trên GitHub Actions (`.github/workflows/e2e.yml`) |
| **5. Phi chức năng** | Bảo mật (JWT, RBAC, webhook signature), hiệu năng LCP/API/tải đồng thời và độ trễ/độ tin cậy AI | `SecurityIntegrationTest`, k6 (Docker `grafana/k6`), Playwright Chromium | `backend/src/test/.../security`, `perf/k6/`, `perf/browser/` | Đã triển khai (**2** file bảo mật, **12** file hiệu năng kèm báo cáo trong `docs/test/reports/perf/`) |
| **Tích hợp ngoài (chạy tay)** | Kiểm chứng kết nối thực với Azure Speech, Gemini khi cần | JUnit (`*ExternalTest`, `@Disabled` mặc định trên CI) | `backend/src/test/**/*ExternalTest.java` | Có, tách khỏi CI để tránh phụ thuộc quota/mạng ngoài |

## 4. Môi trường và dữ liệu

| Hạng mục | Mô tả |
|---|---|
| Backend | Java 21, Maven Wrapper (`./mvnw`), Spring Boot 4.1.1 |
| CSDL kiểm thử | PostgreSQL 17 trong container (Testcontainers cho JUnit; Docker Compose `backend/compose.yaml` và service container cho E2E CI) |
| Dịch vụ ngoài & Email | WireMock cho OAuth/AI/VNPAY trong integration test; Mailpit (`:1025`/`:8025`) để bắt và đọc thư xác thực / đặt lại mật khẩu thật trong E2E |
| Đồng hồ giả lập | `TestClockConfiguration` (`MutableClock`) để kiểm thử hết hạn token, khóa tài khoản 15 phút, lịch ôn SM-2 và gia hạn gói Pro |
| Frontend | Node 22/24, Vitest 5 (`v8` coverage), ESLint (`--max-warnings 0`), TypeScript + Vite build |
| E2E CI | GitHub Actions `.github/workflows/e2e.yml`: PostgreSQL 17 + Mailpit + Backend Spring Boot (`seed-ci.sql`) + Frontend Vite + Playwright Chromium |
| CI/CD chính | GitHub Actions: `backend-ci.yml` (Build, SpotBugs, SonarCloud BE, Surefire + JaCoCo, Trivy/Dependency Check, Docker), `frontend-ci.yml` (Build, ESLint, SonarCloud FE, Vitest coverage, Vercel), `e2e.yml` (Playwright) |
| Dữ liệu mẫu & Fixture | Các lớp `*TestData.java` (`AdminUserTestData`, `DictationTestData`...), dữ liệu seed E2E tối thiểu (`e2e/scripts/seed-ci.sql`), fixture tài khoản/mock dịch vụ ngoài (`e2e/fixtures/auth.ts`, `e2e/fixtures/mockApi.ts`), mẫu giọng nói WAV (`perf/fixtures/sample-speech.wav`) |

## 5. Quy trình và công cụ hỗ trợ

| Việc | Công cụ / Lệnh |
|---|---|
| Chạy test + coverage backend | `cd backend && ./mvnw verify` (Surefire, JaCoCo) |
| Phân tích tĩnh & bảo mật | SpotBugs, SonarCloud (backend & frontend), Trivy, Gitleaks |
| Chạy test + coverage frontend | `cd frontend && npm run test:coverage` (cổng ≥ 70% trong `vite.config.ts`) |
| Chạy E2E Playwright | `cd e2e && npx playwright test` (xem hướng dẫn tại `e2e/README.md`) |
| Chạy kiểm thử hiệu năng | k6 qua Docker & Playwright script (xem hướng dẫn tại `perf/README.md`) |
| Đồng bộ & kiểm tra truy vết AC → test | `python tools/test-report/generate.py sync` và `check` ([TRACEABILITY-AC-TEST.md](TRACEABILITY-AC-TEST.md)) |
| Kiểm tra quy ước đặt tên & vị trí test | `python tools/test-report/generate.py lint` (chạy tự động ở job `Quy ước test` trên CI) |
| Sinh báo cáo kiểm thử | `python tools/test-report/generate.py report --ci-status pass` → `docs/test/reports/` |
| Đối chiếu rubric | [RUBRIC-CHECKLIST.md](RUBRIC-CHECKLIST.md) |
| Quy ước viết test | [TESTING-CONVENTION.md](../convention/TESTING-CONVENTION.md) |
| Quản lý lỗi | GitHub Issues (`.github/ISSUE_TEMPLATE/bug_report.yml`) và [BUG-REGISTER.md](BUG-REGISTER.md) |

## 6. Tiêu chí vào và ra

### 6.1. Tiêu chí vào (bắt đầu kiểm thử một đợt)

- Mã nguồn biên dịch sạch (`./mvnw test-compile` và `npm run build` xanh).
- AC của chức năng cần kiểm thử đã được chốt trong `docs/srs/<module>/usecase.md`.
- Môi trường kiểm thử sẵn sàng (Docker hoạt động, PostgreSQL/Mailpit khởi tạo được, cấu hình `.env`/profile test hợp lệ).

### 6.2. Tiêu chí ra (chất lượng chức năng & tự động hóa)

| Chỉ tiêu | Ngưỡng cam kết | Cách đo | Trạng thái chốt (17/12/2026) |
|---|---|---|---|
| Coverage dòng module cốt lõi (backend) | ≥ 70% | JaCoCo (`pom.xml` đặt cổng `0.70`, loại `config`, `dto`, `entity`) | **Đạt — 93,8%** (nhánh **83,3%**) |
| Coverage dòng logic cốt lõi (frontend) | ≥ 70% | Vitest (`vite.config.ts` đặt cổng `70%` cho `features/**`, `stores/**`, `hooks/**`) | **Đạt — 82,9%** (nhánh **78,3%**) |
| Số tầng kiểm thử triển khai | ≥ 4 tầng | Đếm tầng có bộ test tự động chạy thật | **Đạt — 5/5 tầng** |
| Tỉ lệ test case tự động hóa | ≥ 70% | Bảng truy vết: số AC tự động / (tự động + thủ công) | **Đạt — 96,2%** |
| Kết quả lần chạy CI cuối trên `main` | 100% test pass | GitHub Actions (`CI/CD`, `Frontend CI/CD`, `E2E Tests (Playwright)`) | **Đạt — 100% pass** |
| Defect mức Critical/Blocker còn mở lúc bảo vệ | 0 | [BUG-REGISTER.md](BUG-REGISTER.md) & GitHub Issues | **Đạt — 0 lỗi mở** (17/17 lỗi đã đóng) |
| Truy vết AC → test (0 tham chiếu hỏng) | 100% tham chiếu hợp lệ; ≥ 80% AC đã có hoặc đang phủ test | `generate.py check` & [TRACEABILITY-AC-TEST.md](TRACEABILITY-AC-TEST.md) | **1272/1272** tham chiếu hợp lệ (`717/915` AC = **78,4%** đã có/một phần; `451/915` = **49,3%** đầy đủ) |
| Bao phủ ca âm và ca biên | Đầy đủ ở các module cốt lõi | Cột "Loại" trong `docs/test/traceability/*.md` | **Đạt** (**237** AC có ca âm, **87** AC có ca biên) |

### 6.3. Chỉ tiêu hiệu năng và độ tin cậy (khớp Bản cam kết)

| Hạng mục | Chỉ tiêu | Ngưỡng đạt | Cách đo & kịch bản | Báo cáo minh chứng |
|---|---|---|---|---|
| Tải trang chính (LCP) | Trang chủ (`/`) và trang đăng nhập (`/login`) | Trung vị ≤ 2,5 giây | Chromium không cache, 5 lần tải mỗi trang (`perf/browser/lcp-pages.js`) | [perf-lcp.md](reports/perf/website/perf-lcp.md) |
| 5 API thường dùng | `/lessons`, `/stats/overview`, `/review/daily-plan`, `/subscriptions/plans`, `/vocab/saved-words` | p95 ≤ 1 giây; lỗi < 1% | 20 lần gọi mỗi API (`perf/k6/core-5-apis.js`) | [perf-core-5-apis-after.md](reports/perf/website/perf-core-5-apis-after.md) |
| Chịu tải đăng nhập (local/staging) | `POST /api/v1/auth/login` (CPU-bound BCrypt) | p95 ≤ 1,5 giây; lỗi < 1% | 10 VU đồng thời (`perf/k6/auth-login.js`) | [perf-auth-login-local.md](reports/perf/load/perf-auth-login-local.md) |
| Chịu tải ghi DB nghe chép (local/staging) | `GET prompt` + `POST /dictation/sentences/{id}/attempts` | p95 ≤ 1 giây; lỗi < 1% | 10 VU đồng thời (`perf/k6/dictation-attempt.js`) | [perf-dictation-attempt-local.md](reports/perf/load/perf-dictation-attempt-local.md) |
| Chấm phát âm Shadowing (AI) | Từ lúc gửi bản ghi đến lúc nhận điểm | p95 ≤ 5 giây (KPI-02 log backend ≤ 1 phút) | Đo từ trình duyệt, tuần tự ≥ 20 lượt (`perf/browser/ai-shadowing-scoring.js`) | [perf-ai-shadowing-scoring.md](reports/perf/ai/perf-ai-shadowing-scoring.md) |
| Thực hành với AI theo bài (chat chữ) | Từ lúc gửi câu hỏi đến lúc nhận đủ câu trả lời | p95 ≤ 15 giây | Đo từ trình duyệt, tuần tự ≥ 20 lượt (`perf/browser/ai-lesson-chat.js`) | [perf-ai-lesson-chat.md](reports/perf/ai/perf-ai-lesson-chat.md) |
| Nhận xét AI cho lượt đọc | Từ lúc yêu cầu đến lúc nhận đủ nhận xét (SSE) | p95 ≤ 15 giây | Đo từ trình duyệt, tuần tự ≥ 20 lượt không cache (`perf/browser/ai-shadowing-feedback.js`) | [perf-ai-shadowing-feedback.md](reports/perf/ai/perf-ai-shadowing-feedback.md) |
| Phiên gia sư AI theo câu | Tỉ lệ phiên nói câu đầu tiên trong 15 giây từ lúc tạo phiên | ≥ 95% | Đo từ trình duyệt, tuần tự ≥ 20 phiên (`perf/browser/ai-tutor-start.js`) | [perf-ai-tutor-start.md](reports/perf/ai/perf-ai-tutor-start.md) |
| Gợi ý bản dịch khi soạn bài | Thời gian tạo gợi ý 20 câu & tỉ lệ câu có gợi ý | p95 ≤ 3 phút; ≥ 95% câu có gợi ý | Đo từ trình duyệt, tuần tự ≥ 20 lượt (`perf/browser/ai-lesson-translate.js`) | [perf-ai-lesson-translate.md](reports/perf/ai/perf-ai-lesson-translate.md) |
| Độ tin cậy AI | Tỉ lệ yêu cầu AI lỗi hoặc quá thời gian chờ | ≤ 2% | Tổng hợp từ `ai_usage_logs` & kết quả đo AI (`perf/browser/ai-error-rate-report.js`) | [perf-ai-error-rate.md](reports/perf/ai/perf-ai-error-rate.md) |
| Uptime môi trường triển khai | `/actuator/health` | ≥ 99% | Better Stack kiểm tra mỗi 3 phút | Bảng giám sát Better Stack |

### 6.4. Độ chính xác của AI trên bộ mẫu cố định (khớp Bản cam kết)

Mỗi chỉ tiêu dùng một bộ 30 mục cố định trong `perf/accuracy/datasets/`, gọi AI thật trên production rồi đối chiếu với nhãn ghi trước (`perf/accuracy/`, hướng dẫn ở [README](../../perf/accuracy/README.md)).

| Hạng mục | Ngưỡng đạt | Kết quả (17/12/2026) | Báo cáo minh chứng |
|---|---|---|---|
| Chấm phát âm Shadowing, 30 bản ghi | ≥ 80% | **97,60%** (244/250 từ), đạt. Phát hiện từ đọc sai 11/15 (73,3%), báo nhầm 2/235 (0,85%) | [perf-ai-accuracy-shadowing.md](reports/perf/ai/perf-ai-accuracy-shadowing.md) |
| Thực hành với AI theo bài, 30 cặp hỏi đáp | ≥ 80% | **100%** (30/30), đạt | [perf-ai-accuracy-lesson-chat.md](reports/perf/ai/perf-ai-accuracy-lesson-chat.md) |
| Nhận xét AI cho lượt đọc, 30 bản ghi | ≥ 80% | **66,67%** (20/30), **chưa đạt** | [perf-ai-accuracy-shadowing-feedback.md](reports/perf/ai/perf-ai-accuracy-shadowing-feedback.md) |
| Gợi ý bản dịch, 30 câu | ≥ 90% | **100%** (30/30 dùng được: 28 dùng ngay, 2 sửa nhỏ, 0 sai nghĩa), đạt; tính riêng "dùng ngay" là 93,3% (28/30), vẫn đạt. Người chấm ngoài nhóm | [perf-ai-accuracy-translation.md](reports/perf/ai/perf-ai-accuracy-translation.md) |

**Điều kiện và giới hạn của kết quả**

- **Bộ ghi âm là giọng máy.** Hai bộ Shadowing và nhận xét dùng giọng Microsoft David và Zira; từ bị đọc sai là một từ khác, khác nhiều âm, nói thay cho từ gốc. Lần thử đầu thay âm đầu (`th` thành `d`) và lần thứ hai dùng cặp từ gần như đồng âm, nhưng Azure bỏ qua cả hai, nên bộ mẫu được đổi sang cặp từ khác nhau nhiều âm (ví dụ hawks và hooks) trước khi đóng băng. Kết quả vì vậy chỉ chứng minh cho loại lỗi rõ, chưa đại diện cho lỗi phát âm tự nhiên của người học.
- **Shadowing:** 94% số từ vốn đọc đúng nên độ chính xác chung dễ cao; khả năng phát hiện từ đọc sai (73,3%) phản ánh sát hơn. Bốn từ bị bỏ sót đều khác từ gốc ít âm (such/search, very/berry, usually/unusually, sometimes/summertime).
- **Thực hành theo bài:** người đo trả lời trực tiếp câu hỏi AI vừa hỏi và gán nhãn đúng/sai theo lời thoại trước khi xem nhận xét (bộ cặp hỏi đáp soạn sẵn không dùng được vì AI tự sinh câu hỏi). Phần lớn câu hỏi của AI có dạng chọn một trong hai nên phép đo khá dễ.
- **Nhận xét lượt đọc, 10 mục không đạt:** 2 mục AI không nêu từ sai vì Azure không chấm thấp từ đó; 5 mục nêu đúng từ nhưng mô tả sai âm khác biệt do dữ liệu âm vị Azure trả về; 3 mục thiếu gợi ý cụ thể (bảng mẹo khẩu hình chưa có âm đó). AI chỉ dựa trên điểm Azure, không bịa thêm. Cấu hình Azure đã bật phát hiện từ thay thế (`miscue`) và trường `recognizedText` trùng câu mẫu (28/30) nên không bổ sung được thông tin. Hướng cải thiện: bổ sung mẹo khẩu hình cho âm còn thiếu, yêu cầu mô tả lỗi nêu âm cụ thể, và đo lại bằng giọng người thật. Phân tích từng mục: [perf-ai-accuracy-shadowing-feedback-analysis.md](reports/perf/ai/perf-ai-accuracy-shadowing-feedback-analysis.md).
- **Người chấm:** Nguyễn Trí Lâm

## 7. Quản lý lỗi

Sổ đăng ký lỗi tập trung tại [BUG-REGISTER.md](BUG-REGISTER.md) và theo dõi chi tiết bằng GitHub Issues (mẫu `.github/ISSUE_TEMPLATE/bug_report.yml`).

| Mức độ | Định nghĩa | Hạn xử lý |
|---|---|---|
| Blocker / Critical | Mất dữ liệu, lỗ hổng bảo mật, không đăng nhập được, sập luồng chính | Sửa trong vòng 2 ngày; bắt buộc 0 lỗi mở trước khi bảo vệ |
| Major | Một chức năng chính hoạt động sai nhưng có cách tránh | Sửa trong tuần phát hiện |
| Minor | Sai giao diện, thông báo, chính tả, trải nghiệm nhỏ | Sửa trước mốc chốt Tuần 14 (trước bảo vệ) |

**Vòng đời lỗi:** `Mới → Đã xác nhận → Đang sửa → Đã sửa → Đã kiểm lại → Đóng`.
**Điều kiện đóng lỗi:** Bản sửa đã gộp vào `main`, có **test hồi quy** tái hiện lỗi và pass trên CI, đã kiểm tra lại và cập nhật ngày đóng trong [BUG-REGISTER.md](BUG-REGISTER.md).

## 8. Phân công và lịch thực hiện

### 8.1. Phân công theo module

| Thành viên | Module phụ trách | Trách nhiệm kiểm thử |
|---|---|---|
| Nguyễn Văn Kế (23110234) | TK, DI, NT, BT, HT, CD, QT, XL, NK | Unit/Integration/API test backend & frontend, cập nhật bảng truy vết các module phụ trách, rà soát PR |
| Nguyễn Trí Lâm (23110250) | BH, SH, PR, GA, AI, TC, TH, TN, BC | Unit/Integration/API test backend & frontend, xây dựng bộ E2E Playwright (`e2e/`), bộ kiểm thử hiệu năng (`perf/`), workflow CI E2E và tổng hợp báo cáo kiểm thử |

### 8.2. Lịch mốc thực hiện

| Hạng mục | Người phụ trách | Mốc hoàn thành | Trạng thái |
|---|---|---|---|
| Thiết lập khung kiểm thử, CI/CD, SonarCloud, bug tracker & `generate.py` | Kế & Lâm | Tuần 6–10 | Hoàn tất |
| Mở rộng coverage frontend (`features/**`, `stores/**`, `hooks/**`), đặt cổng 70% & kết nối SonarCloud | Kế & Lâm | Tuần 10–13 | Hoàn tất |
| Chuẩn hóa tên/vị trí test theo `TESTING-CONVENTION.md`, bật lint CI & đồng bộ truy vết 18 module | Kế & Lâm | Tuần 13 | Hoàn tất |
| Triển khai bộ kiểm thử hiệu năng (`perf/`: k6 + LCP + AI) & tối ưu `BUG-014` (`daily-plan`) | Lâm | Tuần 14 | Hoàn tất |
| Triển khai 9 file / 25 ca E2E Playwright (`e2e/`) & tích hợp CI (`.github/workflows/e2e.yml`) | Lâm | Tuần 14 | Hoàn tất |
| Xử lý, kiểm hồi quy và đóng toàn bộ 17 lỗi đã phát hiện (`BUG-001`–`BUG-017`) | Kế & Lâm | Tuần 14 | Hoàn tất |
| Chốt kế hoạch kiểm thử (`TEST-PLAN.md` v1.0) và tổng hợp số liệu kiểm thử cuối kỳ | Lâm & Kế | Tuần 14 (17/12/2026) | Hoàn tất |

## 9. Rủi ro và biện pháp giảm thiểu

| Rủi ro | Ảnh hưởng | Biện pháp giảm thiểu |
|---|---|---|
| Test gọi dịch vụ ngoài (Azure Speech, Gemini, VNPAY) không ổn định | CI đỏ giả, tốn quota AI/API | Giả lập bằng WireMock/stub trên CI; tách `*ExternalTest` chạy tay; giữ bộ `perf/` chạy thủ công theo mốc |
| Hạn mức Azure Speech bậc F0 / Gemini API bị rate-limit khi đo hiệu năng AI | Sai lệch độ trễ hoặc tăng tỉ lệ lỗi AI | Chạy kịch bản AI tuần tự có giãn cách và log chi tiết nguyên nhân từng lượt trong `docs/test/reports/perf/ai/` |
| Khác biệt hệ điều hành Windows vs Linux (vd `EspeakIpaGeneratorTest`, CRLF) | Test cục bộ Windows lệch với môi trường triển khai | Dùng GitHub Actions (`ubuntu-latest`) làm nguồn chân lý cuối cùng trước khi merge |
| Số lượng AC lớn (915 AC trên 18 module) dễ sót truy vết hoặc sai tên test | Sai lệch báo cáo rubric | Tự động hóa kiểm tra bằng `generate.py check` và job `Quy ước test` (`generate.py lint`) trên mọi PR |

## 10. Số liệu tổng hợp chốt trước bảo vệ (17/12/2026)

| Số liệu | Giá trị chốt | Minh chứng |
|---|---|---|
| Kiểm thử Backend (CI Linux `main`) | **2.002** test (**0** lỗi, **0** thất bại, **4** `*ExternalTest` bỏ qua chủ đích) | GitHub Actions `CI/CD` |
| Coverage dòng / nhánh Backend (JaCoCo) | **93,8%** dòng (`10.294` dòng) / **83,3%** nhánh (cổng 70%) | GitHub Actions `CI/CD` — artifact `jacoco-report` |
| Kiểm thử Frontend (Vitest) | **100** file / **1.019** test (**100%** pass) | GitHub Actions `Frontend CI/CD` |
| Coverage dòng / nhánh Frontend (Vitest) | **82,9%** dòng / **78,3%** nhánh (cổng 70%) | GitHub Actions `Frontend CI/CD` — artifact `coverage-report` |
| Kiểm thử E2E / UI (Playwright Chromium) | **9** file / **25** test case (**100%** pass trên CI `main`) | GitHub Actions `E2E Tests (Playwright)` |
| Kiểm thử Phi chức năng | **2** file bảo mật + **12** kịch bản hiệu năng (`perf/`) + **4/4** bộ đo độ chính xác AI (Shadowing 97,60%, thực hành theo bài 100%, bản dịch 100%, nhận xét lượt đọc 66,67% chưa đạt) | `docs/test/reports/perf/` (mục 6.4) |
| Tỉ lệ test tự động hóa | **96,2%** (`717` AC tự động / `28` AC thủ công) | [TRACEABILITY-AC-TEST.md](TRACEABILITY-AC-TEST.md) & `generate.py report` |
| Truy vết AC → test | **915** AC trên **18** module; **1.272/1.272** tham chiếu hợp lệ (`0` lỗi); **237** AC có ca âm, **87** AC có ca biên | [TRACEABILITY-AC-TEST.md](TRACEABILITY-AC-TEST.md) |
| Sổ đăng ký lỗi | **17/17** lỗi đã đóng (**0** lỗi mở, **0** Critical/Blocker) | [BUG-REGISTER.md](BUG-REGISTER.md) |
