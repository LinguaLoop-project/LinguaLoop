# Truy vết AC → test: DI-dictation-cau-da-luu

> Nguồn AC: `docs/srs/DI-dictation-cau-da-luu/usecase.md`. **Loại**: D (dương), A (âm), B (biên). **Trạng thái**: `Đã có`, `Một phần`, `Thiếu`, `Thủ công`, `Không áp dụng` (định nghĩa ở [mục lục](../TRACEABILITY-AC-TEST.md#định-nghĩa-trạng-thái)).

Tổng hợp: 45 AC, 10 đã có test, 13 một phần, 22 thiếu.

| AC | Tên | UC | Loại | Test | Trạng thái |
|---|---|---|:---:|---|---|
| AC-DI-01 | Mở bài nghe chép lần đầu | UC-DI-01 | D | DictationApiIntegrationTest.getLesson_returnsLessonInfoAndSentencesWithWordCountsAndHidesUntouchedText_AC_DI_01; `e2e/tests/student/di-thuc-hanh-dictation.spec.ts` | Đã có |
| AC-DI-02 | Phát đúng đoạn của câu và đếm số lần nghe | UC-DI-01 |  |  | Thiếu |
| AC-DI-03 | Tiếp tục bài đang làm dở và xem lại câu đã làm | UC-DI-01 | D | DictationApiIntegrationTest.getLesson_showsLatestResultAndTextOnlyForDoneSentences_AC_DI_03, DictationLatestAttemptIntegrationTest.latest_returnsTheSameResultAsTheSubmitResponse_withErrorsAndHomophones_AC_DI_03, DictationLatestAttemptIntegrationTest.latest_listsInsertedWordsAfterTheSentenceWordsWithoutAPosition_AC_DI_03, DictationLatestAttemptIntegrationTest.latest_forEasyReturnsTheBlankWordsAndTheWholeSentenceTokens_AC_DI_03, DictationLatestAttemptIntegrationTest.latest_withNoAttemptYet_returns404_AC_DI_03 (chưa test giao diện) | Một phần |
| AC-DI-04 | Chuyển câu bằng danh sách hoặc nút trước/sau | UC-DI-01 |  |  | Thiếu |
| AC-DI-05 | Tự tua bằng thanh video khi ô gõ trống | UC-DI-01 |  |  | Thiếu |
| AC-DI-06 | Tự tua bằng thanh video khi đang gõ dở | UC-DI-01 |  |  | Thiếu |
| AC-DI-07 | Tự phát câu tiếp theo | UC-DI-01 |  |  | Thiếu |
| AC-DI-08 | Bài học gói Pro với tài khoản Free | UC-DI-01 | A | DictationApiIntegrationTest.getLesson_blocksProLessonForFreeUserButNotForProUser_AC_DI_08, DictationApiIntegrationTest.submit_blocksProUnknownDeletedDraftAndAnonymous_AC_DI_08, DictationApiIntegrationTest.reveal_blocksProUnknownDeletedDraftAndAnonymous_AC_DI_08, DictationLatestAttemptIntegrationTest.latest_blocksProUnknownDraftAndAnonymous_AC_DI_08; `e2e/tests/student/di-thuc-hanh-dictation.spec.ts` | Đã có |
| AC-DI-09 | Bài không tồn tại hoặc chưa có câu nào | UC-DI-01 | A | DictationApiIntegrationTest.getLesson_unknownDraftOrDeletedLesson_returns404_AC_DI_09; `e2e/tests/student/di-thuc-hanh-dictation.spec.ts` | Đã có |
| AC-DI-10 | Mất kết nối khi mở bài | UC-DI-01 |  |  | Thiếu |
| AC-DI-11 | Video không tải được hoặc bài chưa có nguồn phát | UC-DI-01 |  |  | Thiếu |
| AC-DI-12 | Trình duyệt chặn tự phát âm thanh | UC-DI-01 |  |  | Thiếu |
| AC-DI-13 | Chấm điểm ở mức Normal và Hard | UC-DI-01 | D | DictationApiIntegrationTest.prompt_hard_returnsOnlyWordCount_AC_DI_13, DictationApiIntegrationTest.prompt_normal_returnsWordLengthsWithoutText_AC_DI_13, DictationApiIntegrationTest.submit_normal_gradesStoresAndReturnsTheResult_AC_DI_13, DictationApiIntegrationTest.submit_hard_withErrors_reportsOutcomesClassesAndHomophone_AC_DI_13_AC_DI_15, DictationGraderTest.gradeFull_ignoresCaseAndExtraWhitespace_AC_DI_13, DictationGraderTest.gradeFull_reportsMissingWords_AC_DI_13, DictationGraderTest.gradeFull_punctuationIsIgnored_AC_DI_13; `e2e/tests/student/di-thuc-hanh-dictation.spec.ts` | Đã có |
| AC-DI-14 | Đổi mức độ khó khi đã gõ dở | UC-DI-01 |  |  | Thiếu |
| AC-DI-15 | Gắn nhãn từ đồng âm | UC-DI-01 | D | DictationApiIntegrationTest.submit_hard_withErrors_reportsOutcomesClassesAndHomophone_AC_DI_13_AC_DI_15, DictationGraderTest.gradeFull_homophoneIsMisspelledAndFlagged_AC_DI_15 | Đã có |
| AC-DI-16 | Đổi nút thành Hoàn thành ở câu cuối cùng | UC-DI-01 |  |  | Thiếu |
| AC-DI-17 | Nhắc nhở khi bấm Kiểm tra mà chưa gõ chữ ở mức Normal/Khó | UC-DI-01 | A | `e2e/tests/student/di-thuc-hanh-dictation.spec.ts` | Đã có |
| AC-DI-18 | Chọn ô trống và chấm điểm ở mức Easy | UC-DI-01 | D | DictationApiIntegrationTest.prompt_easy_hidesBlankWordsAndShowsTheRest_AC_DI_18, DictationApiIntegrationTest.submit_easy_gradesOnlyBlankPositions_AC_DI_18, DictationApiIntegrationTest.easyFlow_submittingTheBlanksOfAPromptIsAlwaysAccepted_AC_DI_18, BlankPickerTest.blankCount_isLimitedByBlankableWords_AC_DI_18, BlankPickerTest.isBlankable_excludesOtherProperAndPunctuationOnlyTokens_AC_DI_18, BlankPickerTest.pick_returnsSortedPositionsWithinKAndOnlyBlankableWords_AC_DI_18, BlankPickerTest.pick_neverReturnsAdjacentBlanks_AC_DI_18, DictationGraderTest.gradeBlanks_gradesOnlyBlankPositionsInOrder_AC_DI_18; `e2e/tests/student/di-thuc-hanh-dictation.spec.ts` | Đã có |
| AC-DI-19 | Bỏ trống một phần số ô ở mức Easy | UC-DI-01 | B | DictationApiIntegrationTest.submit_easy_emptyValueIsOmittedAndRevealedIsMarked_AC_DI_19, DictationGraderTest.gradeBlanks_emptyValueIsOmittedAndRevealedOverrides_AC_DI_19 (chưa test giao diện) | Một phần |
| AC-DI-20 | Nhắc nhở khi chưa điền và chưa lộ ô nào ở mức Easy | UC-DI-01 |  |  | Thiếu |
| AC-DI-21 | Câu quá ngắn không khoét được ô trống ở mức Easy | UC-DI-01 | B | DictationApiIntegrationTest.prompt_easy_sentenceWithoutBlankableWords_returns422ButNormalStillWorks_AC_DI_21, BlankPickerTest.pick_returnsEmptyWhenNothingIsBlankable_AC_DI_21 (chưa test giao diện) | Một phần |
| AC-DI-22 | Xin gợi ý lộ từ ở cả 3 mức độ khó | UC-DI-01 | D | DictationApiIntegrationTest.reveal_byPosition_returnsThatWordWithoutPunctuationAndKeepsCase_AC_DI_22, DictationApiIntegrationTest.reveal_byTypedText_returnsTheWordAfterTheCorrectPrefix_AC_DI_22, DictationApiIntegrationTest.reveal_doesNotStoreAnAttempt_AC_DI_22, NextWordFinderTest.firstUnmatchedIndex_isTheWordAfterTheCorrectPrefix_AC_DI_22, NextWordFinderTest.firstUnmatchedIndex_withNothingTypedIsTheFirstWord_AC_DI_22, NextWordFinderTest.firstUnmatchedIndex_stopsAtTheFirstWrongWord_AC_DI_22, NextWordFinderTest.firstUnmatchedIndex_treatsAMisspelledWordAsNotMatched_AC_DI_22, NextWordFinderTest.firstUnmatchedIndex_ignoresCaseAndPunctuation_AC_DI_22, DictationGraderTest.gradeFull_revealedWordCountsAsWrong_AC_DI_22 (chưa test giao diện) | Một phần |
| AC-DI-23 | Bấm Gợi ý ở mức Hard khi các từ đã gõ đều đúng | UC-DI-01 | B | DictationApiIntegrationTest.reveal_whenEverythingIsAlreadyCorrect_returnsNoWord_AC_DI_23, NextWordFinderTest.firstUnmatchedIndex_isEmptyWhenEveryWordIsAlreadyCorrect_AC_DI_23 (chưa test giao diện) | Một phần |
| AC-DI-24 | Xem đáp án cả câu ở mức Normal/Khó | UC-DI-01 | D | DictationApiIntegrationTest.submit_gaveUp_ignoresTypedTextAndScoresZero_AC_DI_24; `e2e/tests/student/di-thuc-hanh-dictation.spec.ts` | Đã có |
| AC-DI-25 | Xem đáp án cả câu ở mức Easy | UC-DI-01 |  |  | Thiếu |
| AC-DI-26 | Làm lại câu cập nhật điểm mới nhất và không tính vào điểm yếu | UC-DI-01 | D | DictationApiIntegrationTest.submit_retry_isStored_AC_DI_26, DictationLatestAttemptIntegrationTest.latest_isTheNewestAttemptAndKeepsRetryAndGaveUpFlags_AC_DI_26 (chưa test giao diện) | Một phần |
| AC-DI-27 | Làm lại câu ở mức Easy đổi bộ ô trống mới | UC-DI-01 | D | BlankPickerTest.pick_avoidsRecentlyBlankedWordsWhenAlternativesExist_AC_DI_27, BlankPickerTest.pick_fallsBackToRecentWordsWhenNothingElse_AC_DI_27, BlankPickerTest.pick_ignoresInvalidRecentPositions_AC_DI_27 (chưa test giao diện) | Một phần |
| AC-DI-28 | Hiển thị màn hoàn thành bài và cập nhật tiến độ bài học | UC-DI-01 | D | DictationLessonProgressIntegrationTest.submit_updatesTheLessonProgressSeenOnTheLessonPage_AC_DI_28 (chưa test giao diện) | Một phần |
| AC-DI-29 | Gợi ý nâng mức độ khó khi điểm trung bình từ 80 | UC-DI-01 |  |  | Thiếu |
| AC-DI-30 | Làm lại cả bài ở mức khó hơn từ màn hoàn thành | UC-DI-01 | D | `frontend/src/features/dictation/utils.test.ts` (listedText, firstUndoneIndex; chưa test giao diện) | Một phần |
| AC-DI-31 | Màn hoàn thành khi mọi câu đều bỏ cuộc | UC-DI-01 |  |  | Thiếu |
| AC-DI-32 | Xem danh sách lịch sử và mở lại kết quả lượt cũ | UC-DI-01 | D | DictationAttemptHistoryIntegrationTest.history_listsEveryAttemptNewestFirst_withRetryAndGaveUpFlags_AC_DI_32, DictationAttemptHistoryIntegrationTest.history_isEmptyForASentenceTheUserNeverDid_AC_DI_32, DictationAttemptHistoryIntegrationTest.attempt_returnsTheSameResultAsTheSubmitResponse_notOnlyTheLatest_AC_DI_32 (chưa test giao diện) | Một phần |
| AC-DI-33 | Bảo mật lịch sử lượt làm riêng tư | UC-DI-01 | A | DictationAttemptHistoryIntegrationTest.attempt_isNotFoundForAnotherUsersAttemptOrAnotherSentence_AC_DI_33, DictationLatestAttemptIntegrationTest.latest_doesNotShowAnotherUsersAttempt_AC_DI_33 | Đã có |
| AC-DI-34 | Lưu, sửa và xóa ghi chú của câu | UC-DI-01 |  |  | Thiếu |
| AC-DI-35 | Kiểm tra giới hạn độ dài ghi chú 1000 ký tự | UC-DI-01 |  |  | Thiếu |
| AC-DI-36 | Chặn ghi chú ở câu chưa làm | UC-DI-01 |  |  | Thiếu |
| AC-DI-37 | Bảo mật ghi chú riêng tư | UC-DI-01 |  |  | Thiếu |
| AC-DI-38 | Ghi chú độc lập giữa Nghe chép và Shadowing | UC-DI-01 |  |  | Thiếu |
| AC-DI-39 | Giữ dữ liệu và chống trùng lượt khi mất kết nối lúc nộp câu, lấy đề Easy, xin gợi ý, lưu ghi chú hoặc tải lịch sử | UC-DI-01 |  |  | Thiếu |
| AC-DI-40 | Hỏi lưu khi dưới 60 điểm, không hỏi từ 60–79 điểm và hỏi bỏ khi từ 80 điểm | UC-DI-02 | D | SentenceReviewApiIntegrationTest.save_afterALowScore_listsTheSentenceWithTheLowScoreReason_AC_DI_40, SentenceReviewApiIntegrationTest.scores_neverChangeTheList_onTheirOwn_AC_DI_40; `e2e/tests/student/di-thuc-hanh-dictation.spec.ts` | Đã có |
| AC-DI-41 | Ghim và bỏ ghim thủ công, chặn ghim câu chưa làm | UC-DI-02 | D | SentenceReviewApiIntegrationTest.pin_requiresAnAttempt_defaultsToManual_andRejectsOtherReasons_AC_DI_41 (chưa test giao diện) | Một phần |
| AC-DI-42 | Thứ tự sắp xếp danh sách, nút Đã ổn và nút Luyện lại | UC-DI-02 | D | SentenceReviewApiIntegrationTest.list_putsTheLowestLatestScoreFirst_AC_DI_42 (chưa test giao diện) | Một phần |
| AC-DI-43 | Bảo mật danh sách Câu cần ôn riêng tư | UC-DI-02 | D | SentenceReviewApiIntegrationTest.list_isPrivateToEachUser_AC_DI_43 (chưa test giao diện) | Một phần |
| AC-DI-44 | Không ghi nhớ lựa chọn "Không" và xử lý phím Esc trên hộp hỏi | UC-DI-02 |  |  | Thiếu |
| AC-DI-45 | Tạm ngưng phím tắt của trang khi hộp hỏi đang mở | UC-DI-02 |  |  | Thiếu |
