# TK — Tài khoản và xác thực: Business Rules

## Quyền hạn

| Mã | Quy tắc | Áp dụng trong |
|---|---|---|
| BR-TK-10 | Tài khoản bị quản trị viên khóa không đăng nhập được bằng bất kỳ cách nào (email và mật khẩu, hoặc Google). Yêu cầu quên mật khẩu cho tài khoản này vẫn nhận thông báo chung như mọi email (BR-TK-04) nhưng hệ thống không gửi thư đặt lại, vì thư không giúp đăng nhập được. | UC-TK-02 (6a), UC-TK-03 (6a), UC-TK-06 (Bước 5), AC-TK-15, AC-TK-23, AC-TK-79, AC-TK-07 |
| BR-TK-12 | Học viên phải hoàn tất thiết lập hồ sơ học tập trước khi dùng các chức năng khác. Quy tắc này chỉ áp dụng cho Học viên, không áp dụng cho Giáo viên và Quản trị viên. | UC-TK-08 (Bước 1), UC-TK-02 (8a), AC-TK-10, AC-TK-46, AC-TK-52 |
| BR-TK-15 | Tài khoản tự đăng ký (bằng email hoặc Google) luôn có vai trò Học viên. Vai trò Giáo viên và Quản trị viên do quản trị viên cấp. | UC-TK-01 (Bước 6), UC-TK-03 (5a), AC-TK-01, AC-TK-17 |
| BR-TK-17 | Việc xem và đánh dấu đã đọc thông báo theo BR-CM-01. Thông báo do hệ thống tạo khi có sự kiện liên quan đến người dùng: nội dung của giáo viên bị quản trị viên gỡ (gỡ tay ở UC-BH-07, UC-BT-06 hoặc gỡ từ báo cáo ở UC-XL-04), yêu cầu xuất bản lại được duyệt hoặc bị từ chối (UC-XL-05), có báo cáo chờ quá 7 ngày (UC-XL-06); người dùng không tạo, sửa hay xóa thông báo. Nội dung thông báo được lưu bằng tiếng Việt và hiển thị nguyên văn ở cả hai ngôn ngữ giao diện. | UC-TK-09, AC-TK-53 |
| BR-TK-24 | Học viên có trang **Thông báo** đầy đủ (mở từ liên kết "Xem tất cả thông báo" ở chuông): liệt kê mọi thông báo của chính mình từ mới đến cũ, **20 thông báo mỗi trang**, lọc được `Tất cả` hoặc `Chưa đọc` (bộ lọc `Chưa đọc` chỉ liệt kê thông báo chưa đọc). Chọn một thông báo chưa đọc thì ghi nhận đã đọc; có nút "Đánh dấu tất cả đã đọc" như ở chuông. Số chưa đọc, cách hiển thị thời điểm và quyền xem theo BR-TK-16 và BR-TK-17; giá trị bộ lọc khác `Tất cả` và `Chưa đọc` bị từ chối. Trang đầy đủ hiện chỉ có cho Học viên; Giáo viên và Quản trị viên dùng chuông. | UC-TK-09 (3c), AC-TK-59, AC-TK-60, AC-TK-61 |
| BR-TK-19 | Ở tab Tài khoản (bố cục ở UC-TK-10), học viên được: **đổi ảnh đại diện** (tệp JPG, PNG hoặc WebP tối đa 10 MB; trình duyệt cắt vuông ở giữa và nén xuống tối đa 512 x 512 px, tệp tải lên tối đa 1 MB; hệ thống kiểm nội dung thật là ảnh và chỉ nhận tệp của chính học viên; ảnh tự tải lên trước đó bị xóa; "Gỡ ảnh" quay về ảnh Google hoặc chữ cái đầu); **đổi tên hiển thị** (bắt buộc, tối đa 50 ký tự; các trường hồ sơ khác giữ nguyên khi lưu); Học viên chỉ đăng nhập được sau khi email đã xác thực (BR-TK-05), nên tab luôn hiện email ở trạng thái đã xác thực. Dữ liệu trên tab theo BR-CM-01. | UC-TK-10, AC-TK-62, AC-TK-63, AC-TK-64, AC-TK-65, AC-TK-66, AC-TK-67, AC-TK-68 |
| BR-TK-20 | Giá trị mặc định cho các trang luyện tập (danh sách ở UC-TK-10) lưu trên trình duyệt đang dùng (không lưu vào hồ sơ, không đồng bộ giữa thiết bị), có hiệu lực ngay, không cần bấm lưu, và dùng chung khóa lưu trữ với chính các trang luyện tập nên đổi ở đâu cũng khớp ở đó; các tùy chọn khác của trang luyện tập (ví dụ ẩn video, cỡ phụ đề) giữ nguyên. Chọn giọng phiên âm Anh không đổi việc chấm phát âm theo giọng Mỹ. Giá trị lạ hoặc hỏng thì trang dùng mặc định; trình duyệt chặn lưu trữ thì báo lựa chọn sẽ không được giữ. | UC-TK-10, AC-TK-69 |
| BR-TK-21 | Lựa chọn giao diện của học viên (danh sách ở "Tùy chọn giao diện" của UC-TK-10) lưu trên trình duyệt đang dùng (không lưu vào hồ sơ, không đồng bộ giữa thiết bị) và có hiệu lực ngay. Mặc định của mọi mục khớp gói Tím Vũ Trụ; nút "Đặt lại mặc định" xóa lựa chọn đã lưu. Khách chưa đăng nhập, kể cả vừa đăng xuất hoặc hết phiên, thấy giao diện mặc định nhưng lựa chọn đã lưu không bị xóa và được áp lại khi đăng nhập; khách đổi sáng hoặc tối trên trang công khai chỉ có hiệu lực trong phiên đó. Giá trị lạ hoặc hỏng thì dùng mặc định từng mục; trình duyệt chặn lưu trữ thì báo lựa chọn sẽ không được giữ. | UC-TK-10, AC-TK-65, AC-TK-70 |
| BR-TK-25 | Mọi tùy chọn giao diện phải giữ được khả năng đọc: chữ phụ, chữ nhấn và chữ trắng trên nút đạt tương phản tối thiểu 4,5:1 ở mọi bảng màu, cả chế độ sáng và tối; chữ đặt thẳng trên nền giao diện cũng đạt 4,5:1, vệt màu của nền tối đa 12% ở chế độ tối và 8% ở chế độ sáng; không cho tải nền riêng. Thiết bị đã yêu cầu giảm chuyển động thì luôn làm theo. | UC-TK-10 |
| BR-TK-22 | Thông báo của học viên có **loại**, **tham số** và **đường dẫn** để giao diện dịch theo ngôn ngữ đang chọn và dẫn tới đúng trang khi bấm vào; thông báo cũ không có loại vẫn hiện câu đã lưu. Học viên nhận các thông báo thanh toán, hết hạn gói Pro và kết quả báo cáo theo bảng "Thông báo sự kiện" bên dưới. Mỗi mốc nhắc hết hạn chỉ gửi một lần cho mỗi thời điểm hết hạn, nên gia hạn xong thì lần hết hạn mới được nhắc lại từ đầu; công việc nhắc chạy mỗi giờ và gửi bù được khi trễ. | UC-TK-09, AC-TK-71, AC-TK-72, AC-TK-73, AC-TK-74 |
| BR-TK-23 | Học viên nhận thêm ba loại **nhắc học** theo bảng "Nhắc học" bên dưới và tắt hoặc bật từng loại ở tab **Thông báo** của Cài đặt (mặc định bật, có hiệu lực ngay, lưu theo tài khoản). Mỗi loại tối đa một lần mỗi ngày địa phương (BR-CM-06). Loại đã tắt thì không gửi và không tính toán; thông báo của BR-TK-22 luôn gửi, không tắt được. Công việc nhắc chạy mỗi giờ nên máy chủ ngủ rồi chạy trễ vẫn gửi đúng trong khung giờ; học viên có múi giờ hỏng hoặc dữ liệu lỗi bị bỏ qua mà không chặn người khác. | UC-TK-09, UC-TK-10, AC-TK-75, AC-TK-76, AC-TK-77 |

