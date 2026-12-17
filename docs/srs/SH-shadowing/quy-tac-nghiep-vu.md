# SH — Thực hành Shadowing: Business Rules

## Quyền hạn

| Mã | Quy tắc | Áp dụng trong |
|---|---|---|
| BR-SH-01 | Mọi chức năng của chế độ Shadowing đều yêu cầu học viên đã đăng nhập; câu được luyện phải thuộc bài học được truy cập theo BR-CM-02. Nếu bài học được gắn nhãn Pro thì chỉ học viên có gói Pro còn hạn mới được mở bài và gửi chấm phát âm (theo BR-PR-13); học viên gói Free bị hệ thống từ chối và mời nâng cấp. | UC-SH-01 (2b), AC-SH-10 |
| BR-SH-02 | Áp dụng BR-CM-01 cho kết quả lượt đọc, lịch sử các lượt đọc, ghi chú và danh sách câu cần ôn. | UC-SH-01, AC-SH-02, AC-SH-07 |
| BR-SH-03 | Mẹo sửa phát âm bằng tiếng Việt của các âm được hiển thị cho cả học viên gói Free và gói Pro. Quyền xem video khẩu hình theo BR-PR-15. | UC-SH-02 (5b), AC-SH-18, AC-SH-19 |

## Trạng thái

| Mã | Quy tắc | Áp dụng trong |
|---|---|---|
| BR-SH-05 | Sau mỗi lượt chấm phát âm thành công, hệ thống tự động cập nhật thời điểm hoạt động gần nhất của bài học ở chế độ Shadowing. Khi học viên đã có ít nhất một lượt đọc cho tất cả các câu trong bài thì chế độ Shadowing của bài đó được đánh dấu hoàn thành; các lần đọc lại sau đó không làm thay đổi thời điểm hoàn thành đầu tiên. | UC-SH-01, AC-SH-05 |
| BR-SH-06 | Khi học viên mở lại một bài học đang luyện dở, hệ thống khôi phục trạng thái của từng câu đã đọc dựa trên lượt đọc mới nhất của câu đó (gồm điểm tổng, 4 điểm thành phần, từng từ, từng âm vị kèm mẹo sửa, video khẩu hình và nhận xét AI đã lưu), kèm theo điểm cao nhất và tổng số lần đã đọc của câu; các câu chưa có lượt đọc nào ở chế độ Shadowing không có dữ liệu kết quả. Trong lúc luyện, điểm cao nhất, số lần đọc (lấy từ hệ thống sau mỗi lượt chấm, kể cả khi đọc câu từ danh sách Câu cần ôn) và nhận xét AI vừa nhận được cập nhật ngay, chuyển câu rồi quay lại vẫn còn mà không cần tải lại trang. | UC-SH-01 (2a), AC-SH-02 |
| BR-SH-07 | Ở mục Luyện, các câu chưa có lượt đọc nào trong bài bị che phần chữ (chỉ hiển thị dấu câu), còn các câu đã đọc hiển thị đầy đủ chữ kèm điểm cao nhất và số lần đọc. Khi học viên chuyển sang mục Xem thì toàn bộ các câu trong bài đều hiển thị đầy đủ chữ. | UC-SH-01 (3a), AC-SH-01, AC-SH-03 |

## Dữ liệu hợp lệ

