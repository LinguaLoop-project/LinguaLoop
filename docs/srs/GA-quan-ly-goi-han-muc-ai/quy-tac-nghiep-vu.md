# GA — Quản lý gói Pro và credit AI: Business Rules

## Quyền hạn

| Mã | Quy tắc | Áp dụng trong |
|---|---|---|
| BR-GA-01 | Chỉ quản trị viên được xem và sửa cấu hình credit, quản lý gói Pro và cấp credit cho giáo viên. Quản trị viên không có chức năng cấp, hủy hay thu hồi gói Pro của học viên; học viên có gói Pro khi mua (module PR). | UC-GA-01 đến 07 |

## Dữ liệu hợp lệ

| Mã | Quy tắc | Áp dụng trong |
|---|---|---|
| BR-GA-02 | Thông số quy đổi gồm: giá trị 1 credit tính bằng đồng (số nguyên từ 1 đến 1.000; mặc định 25), phí cổng thanh toán (từ 0% đến 99%, tối đa 1 chữ số thập phân; mặc định 3%) và biên lợi nhuận tối thiểu (từ 0% đến 99%, tối đa 1 chữ số thập phân; mặc định 40%). Tổng phí cổng thanh toán và biên lợi nhuận tối thiểu phải nhỏ hơn 100%. Biên lợi nhuận tối thiểu là ngưỡng để hệ thống cảnh báo khi đặt số credit cho gói Pro (BR-GA-05), không dùng để tính credit trừ mỗi lần dùng. | UC-GA-01 (Bước 2), UC-GA-02 (5a, 5b), AC-GA-01, 08, 09 |
| BR-GA-04 | Bảng dịch vụ tính credit có đúng 5 tính năng theo mục "Bảng dịch vụ tính credit" bên dưới. Mỗi tính năng gồm **credit mỗi đơn vị** (số nguyên từ 1 đến 1.000) là số credit trừ của người dùng; **đơn giá đầu vào, đơn giá đầu ra** (đồng cho mỗi một triệu đơn vị xử lý của dịch vụ AI) và **chi phí cố định mỗi lần** (đồng), mỗi giá trị là số nguyên từ 0 đến 100.000.000, chỉ dùng để tính chi phí thực tế (BR-GA-12), không dùng để trừ credit. Quản trị viên chỉ sửa giá trị, không thêm hay bớt tính năng; khi nhà cung cấp đổi giá hoặc tỷ giá thay đổi thì sửa lại theo hóa đơn (UC-GA-02). Shadowing, nghe chép, tra từ điển và tạo IPA không tốn credit. | UC-GA-01 (Bước 4), UC-GA-02 (5a), AC-GA-01, 05, 08 |
| BR-GA-07 | Gói Pro gồm: tên gói (1 đến 50 ký tự, không trùng tên với gói khác, BR-CM-04), thời hạn (số nguyên từ 1 đến 36 tháng), giá (số nguyên từ 0 đến 100.000.000 đồng) và số credit mỗi tháng (số nguyên từ 0 đến 1.000.000), cùng trạng thái Đang bán hoặc Ngừng bán. Gói mới tạo luôn ở trạng thái Ngừng bán. Không xóa gói, chỉ ngừng bán. Danh sách gói sắp xếp theo thời hạn tăng dần. Số lượt đã mua của một gói là số đơn của gói đó ở trạng thái Đã thanh toán (BR-PR-08). | UC-GA-03 (Bước 2), UC-GA-04 (6a, 6b), UC-GA-05 (6a, 6b), AC-GA-14, 17, 20, 21, 27, 28 |

## Điều kiện

