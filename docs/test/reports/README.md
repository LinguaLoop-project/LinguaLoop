# Báo cáo kiểm thử

Thư mục này lưu báo cáo đo hiệu năng trong `perf/`. Số liệu kiểm thử chức năng và độ phủ nằm ở mục 10 của
[TEST-PLAN.md](../TEST-PLAN.md); báo cáo độ phủ là artifact `jacoco-report` và `coverage-report` trên GitHub Actions.

Khi cần một bản tổng hợp của lần chạy hiện tại (không lưu trong repo):

```bash
cd backend && ./mvnw verify && cd ..          # tạo surefire-reports và jacoco.xml
python tools/test-report/generate.py sync     # làm mới bảng truy vết
python tools/test-report/generate.py report --ci-status pass
```

Dùng `--ci-status fail` nếu lần CI cuối đỏ. Tham số `--date YYYY-MM-DD` đổi ngày ghi trong báo cáo.

## Báo cáo kiểm thử hiệu năng (`perf/`)

```text
docs/test/reports/perf/
  website/   # Chỉ tiêu Website (Bản cam kết): LCP, 5 API thường dùng (trước & sau tối ưu)
  load/      # Kiểm thử tải trên local (TC2.5): auth-login, dictation-attempt, core-5-apis-local
  ai/        # Chỉ tiêu hiệu năng & độ tin cậy AI (Bản cam kết): shadowing, chat, feedback, tutor, translate, error-rate
```
