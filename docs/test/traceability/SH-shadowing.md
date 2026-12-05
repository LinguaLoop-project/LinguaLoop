# Truy vết AC → test: SH-shadowing

> Nguồn AC: `docs/srs/SH-shadowing/usecase.md`. **Loại**: D (dương), A (âm), B (biên). **Trạng thái**: `Đã có`, `Một phần`, `Thiếu`, `Thủ công`, `Không áp dụng` (định nghĩa ở [mục lục](../TRACEABILITY-AC-TEST.md#định-nghĩa-trạng-thái)).

Tổng hợp: 32 AC, 3 đã có test, 1 một phần, 28 thiếu.

| AC | Tên | UC | Loại | Test | Trạng thái |
|---|---|---|:---:|---|---|
| AC-SH-01 | Mở bài lần đầu và che chữ các câu chưa đọc ở mục Luyện | UC-SH-01 |  |  | Thiếu |
| AC-SH-02 | Tiếp tục bài đang dở và khôi phục lượt mới nhất của từng câu | UC-SH-01 |  |  | Thiếu |
| AC-SH-03 | Nghe câu mẫu, xem liền mạch ở mục Xem và ẩn khung hình video | UC-SH-01 |  |  | Thiếu |
| AC-SH-04 | Hiển thị phiên âm dưới từng từ và lưu cài đặt hiển thị | UC-SH-01 |  |  | Thiếu |
| AC-SH-05 | Miễn phí, không trừ credit và cập nhật tiến độ bài học | UC-SH-01 |  |  | Thiếu |
| AC-SH-06 | Nghe lại giọng mình và so sánh với câu mẫu | UC-SH-01 |  |  | Thiếu |
| AC-SH-07 | Xem lịch sử các lượt đọc và mở lại lượt đọc cũ của câu | UC-SH-01 |  |  | Thiếu |
| AC-SH-08 | Thêm, sửa, xóa ghi chú tối đa 1000 ký tự độc lập với Nghe chép | UC-SH-01 |  |  | Thiếu |
| AC-SH-09 | Sử dụng phím tắt ở mục Luyện và tạm ngưng khi đang gõ chữ | UC-SH-01 |  |  | Thiếu |
| AC-SH-10 | Từ chối khi chưa đăng nhập, bài không tồn tại hoặc bài Pro với gói Free | UC-SH-01 |  |  | Thiếu |
| AC-SH-11 | Từ chối khi thiếu quyền micro | UC-SH-01 |  |  | Thiếu |
| AC-SH-12 | Từ chối bản ghi âm không hợp lệ | UC-SH-01 |  |  | Thiếu |
| AC-SH-13 | Thông báo khi không nghe thấy tiếng nói | UC-SH-01 |  |  | Thiếu |
| AC-SH-14 | Xử lý khi dịch vụ chấm phát âm gặp sự cố hoặc quá tải | UC-SH-01 |  |  | Thiếu |
| AC-SH-30 | Chỉ một lượt chấm đang chạy cho mỗi người | UC-SH-01 | D, B | ScoringLimitsImplTest.acquire_secondSlotOfSameUser; ShadowingAttemptIntegrationTest.assess_secondRequestWhileOneIsRunning | Đã có |
| AC-SH-31 | Hạn mức theo phút | UC-SH-01 | D, B | ScoringLimitsImplTest.charge_overPerMinuteLimit | Đã có |
| AC-SH-32 | Hạn mức theo ngày | UC-SH-01 | D, B | ScoringLimitsImplTest.charge_dayLimitReached, charge_serviceBusy; ShadowingAttemptIntegrationTest.assess_dayLimitReached; TutorSessionLifecycleIntegrationTest.attempt_overTheDailyScoringLimit | Đã có |
| AC-SH-15 | Hiển thị đầy đủ điểm câu, 4 chỉ số thành phần và phân loại đúng 4 trạng thái từ | UC-SH-02 |  |  | Thiếu |
| AC-SH-16 | Quy đổi toàn bộ âm vị giọng Mỹ sang bảng 44 âm vị chuẩn và xử lý âm lạ | UC-SH-02 |  |  | Thiếu |
| AC-SH-17 | Đối chiếu âm thực tế với âm đích và đánh dấu âm cần sửa | UC-SH-02 |  |  | Thiếu |
| AC-SH-18 | Hiển thị mẹo sửa phát âm tiếng Việt theo âm đích cho cả Free và Pro | UC-SH-02 |  |  | Thiếu |
| AC-SH-19 | Mở video khẩu hình cho gói Pro và khóa hoàn toàn ở gói Free | UC-SH-02 |  |  | Thiếu |
| AC-SH-20 | Lỗi tải mẹo hoặc video không làm mất điểm lượt đọc | UC-SH-02 |  |  | Thiếu |
| AC-SH-21 | Chọn âm theo âm đích khi đọc nhầm phụ âm | UC-SH-02 |  |  | Thiếu |
| AC-SH-29 | Điểm tổng do hệ thống tính từ điểm thành phần | UC-SH-02 | D, B | PronunciationAssessmentTest (4 ca: trọng số, đọc thiếu câu, không có ngữ điệu, giới hạn 0..100); ShadowingAttemptIntegrationTest.migration_recomputesOldShadowingScoresAndKeepsTheAzureOnes_AC_SH_29 | Một phần (chưa có test giao diện) |
| AC-SH-22 | Hỏi lưu câu khi dưới 60 điểm và không nhớ lựa chọn từ chối | UC-SH-03 |  |  | Thiếu |
| AC-SH-23 | Không hỏi khi điểm từ 60 đến 79 | UC-SH-03 |  |  | Thiếu |
| AC-SH-24 | Hỏi bỏ khỏi danh sách khi đạt từ 80 điểm trở lên | UC-SH-03 |  |  | Thiếu |
| AC-SH-25 | Ghim, bỏ ghim bằng tay và từ chối ghim câu chưa đọc | UC-SH-03 |  |  | Thiếu |
| AC-SH-26 | Độc lập danh sách giữa hai chế độ và lọc tại trang Từ & câu đã lưu | UC-SH-03 |  |  | Thiếu |
| AC-SH-27 | Lượt đọc trong Phiên gia sư không làm thay đổi danh sách Câu cần ôn | UC-SH-03 |  |  | Thiếu |
| AC-SH-28 | Tạm ngưng phím tắt luyện tập khi hộp hỏi lưu hoặc bỏ câu đang mở | UC-SH-03 |  |  | Thiếu |
