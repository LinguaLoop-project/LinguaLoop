# Truy vết AC → test: TH-xem-thong-ke-hoc-tap

> Nguồn AC: `docs/srs/TH-xem-thong-ke-hoc-tap/usecase.md`. **Loại**: D (dương), A (âm), B (biên). **Trạng thái**: `Đã có`, `Một phần`, `Thiếu`, `Thủ công`, `Không áp dụng` (định nghĩa ở [mục lục](../TRACEABILITY-AC-TEST.md#định-nghĩa-trạng-thái)).

Tổng hợp: 45 AC, 26 đã có test, 5 một phần, 10 thiếu, 4 thủ công.

| AC | Tên | UC | Loại | Test | Trạng thái |
|---|---|---|:---:|---|---|
| AC-TH-01 | Hiển thị thống kê tổng quát mặc định trong 30 ngày của riêng tác nhân | UC-TH-01 | D, B | StatsApiIntegrationTest.overview_defaultsTo30Days_countsOnlyOwnDataAndStartedDecks_AC_TH_01; StatsApiIntegrationTest.overview_countsALessonAsDoneOnlyOnceEverySentenceIsAttemptedInBothModes_AC_TH_01; StatsRangeTest.parse_blank_defaultsTo30Days_AC_TH_01 | Đã có |
| AC-TH-02 | Tính chuỗi ngày học liên tiếp và kỷ lục theo múi giờ của học viên | UC-TH-01 | D, B | StatsApiIntegrationTest.streak_keepsYesterdaysRunUntilAFullDayIsMissed_andKeepsTheRecord_AC_TH_02; StreakCalculatorTest.studyingToday_extendsTheRun_AC_TH_02; StreakCalculatorTest.aFullMissedDay_resetsTheRunButKeepsTheRecord_AC_TH_02; StreakCalculatorTest.compute_currentRun_recordNeverDropsBelowIt_AC_TH_02; StreakCalculatorTest.weekRunsMondayToSunday_andMarksStudiedDays_AC_TH_02 | Đã có |
| AC-TH-03 | Lọc thống kê theo khoảng thời gian 7 ngày, 30 ngày và Toàn bộ | UC-TH-01 | D, A, B | StatsApiIntegrationTest.range_filtersActivityByCalendarDays_andRejectsOtherValues_AC_TH_03; StatsRangeTest.parse_unknownValue_isRejectedOnlyThreeAccepted_AC_TH_03; StatsRangeTest.since_sevenDays_isTodayAndSixDaysBefore_AC_TH_03 | Đã có |
| AC-TH-04 | Phân tích lỗi nghe chép theo nhóm từ và không tính lượt làm lại ôn câu | UC-TH-01 | D, B | StatsApiIntegrationTest.dictationErrors_countFirstSubmissionsOnly_withCausesAndLastWrongWord_AC_TH_04; StatsApiIntegrationTest.dictationErrors_ignoreGiveUpsAndFollowTheRange_AC_TH_04 | Đã có |
| AC-TH-05 | Hiển thị trạng thái khởi đầu khi học viên chưa có dữ liệu học tập | UC-TH-01 | B | StatsApiIntegrationTest.overview_forANewLearner_isAllZeroes_AC_TH_05; StreakCalculatorTest.noDays_meansZeroEverywhere_AC_TH_05 | Đã có |
| AC-TH-06 | Bảo mật dữ liệu thống kê cá nhân giữa các học viên | UC-TH-01 | A | StatsApiIntegrationTest.stats_areOnlyForTheSignedInStudent_AC_TH_06 | Đã có |
| AC-TH-07 | Thông báo lỗi khi mất kết nối mạng lúc tải thống kê | UC-TH-01 | A | `frontend/src/features/stats/api.test.ts` | Thủ công (kiểm tay trên trình duyệt: chặn request thống kê, hiện thẻ Mất kết nối kèm nút Thử lại, bấm Thử lại tải lại được) |
| AC-TH-21 | Xếp từ vào nhóm từ chia đuôi và nhóm tên riêng | UC-TH-01 | D | SentenceTokenServiceTest.tokenize_putsInflectedWordsAndMidSentenceCapitalsInTheirOwnGroups_AC_TH_21 | Đã có |
| AC-TH-22 | Chữ hoa đầu câu không bị xếp vào nhóm tên riêng | UC-TH-01 | B | SentenceTokenServiceTest.tokenize_aCapitalAtTheStartOfASentenceIsNotAProperName_AC_TH_22 | Đã có |
| AC-TH-23 | Hôm nay chưa học vẫn giữ chuỗi, chỉ mất chuỗi sau một ngày trọn vẹn không học | UC-TH-01 | D, B | StatsApiIntegrationTest.streak_countsGiveUpsRetriesVocabAnswersAndCompletedAiSessions_butNotUnfinishedAiOnes_AC_TH_23; StreakCalculatorTest.notYetStudyingToday_keepsYesterdaysRun_AC_TH_23 | Đã có |
| AC-TH-27 | So sánh số câu đã luyện với khoảng liền trước | UC-TH-01 | D, A | StatsApiIntegrationTest.overview_comparesSentencesWithTheSameLengthPeriodBefore_AC_TH_27; StatsApiIntegrationTest.overview_showsADropAsANegativeDelta_AC_TH_27; `frontend/src/features/stats/utils.test.ts` (signedDelta) | Đã có |
| AC-TH-29 | "Luyện ngay" ở nhóm từ sai mở bài gần nhất còn mở được | UC-TH-01 | D, A | StatsApiIntegrationTest.dictationErrors_practiceLessonIsTheLatestOpenLessonWithAWrongWordOfThatClass_AC_TH_29; StatsApiIntegrationTest.dictationErrors_withoutAnyOpenLesson_hasNoPracticeLesson_AC_TH_29; `frontend/src/features/stats/utils.test.ts` (dictationPracticeHref) | Đã có |
| AC-TH-31 | Lịch nhiệt các ngày học trong 90 ngày | UC-TH-01 | D, A | StatsApiIntegrationTest.activity_countsAttemptsCardAnswersAndFinishedAiSessionsPerDayOverTheLast90Days_AC_TH_31; StatsApiIntegrationTest.activity_forANewLearner_hasNoActiveDays_AC_TH_31; `frontend/src/features/stats/utils.test.ts` (heatLevel, buildHeatWeeks) | Đã có |
| AC-TH-32 | Xếp hạng từ nghe sai nhiều nhất | UC-TH-01 | D, A | StatsApiIntegrationTest.wrongWords_rankFirstSubmissionMistakesCaseInsensitively_AC_TH_32; StatsApiIntegrationTest.wrongWords_followTheRange_skipGiveUpsAndStopAtTen_AC_TH_32 | Đã có |
| AC-TH-33 | Lưu từ nghe sai vào từ vựng | UC-TH-01 | A | `frontend/src/features/stats/i18n.test.ts` | Thủ công (bấm Lưu vào từ vựng, chọn nghĩa ở hộp tra từ, kiểm tra ở Từ & câu đã lưu) |
| AC-TH-34 | Giải thích các nhóm từ bằng nút dấu chấm than | UC-TH-01 | D | `frontend/src/features/stats/i18n.test.ts` (đủ khoá giải thích ở cả hai ngôn ngữ) | Một phần |
| AC-TH-36 | Nhận ngày bảo vệ sau 7 ngày học | UC-TH-01 |  |  | Thiếu |
| AC-TH-37 | Tự dùng ngày bảo vệ khi bỏ lỡ một ngày | UC-TH-01 |  |  | Thiếu |
| AC-TH-38 | Chuỗi đứt khi hết ngày bảo vệ | UC-TH-01 |  |  | Thiếu |
| AC-TH-39 | Ngày sự cố giữ chuỗi | UC-TH-01 |  |  | Thiếu |
| AC-TH-40 | Mở thẻ học bù khi chuỗi từ 7 ngày bị đứt | UC-TH-01 |  |  | Thiếu |
| AC-TH-41 | Học bù đủ 10 câu thì lấy lại chuỗi cũ | UC-TH-01 |  |  | Thiếu |
| AC-TH-42 | Quá hạn 48 giờ hoặc chuỗi ngắn thì không học bù | UC-TH-01 |  |  | Thiếu |
| AC-TH-43 | Mỗi 30 ngày học bù một lần | UC-TH-01 |  |  | Thiếu |
| AC-TH-44 | Hiển thị kỷ lục, chuỗi vừa mất, tổng ngày học và mốc kế tiếp | UC-TH-01 |  |  | Thiếu |
| AC-TH-45 | Nhắc học nêu số ngày bảo vệ | UC-TH-01 |  |  | Thiếu |
| AC-TH-08 | Hiển thị lịch sử luyện tập gom theo Buổi luyện, từ mới nhất đến cũ nhất | UC-TH-02 | D | StatsApiIntegrationTest.history_groupsAttemptsIntoPracticeSessions_newestFirst_AC_TH_08 | Đã có |
| AC-TH-09 | Lọc lịch sử luyện tập theo chế độ học và khoảng thời gian | UC-TH-02 | D, B | StatsApiIntegrationTest.history_filtersByModeAndRange_AC_TH_09 | Đã có |
| AC-TH-10 | Phân trang danh sách lịch sử luyện tập | UC-TH-02 | B | StatsApiIntegrationTest.history_pagesBy20Rows_AC_TH_10; StatsApiIntegrationTest.history_mergesSourcesByTimeAcrossPages_AC_TH_10 | Đã có |
| AC-TH-11 | Mở lại bài học từ dòng lịch sử và xử lý khi bài học đã bị gỡ | UC-TH-02 | D, B | StatsApiIntegrationTest.history_aPracticeSessionOpensIntoItsAttempts_evenWhenTheLessonWasUnpublished_AC_TH_11 | Một phần |
| AC-TH-12 | Hiển thị thông báo khi chưa có lịch sử khớp bộ lọc | UC-TH-02 | B | StatsApiIntegrationTest.history_showsOnlyFinishedAiSessions_andAnEmptyFilterIsEmpty_AC_TH_12 | Một phần |
| AC-TH-13 | Thông báo lỗi khi mất kết nối lúc tải lịch sử | UC-TH-02 | A | `frontend/src/features/stats/api.test.ts` | Thủ công (kiểm tay trên trình duyệt: chặn request thống kê, hiện thẻ Mất kết nối kèm nút Thử lại, bấm Thử lại tải lại được) |
| AC-TH-24 | Xem từng lượt trong một Buổi luyện | UC-TH-02 | D, A | StatsApiIntegrationTest.history_aPracticeSessionIsNotFoundForOtherLearnersOrOtherDays_AC_TH_24; StatsApiIntegrationTest.history_aPracticeSessionOpensIntoItsAttempts_evenWhenTheLessonWasUnpublished_AC_TH_11 | Đã có |
| AC-TH-35 | Phân trang lịch sử theo ngày | UC-TH-02 | D, B | StatsApiIntegrationTest.history_pagesByDays_neverSplitsADay_andCountsRealTotals_AC_TH_35; StatsApiIntegrationTest.history_byDaysLoadsBeyondTheFirstBatch_soTotalsStayExact_AC_TH_35; `frontend/src/features/stats/utils.test.ts` (groupHistoryByDate, dayKeyInZone) | Đã có |
| AC-TH-14 | Hiển thị Bản đồ 44 âm vị phân nhóm Nguyên âm, Phụ âm và phân màu theo tỷ lệ lỗi | UC-TH-03 | D, B | StatsApiIntegrationTest.pronunciation_mapsAll44Phonemes_withLevelsFromTheErrorRate_AC_TH_14; PhonemeLevelTest.fewerThanFiveEncounters_isInsufficientNoMatterTheErrors_AC_TH_14; PhonemeLevelTest.below15Percent_isGood_andExactly15IsAttention_AC_TH_14; PhonemeLevelTest.between15And30Percent_isAttention_andAbove30IsBad_AC_TH_14 | Đã có |
| AC-TH-15 | Tính đúng tỷ lệ lỗi âm vị theo âm đích và ngưỡng dưới 60 điểm | UC-TH-03 | D, B | StatsApiIntegrationTest.pronunciation_countsErrorsAgainstTheTargetPhonemeAndTheBelow60Threshold_AC_TH_15; PhonemeLevelTest.percent_neverEncountered_isNullOtherwiseRounded_AC_TH_15 | Đã có |
| AC-TH-16 | Xem chi tiết một âm yếu đã đủ dữ liệu | UC-TH-03 | D | StatsApiIntegrationTest.phonemeDetail_showsConfusionTipTrendAndTheLessonToPractice_AC_TH_16; StatsApiIntegrationTest.phonemeDetail_trendIsAlwaysTheLast8Weeks_regardlessOfTheRange_AC_TH_16; StatsApiIntegrationTest.phonemeDetail_whenMostFailuresHearNothing_reportsOmission_AC_TH_16 | Đã có |
| AC-TH-17 | Xem chi tiết một âm chưa đủ 5 lần gặp | UC-TH-03 | B, A | StatsApiIntegrationTest.phonemeDetail_withFewerThan5Encounters_hasNoAnalysis_AC_TH_17; PhonemeLevelTest.exactlyFiveEncounters_areEnoughToRate_AC_TH_17 | Đã có |
| AC-TH-18 | Cập nhật lại thống kê điểm phát âm và bản đồ âm vị khi đổi khoảng thời gian | UC-TH-03 | D | StatsApiIntegrationTest.pronunciation_followsTheRange_AC_TH_18; StatsApiIntegrationTest.pronunciation_averagesShadowingScoresPerDay_orPerWeekForAllTime_AC_TH_18 | Đã có |
| AC-TH-19 | Chuyển từ âm yếu đang xem sang màn hình Thực hành shadowing | UC-TH-03 | D | `frontend/src/features/stats/utils.test.ts` (practiceHref) | Một phần |
| AC-TH-20 | Thông báo lỗi khi mất kết nối lúc tải thống kê điểm phát âm | UC-TH-03 | A | `frontend/src/features/stats/api.test.ts` | Thủ công (kiểm tay trên trình duyệt: chặn request thống kê, hiện thẻ Mất kết nối kèm nút Thử lại, bấm Thử lại tải lại được) |
| AC-TH-25 | "Luyện ngay" mở bài gần nhất từng đọc sai âm đó | UC-TH-03 | D | StatsApiIntegrationTest.phonemeDetail_practiceLessonSkipsLockedProLessonsForFreeLearners_AC_TH_25 | Đã có |
| AC-TH-26 | "Luyện ngay" khi không có bài phù hợp mở thư viện Shadowing | UC-TH-03 | B | StatsApiIntegrationTest.phonemeDetail_withoutAnyOpenLesson_hasNoPracticeLesson_AC_TH_26 | Đã có |
| AC-TH-28 | So sánh điểm Shadowing trung bình với khoảng liền trước | UC-TH-03 | D, A | StatsApiIntegrationTest.pronunciation_averagesTheRangeAndComparesItWithThePreviousPeriod_AC_TH_28; StatsApiIntegrationTest.pronunciation_hasNoDeltaWithoutAPreviousPeriodOrWithoutAnyAttempt_AC_TH_28; `frontend/src/features/stats/utils.test.ts` (signedDelta) | Đã có |
| AC-TH-30 | Báo còn thiếu tuần dữ liệu khi chưa vẽ được xu hướng | UC-TH-03 | D | `frontend/src/features/stats/utils.test.ts` (weeksWithData) | Một phần |
