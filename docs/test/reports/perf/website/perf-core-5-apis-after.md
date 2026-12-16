# Báo cáo hiệu năng: 5 API thường dùng (20 lần × 1 VU)

- **Thời điểm đo (UTC):** 2026-12-16T06:45:54.368Z
- **Môi trường (`BASE_URL`):** https://www.lingualoop.tech/api/v1
- **Số vòng lặp hoàn tất:** 20
- **Kết luận ngưỡng:** **ĐẠT**

## Tổng quan HTTP

| Chỉ số | Giá trị |
|---|---:|
| Tổng số request | 101 |
| Thông lượng | 2.48 req/s |
| Trung vị (p50) | 332.1 ms |
| p95 | 605.9 ms |
| Tối đa (max) | 838.7 ms |
| Tỉ lệ lỗi | 0.00% |

## Chi tiết theo từng API

| API | Trung vị (p50) | p95 | Trung bình | Tối đa |
|---|---:|---:|---:|---:|
| 1. Danh sách bài học (`GET /lessons`) | 322.4 ms | 376.7 ms | 331.6 ms | 430.6 ms |
| 2. Thống kê học tập (`GET /stats/overview`) | 399.1 ms | 438.7 ms | 406.8 ms | 605.9 ms |
| 3. Kế hoạch ôn tập (`GET /review/daily-plan`) | 576.8 ms | 803.5 ms | 615.2 ms | 838.7 ms |
| 4. Gói dịch vụ (`GET /subscriptions/plans`) | 192.7 ms | 231.4 ms | 194.7 ms | 248.4 ms |
| 5. Từ đã lưu (`GET /vocab/saved-words`) | 201.5 ms | 417.9 ms | 237.6 ms | 481.3 ms |

## Đánh giá ngưỡng cam kết

| Metric | Ngưỡng | Kết quả |
|---|---|---|
| `api_saved_words_ms` | `p(95)<1000` | **Đạt** |
| `api_stats_overview_ms` | `p(95)<1000` | **Đạt** |
| `api_subscription_plans_ms` | `p(95)<1000` | **Đạt** |
| `http_req_duration{scenario:core_five_apis}` | `p(95)<1000` | **Đạt** |
| `api_lessons_ms` | `p(95)<1000` | **Đạt** |
| `http_req_failed` | `rate<0.01` | **Đạt** |
| `api_review_daily_plan_ms` | `p(95)<1000` | **Đạt** |
