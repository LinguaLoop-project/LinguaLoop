# Báo cáo hiệu năng: Đăng nhập đồng thời (10 VUs)

- **Thời điểm đo (UTC):** 2026-12-16T07:24:38.383Z
- **Môi trường (`BASE_URL`):** http://host.docker.internal:8080/api/v1
- **Số vòng lặp hoàn tất:** 251
- **Kết luận ngưỡng:** **ĐẠT**

## Tổng quan HTTP

| Chỉ số | Giá trị |
|---|---:|
| Tổng số request | 251 |
| Thông lượng | 6.96 req/s |
| Trung vị (p50) | 127.2 ms |
| p95 | 149.0 ms |
| Tối đa (max) | 172.6 ms |
| Tỉ lệ lỗi | 0.00% |

## Đánh giá ngưỡng cam kết

| Metric | Ngưỡng | Kết quả |
|---|---|---|
| `http_req_duration` | `p(95)<1500` | **Đạt** |
| `http_req_failed` | `rate<0.01` | **Đạt** |