| Mã | Quy tắc | Áp dụng trong |
|---|---|---|
| BR-SH-08 | Khi hiển thị phiên âm ngay dưới từng từ của câu, nếu số lượng từ của chuỗi phiên âm khớp với số lượng từ của câu thì hệ thống gắn phiên âm tương ứng dưới mỗi từ; nếu lệch số từ thì hệ thống hiển thị phiên âm của cả câu thành một dòng chung. | UC-SH-01, AC-SH-04 |
| BR-SH-09 | Bản ghi âm gửi đi chấm phát âm phải là tệp âm thanh định dạng WAV chuẩn (PCM 16-bit, đơn kênh mono, tần số lấy mẫu 16 kHz) và có thời lượng từ 0,5 giây đến 30 giây. | UC-SH-01 (6a), AC-SH-12 |
| BR-SH-10 | Mọi ký hiệu âm vị giọng Mỹ do dịch vụ chấm trả về đều được chuyển đổi sang bảng 44 âm vị chuẩn của hệ thống (nguyên âm đứng trước âm `r` chuyển thành nguyên âm đôi tương ứng; nguyên âm gộp `r` như trong từ "morning" chuyển thành nguyên âm dài hoặc nguyên âm đôi tương ứng mà không tách thêm âm `r`). Nếu xuất hiện ký hiệu lạ chưa có trong bảng chuyển đổi thì hệ thống vẫn hiển thị ký hiệu gốc cho học viên, lưu lượt đọc kèm cảnh báo để bổ sung sau. | UC-SH-02 (1a), AC-SH-16 |
| BR-SH-11 | Đối với mỗi âm vị trong lượt đọc, hệ thống lưu đồng thời ký hiệu gốc, âm thực tế đã chuyển đổi, âm đích (được ghép theo đúng vị trí từ phiên âm mẫu của câu khi số lượng âm bằng nhau) và âm ứng viên khác có điểm cao nhất. | UC-SH-02, AC-SH-17, AC-SH-21 |
| BR-SH-12 | Mẹo sửa phát âm bằng tiếng Việt và video khẩu hình luôn được lấy theo âm đích cần sửa của từ (hoặc theo âm thực tế nếu không ghép được âm đích), dựa trên bộ mẹo chuẩn cho 44 âm vị của hệ thống; nếu âm chưa có mẹo riêng thì để trống, không lấy mô tả giọng Anh chung để tránh sai lệch với bài giọng Mỹ. | UC-SH-02, AC-SH-18, AC-SH-20, AC-SH-21 |
| BR-SH-13 | Hệ thống chỉ giữ tạm bản ghi âm của lượt vừa đọc ngay trên trình duyệt để học viên nghe lại ("Giọng tôi") hoặc nghe nối tiếp với câu mẫu ("So sánh"); hệ thống không lưu trữ tệp âm thanh của học viên về lâu dài nên khi xem lại các lượt đọc cũ trong lịch sử sẽ không còn âm thanh để nghe lại. | UC-SH-01 (8a), AC-SH-06, AC-SH-07 |
| BR-SH-14 | Áp dụng BR-CM-10 cho ghi chú của chế độ Shadowing; học viên chỉ tạo được ghi chú cho câu đã có ít nhất một lượt đọc Shadowing. | UC-SH-01 (8b), AC-SH-08 |
| BR-SH-25 | Ở màn hình Thực hành Shadowing, học viên tra nghĩa và lưu từ trực tiếp theo BR-HT-01, BR-HT-03 và BR-HT-28 ở cả hai trạng thái: (a) với câu chưa chấm, mỗi từ hiển thị dấu hiệu bấm được kèm gợi ý để mở hộp tra từ và lưu nghĩa; (b) với câu đã chấm, bảng chi tiết từ hiển thị sẵn nút "Lưu" và "Thêm vào bộ" ngay trên từng nghĩa của mục Từ điển bản gọn (lưu theo từ gốc nếu là dạng chia và gắn câu nguồn đang luyện) mà không cần bấm "Xem đầy đủ". | UC-SH-01 (8c), UC-SH-02 (Bước 4) |

## Điều kiện

