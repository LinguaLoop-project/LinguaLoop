# Báo cáo hiệu năng: 5 API thường dùng (20 lần × 1 VU)

- **Thời điểm đo (UTC):** 2026-12-15T03:34:31.104Z
- **Môi trường (`BASE_URL`):** https://www.lingualoop.tech/api/v1
- **Số vòng lặp hoàn tất:** 20
- **Kết luận ngưỡng:** **KHÔNG ĐẠT**

## Tổng quan HTTP

| Chỉ số | Giá trị |
|---|---:|
| Tổng số request | 101 |
| Thông lượng | 0.53 req/s |
| Trung vị (p50) | 378.6 ms |
| p95 | 1647.2 ms |
| Tối đa (max) | 59995.6 ms |
| Tỉ lệ lỗi | 0.99% |

## Chi tiết theo từng API

| API | Trung vị (p50) | p95 | Trung bình | Tối đa |
|---|---:|---:|---:|---:|
| 1. Danh sách bài học (`GET /lessons`) | 332.5 ms | 1822.8 ms | 807.5 ms | 5159.0 ms |
| 2. Thống kê học tập (`GET /stats/overview`) | 380.6 ms | 684.7 ms | 439.8 ms | 956.6 ms |
| 3. Kế hoạch ôn tập (`GET /review/daily-plan`) | 604.3 ms | 51104.5 ms | 7399.2 ms | 59995.6 ms |
| 4. Gói dịch vụ (`GET /subscriptions/plans`) | 192.9 ms | 820.4 ms | 361.9 ms | 1289.1 ms |
| 5. Từ đã lưu (`GET /vocab/saved-words`) | 212.6 ms | 946.2 ms | 328.8 ms | 1081.5 ms |

## Đánh giá ngưỡng cam kết

| Metric | Ngưỡng | Kết quả |
|---|---|---|
| `http_req_failed` | `rate<0.01` | **Đạt** |
| `api_subscription_plans_ms` | `p(95)<1000` | **Đạt** |
| `api_lessons_ms` | `p(95)<1000` | **Không đạt** |
| `api_stats_overview_ms` | `p(95)<1000` | **Đạt** |
| `api_review_daily_plan_ms` | `p(95)<1000` | **Không đạt** |
| `api_saved_words_ms` | `p(95)<1000` | **Đạt** |
| `http_req_duration{scenario:core_five_apis}` | `p(95)<1000` | **Không đạt** |