## Dữ liệu hợp lệ

| Mã | Quy tắc | Áp dụng trong |
|---|---|---|
| BR-TK-01 | Email là duy nhất trong hệ thống, không phân biệt chữ hoa và chữ thường. Tên hiển thị được phép trùng giữa nhiều người dùng. | UC-TK-01 (5a), AC-TK-04, AC-TK-05 |
| BR-TK-02 | Mật khẩu có ít nhất 8 ký tự (tối đa 72 byte), không chỉ gồm khoảng trắng và phải chứa cả chữ cái lẫn chữ số; áp dụng đồng nhất cho đăng ký, đặt lại mật khẩu và tạo hoặc đổi mật khẩu. | UC-TK-01 (4a), UC-TK-06 (9a), UC-TK-07 (4b), AC-TK-02, AC-TK-40, AC-TK-45, AC-TK-36, AC-TK-42, AC-TK-43 |
| BR-TK-11 | Tên hiển thị dài từ 1 đến 50 ký tự (BR-CM-03). | UC-TK-01 (4a), UC-TK-08 (4a), AC-TK-02, AC-TK-49, AC-TK-48 |
| BR-TK-13 | Thời lượng học mỗi ngày chọn một trong 10, 15, 20, 30 phút, mặc định 15 phút. Đây là mục tiêu thời gian học hằng ngày của học viên và dùng để xác định số lượng thẻ từ vựng cùng số câu cần ôn trong phiên Luyện tập hôm nay (BR-HT-33); học viên có thể thay đổi lại bất kỳ lúc nào ở tab Học tập của Cài đặt (UC-TK-10). Ngôn ngữ giao diện: tiếng Việt hoặc tiếng Anh. | UC-TK-08 (4a), UC-TK-10 (Bước 5, 5a), AC-TK-47, AC-TK-49, AC-TK-82 |
| BR-TK-26 | Học viên chọn được trình độ CEFR từ A1 đến C2 hoặc "Tôi chưa chắc", ở bước thiết lập hồ sơ (UC-TK-08) và đổi lại ở tab Học tập của Cài đặt (UC-TK-10); hệ thống không tự đổi mức đã chọn. Trình độ chỉ ảnh hưởng gợi ý (mục gợi ý ở thư viện bài học, bộ từ mới, bài Nghe chép và Shadowing gợi ý), không ẩn nội dung của mức khác; chưa chọn hoặc chưa chắc thì dùng cấp độ suy từ lịch sử luyện (BR-HT-32). Học viên chưa từng trả lời được nhắc ở trang Hôm nay, đóng lời nhắc được tính là "Tôi chưa chắc". | UC-TK-08 (Bước 2), UC-TK-10, AC-TK-83, AC-TK-84, AC-TK-85 |
| BR-TK-14 | Người dùng phải đồng ý Điều khoản sử dụng và Chính sách quyền riêng tư trước khi dùng hệ thống: ở biểu mẫu đăng ký nếu đăng ký bằng email, ở bước thiết lập hồ sơ nếu đăng nhập bằng Google. | UC-TK-01 (4b), UC-TK-08 (4b), AC-TK-03, AC-TK-50 |