| Mã | Quy tắc | Áp dụng trong |
|---|---|---|
| BR-GA-05 | Số credit mỗi tháng của gói Pro do quản trị viên đặt; các gói khác thời hạn có thể có cùng số credit mỗi tháng (gói dài hạn giảm giá, không giảm quyền lợi). Khi thêm hoặc sửa gói, hệ thống hiển thị **biên khi dùng hết credit** = 1 − (số credit mỗi tháng × giá trị 1 credit) ÷ (giá gói ÷ số tháng × (1 − phí cổng thanh toán)), làm tròn tới 0,1%. Gói giá 0 đồng thì không tính biên mà hiển thị chi phí tối đa hệ thống chịu cho mỗi học viên mỗi tháng = số credit mỗi tháng × giá trị 1 credit, không cảnh báo. Biên thấp hơn biên lợi nhuận tối thiểu (BR-GA-02) thì hệ thống cảnh báo nhưng vẫn cho lưu. Ví dụ với 1 credit bằng 25 đồng, phí cổng 3%, cùng 1.000 credit mỗi tháng: gói 1 tháng giá 50.000 đồng có biên 48,5%; gói 3 tháng giá 129.000 đồng có biên 40,1%; gói 1 năm giá 500.000 đồng có biên 38,1% (thấp hơn mức tối thiểu 40% nên có cảnh báo). Số credit đã lưu của gói không tự đổi khi cấu hình đổi. | UC-GA-02 (Bước 8), UC-GA-04 (Bước 4, 4a), UC-GA-05 (Bước 2, 4, 4a), AC-GA-13, 17, 18, 23, 24 |
| BR-GA-06 | Mỗi lần dùng một tính năng tính credit, hệ thống trừ **credit mỗi đơn vị × số đơn vị** của tính năng (BR-GA-04), không phụ thuộc khối lượng xử lý thực tế. Trước khi dùng, hệ thống hiển thị số credit sẽ trừ; muốn bắt đầu, số dư phải lớn hơn hoặc bằng số credit đó, không đủ thì hệ thống từ chối và không gọi dịch vụ. Credit chỉ trừ khi người dùng nhận được kết quả: lỗi do hệ thống thì không trừ; lỗi một phần chỉ trừ các đơn vị thành công. Phiên gia sư và cuộc trò chuyện theo bài trừ đúng một lần khi gia sư nói câu đầu tiên; các lượt sau, gợi ý và nhận xét tổng quát không trừ thêm. Sau mỗi lần dùng, hệ thống hiển thị credit đã trừ và số dư còn lại; số dư không bị âm. Tài khoản Free trừ credit dùng thử (BR-GA-03); tài khoản Pro trừ credit hằng tháng của gói; giáo viên trừ vào số dư do quản trị viên cấp (BR-GA-11). Hết credit thì không dùng thêm cho đến khi có credit mới: gói Free khi nâng cấp lên Pro, gói Pro vào tháng mới của gói; không có chức năng mua thêm credit lẻ. Mức credit mới chỉ áp dụng cho các lần dùng bắt đầu sau thời điểm lưu. | UC-GA-02 (Bước 8), UC-AI-01, UC-AI-02, UC-AI-03, UC-BH-03, UC-BH-10, AC-GA-05 |
| BR-GA-08 | Sửa giá, thời hạn hoặc số credit của gói, hoặc ngừng bán gói, chỉ áp dụng cho các lượt mua sau thời điểm lưu; các lượt đã mua giữ nguyên giá, thời hạn và số credit mỗi tháng lúc mua. Học viên chỉ thấy các gói đang bán. Khi ngừng bán gói đang bán cuối cùng, hệ thống cảnh báo nhưng vẫn cho phép. | UC-GA-05, UC-GA-06 (Bước 2, 2a), AC-GA-23, 31, 32, 33 |
| BR-GA-09 | Mọi thao tác sửa cấu hình, thêm gói, sửa gói, bật hoặc ngừng bán gói và cấp credit cho giáo viên được ghi lại: người thực hiện, thời điểm, giá trị cũ và mới (hoặc số credit được cấp), lý do hoặc ghi chú. Màn hình cấu hình credit hiển thị người sửa gần nhất và thời điểm. | UC-GA-01 (Bước 5), UC-GA-02 (Bước 8), UC-GA-04, UC-GA-05, UC-GA-06, UC-GA-07, AC-GA-01, 04 |
| BR-GA-10 | Credit của gói Pro được cấp theo tháng: ngày kích hoạt cấp ngay số credit mỗi tháng của gói, sau đó cứ mỗi tháng (cùng ngày) cấp lại một lần cho đến khi gói hết hạn. Số credit còn lại cuối mỗi tháng không cộng dồn: sang tháng mới số dư credit của gói được đặt lại bằng số credit mỗi tháng. Gói hết hạn thì tài khoản về gói Free, số dư credit về 0 và không được tặng lại credit dùng thử (BR-GA-03); dữ liệu học tập vẫn được giữ nguyên. Khi học viên gia hạn lúc gói còn hạn, gói mới bắt đầu cấp credit từ ngày hết hạn hiện tại và số dư hiện có giữ nguyên đến hết tháng hiện tại. | Module PR (mua gói Pro) |
| BR-GA-11 | Quản trị viên cấp credit cho tài khoản đang hoạt động có vai trò Giáo viên. Số credit là số nguyên từ 1 đến 1.000.000; ghi chú bắt buộc, dài 1 đến 500 ký tự. Credit cấp cho giáo viên cộng vào số dư riêng, không hết hạn và không đặt lại theo tháng, và chỉ dùng cho các tính năng tính credit khi soạn bài: gợi ý bản dịch và tạo bài từ link YouTube (BR-GA-04). Khi số dư không đủ, giáo viên không dùng được tính năng đó nhưng vẫn soạn và sửa nội dung thủ công bình thường. Giáo viên không có credit dùng thử và không mua gói Pro. Giáo viên được báo khi nhận credit. | UC-GA-07, UC-BH-03, UC-BH-10, AC-GA-37, 39, 40 |
| BR-GA-12 | Mỗi lần dùng tính năng tính credit (kể cả lần lỗi mà dịch vụ ngoài đã tính phí), hệ thống ghi **chi phí thực tế** tính bằng đồng: khối lượng đầu vào × đơn giá đầu vào + khối lượng đầu ra × đơn giá đầu ra (khối lượng đầu ra gồm cả phần suy nghĩ nội bộ của dịch vụ AI), chia một triệu, cộng chi phí cố định mỗi lần (BR-GA-04). Với phiên gia sư và cuộc trò chuyện bằng giọng nói theo bài, ứng dụng của người dùng nối thẳng tới dịch vụ AI nên chi phí luôn được đánh dấu là ước tính: khi phiên đóng, ứng dụng gửi tổng khối lượng xử lý mà dịch vụ AI đã báo trong phiên (cộng từng lần báo, vì dịch vụ tính lại toàn bộ nội dung trước đó ở mỗi lượt) và hệ thống tính chi phí theo khối lượng đó; nếu ứng dụng không gửi được (đóng trang, mất mạng) hoặc gửi khối lượng bằng 0 thì hệ thống ước tính theo thời lượng phiên (mặc định 32 đơn vị đầu vào và 16 đơn vị đầu ra mỗi giây). Mỗi phiên chỉ được ghi chi phí một lần. Chi phí ghi theo đơn giá tại thời điểm dùng, không tính lại khi đơn giá đổi. Chi phí chấm phát âm của shadowing không được ghi. | UC-NK-04, BR-NK-09 |

