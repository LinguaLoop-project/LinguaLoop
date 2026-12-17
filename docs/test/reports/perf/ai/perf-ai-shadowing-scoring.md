# Báo cáo hiệu năng AI: Chấm phát âm Shadowing (20 lượt tuần tự)

- **Thời điểm đo (UTC):** 2026-12-17T08:12:34.097Z
- **Trang nguồn (`SITE_URL`):** https://www.lingualoop.tech
- **API (`BASE_URL`):** https://www.lingualoop.tech/api/v1
- **Nguồn đo:** Trình duyệt Chromium (Playwright), chạy tuần tự từng lượt
- **Bài học / Câu đo:** `455a3041-7c05-47f9-9320-4b1d0371d139` / `267e8bec-5925-4965-a41e-77f925126b55`
- **Tệp ghi âm mẫu:** `sample-speech.wav` (137486 bytes), giãn cách 3500 ms/lượt
- **Kết luận ngưỡng:** **ĐẠT**

## Tổng hợp số liệu

| Chỉ số | Giá trị |
|---|---:|
| Tổng số lượt đo | 20 |
| Số lượt thành công | 20 |
| Số lượt lỗi / timeout | 0 (0.00%) |
| Trung vị (p50) | 1891.5 ms (1.89 s) |
| p95 | 2268.0 ms (2.27 s) |
| Trung bình | 1951.5 ms |
| Min / Max | 1689.7 ms / 2668.4 ms |

## Đánh giá ngưỡng cam kết

| Tiêu chí | Ngưỡng | Giá trị đo | Kết quả |
|---|---|---|---|
| Thời gian chấm phát âm (p95, mục AI) | ≤ 5.00 s (5000 ms) | 2.27 s (2268.0 ms) | **Đạt** |
| Tỉ lệ lỗi / quá thời gian chờ | ≤ 2.00% | 0.00% (0/20) | **Đạt** |

## Chi tiết từng lượt đo

| Lượt | HTTP | Thời gian (ms) | attemptId | Điểm | Kết quả |
|---|---|---|---|---|---|
| 1 | 200 | 2668.4 | 305 | 0.5 | Đạt |
| 2 | 200 | 1779 | 306 | 0.5 | Đạt |
| 3 | 200 | 1693 | 307 | 0.5 | Đạt |
| 4 | 200 | 1766.8 | 308 | 0.5 | Đạt |
| 5 | 200 | 1773.4 | 309 | 0.5 | Đạt |
| 6 | 200 | 1771.4 | 310 | 0.5 | Đạt |
| 7 | 200 | 1969 | 311 | 0.5 | Đạt |
| 8 | 200 | 1970.1 | 312 | 0.5 | Đạt |
| 9 | 200 | 1689.7 | 313 | 0.5 | Đạt |
| 10 | 200 | 1755.3 | 314 | 0.5 | Đạt |
| 11 | 200 | 1811.6 | 315 | 0.5 | Đạt |
| 12 | 200 | 1811 | 316 | 0.5 | Đạt |
| 13 | 200 | 1916.8 | 317 | 0.5 | Đạt |
| 14 | 200 | 1950.6 | 318 | 0.5 | Đạt |
| 15 | 200 | 2219.6 | 319 | 0.5 | Đạt |
| 16 | 200 | 2268 | 320 | 0.5 | Đạt |
| 17 | 200 | 2196.8 | 321 | 0.5 | Đạt |
| 18 | 200 | 1970.8 | 322 | 0.5 | Đạt |
| 19 | 200 | 1866.3 | 323 | 0.5 | Đạt |
| 20 | 200 | 2183.3 | 324 | 0.5 | Đạt |
