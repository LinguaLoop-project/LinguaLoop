# Đo độ chính xác AI

Mục đích: kiểm tra AI của LinguaLoop trả lời đúng hay sai trên một bộ câu hỏi mẫu có sẵn đáp án, theo chỉ tiêu trong Bản cam kết sản phẩm.

Cách làm: **ghi đáp án trước, cho AI làm, rồi so kết quả của AI với đáp án.**

## Bốn bộ mẫu

Mỗi bộ có 30 mục, nằm trong `datasets/`.

| Bộ | AI làm gì | Đáp án ghi trước | AI đúng khi | Ngưỡng đạt |
|---|---|---|---|---|
| `shadowing.csv` | Chấm điểm phát âm từng từ | Từ nào đọc đúng, từ nào cố ý đọc sai | Từ đọc sai bị chấm dưới 60, từ đọc đúng được chấm từ 60 trở lên | ≥ 80% số từ |
| `lesson-chat.csv` | Nhận xét câu trả lời của học viên về bài học | Câu trả lời đúng hay sai so với nội dung bài | AI kết luận đúng/sai giống đáp án | ≥ 80% |
| `shadowing-feedback.csv` | Nhận xét lượt đọc | Lỗi phát âm cố ý trong bản ghi | AI nêu đúng lỗi đó và có gợi ý sửa | ≥ 80% |
| `translation.csv` | Dịch câu tiếng Anh sang tiếng Việt | Không có, người chấm đánh giá sau | Bản dịch đúng nghĩa, dùng được ngay hoặc chỉ sửa nhỏ | ≥ 90% |

## Mẫu ghi kết quả

Cả bốn tệp dùng chung các cột:

| Cột | Ghi gì |
|---|---|
| `id` | Mã mục, ví dụ `CH-01`. Bộ `shadowing` ghi mỗi từ một dòng, ví dụ `SH-01-3` là từ thứ 3 của câu 1 |
| `input` | Thứ đưa cho AI (câu, câu trả lời, tên tệp ghi âm) |
| `label` | Đáp án ghi trước |
| `aiOutput` | AI trả lời gì |
| `match` | `1` nếu AI đúng, `0` nếu sai |
| `note` | Lý do khi `match = 0` |

Kết quả của một bộ = số dòng có `match = 1` chia cho tổng số dòng.

## Các bước

1. **Soạn bộ mẫu.** Điền `id`, `input`, `label`; để trống các cột còn lại.
   Riêng bộ `lesson-chat`: câu hỏi do AI tự đặt, nên người đo chép câu hỏi vào `input`, gõ câu trả lời và ghi `label` **trước khi** gửi cho AI.
   Riêng bộ `translation`: một câu tiếng Anh có nhiều cách dịch đúng, nên không ghi sẵn bản dịch mẫu; `label` để trống, người chấm dùng tiêu chí "AI đúng khi" ở bảng trên.
2. **Khóa đáp án.** Commit các tệp CSV lúc chỉ có đáp án (bộ `translation`: chỉ có câu đầu vào). Commit này chứng minh đáp án, câu đầu vào và tiêu chí chấm có trước kết quả.
3. **Cho AI làm.** Dùng trang https://www.lingualoop.tech, nhập từng mục, chép câu trả lời của AI vào `aiOutput`.
4. **Chấm và báo cáo.** Điền `match` và `note`, tính tỉ lệ, so với ngưỡng. Ghi kết quả vào `reports/ai-eval-<ngày đo>.md` kèm tên người chấm và ngày đo.

Không sửa đáp án sau khi đã có kết quả. Bộ nào chưa đạt thì báo cáo đúng như số đo và nêu lý do.

## Tài liệu ngoài repo

Bản ghi âm và ảnh chụp màn hình: [Google Drive](https://drive.google.com/drive/folders/1sdM6sCffw0st296FO6niGdjLzhLN-omR).