## Giới hạn số

| Mã | Quy tắc | Áp dụng trong |
|---|---|---|
| BR-GA-03 | Credit dùng thử: mỗi tài khoản học viên được tặng **một lần** một số credit dùng thử (số nguyên từ 0 đến 10.000; mặc định 100) khi dùng ứng dụng lần đầu với vai trò Học viên. Credit dùng thử không hết hạn, không đặt lại theo ngày hay tháng và không được tặng lại; dùng hết thì phải nâng cấp gói Pro để tiếp tục dùng các tính năng tính credit. Tài khoản đổi từ Giáo viên sang Học viên không được tặng. Khi học viên kích hoạt gói Pro, số credit dùng thử còn lại bị bỏ và số dư được đặt bằng số credit mỗi tháng của gói (BR-GA-10); khi gói Pro hết hạn, số dư về 0 và không được tặng lại. Khi quản trị viên sửa số credit dùng thử, giá trị mới chỉ áp dụng cho các học viên được tặng sau thời điểm lưu; số dư của các học viên đã được tặng không đổi. | UC-GA-01 (Bước 3), UC-GA-02 (5a), AC-GA-01, 04, 12 |

## Bảng dịch vụ tính credit (BR-GA-04)

Giá trị mặc định:

| Tính năng | Người dùng | Đơn vị | Credit mỗi đơn vị | Đơn giá đầu vào | Đơn giá đầu ra | Chi phí cố định |
|---|---|---|---|---|---|---|
| Nhận xét AI cho lượt đọc | Học viên | Lần nhận xét | 2 | 19.575 | 97.875 | 0 |
| Phiên gia sư theo câu | Học viên | Phiên | 3 | 78.300 | 313.200 | 0 |
| Thực hành với AI theo bài (cả giọng nói lẫn chat chữ) | Học viên | Cuộc trò chuyện | 5 | 78.300 | 313.200 | 0 |
| Gợi ý bản dịch khi soạn bài | Giáo viên | Câu | 1 | 19.575 | 97.875 | 0 |
| Tạo bài từ link YouTube | Giáo viên, học viên Pro | Bài | 10 | 0 | 0 | 131 |

Đơn giá mặc định lấy theo bảng giá niêm yết của nhà cung cấp lúc triển khai, tỷ giá 26.100 đồng/USD: nhận xét AI và gợi ý bản dịch dùng mô hình văn bản; phiên gia sư và thực hành theo bài dùng mô hình giọng nói trực tiếp, tính theo âm thanh; dịch vụ lấy phụ đề tính 5 USD cho 1.000 lần lấy thành công.
