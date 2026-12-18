# Sổ đăng ký lỗi

> Lỗi được theo dõi trên GitHub Issues (mẫu `.github/ISSUE_TEMPLATE/bug_report.yml`). Sổ này là bản tóm tắt dùng làm minh chứng và để `tools/test-report/generate.py` đếm lỗi Critical/Blocker còn mở. Thêm một dòng cho mỗi lỗi, không xóa dòng cũ.

## Mức độ

| Mức | Định nghĩa | Ví dụ |
|---|---|---|
| Blocker | Chặn cả hệ thống hoặc luồng chính, không có cách tránh | Không đăng nhập được, ứng dụng không khởi động |
| Critical | Mất hoặc sai dữ liệu, lỗ hổng bảo mật, sập một chức năng chính | Thanh toán không ghi nhận, lộ dữ liệu người khác |
| Major | Một chức năng sai nhưng có cách tránh | Chấm điểm sai ở một ca đặc biệt |
| Minor | Sai giao diện, thông báo, chính tả | Sai màu, sai câu chữ |

## Mức độ khác ưu tiên

**Mức độ (Severity)** nói lỗi nặng đến đâu về mặt kỹ thuật. **Ưu tiên (Priority)** nói nên sửa sớm đến đâu. Hai thứ có thể khác nhau: lỗi sai chính tả ở trang chủ trước buổi bảo vệ là Minor nhưng ưu tiên cao.

| Ưu tiên | Nghĩa |
|---|---|
| P1 | Sửa ngay, chặn việc khác |
| P2 | Sửa trong tuần |
| P3 | Sửa khi có thời gian, trước tuần 14 |

## Nơi lưu từng thông tin

Sổ này chỉ tóm tắt. Mô tả, các bước tái hiện, kết quả mong đợi và kết quả thực tế nằm trong **GitHub Issue** (cột Issue); không chép sang đây để tránh lệch hai nơi.

## Vòng đời

`Mới` → `Đã xác nhận` → `Đang sửa` → `Đã sửa` → `Đã kiểm lại` → `Đóng`

Nhãn GitHub tương ứng:

| Trạng thái | Nhãn |
|---|---|
| Mới | `status:new` |
| Đã xác nhận | `status:confirmed` |
| Đang sửa | `status:in-progress` |
| Đã sửa | `status:fixed` |
| Đã kiểm lại | `status:verified` |
| Đóng | đóng issue |

Mỗi lỗi gắn thêm một nhãn `severity:blocker|critical|major|minor` và một nhãn `priority:P1|P2|P3` khi xác nhận (dropdown trong mẫu không tự gắn nhãn). Lỗi không sửa: đóng kèm `duplicate` hoặc `wontfix`.

Điều kiện đóng: có bản sửa đã gộp vào `main`, có **test hồi quy** tái hiện lỗi và pass trên CI, người báo hoặc người khác đã kiểm lại.

## Danh sách lỗi

