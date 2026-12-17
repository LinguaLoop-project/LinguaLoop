# Báo cáo độ chính xác AI: Chấm phát âm Shadowing trên bộ mẫu

- **Thời điểm tính (UTC):** 2026-12-17T12:46:55.030Z
- **Nguồn số liệu:** Điểm từ do Azure Speech trả về qua API shadowing-attempts, đối chiếu nhãn từng từ có sẵn từ lúc tạo bản ghi (trước khi chấm)
- **Bộ mẫu:** `perf/accuracy/datasets/shadowing.json`
- **Số câu tính:** 30
- **Quy tắc:** điểm từ >= 60 là đọc đúng
- **Chỉ số phụ, phát hiện từ đọc sai:** 11/15 từ cố ý đọc sai được chấm dưới 60 điểm (73.33%)
- **Chỉ số phụ, báo nhầm:** 2/235 từ đọc đúng bị chấm dưới 60 điểm (0.85%)
- **Lưu ý:** ngưỡng cam kết tính trên độ chính xác chung; các từ đọc sai chiếm tỉ lệ nhỏ nên hai chỉ số phụ cho thấy rõ hơn khả năng phát hiện lỗi
- **Kết luận ngưỡng:** **ĐẠT**

## Tổng hợp

| Chỉ số | Giá trị |
|---|---:|
| Từ đạt / tổng | 244 / 250 |
| Độ chính xác | 97.60% |
| Ngưỡng cam kết | ≥ 80.00% |

## Chi tiết

| Câu | Vị trí | Từ | Nhãn | AI chấm | Điểm từ | Kết quả |
|---|---|---|---|---|---|---|
| SH-01 | — | (tổng câu) | — | — | — | 9/9 từ trùng |
| SH-02 | — | (tổng câu) | — | — | — | 11/11 từ trùng |
| SH-03 | — | (tổng câu) | — | — | — | 7/7 từ trùng |
| SH-04 | — | (tổng câu) | — | — | — | 7/7 từ trùng |
| SH-05 | — | (tổng câu) | — | — | — | 10/10 từ trùng |
| SH-06 | — | (tổng câu) | — | — | — | 6/6 từ trùng |
| SH-07 | — | (tổng câu) | — | — | — | 10/10 từ trùng |
| SH-08 | — | (tổng câu) | — | — | — | 7/7 từ trùng |
| SH-09 | 8 | such | incorrect | correct | 79 | Lệch |
| SH-09 | — | (tổng câu) | — | — | — | 10/11 từ trùng |
| SH-10 | — | (tổng câu) | — | — | — | 12/12 từ trùng |
| SH-11 | — | (tổng câu) | — | — | — | 7/7 từ trùng |
| SH-12 | — | (tổng câu) | — | — | — | 11/11 từ trùng |
| SH-13 | — | (tổng câu) | — | — | — | 7/7 từ trùng |
| SH-14 | — | (tổng câu) | — | — | — | 12/12 từ trùng |
| SH-15 | — | (tổng câu) | — | — | — | 10/10 từ trùng |
| SH-16 | — | (tổng câu) | — | — | — | 9/9 từ trùng |
| SH-17 | — | (tổng câu) | — | — | — | 7/7 từ trùng |
| SH-18 | — | (tổng câu) | — | — | — | 8/8 từ trùng |
| SH-19 | 2 | very | incorrect | correct | 97 | Lệch |
| SH-19 | — | (tổng câu) | — | — | — | 6/7 từ trùng |
| SH-20 | 5 | shared | correct | incorrect | 52 | Lệch |
| SH-20 | 9 | other | correct | incorrect | 43 | Lệch |
| SH-20 | — | (tổng câu) | — | — | — | 9/11 từ trùng |
| SH-21 | — | (tổng câu) | — | — | — | 6/6 từ trùng |
| SH-22 | — | (tổng câu) | — | — | — | 6/6 từ trùng |
| SH-23 | — | (tổng câu) | — | — | — | 6/6 từ trùng |
| SH-24 | — | (tổng câu) | — | — | — | 10/10 từ trùng |
| SH-25 | 1 | usually | incorrect | correct | 76 | Lệch |
| SH-25 | — | (tổng câu) | — | — | — | 6/7 từ trùng |
| SH-26 | — | (tổng câu) | — | — | — | 7/7 từ trùng |
| SH-27 | — | (tổng câu) | — | — | — | 6/6 từ trùng |
| SH-28 | 6 | sometimes | incorrect | correct | 85 | Lệch |
| SH-28 | — | (tổng câu) | — | — | — | 10/11 từ trùng |
| SH-29 | — | (tổng câu) | — | — | — | 6/6 từ trùng |
| SH-30 | — | (tổng câu) | — | — | — | 6/6 từ trùng |