## Điều kiện

| Mã | Quy tắc | Áp dụng trong |
|---|---|---|
| BR-TK-04 | Thông báo khi đăng nhập sai luôn là thông báo chung kèm số lần thử còn lại, không cho biết email có tài khoản hay không, hay tài khoản chỉ dùng Google; số lần thử còn lại và thông báo tạm khóa không làm lộ điều này vì được tính theo email cho mọi email (BR-TK-03). Riêng biểu mẫu đăng ký báo "email đã được sử dụng" (UC-TK-01, 5a), vì người dùng cần biết để chọn đăng nhập hoặc quên mật khẩu. Quên mật khẩu và gửi lại email xác thực luôn trả cùng một thông báo dù email có tài khoản hay không. Việc báo "email chưa xác thực" chỉ xảy ra sau khi đã nhập đúng mật khẩu. | UC-TK-01 (5a), UC-TK-02 (4a, 5a, 7a), UC-TK-05 (2a, 2b, 2c), UC-TK-06 (Bước 4), AC-TK-04, AC-TK-12, AC-TK-29, AC-TK-31, AC-TK-33, AC-TK-34, AC-TK-78 |
| BR-TK-05 | Tài khoản đăng ký bằng email phải xác thực email trước khi đăng nhập. Đăng nhập đúng mật khẩu khi email chưa xác thực thì không được cấp phiên, mà được chuyển đến màn hình "Kiểm tra hộp thư" có tùy chọn gửi lại. Email được coi là đã xác thực khi: chọn liên kết xác thực, đặt lại mật khẩu thành công qua liên kết trong thư, hoặc đăng nhập bằng Google cùng email. | UC-TK-01 (Bước 6, 8), UC-TK-02 (7a), UC-TK-05, UC-TK-06 (Bước 9), UC-TK-03 (5b), AC-TK-01, AC-TK-09, AC-TK-28, AC-TK-35, AC-TK-06, AC-TK-07, AC-TK-30, AC-TK-78 |
| BR-TK-08 | Đăng nhập bằng Google: email Google đã được Google xác thực thì được coi là đã xác thực. Nếu email trùng tài khoản có sẵn thì liên kết vào tài khoản đó, không tạo tài khoản thứ hai. Tài khoản bị quản trị viên khóa được phát hiện trước khi liên kết, nên không bị thay đổi gì (BR-TK-10). Nếu tài khoản có sẵn chưa xác thực email, mật khẩu cũ bị hủy và các phiên đăng nhập đang có bị kết thúc. Nếu tài khoản có sẵn đã liên kết với một tài khoản Google khác thì từ chối, không liên kết và không thay đổi tài khoản nào. Google không xác nhận email thì không đăng nhập, không liên kết. | UC-TK-03 (4a, 5a, 5b, 5c), AC-TK-17, AC-TK-18, AC-TK-19, AC-TK-21, AC-TK-08, AC-TK-16, AC-TK-20, AC-TK-22, AC-TK-24 |
| BR-TK-09 | Khi tạo hoặc đổi mật khẩu, các phiên đăng nhập trên thiết bị khác bị kết thúc, phiên trên thiết bị đang dùng được giữ. Khi đặt lại mật khẩu qua thư thì mọi phiên đều bị kết thúc. | UC-TK-06 (Bước 9), UC-TK-07 (Bước 6), AC-TK-35, AC-TK-41 |
| BR-TK-18 | Ba sự kiện bảo mật được ghi vào nhật ký theo BR-NK-18: tài khoản bị tạm khóa đăng nhập vì sai mật khẩu 5 lần liên tiếp (BR-TK-03), người thực hiện là "Hệ thống"; đặt lại mật khẩu qua liên kết (UC-TK-06) và tạo hoặc đổi mật khẩu (UC-TK-07), người thực hiện là chính chủ tài khoản. Không ghi mật khẩu hay liên kết vào nhật ký. Email không thuộc tài khoản nào bị nhập sai nhiều lần thì không ghi. Đăng nhập thành công, đăng xuất và xác thực email không được ghi. | UC-TK-02 (5b), UC-TK-06 (Bước 9), UC-TK-07 (Bước 5, 4c) |

