# Báo cáo hiệu năng: 5 API thường dùng (20 lần × 1 VU)

- **Thời điểm đo (UTC):** 2026-12-15T03:43:05.868Z
- **Môi trường (`BASE_URL`):** https://api.lingualoop.tech/api/v1
- **Số vòng lặp hoàn tất:** 20
- **Kết luận ngưỡng:** **KHÔNG ĐẠT**

## Tổng quan HTTP

| Chỉ số | Giá trị |
|---|---:|
| Tổng số request | 101 |
| Thông lượng | 0.47 req/s |
| Trung vị (p50) | 353.4 ms |
| p95 | 11892.9 ms |
| Tối đa (max) | 28449.1 ms |
| Tỉ lệ lỗi | 0.00% |

## Chi tiết theo từng API

| API | Trung vị (p50) | p95 | Trung bình | Tối đa |
|---|---:|---:|---:|---:|
| 1. Danh sách bài học (`GET /lessons`) | 277.3 ms | 989.6 ms | 520.8 ms | 3033.9 ms |
| 2. Thống kê học tập (`GET /stats/overview`) | 353.1 ms | 1513.6 ms | 707.2 ms | 4684.1 ms |
| 3. Kế hoạch ôn tập (`GET /review/daily-plan`) | 7119.8 ms | 27212.9 ms | 8658.2 ms | 28449.1 ms |
| 4. Gói dịch vụ (`GET /subscriptions/plans`) | 161.4 ms | 479.5 ms | 241.7 ms | 631.9 ms |
| 5. Từ đã lưu (`GET /vocab/saved-words`) | 203.7 ms | 690.9 ms | 319.1 ms | 695.9 ms |

## Đánh giá ngưỡng cam kết

| Metric | Ngưỡng | Kết quả |
|---|---|---|
| `http_req_failed` | `rate<0.01` | **Đạt** |
| `api_saved_words_ms` | `p(95)<1000` | **Đạt** |
| `http_req_duration{scenario:core_five_apis}` | `p(95)<1000` | **Không đạt** |
| `api_review_daily_plan_ms` | `p(95)<1000` | **Không đạt** |
| `api_subscription_plans_ms` | `p(95)<1000` | **Đạt** |
| `api_lessons_ms` | `p(95)<1000` | **Đạt** |
| `api_stats_overview_ms` | `p(95)<1000` | **Không đạt** |
