# TN — Xem thống kê nội dung: Business Rules

## Quyền hạn

| Mã | Quy tắc | Áp dụng trong |
|---|---|---|
| BR-TN-01 | Giáo viên chỉ xem thống kê của nội dung do chính mình tạo (bài học, bộ thẻ). Nội dung chưa xuất bản chưa có số liệu học tập. | UC-TN-01 đến 03, AC-TN-01, 12, 20 |
| BR-TN-05 | Thống kê chỉ gồm số liệu tổng hợp. Giáo viên không xem được tên, tài khoản hay kết quả riêng của từng học viên. | UC-TN-01 đến 03 |

## Điều kiện

| Mã | Quy tắc | Áp dụng trong |
|---|---|---|
| BR-TN-02 | Thống kê chỉ tính lượt của tài khoản học viên (lượt giáo viên, quản trị viên xem thử không tính); câu, thẻ và nhóm thẻ đã xóa không có trong bất kỳ chỉ số nào, kể cả tổng lượt. Các chỉ số tính theo bảng "Định nghĩa chỉ số" bên dưới. | UC-TN-01 (Bước 2), UC-TN-02 (Bước 2), UC-TN-03 (Bước 2, 3), AC-TN-01, 05, 09, 11, 16 |
| BR-TN-06 | Số liệu được cập nhật mỗi giờ và luôn hiển thị thời điểm cập nhật gần nhất. Riêng số báo cáo đang mở, số bài học và bộ thẻ theo trạng thái (Đã xuất bản, Nháp) và trạng thái của bài hoặc bộ đang xem luôn là số hiện tại: xuất bản hoặc gỡ xong là thống kê khớp ngay, không cần tải lại trang. | UC-TN-01 (2), UC-TN-02 (2), UC-TN-03 (2), AC-TN-01 |

## Giới hạn số

| Mã | Quy tắc | Áp dụng trong |
|---|---|---|
| BR-TN-03 | Khoảng thời gian xem thống kê là 7, 30 hoặc 90 ngày gần nhất, mặc định 30 ngày. Khoảng thời gian chỉ ảnh hưởng các chỉ số lượt, điểm, tỷ lệ, biểu đồ cột theo ngày (mỗi ngày một cột, ngày không có lượt là 0) và các danh sách xếp hạng; số lượng nội dung và trạng thái học của thẻ là số hiện tại. Mức tăng giảm ở tổng quan so với khoảng liền trước có cùng độ dài, tính theo phần trăm làm tròn 1 chữ số thập phân; khoảng liền trước bằng 0 thì không hiển thị mức tăng giảm. | UC-TN-01 (4a), UC-TN-02 (4a), UC-TN-03 (4a), AC-TN-02, 10, 17 |
| BR-TN-04 | Tổng quan có hai danh sách xếp hạng, mỗi danh sách tối đa 5 mục: bài học theo số học viên đã bắt đầu bài, bộ thẻ theo số học viên đã ôn bộ, cùng xếp giảm dần; bằng nhau thì theo tên tăng dần. Câu khó nhất của một bài: hai danh sách, mỗi chế độ (nghe chép, shadowing) một danh sách tối đa 5 câu, xếp điểm trung bình của câu ở chế độ đó (BR-TN-02) tăng dần; chỉ gồm câu có từ 10 lượt làm ở chế độ đó. Thẻ khó nhất của một bộ: mỗi nhóm thẻ tối đa 5 thẻ, xếp tỷ lệ trả lời đúng của thẻ tăng dần; chỉ gồm thẻ có từ 10 lượt ôn. Câu hoặc thẻ dưới 10 lượt là chưa đủ dữ liệu và không vào danh sách; không có câu hoặc thẻ nào đủ dữ liệu thì hiển thị "Chưa đủ dữ liệu để xếp hạng". Bằng nhau thì giữ thứ tự câu trong bài, thứ tự thẻ trong nhóm. | UC-TN-01 (3), UC-TN-02 (3), UC-TN-03 (3, 4b), AC-TN-03, 09, 11, 14, 16, 18, 19, 22 |

## Định nghĩa chỉ số (BR-TN-02)

| Chỉ số | Cách tính |
|---|---|
| Lượt luyện | Mỗi lần học viên nộp bài làm một câu ở chế độ nghe chép hoặc shadowing. |
| Điểm trung bình | Trung bình điểm của mọi lượt luyện trong khoảng thời gian, kể cả lượt "Hiện cả câu" (0 điểm). |
| Điểm trung bình của một câu | Tính riêng từng chế độ trên các lượt của câu ở chế độ đó. |
| Học viên đã học nội dung (tổng quan) | Học viên có ít nhất một lượt luyện trên bài học hoặc một lượt ôn trên bộ thẻ của giáo viên trong khoảng thời gian. |
| Học viên đã bắt đầu bài | Học viên có ít nhất một lượt luyện trên bài trong khoảng thời gian. |
| Hoàn thành bài | Học viên đã có ít nhất một lượt luyện ở cùng một chế độ trên mọi câu chưa bị xóa của bài. Thời điểm hoàn thành là thời điểm sớm nhất học viên làm đủ các câu ở một chế độ. Mỗi học viên được tính tối đa một lần cho mỗi bài, vào khoảng thời gian chứa thời điểm hoàn thành. |
| Tỷ lệ hoàn thành | Số học viên hoàn thành / số học viên đã bắt đầu. |
| Lượt ôn thẻ | Mỗi lần học viên trả lời một thẻ. Lượt ôn **đúng** khi mức đánh giá khác Quên ($q \ge 3$, BR-HT-10). |
| Tỷ lệ trả lời đúng | Số lượt ôn đúng / số lượt ôn. |
| Học viên đã ôn bộ | Học viên có ít nhất một lượt ôn thẻ của bộ trong khoảng thời gian. |
| Tỷ lệ thẻ ở một trạng thái học (BR-HT-08) | Số cặp (học viên, thẻ) đang ở trạng thái đó / tổng số cặp (học viên, thẻ) của các học viên đã ôn bộ. |
| Tỷ lệ trả lời đúng của một thẻ | Số lượt ôn đúng thẻ đó / số lượt ôn thẻ đó. |
| Số báo cáo đang mở | Số dòng báo cáo Chờ giáo viên trên nội dung của giáo viên, đếm như danh sách "Báo cáo nội dung" (cùng câu hoặc thẻ và cùng lý do là một dòng, BR-XL-03). |