## Giới hạn số

| Mã | Quy tắc | Áp dụng trong |
|---|---|---|
| BR-TK-03 | Nhập sai mật khẩu 5 lần liên tiếp thì tạm khóa đăng nhập bằng mật khẩu 15 phút. Số lần sai được đếm theo email đã nhập, kể cả email không có tài khoản, nên số lần thử còn lại và việc tạm khóa diễn ra giống nhau với mọi email (BR-TK-04). Đăng nhập thành công hoặc đặt lại mật khẩu thành công qua liên kết trong thư (UC-TK-06) thì đếm lại từ đầu và gỡ tạm khóa. Nhập sai mật khẩu hiện tại khi đổi mật khẩu cũng tính vào số lần sai; trong thời gian tạm khóa, việc đổi mật khẩu cũng bị từ chối. Tạm khóa không áp dụng cho đăng nhập bằng Google. | UC-TK-02 (4a, 5a, 5b), UC-TK-06 (Bước 9), UC-TK-07 (4a, 4c), AC-TK-11, AC-TK-12, AC-TK-13, AC-TK-14, AC-TK-44, AC-TK-80, AC-TK-81 |
| BR-TK-06 | Liên kết xác thực email có hiệu lực 24 giờ; liên kết đặt lại mật khẩu có hiệu lực 30 phút. Mỗi liên kết chỉ dùng một lần. Gửi lại thư sau ít nhất 60 giây kể từ lần yêu cầu gửi trước, kể cả khi lần đó gửi không thành công; gửi lại thì liên kết cũ hết hiệu lực. | UC-TK-05 (2a, 2b, 2c, 3b), UC-TK-06 (3b, 7a), AC-TK-29, AC-TK-31, AC-TK-32, AC-TK-38, AC-TK-39, AC-TK-78 |
| BR-TK-07 | Phiên đăng nhập hết hạn nếu không sử dụng quá 30 ngày; khi đó phải đăng nhập lại. | UC-TK-04 (1a), AC-TK-27, AC-TK-25, AC-TK-26 |
| BR-TK-16 | Biểu tượng chuông hiện số thông báo chưa đọc (tính mọi thông báo chưa đọc, không chỉ 20 thông báo đang hiển thị); từ 100 trở lên hiện "99+"; không có thông báo chưa đọc thì không hiện số. Danh sách hiển thị 20 thông báo mới nhất, mới nhất ở đầu. Số chưa đọc tự cập nhật ít nhất mỗi 60 giây khi tác nhân đang mở trang. Thời điểm nhận hiển thị tương đối ("5 phút trước") trong 7 ngày, quá 7 ngày hiện ngày. | UC-TK-09 (1, 1a, 3), AC-TK-53, AC-TK-54, AC-TK-55 |

