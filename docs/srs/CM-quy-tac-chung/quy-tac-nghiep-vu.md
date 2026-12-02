# CM — Quy tắc chung: Business Rules

Các quy tắc dùng cho nhiều phân hệ. Mỗi quy tắc chỉ định nghĩa tại đây; phân hệ dẫn chiếu mã `BR-CM-xx` và chỉ ghi phần riêng của mình (đối tượng áp dụng, giới hạn, ngoại lệ). Quy tắc đã có phân hệ làm chủ không đưa vào đây: quyền nội dung Pro (BR-PR-13, BR-PR-14), credit (module GA), nhật ký (BR-NK-18). Truy vết đến use case và tiêu chí chấp nhận nằm ở cột "Áp dụng trong" của quy tắc phân hệ.

## Quyền hạn

| Mã | Quy tắc | Được dẫn chiếu bởi |
|---|---|---|
| BR-CM-01 | Người dùng chỉ xem và thao tác trên dữ liệu cá nhân của chính mình; mọi yêu cầu truy cập hoặc tác động lên dữ liệu cá nhân của người khác bị hệ thống từ chối và báo không tìm thấy. Quyền của giáo viên và quản trị viên trên dữ liệu của người khác chỉ có khi quy tắc phân hệ cho phép. | BR-AI-03, BR-DI-02, BR-HT-06, BR-PR-03, BR-SH-02, BR-TC-02, BR-TH-01, BR-TK-17, BR-TK-19 |
| BR-CM-02 | Với bài học và bộ thẻ thư viện, học viên chỉ thấy, mở, luyện và báo cáo được nội dung Đã xuất bản và chưa bị xóa; nội dung Nháp, đã gỡ xuất bản hoặc đã xóa bị ẩn và bị từ chối khi truy cập trực tiếp. Nội dung cá nhân của học viên và lịch sử học đã có theo quy tắc phân hệ. | BR-AI-01, BR-BC-01, BR-SH-01, BR-TC-03 |

## Dữ liệu hợp lệ

| Mã | Quy tắc | Được dẫn chiếu bởi |
|---|---|---|
| BR-CM-03 | Với trường chữ dẫn chiếu quy tắc này, khoảng trắng đầu và cuối được cắt trước khi kiểm tra và lưu; giá trị chỉ có khoảng trắng coi là trống; giới hạn độ dài tính trên giá trị đã cắt. | BR-AI-06, BR-BC-06, BR-BT-03, BR-DI-06, BR-HT-25, BR-NT-02, BR-NT-03, BR-SH-14, BR-TK-11 |
| BR-CM-04 | Kiểm tra trùng tên hoặc tiêu đề không phân biệt chữ hoa, chữ thường. Phạm vi kiểm tra trùng và việc có tính mục đã xóa hay không do quy tắc phân hệ quy định. | BR-BH-08, BR-BT-03, BR-CD-01, BR-CD-02, BR-GA-07, BR-HT-25, BR-NT-02, BR-QT-07 |
| BR-CM-07 | Ảnh minh họa của bộ thẻ và thẻ không bắt buộc, chỉ nhận JPG hoặc PNG, tối đa 2 MB (2.097.152 byte). Máy chủ kiểm kích thước và chữ ký tệp, không tin đuôi tệp hoặc Content-Type do phía client gửi. | BR-BT-13, BR-NT-03 |
| BR-CM-08 | Lý do khi khóa tài khoản, quản trị viên gỡ xuất bản, từ chối báo cáo hoặc yêu cầu xuất bản lại, và ghi chú xử lý báo cáo là bắt buộc, dài 1 đến 500 ký tự. | BR-BH-04, BR-BT-08, BR-QT-03, BR-XL-04 |

## Xử lý

| Mã | Quy tắc | Được dẫn chiếu bởi |
|---|---|---|
| BR-CM-05 | Mỗi yêu cầu nộp câu trả lời hoặc bài làm mang một mã định danh duy nhất theo từng học viên; yêu cầu được gửi lại do mất kết nối mạng không tạo bản ghi thứ hai. | BR-DI-21, BR-HT-16 |
| BR-CM-06 | Ngày của học viên (ngày đã học, ngày ôn, khung giờ nhắc học) tính theo ngày lịch trên múi giờ cá nhân, mặc định là `Asia/Ho_Chi_Minh`. Thống kê hệ thống tính theo giờ Việt Nam (BR-NK-07). | BR-HT-21, BR-HT-34, BR-TH-02, BR-TK-23 |
