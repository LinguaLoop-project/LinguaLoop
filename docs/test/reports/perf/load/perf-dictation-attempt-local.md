# Báo cáo hiệu năng: Nộp bài nghe chép Dictation (10 VUs)

- **Thời điểm đo (UTC):** 2026-12-16T02:48:09.553Z
- **Môi trường (`BASE_URL`):** http://host.docker.internal:8080/api/v1
- **Số vòng lặp hoàn tất:** 494
- **Kết luận ngưỡng:** **ĐẠT**

## Tổng quan HTTP

| Chỉ số | Giá trị |
|---|---:|
| Tổng số request | 991 |
| Thông lượng | 27.77 req/s |
| Trung vị (p50) | 35.1 ms |
| p95 | 52.3 ms |
| Tối đa (max) | 181.2 ms |
| Tỉ lệ lỗi | 0.00% |

## Chi tiết theo từng API

| API | Trung vị (p50) | p95 | Trung bình | Tối đa |
|---|---:|---:|---:|---:|
| Lấy đề (`GET /dictation/sentences/{id}/prompt`) | 20.4 ms | 32.0 ms | 21.6 ms | 43.2 ms |
| Nộp bài (`POST /dictation/sentences/{id}/attempts`) | 44.6 ms | 54.3 ms | 45.5 ms | 181.2 ms |

## Đánh giá ngưỡng cam kết

| Metric | Ngưỡng | Kết quả |
|---|---|---|
| `http_req_duration` | `p(95)<1000` | **Đạt** |
| `dictation_submit_ms` | `p(95)<1000` | **Đạt** |
| `http_req_failed` | `rate<0.01` | **Đạt** |
| `dictation_prompt_ms` | `p(95)<1000` | **Đạt** |