## Thông báo sự kiện (BR-TK-22)

| Thông báo | Điều kiện gửi |
|---|---|
| Nâng cấp Pro thành công | Kèm ngày hết hạn, dẫn tới trang Gói đăng ký; mỗi đơn chỉ báo một lần dù Return URL và IPN cùng đến. |
| Thanh toán không thành công | Đơn bị VNPAY báo thất bại; học viên tự hủy trên cổng thì không báo. |
| Gói Pro sắp hết hạn | Một lần khi còn 7 ngày và một lần khi còn 1 ngày. |
| Gói Pro đã hết hạn | Không báo nếu đã hết hạn quá 3 ngày. |
| Kết quả báo cáo nội dung | Gửi cho từng học viên đã báo cáo: đã xử lý khi nội dung được sửa hoặc bị gỡ; không được chấp nhận kèm lý do khi bị từ chối. |

## Nhắc học (BR-TK-23)

| Loại nhắc | Khung giờ địa phương | Điều kiện | Dẫn tới |
|---|---|---|---|
| Thẻ từ vựng đến hạn ôn | Từ 17 giờ đến hết 21 giờ | Còn thẻ đến hạn. | Trang ôn thẻ hằng ngày |
| Chuỗi ngày học sắp đứt | Từ 20 giờ đến hết 23 giờ | Chuỗi từ 3 ngày trở lên và hôm nay chưa học. | Trang Hôm nay |
| Hết credit AI | Khi phát sinh | Một tính năng AI bị từ chối vì thiếu credit. | Trang Gói đăng ký |