| ID | Tiêu đề | Mức độ | Trạng thái | Ưu tiên | Người xử lý | AC liên quan | Issue | Test hồi quy | Ngày mở | Ngày đóng |
|---|---|---|---|---|---|---|---|---|---|---|
| BUG-001 | Giáo viên xuất bản lại trực tiếp bài bị quản trị viên gỡ | Critical | Đóng | P1 | Kế | AC-BH-51, 76, 77, 78, 79, 80 | #64 | ReportModerationApiIntegrationTest.publish_lessonTakenDownByReport_requiresReview_AC_BH_76; ReportModerationApiIntegrationTest.adminUnpublishLesson_marksNotifiesAndClosesOffensive_AC_BH_51_AC_BH_80; ReportModerationApiIntegrationTest.deleteLesson_cancelsPendingRequest_AC_BH_78; ReportModerationApiIntegrationTest.restoreLesson_keepsTakedownMark_AC_BH_79; ReportModerationApiIntegrationTest.adminLessonDetail_takenDownDraftIsViewable_plainDraftIsNot_AC_BH_10 | 2026-11-18 | 2026-11-20 |
| BUG-002 | Đổi câu tiếng Anh qua API giữ IPA cũ, IPA sửa tay được | Major | Đóng | P3 | Kế | AC-BH-35, AC-BC-09, AC-XL-19, AC-XL-21 | #65 | LessonManageApiIntegrationTest.updateSentences_textChangedWithOldIpa_regeneratesIpaAndIgnoresClientIpa_AC_BH_35; ReportReviewApiIntegrationTest.applyFix_subtitleEn_regeneratesIpa_AC_XL_19_AC_BH_35; ReportReviewApiIntegrationTest.applyFix_legacySentenceIpaFix_isRejected_AC_XL_21; ReportSubmitApiIntegrationTest.submit_sentenceIpaReason_isRejected_AC_BC_09 | 2026-11-18 | 2026-12-16 |
| BUG-003 | Chép lời sai ngôn ngữ ở gia sư và kết quả Shadowing thiếu âm, khó xem chi tiết | Major | Đóng | P2 | Lâm | AC-SH-15 | #82 | BrowserTranscriber (browserTranscriber.test.ts); badPhonemeChips (utils.test.ts) | 2026-11-27 | 2026-11-27 |
| BUG-004 | Trang Tạo tài khoản hứa bài kiểm tra 10 phút không còn tồn tại | Minor | Đóng | P2 | Lâm | N/A | #93 | authI18n.test.ts (BUG-004 #93); e2e/tests/auth/tk-xac-thuc.spec.ts | 2026-12-03 | 2026-12-17 |
| BUG-005 | Không đọc được Điều khoản và Chính sách trước khi bắt buộc đồng ý | Major | Đóng | P2 | Lâm | AC-TK-03, AC-TK-50 | #94 | authI18n.test.ts (BUG-005 #94); e2e/tests/auth/tk-xac-thuc.spec.ts | 2026-12-03 | 2026-12-17 |
| BUG-006 | Biểu mẫu mật khẩu lệch quy tắc giữa Đăng ký và Đổi mật khẩu (đã đồng bộ BR-TK-02 bắt buộc cả chữ và số ở cả 3 luồng + thêm xác nhận mật khẩu ở Đăng ký) | Minor | Đóng | P3 | Lâm | AC-TK-02, AC-TK-40, AC-TK-42, AC-TK-45 | #95 | LetterAndDigitValidatorTest; passwordChecks.test.ts; authI18n.test.ts; RegisterIntegrationTest; PasswordIntegrationTest; ResetPasswordIntegrationTest | 2026-12-03 | 2026-12-17 |
| BUG-007 | Chép lời giọng người học ở trò chuyện AI và gia sư nhận sai nhiều | Major | Đóng | P2 | Lâm | N/A | #98 | LearnerSpeech (learnerSpeech.test.ts); BrowserTranscriber (browserTranscriber.test.ts) | 2026-12-03 | 2026-12-04 |
| BUG-008 | Nút "Dùng thử Pro" và nâng cấp dẫn tới trang 404 | Major | Đóng | P2 | Lâm | AC-TC-32 | #107 | liên kết nâng cấp Pro (internalLinks.test.ts) | 2026-12-04 | 2026-12-05 |
| BUG-009 | Nhấn Space trong phiên gia sư theo câu làm trang bị cuộn | Minor | Đóng | P2 | Lâm | AC-AI-33 | #105 | phím Space trong phiên gia sư (rules.test.ts) | 2026-12-04 | 2026-12-05 |
| BUG-010 | Làm xong một chế độ thì bài bị tính là hoàn thành (lọc Đã xong, thống kê, bỏ lưu hàng loạt) | Major | Đóng | P2 | Lâm | AC-TC-04, AC-TC-37, AC-TC-43 | #121 | search_finishingOnlyOneModeKeepsTheLessonInProgress_AC_TC_04 (LessonLibraryIntegrationTest) | 2026-12-06 | 2026-12-07 |
| BUG-011 | Gợi ý bản dịch báo lỗi nhưng vẫn trừ credit | Critical | Đóng | P1 | Kế | AC-BH-74, AC-BH-91, AC-BH-108 | #79 | LessonManageApiIntegrationTest.suggest_failsAfterTranslation_chargesNothing_AC_BH_74; SentenceTranslatorTest.stops_before_the_total_timeout_and_keeps_the_translated_part_AC_BH_108; errors.test.ts "BUG-011 #79 · AC-BH-91" | 2026-11-26 | 2026-12-16 |
| BUG-012 | Học viên vẫn thấy chủ đề chưa có bài học đã xuất bản | Major | Đóng | P2 | Lâm | AC-CD-05 | #78 | AdminTopicApiIntegrationTest.listTopics_asStudent_hidesEmptyTopics_AC_CD_05; LessonLibraryIntegrationTest.topics_excludesTopicsWithoutPublishedLessons_AC_CD_05; LessonLibraryIntegrationTest.topicDetail_emptyOrDraftOnlyTopic_returnsNotFound_AC_CD_05 | 2026-11-25 | 2026-12-17 |
| BUG-013 | Tạo bài từ YouTube hiện thông báo thành công giả thay vì báo chưa triển khai | Minor | Đóng | P2 | Lâm | N/A | #130 | — (chưa có test hồi quy) | 2026-12-09 | 2026-12-09 |
| BUG-014 | API GET /review/daily-plan phản hồi chậm (p95 > 27s) và có thể timeout 60s | Major | Đóng | P1 | Lâm | N/A (p95 ≤ 1s; UC-HT-05) | #138 | DailyReviewApiIntegrationTest; perf/k6/core-5-apis.js (p95 51,1s → 803,5ms) | 2026-12-16 | 2026-12-16 |
| BUG-015 | Mật khẩu chỉ gồm 8 dấu cách vẫn cho phép đăng ký và đặt/đổi mật khẩu | Major | Đóng | P2 | Lâm | AC-TK-02, AC-TK-40, AC-TK-45 | #152 | RegisterIntegrationTest.register_whitespaceOnlyPassword_isRejected_AC_TK_02; PasswordIntegrationTest.changePassword_whitespaceOnlyNewPassword_isValidationError_AC_TK_45; authI18n.test.ts; passwordChecks.test.ts; e2e/tests/auth/tk-xac-thuc.spec.ts | 2026-12-16 | 2026-12-17 |
| BUG-016 | Hover mép dưới thẻ bài học và bộ từ bị giật lên xuống liên tục | Minor | Đóng | P2 | Lâm | N/A | #149 | Kiểm tra build/ESLint; tách wrapper hitbox cố định và thân thẻ dịch chuyển trên LessonCard, SavedLessonCard, DeckCard | 2026-12-16 | 2026-12-17 |
| BUG-017 | Trang Thư viện bài học bị tràn và cắt nút trên màn hình di động nhỏ | Minor | Đóng | P2 | Lâm | N/A | #153 | Kiểm tra build/ESLint; sửa flex-wrap và min-w-0 trên LessonLibraryPage, LibraryToolbar, LoopiSay | 2026-12-16 | 2026-12-17 |
| BUG-018 | Đóng gói Docker trên main hỏng khi Maven Central trả 429 | Major | Đóng | P2 | Lâm | N/A | #103 | Build tầng build với bước đóng gói chạy --network=none và mvnw -o | 2026-12-04 | 2026-12-04 |
| BUG-019 | Job Lint trên CI hỏng khi Maven Central trả 429 lúc tìm plugin SpotBugs | Major | Đóng | P2 | Lâm | N/A | #117 | N/A: không có test tự động cho workflow; kiểm bằng lần chạy CI của PR sửa | 2026-12-05 | 2026-12-05 |

<!-- Mẫu một dòng (đổi XXX thành số thứ tự, ví dụ BUG-001). Giữ nguyên thứ tự 4 cột đầu vì script báo cáo đọc theo vị trí:
| BUG-XXX | Đăng nhập sai 5 lần không khóa | Critical | Đóng | P1 | Kế | AC-TK-13 | #123 | LoginIntegrationTest.login_fifthWrongPassword_locksAccountFor15Minutes_AC_TK_13 | 2026-11-01 | 2026-11-02 |
-->
