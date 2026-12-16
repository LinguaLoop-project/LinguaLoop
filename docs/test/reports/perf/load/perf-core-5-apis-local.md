# Báo cáo hiệu năng: 5 API thường dùng (20 lần × 1 VU)

- **Thời điểm đo (UTC):** 2026-12-16T02:47:02.971Z
- **Môi trường (`BASE_URL`):** http://host.docker.internal:8080/api/v1
- **Số vòng lặp hoàn tất:** 20
- **Kết luận ngưỡng:** **ĐẠT**

## Tổng quan HTTP

| Chỉ số | Giá trị |
|---|---:|
| Tổng số request | 101 |
| Thông lượng | 14.89 req/s |
| Trung vị (p50) | 26.1 ms |
| p95 | 56.2 ms |
| Tối đa (max) | 102.9 ms |
| Tỉ lệ lỗi | 0.00% |

## Chi tiết theo từng API

| API | Trung vị (p50) | p95 | Trung bình | Tối đa |
|---|---:|---:|---:|---:|
| 1. Danh sách bài học (`GET /lessons`) | 28.6 ms | 36.7 ms | 28.9 ms | 37.9 ms |
| 2. Thống kê học tập (`GET /stats/overview`) | 29.9 ms | 31.8 ms | 29.4 ms | 32.9 ms |
| 3. Kế hoạch ôn tập (`GET /review/daily-plan`) | 49.6 ms | 58.9 ms | 51.3 ms | 64.9 ms |
| 4. Gói dịch vụ (`GET /subscriptions/plans`) | 9.9 ms | 12.5 ms | 10.2 ms | 13.4 ms |
| 5. Từ đã lưu (`GET /vocab/saved-words`) | 11.1 ms | 13.5 ms | 11.2 ms | 13.7 ms |

## Đánh giá ngưỡng cam kết

| Metric | Ngưỡng | Kết quả |
|---|---|---|
| `api_review_daily_plan_ms` | `p(95)<1000` | **Đạt** |
| `http_req_duration{scenario:core_five_apis}` | `p(95)<1000` | **Đạt** |
| `api_lessons_ms` | `p(95)<1000` | **Đạt** |
| `api_stats_overview_ms` | `p(95)<1000` | **Đạt** |
| `api_saved_words_ms` | `p(95)<1000` | **Đạt** |
| `api_subscription_plans_ms` | `p(95)<1000` | **Đạt** |
| `http_req_failed` | `rate<0.01` | **Đạt** |
