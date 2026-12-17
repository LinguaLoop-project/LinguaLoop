# Phân tích 10 nhận xét AI chưa đạt (bộ nhận xét lượt đọc, 17/12/2026)

Kết quả: **20/30 (66,67%)**, ngưỡng ≥ 80%. Một nhận xét đạt khi vừa nêu đúng từ bị đọc sai, vừa có gợi ý sửa phù hợp với lỗi thật. Bộ mẫu là bản ghi giọng máy, mỗi bản một từ bị thay bằng một từ gần âm.

## Cách AI viết nhận xét

Nhận xét chỉ dựa trên điểm từng từ và các âm yếu do Azure Speech trả về; prompt cấm bịa thêm lỗi không có trong dữ liệu, và mẹo khẩu hình do hệ thống gắn theo âm. Vì vậy nhận xét chỉ đúng khi dữ liệu Azure cho thấy đúng lỗi. Cấu hình phát hiện từ thay thế (miscue) đã được bật; trường câu nhận dạng (recognizedText) trùng câu mẫu ở 28/30 mục nên không cho thêm thông tin về từ người nói thực sự đã đọc.

## Ba nhóm nguyên nhân

| Nhóm | Số mục | Mô tả | Mục |
|---|---:|---|---|
| A. Azure không chấm thấp từ bị thay | 2 | AI không có dữ liệu để nêu lỗi nên chỉ khen | FB-15, FB-16 |
| B. Nêu đúng từ nhưng mô tả sai âm khác biệt | 5 | Azure trả âm yếu khác với lỗi thật, hoặc không chấm thấp từ đó, nên gợi ý sửa không trúng | FB-02, FB-03, FB-20, FB-22, FB-29 |
| C. Nêu đúng từ nhưng thiếu gợi ý cụ thể | 3 | Mẹo rỗng (bảng mẹo khẩu hình chưa có âm /ju/) hoặc câu quá chung chung | FB-07, FB-11, FB-28 |

Trong 30 mục, AI nêu đúng từ sai ở 28 mục (93,3%); phần gợi ý sửa phù hợp đạt 20/30. Điểm yếu nằm ở chất lượng gợi ý, không phải ở việc phát hiện từ.

## Chi tiết từng mục

| Mục | Từ gốc → từ nói | Azure chấm từ đó | Nhận xét của AI | Lý do chưa đạt |
|---|---|---|---|---|
| FB-02 | family → formally | 6 điểm (đọc sai) | family: Từ family phát âm chưa chính xác, đặc biệt là âm /ə/ ở cuối nghe giống /ɪ/. | Nêu đúng từ nhưng mô tả lệch: AI báo âm /ə/ cuối từ nghe giống /ɪ/, trong khi lỗi thật là cả từ bị đổi thành "formally". Mẹo đi kèm nói về /v/ và /f/, không liên quan. |
| FB-03 | apartments → departments | 63 điểm (đọc đúng) | apartments: Từ apartments có âm /p/ chưa rõ nét, bạn cần chú ý bật hơi âm này mạnh hơn. | Nêu đúng từ nhưng AI báo âm /p/ chưa rõ; lỗi thật là âm đầu /d/ thay cho /ə/. Người học làm theo sẽ không sửa được lỗi này. Azure chấm từ này 63 điểm và vẫn coi là đọc đúng. |
| FB-07 | usually → unusually | 66 điểm (đọc đúng) | usually: Từ usually phát âm âm /ju/ chưa rõ ràng.; townhouses: Từ townhouses có âm /s/ ở cuối cần bật hơi rõ hơn. | Nêu đúng từ nhưng chỉ nói "âm /ju/ chưa rõ", không có gợi ý sửa (danh sách mẹo rỗng, bảng mẹo khẩu hình chưa có âm /ju/). |
| FB-11 | culture → couture | 4 điểm (đọc sai) | culture: Từ culture bị đọc sai âm, bạn hãy chú ý phát âm lại các âm trong từ này. | Nêu đúng từ nhưng chỉ nói "hãy chú ý phát âm lại các âm trong từ này", không chỉ ra âm nào cần sửa. |
| FB-15 | expensive → expansive | 97 điểm (đọc đúng) | Không có lỗi, chỉ khen | Không nêu từ sai. Azure nhận dạng lại đúng từ gốc và không chấm thấp từ nào, nên nhận xét chỉ khen. |
| FB-16 | team → tame | 94 điểm (đọc đúng) | Không có lỗi, chỉ khen | Không nêu từ sai. Azure không chấm thấp từ "team", nhận xét chỉ khen điểm 97. |
| FB-20 | handle → candle | 91 điểm (đọc đúng) | handle: Từ handle có âm /æ/ chưa rõ, bạn hãy chú ý mở rộng khẩu hình hơn cho âm này. | Nêu đúng từ nhưng AI báo âm /æ/ chưa rõ; lỗi thật là âm đầu /k/ thay cho /h/. Azure không chấm thấp từ này. |
| FB-22 | apartments → departments | 88 điểm (đọc đúng) | apartments: Từ apartments cần chú ý phát âm rõ hơn âm /ə/ và /p/ để từ nghe chuẩn xác hơn.; houses: Từ houses có âm /s/ ở cuối nhưng bạn đang đọc nghe giống âm /z/. | Nêu đúng từ nhưng AI báo /ə/ và /p/ chưa rõ; lỗi thật là âm đầu /d/ thay cho /ə/. Azure không chấm thấp từ này. |
| FB-28 | usually → unusually | 79 điểm (đọc đúng) | usually: Từ usually có âm /ju/ chưa chuẩn xác.; are: Từ are có âm /ɑ/ cần được đọc rõ hơn. | Nêu đúng từ nhưng chỉ nói "âm /ju/ chưa chuẩn" và không có gợi ý sửa (mẹo rỗng). Có thêm cảnh báo thừa ở từ "are". |
| FB-29 | office → officer | 79 điểm (đọc đúng) | office: Từ office có âm /s/ ở cuối chưa được bật rõ, hãy chú ý nhấn nhẹ âm này. | Nêu đúng từ nhưng AI báo âm /s/ cuối chưa rõ; lỗi thật là thừa âm /ɝ/ ("officer" thay "office"). Azure không chấm thấp từ này. |

## Giới hạn của phép đo

- Bộ ghi âm là giọng máy và lỗi là một từ khác thay cho từ gốc. Người học thật hiếm khi nói trọn một từ khác mà thường sai một âm cụ thể, loại lỗi Azure mô tả tốt hơn. Kết quả vì vậy có thể thấp hơn thực tế ở nhóm B và A.
- Hai nhóm B và A (7/10 mục) xuất phát từ dữ liệu chấm điểm của Azure; chỉ nhóm C (3/10 mục) do nội dung nhận xét và bảng mẹo khẩu hình.

## Hướng cải thiện

1. Bổ sung mẹo khẩu hình cho các âm còn thiếu (ví dụ /ju/) để gợi ý không rỗng.
2. Yêu cầu trường mô tả lỗi luôn nêu một âm hoặc từ cụ thể, không dùng câu chung chung.
3. Đo lại bằng bản ghi giọng người thật có lỗi phát âm tự nhiên, ghi song song với kết quả hiện tại để so sánh.