| Mã | Quy tắc | Áp dụng trong |
|---|---|---|
| BR-SH-15 | Kết quả của từng từ trong câu sau khi chấm được phân thành 4 trạng thái: **đọc đúng**, **đọc sai**, **bỏ sót** (từ có trong câu mẫu nhưng học viên không đọc) và **đọc thừa** (từ học viên đọc thêm nhưng không có trong câu mẫu). | UC-SH-02, AC-SH-15 |
| BR-SH-16 | Một âm vị được hệ thống đánh dấu là "cần sửa" (để đưa vào thống kê âm hay sai và gửi cho nhận xét AI) khi âm đó có điểm dưới 60 hoặc là một phụ âm mà dịch vụ chấm nhận diện khác với âm đích của câu mẫu dù đạt điểm cao. Các nguyên âm nhận diện khác âm đích nhưng điểm từ 60 trở lên không bị đánh dấu lỗi vì là hiện tượng nối hoặc lướt âm tự nhiên. | UC-SH-02, AC-SH-17 |
| BR-SH-17 | Danh sách lịch sử lượt đọc của một câu hiển thị toàn bộ các lượt đã chấm thành công ở chế độ Shadowing của câu đó, sắp xếp từ lượt mới nhất đến lượt cũ nhất, mỗi lượt hiển thị thời điểm đọc, điểm tổng và 4 điểm thành phần (độ chính xác, độ trôi chảy, độ đầy đủ, ngữ điệu). | UC-SH-01 (8a), AC-SH-07 |
| BR-SH-18 | Áp dụng BR-CM-09 khi hỏi lưu câu vào danh sách Câu cần ôn của Shadowing: hộp hỏi "Lưu câu này để ôn lại?", chỉ thêm khi học viên chọn "Lưu". Học viên cũng chủ động ghim được bất kỳ câu nào đã có lượt đọc Shadowing mà không cần qua hộp hỏi. | UC-SH-03 (1a, 1b, 4a), AC-SH-22, AC-SH-23, AC-SH-25 |
| BR-SH-19 | Áp dụng BR-CM-09 khi hỏi bỏ câu khỏi danh sách Câu cần ôn của Shadowing, không tính các lượt đọc trong Phiên gia sư (UC-AI-02): hộp hỏi "Câu này đã tốt rồi. Bỏ khỏi danh sách ôn?", câu chỉ rời danh sách khi học viên chọn "Bỏ khỏi danh sách". Học viên cũng chủ động bỏ được bằng nút "Đã ổn" hoặc "Bỏ khỏi Câu cần ôn". | UC-SH-03 (2a, 2b, 5a), AC-SH-23, AC-SH-24, AC-SH-26, AC-SH-27 |
| BR-SH-20 | Danh sách Câu cần ôn của chế độ Shadowing hoàn toàn độc lập với danh sách Câu cần ôn của chế độ Nghe chép; trên trang "Từ & câu đã lưu", các câu của hai chế độ được hiển thị chung kèm nhãn chế độ riêng và bộ lọc theo từng chế độ. | UC-SH-03 (5a), AC-SH-26 |

## Giới hạn số

| Mã | Quy tắc | Áp dụng trong |
|---|---|---|
| BR-SH-21 | Việc chấm phát âm các lượt đọc ở chế độ Shadowing miễn phí đối với cả tài khoản gói Free lẫn gói Pro và không làm tiêu tốn credit; số lượt chỉ bị chặn theo hạn mức chống lạm dụng BR-SH-24. | UC-SH-01, AC-SH-01, AC-SH-05 |
| BR-SH-22 | Khi có quá nhiều yêu cầu chấm phát âm gửi đồng thời vượt quá khả năng xử lý tức thời, hệ thống thông báo dịch vụ đang bận để học viên thử lại mà không khóa toàn bộ tính năng chấm phát âm; chỉ khi dịch vụ chấm gặp lỗi ngắt kết nối liên tiếp thì hệ thống mới tạm ngưng gửi yêu cầu để bảo vệ hệ thống. | UC-SH-01 (6b), AC-SH-14 |
| BR-SH-23 | Điểm tổng của mỗi lượt đọc do hệ thống tự tính từ các điểm thành phần, không dùng điểm tổng của dịch vụ chấm: điểm cơ sở = 50% độ chính xác + 30% độ trôi chảy + 20% ngữ điệu, rồi nhân với độ đầy đủ chia 100, làm tròn hai chữ số trong khoảng 0 đến 100. Nếu lượt đọc không có điểm ngữ điệu thì điểm cơ sở = 60% độ chính xác + 40% độ trôi chảy. Hệ thống vẫn lưu điểm tổng gốc của dịch vụ chấm để đối chiếu. Điểm tổng này dùng cho mọi nơi hiển thị và thống kê (điểm cao nhất, lịch sử, Câu cần ôn, nhận xét AI, kết quả Phiên gia sư); điểm của các lượt đọc cũ được tính lại theo cùng công thức. | UC-SH-02, AC-SH-15, AC-SH-29 |
| BR-SH-24 | Để chặn lạm dụng dịch vụ chấm phát âm, tính chung lượt đọc Shadowing và lượt chấm trong Phiên gia sư: mỗi người chỉ có một lượt chấm đang chạy, tối đa 20 lượt trong 60 giây và 300 lượt mỗi ngày theo giờ Việt Nam (hai con số cấu hình được). Yêu cầu vượt giới hạn bị từ chối trước khi gọi dịch vụ chấm và không tạo lượt đọc. Lượt gặp dịch vụ bận hoặc không dùng được không tính vào hạn mức ngày; lượt không nghe thấy giọng nói vẫn tính. | UC-SH-01 (6c, 6d), AC-SH-30, AC-SH-31, AC-SH-32 |
