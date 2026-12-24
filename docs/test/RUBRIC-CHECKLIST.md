# Đối chiếu rubric kiểm thử (TC2.5, mức 5)

> Mỗi yêu cầu của rubric gắn với **minh chứng** nộp cho hội đồng và **lệnh** tạo ra minh chứng đó. Rubric chấm theo minh chứng: thiếu minh chứng thì tiêu chí không được xếp từ mức 4 trở lên.
> Số liệu chốt nằm ở mục 10 của [TEST-PLAN.md](TEST-PLAN.md). Khi cần bản chi tiết, sinh bằng `python tools/test-report/generate.py report`.

| # | Yêu cầu của rubric (mức 5) | Minh chứng | Cách tạo / kiểm tra | Chủ sở hữu |
|---|---|---|---|---|
| 1 | Có kế hoạch kiểm thử rõ ràng | `docs/test/TEST-PLAN.md` (phiên bản 1.0, đã bỏ bản mẫu `TEST-PLAN-EXAMPLE.md`) | Giữ cập nhật khi đổi phạm vi hoặc công cụ | Lâm & Kế |
| 2 | ≥ 4 tầng test: unit, integration, API, E2E/UI, phi chức năng | Backend: `*Test`, `*IntegrationTest`. Frontend: `*.test.ts`. E2E: `e2e/tests/**/*.spec.ts`. Hiệu năng: `perf/*`. Bảo mật: `SecurityIntegrationTest` | Bảng tầng kiểm thử ở mục 3 của `TEST-PLAN.md` (5/5 tầng) | Lâm & Kế |
| 3 | Coverage dòng của module cốt lõi ≥ 70%, có báo cáo | `backend/target/site/jacoco/index.html`, artifact `jacoco-report` & `coverage-report` trên CI, bảng số liệu mục 10 trong `docs/test/TEST-PLAN.md` | `./mvnw verify` (cổng JaCoCo 0.70; đạt **94,19%**) & `npm run test:coverage` (cổng Vitest 70%; đạt **82,28%**) | Lâm & Kế |
| 4 | Tỉ lệ test case tự động hóa ≥ 70% | Cột trạng thái trong `docs/test/traceability/*.md` & `docs/test/TRACEABILITY-AC-TEST.md` | Số AC có test tự động chia tổng số AC: đạt **78,5%** (`718/915`) | Lâm & Kế |
| 5 | 100% test pass ở lần chạy CI cuối | Ảnh chụp hoặc link lần chạy GitHub Actions cuối (`CI/CD`, `Frontend CI/CD`, `E2E Tests (Playwright)`) | Mở ba pipeline trên tab Actions của nhánh `main` | Lâm & Kế |
| 6 | 0 defect Critical/Blocker còn tồn tại lúc bảo vệ | `docs/test/BUG-REGISTER.md` | Sổ đăng ký lỗi: `0 mở / 19 lỗi đã ghi`, 0 Critical/Blocker | Lâm & Kế |
| 7 | Có bug tracker, vòng đời lỗi, regression test | GitHub Issues (mẫu `.github/ISSUE_TEMPLATE/bug_report.yml`), `BUG-REGISTER.md` | Mỗi lỗi sửa xong ghi tên test hồi quy trong sổ đăng ký (19/19 lỗi đã đóng) | Lâm & Kế |
| 8 | Test truy vết tới AC, bao phủ ca âm và ca biên | `docs/test/TRACEABILITY-AC-TEST.md` và `traceability/*.md` (18/18 module) | `python tools/test-report/generate.py sync` và `check` (0 lỗi tham chiếu) | Lâm & Kế |

## Quy trình làm cùng lúc với viết code

1. **Trước khi code:** chạy `python tools/test-report/generate.py sync` để bảng truy vết có đủ AC của chức năng sắp làm.
2. **Trong lúc code:** viết test theo `docs/convention/TESTING-CONVENTION.md`, ghi mã AC mới trong tên test, đặt test đúng chỗ.
3. **Khi mở PR:** điền cột Test trong `traceability/<module>.md`, chạy `sync`, tick các mục kiểm thử trong mẫu PR.
4. **Khi sửa lỗi:** ghi lỗi vào GitHub Issues và `BUG-REGISTER.md`, thêm test hồi quy, ghi tên test vào sổ.
5. **Cuối mỗi tuần và trước bảo vệ:** chạy `./mvnw verify`, `npm run test:coverage`, `sync`, rồi cập nhật số liệu ở mục 10 của `TEST-PLAN.md`.

## Việc đã hoàn tất & theo dõi trước bảo vệ

- [x] Hoàn thiện kế hoạch kiểm thử chính thức (`docs/test/TEST-PLAN.md` v1.0) và gỡ bản mẫu `TEST-PLAN-EXAMPLE.md`.
- [x] Hoàn thiện bảng truy vết cho toàn bộ 18/18 module (`docs/test/traceability/*.md`).
- [x] Thêm E2E Playwright (`e2e/`, 9 file / 25 test case) và đưa vào GitHub Actions (`.github/workflows/e2e.yml`).
- [x] Thêm bộ kiểm thử hiệu năng (`perf/`, k6 + LCP + AI latency) và lưu báo cáo trong `docs/test/reports/perf/`.
- [x] Mở rộng coverage frontend (`features/**`, `stores/**`, `hooks/**`) với ngưỡng 70% (`vite.config.ts`).
- [x] Đổi chú thích mã AC cũ (`_AC08`...) trong test sang mã mới.
- [x] Đóng toàn bộ 19/19 defect đã ghi trong `BUG-REGISTER.md` (`0` lỗi mở, `0` Critical/Blocker).
