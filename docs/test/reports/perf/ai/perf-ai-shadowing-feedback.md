# Báo cáo hiệu năng AI: Nhận xét AI cho lượt đọc Shadowing (20 lượt tuần tự, SSE)

- **Thời điểm đo (UTC):** 2026-12-16T07:57:22.624Z
- **Trang nguồn (`SITE_URL`):** https://www.lingualoop.tech
- **API (`BASE_URL`):** https://www.lingualoop.tech/api/v1
- **Nguồn đo:** Trình duyệt Chromium (Playwright), chạy tuần tự từng lượt
- **Nguồn attemptId:** Tái sử dụng danh sách attemptId chưa có nhận xét
- **Kết luận ngưỡng:** **ĐẠT**

## Tổng hợp số liệu

| Chỉ số | Giá trị |
|---|---:|
| Tổng số lượt đo | 20 |
| Số lượt thành công | 20 |
| Số lượt lỗi / timeout | 0 (0.00%) |
| Trung vị (p50) | 4374.2 ms (4.37 s) |
| p95 | 12556.2 ms (12.56 s) |
| Trung bình | 6321.1 ms |
| Min / Max | 3572.8 ms / 16398.2 ms |

## Đánh giá ngưỡng cam kết

| Tiêu chí | Ngưỡng | Giá trị đo | Kết quả |
|---|---|---|---|
| Thời gian nhận đủ nhận xét AI (p95) | ≤ 15.00 s (15000 ms) | 12.56 s (12556.2 ms) | **Đạt** |
| Tỉ lệ lỗi / quá thời gian chờ | ≤ 2.00% | 0.00% (0/20) | **Đạt** |

## Chi tiết từng lượt đo

| Lượt | attemptId | HTTP | Token đầu (ms) | Nhận đủ (ms) | Kết quả |
|---|---|---|---|---|---|
| 1 | 270 | 200 | — | 7135.7 | Đạt |
| 2 | 271 | 200 | — | 12556.2 | Đạt |
| 3 | 272 | 200 | — | 3818.4 | Đạt |
| 4 | 273 | 200 | — | 16398.2 | Đạt |
| 5 | 274 | 200 | — | 4298.4 | Đạt |
| 6 | 275 | 200 | — | 3595.4 | Đạt |
| 7 | 276 | 200 | — | 5674.2 | Đạt |
| 8 | 277 | 200 | — | 3702.7 | Đạt |
| 9 | 278 | 200 | — | 6646.4 | Đạt |
| 10 | 279 | 200 | — | 3572.8 | Đạt |
| 11 | 280 | 200 | — | 9323.2 | Đạt |
| 12 | 281 | 200 | — | 4368.8 | Đạt |
| 13 | 282 | 200 | — | 4364.3 | Đạt |
| 14 | 283 | 200 | — | 9890.8 | Đạt |
| 15 | 284 | 200 | — | 8777.7 | Đạt |
| 16 | 285 | 200 | — | 3926.6 | Đạt |
| 17 | 286 | 200 | — | 3996.7 | Đạt |
| 18 | 287 | 200 | — | 5746.5 | Đạt |
| 19 | 288 | 200 | — | 4379.6 | Đạt |
| 20 | 289 | 200 | — | 4249.7 | Đạt |
