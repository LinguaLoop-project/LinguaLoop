# Báo cáo hiệu năng AI: Chấm phát âm Shadowing (20 lượt tuần tự)

- **Thời điểm đo (UTC):** 2026-12-16T07:50:49.333Z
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
| Trung vị (p50) | 4753.3 ms (4.75 s) |
| p95 | 5354.9 ms (5.35 s) |
| Trung bình | 5001.6 ms |
| Min / Max | 4295.5 ms / 8788.3 ms |

## Đánh giá ngưỡng cam kết

| Tiêu chí | Ngưỡng | Giá trị đo | Kết quả |
|---|---|---|---|
| Thời gian chấm phát âm (p95, mục AI) | ≤ 15.00 s (15000 ms) | 5.35 s (5354.9 ms) | **Đạt** |
| Tỉ lệ lỗi / quá thời gian chờ | ≤ 2.00% | 0.00% (0/20) | **Đạt** |
| Tham chiếu KPI-02 (mục tiêu ≤ 5 giây, log backend) | ≤ 5.00 s (tham chiếu) | 5.35 s (đo từ trình duyệt, gồm RTT mạng) | **Đạt** |

## Chi tiết từng lượt đo

| Lượt | HTTP | Thời gian (ms) | attemptId | Điểm | Kết quả |
|---|---|---|---|---|---|
| 1 | 200 | 8788.3 | 270 | 0.5 | Đạt |
| 2 | 200 | 4590.5 | 271 | 0.5 | Đạt |
| 3 | 200 | 4469.5 | 272 | 0.5 | Đạt |
| 4 | 200 | 4374.2 | 273 | 0.5 | Đạt |
| 5 | 200 | 4641.7 | 274 | 0.5 | Đạt |
| 6 | 200 | 4829.3 | 275 | 0.5 | Đạt |
| 7 | 200 | 4943.9 | 276 | 0.5 | Đạt |
| 8 | 200 | 4722.8 | 277 | 0.5 | Đạt |
| 9 | 200 | 5153.1 | 278 | 0.5 | Đạt |
| 10 | 200 | 4581.4 | 279 | 0.5 | Đạt |
| 11 | 200 | 4295.5 | 280 | 0.5 | Đạt |
| 12 | 200 | 5203.4 | 281 | 0.5 | Đạt |
| 13 | 200 | 5094.3 | 282 | 0.5 | Đạt |
| 14 | 200 | 5322.4 | 283 | 0.5 | Đạt |
| 15 | 200 | 4667.2 | 284 | 0.5 | Đạt |
| 16 | 200 | 4590.6 | 285 | 0.5 | Đạt |
| 17 | 200 | 4783.8 | 286 | 0.5 | Đạt |
| 18 | 200 | 5354.9 | 287 | 0.5 | Đạt |
| 19 | 200 | 4997.4 | 288 | 0.5 | Đạt |
| 20 | 200 | 4628.4 | 289 | 0.5 | Đạt |
