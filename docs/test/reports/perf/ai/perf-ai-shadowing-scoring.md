# Báo cáo hiệu năng AI: Chấm phát âm Shadowing (20 lượt tuần tự)

- **Thời điểm đo (UTC):** 2026-12-27T13:11:52.665Z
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
| Trung vị (p50) | 1709.1 ms (1.71 s) |
| p95 | 1821.2 ms (1.82 s) |
| Trung bình | 1737.3 ms |
| Min / Max | 1603.2 ms / 2148.0 ms |

## Đánh giá ngưỡng cam kết

| Tiêu chí | Ngưỡng | Giá trị đo | Kết quả |
|---|---|---|---|
| Thời gian chấm phát âm (p95, mục AI) | ≤ 5.00 s (5000 ms) | 1.82 s (1821.2 ms) | **Đạt** |
| Tỉ lệ lỗi / quá thời gian chờ | ≤ 2.00% | 0.00% (0/20) | **Đạt** |

## Chi tiết từng lượt đo

| Lượt | HTTP | Thời gian (ms) | attemptId | Điểm | Kết quả |
|---|---|---|---|---|---|
| 1 | 200 | 2148 | 948 | 0.5 | Đạt |
| 2 | 200 | 1791.3 | 949 | 0.5 | Đạt |
| 3 | 200 | 1741.1 | 950 | 0.5 | Đạt |
| 4 | 200 | 1796.7 | 951 | 0.5 | Đạt |
| 5 | 200 | 1736.1 | 952 | 0.5 | Đạt |
| 6 | 200 | 1714.9 | 953 | 0.5 | Đạt |
| 7 | 200 | 1683 | 954 | 0.5 | Đạt |
| 8 | 200 | 1669.7 | 955 | 0.5 | Đạt |
| 9 | 200 | 1702.7 | 956 | 0.5 | Đạt |
| 10 | 200 | 1696.4 | 957 | 0.5 | Đạt |
| 11 | 200 | 1676.7 | 958 | 0.5 | Đạt |
| 12 | 200 | 1743.4 | 959 | 0.5 | Đạt |
| 13 | 200 | 1754.7 | 960 | 0.5 | Đạt |
| 14 | 200 | 1698.3 | 961 | 0.5 | Đạt |
| 15 | 200 | 1703.2 | 962 | 0.5 | Đạt |
| 16 | 200 | 1766.9 | 963 | 0.5 | Đạt |
| 17 | 200 | 1667.2 | 964 | 0.5 | Đạt |
| 18 | 200 | 1631.2 | 965 | 0.5 | Đạt |
| 19 | 200 | 1821.2 | 966 | 0.5 | Đạt |
| 20 | 200 | 1603.2 | 967 | 0.5 | Đạt |
