# Báo cáo độ chính xác AI: Nhận xét AI cho lượt đọc trên bộ mẫu

- **Thời điểm tính (UTC):** 2026-12-17T15:25:49.843Z
- **Nguồn số liệu:** Nhận xét AI thật (SSE ai-feedback/stream), người đánh giá đối chiếu với lỗi chính ghi sẵn
- **Bộ mẫu:** `perf/accuracy/datasets/shadowing-feedback.json`
- **Người đánh giá:** Nguyễn Trí Lâm
- **Kết luận ngưỡng:** **KHÔNG ĐẠT**

## Tổng hợp

| Chỉ số | Giá trị |
|---|---:|
| Nhận xét đạt / tổng | 20 / 30 |
| Độ chính xác | 66.67% |
| Ngưỡng cam kết | ≥ 80.00% |

## Chi tiết

| Lượt | Lỗi chính ghi sẵn | Nêu đúng lỗi | Gợi ý cách sửa phù hợp | Kết quả |
|---|---|---|---|---|
| FB-01 | Từ "common" bị đọc thành "coming" (đọc thành từ khác gần âm) | Có | Có | Đạt |
| FB-02 | Từ "family" bị đọc thành "formally" (đọc thành từ khác gần âm) | Có | Không | Không đạt |
| FB-03 | Từ "apartments" bị đọc thành "departments" (đọc thành từ khác gần âm) | Có | Không | Không đạt |
| FB-04 | Từ "computers" bị đọc thành "commuters" (đọc thành từ khác gần âm) | Có | Có | Đạt |
| FB-05 | Từ "year" bị đọc thành "beer" (đọc thành từ khác gần âm) | Có | Có | Đạt |
| FB-06 | Từ "homes" bị đọc thành "hams" (đọc thành từ khác gần âm) | Có | Có | Đạt |
| FB-07 | Từ "usually" bị đọc thành "unusually" (đọc thành từ khác gần âm) | Có | Không | Không đạt |
| FB-08 | Từ "sometimes" bị đọc thành "summertime" (đọc thành từ khác gần âm) | Có | Có | Đạt |
| FB-09 | Từ "house" bị đọc thành "horse" (đọc thành từ khác gần âm) | Có | Có | Đạt |
| FB-10 | Từ "Hawks" bị đọc thành "Hooks" (đọc thành từ khác gần âm) | Có | Có | Đạt |
| FB-11 | Từ "culture" bị đọc thành "couture" (đọc thành từ khác gần âm) | Có | Không | Không đạt |
| FB-12 | Từ "homes" bị đọc thành "hams" (đọc thành từ khác gần âm) | Có | Có | Đạt |
| FB-13 | Từ "people" bị đọc thành "purple" (đọc thành từ khác gần âm) | Có | Có | Đạt |
| FB-14 | Từ "creativity" bị đọc thành "creature" (đọc thành từ khác gần âm) | Có | Có | Đạt |
| FB-15 | Từ "expensive" bị đọc thành "expansive" (đọc thành từ khác gần âm) | Không | Không | Không đạt |
| FB-16 | Từ "team" bị đọc thành "tame" (đọc thành từ khác gần âm) | Không | Không | Không đạt |
| FB-17 | Từ "mystery" bị đọc thành "misery" (đọc thành từ khác gần âm) | Có | Có | Đạt |
| FB-18 | Từ "coding" bị đọc thành "cooking" (đọc thành từ khác gần âm) | Có | Có | Đạt |
| FB-19 | Từ "people" bị đọc thành "purple" (đọc thành từ khác gần âm) | Có | Có | Đạt |
| FB-20 | Từ "handle" bị đọc thành "candle" (đọc thành từ khác gần âm) | Có | Không | Không đạt |
| FB-21 | Từ "dangerous" bị đọc thành "danger us" (đọc thành từ khác gần âm) | Có | Có | Đạt |
| FB-22 | Từ "apartments" bị đọc thành "departments" (đọc thành từ khác gần âm) | Có | Không | Không đạt |
| FB-23 | Từ "enjoy" bị đọc thành "annoy" (đọc thành từ khác gần âm) | Có | Có | Đạt |
| FB-24 | Từ "Trail" bị đọc thành "Trial" (đọc thành từ khác gần âm) | Có | Có | Đạt |
| FB-25 | Từ "homes" bị đọc thành "hams" (đọc thành từ khác gần âm) | Có | Có | Đạt |
| FB-26 | Từ "people" bị đọc thành "purple" (đọc thành từ khác gần âm) | Có | Có | Đạt |
| FB-27 | Từ "cooler" bị đọc thành "color" (đọc thành từ khác gần âm) | Có | Có | Đạt |
| FB-28 | Từ "usually" bị đọc thành "unusually" (đọc thành từ khác gần âm) | Có | Không | Không đạt |
| FB-29 | Từ "office" bị đọc thành "officer" (đọc thành từ khác gần âm) | Có | Không | Không đạt |
| FB-30 | Từ "birds" bị đọc thành "beds" (đọc thành từ khác gần âm) | Có | Có | Đạt |
