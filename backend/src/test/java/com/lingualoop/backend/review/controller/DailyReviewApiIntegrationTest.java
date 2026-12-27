package com.lingualoop.backend.review.controller;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import com.lingualoop.backend.TestcontainersConfiguration;
import com.lingualoop.backend.dictation.DictationTestData;
import com.lingualoop.backend.lesson.LessonTestData;
import com.lingualoop.backend.practice.AttemptTestData;
import com.lingualoop.backend.vocab.VocabTestData;

/**
 * Phiên Luyện tập hôm nay (UC-HT-05) trên Postgres thật: định mức theo mục tiêu ngày (BR-HT-33), cách chọn câu
 * (BR-HT-20) và đánh dấu "đã ôn hôm nay" (BR-HT-21). Mỗi test dùng học viên và bài riêng nên không đụng nhau.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import({TestcontainersConfiguration.class, DictationTestData.class, AttemptTestData.class, VocabTestData.class})
class DailyReviewApiIntegrationTest {

    private static final String PLAN = "/api/v1/review/daily-plan";

    @Autowired private MockMvc mockMvc;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private DictationTestData users;
    @Autowired private AttemptTestData attempts;
    @Autowired private VocabTestData vocab;
    @Autowired private LessonTestData lessonTestData;

    private final String base = "zz" + UUID.randomUUID().toString().replace("-", "").substring(0, 8);
    private int deckSeq;
    /**
     * Số lượt xem tăng dần cho mỗi bài gợi ý được tạo: các test dùng chung một cơ sở dữ liệu nên bài của test chạy sau luôn
     * xếp trên bài của các test trước và gợi ý không bị lệch.
     */
    private static final java.util.concurrent.atomic.AtomicInteger VIEWS = new java.util.concurrent.atomic.AtomicInteger(1_000_000);

    private static int nextViews() {
        return VIEWS.addAndGet(1_000);
    }

    private ResultActions as(UUID user, MockHttpServletRequestBuilder request) throws Exception {
        return mockMvc.perform(request.header(HttpHeaders.AUTHORIZATION, "Bearer " + users.tokenFor(user)));
    }

    private UUID student(int dailyMinutes) {
        UUID user = users.newUser();
        jdbc.update("UPDATE users SET daily_minutes = ? WHERE id = ?", dailyMinutes, user);
        return user;
    }

    private UUID sentenceIn(UUID lesson, int order) {
        return users.newSentence(lesson, order, "sentence " + order, "câu " + order);
    }

    private UUID lesson(boolean pro, String status, boolean deleted) {
        return users.newLesson(base, pro, status, deleted);
    }

    /** Đưa câu vào danh sách Câu cần ôn với một lượt cũ có điểm {@code score}; thêm vào {@code addedAgo} trước. */
    private void list(UUID user, UUID sentence, String mode, String score, String addedAgo) {
        long attempt = attempts.insertAttempt(user, sentence, mode, "dictation".equals(mode) ? "normal" : null, false,
                false, Instant.now().minusSeconds(86_400));
        attempts.setScore(attempt, score);
        jdbc.update("INSERT INTO user_sentence_review (user_id, sentence_id, mode, reason, created_at) "
                + "VALUES (?, ?, ?, 'manual', now() - ?::interval)", user, sentence, mode, addedAgo);
    }

    private List<UUID> dueCards(UUID user, int count) {
        String prefix = base + "d" + (++deckSeq);
        List<UUID> cards = vocab.fill(vocab.deck(prefix, false), 1, count, prefix);
        for (UUID card : cards) {
            vocab.progress(user, card, 2, 6, "now() - interval '5 minutes'");
        }
        return cards;
    }

    /**
     * Học viên đã học xong mọi thẻ của mọi bộ thư viện hiện có (đã thuộc, hẹn rất xa): khung bài ngày không còn từ mới hay
     * thẻ củng cố để lấp, nên phiên chỉ còn thẻ đến hạn và câu. Các test dùng chung một cơ sở dữ liệu nên bộ của test khác
     * luôn có sẵn thẻ Mới. Gọi sau khi đã tạo bộ của test.
     */
    private void learnedEverything(UUID user) {
        jdbc.update("""
                INSERT INTO user_card_progress (user_id, card_id, repetitions, interval_days, due_at)
                SELECT ?, c.id, 6, 30, now() + interval '400 days'
                FROM vocab_cards c JOIN vocab_decks d ON d.id = c.deck_id
                WHERE d.kind = 'library' AND d.status = 'published' AND d.deleted_at IS NULL AND c.deleted_at IS NULL
                ON CONFLICT DO NOTHING""", user);
    }

    /** Học viên mục tiêu 15 phút đã ôn đủ 20 thẻ hôm nay: phiên trống nên trang gợi ý việc khác (BR-HT-35). */
    private void quotaReached(UUID user) {
        answered(user, dueCards(user, 20), "review", "1 second");
    }

    @Test
    void plan_quotaFollowsTheDailyGoal_AC_HT_36() throws Exception {
        UUID lesson = lesson(false, "published", false);
        List<UUID> sentences = new ArrayList<>();
        for (int i = 0; i < 16; i++) {
            sentences.add(sentenceIn(lesson, i));
        }
        int[][] expected = {{10, 15, 1}, {15, 20, 2}, {20, 30, 2}, {30, 40, 3}};
        for (int[] row : expected) {
            UUID user = student(row[0]);
            dueCards(user, 45);
            for (int i = 0; i < 8; i++) {
                list(user, sentences.get(i), "dictation", "50", "1 hour");
                list(user, sentences.get(8 + i), "shadowing", "50", "1 hour");
            }

            as(user, get(PLAN)).andExpect(status().isOk())
                    .andExpect(jsonPath("$.data.dailyMinutes").value(row[0]))
                    .andExpect(jsonPath("$.data.cardQuota").value(row[1]))
                    .andExpect(jsonPath("$.data.cardsDue").value(45))
                    .andExpect(jsonPath("$.data.cardsInPlan").value(row[1]))
                    .andExpect(jsonPath("$.data.sentenceQuotaPerMode").value(row[2]))
                    .andExpect(jsonPath("$.data.sentencesPending").value(16))
                    .andExpect(jsonPath("$.data.sentences.length()").value(row[2] * 2))
                    // thứ tự: các câu Nghe chép trước rồi tới Shadowing
                    .andExpect(jsonPath("$.data.sentences[0].mode").value("dictation"))
                    .andExpect(jsonPath("$.data.sentences[" + (row[2] * 2 - 1) + "].mode").value("shadowing"));
        }
    }

    @Test
    void plan_defaultGoalWith35Cards_takesTwentyCardsAndTwoPlusTwoSentences_AC_HT_36() throws Exception {
        UUID user = student(15);
        dueCards(user, 35);
        UUID lesson = lesson(false, "published", false);
        for (int i = 0; i < 5; i++) {
            list(user, sentenceIn(lesson, i), "dictation", "40", "1 hour");
        }
        for (int i = 0; i < 4; i++) {
            list(user, sentenceIn(lesson, 10 + i), "shadowing", "40", "1 hour");
        }

        as(user, get(PLAN)).andExpect(jsonPath("$.data.cardsInPlan").value(20))
                .andExpect(jsonPath("$.data.cardsDue").value(35))
                .andExpect(jsonPath("$.data.sentences.length()").value(4))
                .andExpect(jsonPath("$.data.sentencesPending").value(9));
    }

    @Test
    void plan_picksLowestScoreFirst_thenTheEarlierAddedSentence_BR_HT_20_AC_HT_24() throws Exception {
        UUID user = student(15);
        UUID lesson = lesson(false, "published", false);
        UUID low = sentenceIn(lesson, 0);
        UUID midOlder = sentenceIn(lesson, 1);
        UUID midNewer = sentenceIn(lesson, 2);
        UUID high = sentenceIn(lesson, 3);
        list(user, high, "dictation", "90", "5 hours");
        list(user, midNewer, "dictation", "60", "1 hour");
        list(user, midOlder, "dictation", "60", "3 hours");
        list(user, low, "dictation", "20", "30 minutes");

        as(user, get(PLAN)).andExpect(jsonPath("$.data.sentences.length()").value(2))
                .andExpect(jsonPath("$.data.sentences[0].sentenceId").value(low.toString()))
                .andExpect(jsonPath("$.data.sentences[1].sentenceId").value(midOlder.toString()));
    }

    @Test
    void plan_aModeWithFewerSentences_isNotToppedUpFromTheOther_BR_HT_20_AC_HT_25() throws Exception {
        UUID user = student(20);
        UUID lesson = lesson(false, "published", false);
        list(user, sentenceIn(lesson, 0), "dictation", "10", "1 hour");
        for (int i = 1; i <= 5; i++) {
            list(user, sentenceIn(lesson, i), "shadowing", "10", "1 hour");
        }

        as(user, get(PLAN)).andExpect(jsonPath("$.data.sentences.length()").value(3))
                .andExpect(jsonPath("$.data.sentences[0].mode").value("dictation"))
                .andExpect(jsonPath("$.data.sentences[1].mode").value("shadowing"))
                .andExpect(jsonPath("$.data.sentences[2].mode").value("shadowing"));
    }

    @Test
    void plan_leavesOutDraftDeletedAndProSentences_butProLearnersKeepThem_BR_HT_20_AC_HT_26() throws Exception {
        UUID free = student(15);
        UUID pro = users.newProUser();
        UUID ok = sentenceIn(lesson(false, "published", false), 0);
        UUID draft = sentenceIn(lesson(false, "draft", false), 0);
        UUID deleted = sentenceIn(lesson(false, "published", true), 0);
        UUID proLesson = sentenceIn(lesson(true, "published", false), 0);
        for (UUID user : List.of(free, pro)) {
            list(user, ok, "dictation", "10", "1 hour");
            list(user, draft, "dictation", "20", "1 hour");
            list(user, deleted, "dictation", "30", "1 hour");
            list(user, proLesson, "dictation", "40", "1 hour");
        }

        as(free, get(PLAN)).andExpect(jsonPath("$.data.sentencesPending").value(1))
                .andExpect(jsonPath("$.data.sentences[0].sentenceId").value(ok.toString()));
        as(pro, get(PLAN)).andExpect(jsonPath("$.data.sentencesPending").value(2));
    }

    @Test
    void plan_hidesSentencesReviewedTodayInTheLearnersTimezone_BR_HT_21_AC_HT_38() throws Exception {
        UUID user = student(15);
        jdbc.update("UPDATE users SET timezone = 'Pacific/Auckland' WHERE id = ?", user);
        UUID lesson = lesson(false, "published", false);
        UUID reviewedToday = sentenceIn(lesson, 0);
        UUID reviewedYesterday = sentenceIn(lesson, 1);
        list(user, reviewedToday, "dictation", "10", "1 hour");
        list(user, reviewedYesterday, "dictation", "20", "1 hour");
        Instant dayStart = Instant.now().atZone(ZoneId.of("Pacific/Auckland")).toLocalDate()
                .atStartOfDay(ZoneId.of("Pacific/Auckland")).toInstant();
        jdbc.update("UPDATE user_sentence_review SET last_reviewed_at = ? WHERE user_id = ? AND sentence_id = ?",
                java.sql.Timestamp.from(dayStart.plusSeconds(60)), user, reviewedToday);
        jdbc.update("UPDATE user_sentence_review SET last_reviewed_at = ? WHERE user_id = ? AND sentence_id = ?",
                java.sql.Timestamp.from(dayStart.minusSeconds(60)), user, reviewedYesterday);

        as(user, get(PLAN)).andExpect(jsonPath("$.data.sentencesPending").value(1))
                .andExpect(jsonPath("$.data.sentences[0].sentenceId").value(reviewedYesterday.toString()));
    }

    // ── Định mức ôn tính cho cả ngày (BR-HT-34) ──

    /**
     * Học viên chấm {@code cards} trong một phiên {@code kind} ({@code review} hoặc {@code learn}) cách đây {@code ago};
     * thẻ chuyển sang hẹn ngày mai nên không còn đến hạn, như khi chấm thật.
     */
    private void answered(UUID user, List<UUID> cards, String kind, String ago) {
        UUID session = jdbc.queryForObject("INSERT INTO vocab_sessions (user_id, kind) VALUES (?, ?) RETURNING id",
                UUID.class, user, kind);
        for (UUID card : cards) {
            jdbc.update("INSERT INTO vocab_review_logs (user_id, card_id, session_id, mode, is_correct, quality, "
                    + "client_request_id, created_at) VALUES (?, ?, ?, 'flashcard', true, 4, ?, now() - ?::interval)",
                    user, card, session, UUID.randomUUID(), ago);
            jdbc.update("UPDATE user_card_progress SET due_at = now() + interval '1 day' WHERE user_id = ? AND card_id = ?",
                    user, card);
        }
    }

    /** Đánh dấu câu đã ôn {@code ago} trước. */
    private void reviewedSentence(UUID user, UUID sentence, String ago) {
        jdbc.update("UPDATE user_sentence_review SET last_reviewed_at = now() - ?::interval "
                + "WHERE user_id = ? AND sentence_id = ?", ago, user, sentence);
    }

    @Test
    void plan_cardsReviewedTodayAreDeductedFromTheDailyQuota_BR_HT_24_AC_HT_59() throws Exception {
        UUID user = student(15);
        List<UUID> cards = dueCards(user, 35);
        answered(user, cards.subList(0, 12), "review", "1 second");

        as(user, get(PLAN)).andExpect(jsonPath("$.data.cardsDue").value(23))
                .andExpect(jsonPath("$.data.cardsInPlan").value(8))
                .andExpect(jsonPath("$.data.cardsDoneToday").value(12))
                .andExpect(jsonPath("$.data.cardsTarget").value(20))
                .andExpect(jsonPath("$.data.suggestions").doesNotExist());
    }

    @Test
    void plan_quotaReachedWithMoreCardsDue_showsDoneAndSuggestionsButKeepsAMoreRound_AC_HT_58_AC_HT_60() throws Exception {
        UUID user = student(15);
        List<UUID> cards = dueCards(user, 25);
        answered(user, cards.subList(0, 20), "review", "1 second");

        as(user, get(PLAN)).andExpect(jsonPath("$.data.cardsDue").value(5))
                .andExpect(jsonPath("$.data.cardsInPlan").value(0))
                .andExpect(jsonPath("$.data.cardsDoneToday").value(20))
                .andExpect(jsonPath("$.data.cardsTarget").value(20))
                // "Ôn thêm" vẫn mở được cho 5 thẻ còn đến hạn, không tính định mức
                .andExpect(jsonPath("$.data.cardsMore").value(5))
                .andExpect(jsonPath("$.data.sentences.length()").value(0))
                .andExpect(jsonPath("$.data.suggestions").exists());
    }

    @Test
    void plan_cardTargetIsLowerWhenFewerCardsAreDueThanTheQuota() throws Exception {
        UUID user = student(15);
        List<UUID> cards = dueCards(user, 5);
        answered(user, cards.subList(0, 3), "review", "1 second");
        learnedEverything(user);                       // không còn từ mới hay thẻ củng cố để lấp

        as(user, get(PLAN)).andExpect(jsonPath("$.data.cardsInPlan").value(2))
                .andExpect(jsonPath("$.data.cardsDoneToday").value(3))
                .andExpect(jsonPath("$.data.cardsTarget").value(5));
    }

    @Test
    void plan_onlyReviewAnswersCount_notLearningAndNotYesterday_andACardCountsOnce_AC_HT_59() throws Exception {
        UUID user = student(15);
        List<UUID> cards = dueCards(user, 30);
        answered(user, cards.subList(0, 5), "learn", "1 second");
        answered(user, cards.subList(5, 10), "review", "30 hours");
        // thẻ làm lại sau khi Quên: hai lượt chấm của cùng một thẻ chỉ tính một thẻ
        answered(user, cards.subList(10, 12), "review", "2 seconds");
        answered(user, cards.subList(10, 12), "review", "1 second");

        as(user, get(PLAN)).andExpect(jsonPath("$.data.cardsDoneToday").value(2));
    }

    @Test
    void plan_sentencesReviewedTodayAreDeductedPerMode_BR_HT_24_AC_HT_59() throws Exception {
        UUID user = student(15);
        UUID lesson = lesson(false, "published", false);
        List<UUID> dictation = new ArrayList<>();
        for (int i = 0; i < 4; i++) {
            UUID sentence = sentenceIn(lesson, i);
            list(user, sentence, "dictation", "10", "1 hour");
            dictation.add(sentence);
        }
        for (int i = 0; i < 2; i++) {
            list(user, sentenceIn(lesson, 10 + i), "shadowing", "10", "1 hour");
        }
        reviewedSentence(user, dictation.get(0), "2 seconds");

        // Nghe chép còn 1 trong định mức 2, Shadowing còn đủ 2; mục tiêu 2 + 2, đã xong 1
        as(user, get(PLAN)).andExpect(jsonPath("$.data.sentences.length()").value(3))
                .andExpect(jsonPath("$.data.sentences[0].mode").value("dictation"))
                .andExpect(jsonPath("$.data.sentences[1].mode").value("shadowing"))
                .andExpect(jsonPath("$.data.sentencesDoneToday").value(1))
                .andExpect(jsonPath("$.data.sentencesTarget").value(4))
                .andExpect(jsonPath("$.data.sentencesPending").value(5));

        reviewedSentence(user, dictation.get(1), "1 second");

        // Nghe chép đã đủ 2 câu dù còn 2 câu nữa trong danh sách: không lấy thêm, không lấy bù từ Shadowing
        as(user, get(PLAN)).andExpect(jsonPath("$.data.sentences.length()").value(2))
                .andExpect(jsonPath("$.data.sentences[0].mode").value("shadowing"))
                .andExpect(jsonPath("$.data.sentencesDoneToday").value(2))
                .andExpect(jsonPath("$.data.sentencesTarget").value(4));
    }

    @Test
    void plan_everythingWithinTheQuotaDone_isAllDoneEvenWithBacklogLeft_AC_HT_58() throws Exception {
        UUID user = student(10);
        List<UUID> cards = dueCards(user, 30);
        answered(user, cards.subList(0, 15), "review", "1 second");
        UUID lesson = lesson(false, "published", false);
        UUID dictation = sentenceIn(lesson, 0);
        UUID shadowing = sentenceIn(lesson, 1);
        list(user, dictation, "dictation", "10", "1 hour");
        list(user, shadowing, "shadowing", "10", "1 hour");
        list(user, sentenceIn(lesson, 2), "dictation", "20", "1 hour");
        reviewedSentence(user, dictation, "2 seconds");
        reviewedSentence(user, shadowing, "1 second");

        // mục tiêu 10 phút: 15 thẻ và 1 + 1 câu, đều đã xong dù còn 15 thẻ và 1 câu tồn
        as(user, get(PLAN)).andExpect(jsonPath("$.data.cardsInPlan").value(0))
                .andExpect(jsonPath("$.data.sentences.length()").value(0))
                .andExpect(jsonPath("$.data.cardsDoneToday").value(15))
                .andExpect(jsonPath("$.data.cardsTarget").value(15))
                .andExpect(jsonPath("$.data.sentencesDoneToday").value(2))
                .andExpect(jsonPath("$.data.sentencesTarget").value(2))
                .andExpect(jsonPath("$.data.cardsDue").value(15))
                .andExpect(jsonPath("$.data.sentencesPending").value(1))
                .andExpect(jsonPath("$.data.suggestions").exists());
    }

    // ── Gợi ý việc hôm nay khi không còn gì để ôn ──

    @Test
    void plan_withSomethingToReview_hasNoSuggestions() throws Exception {
        UUID user = student(15);
        dueCards(user, 2);
        learnedEverything(user);

        as(user, get(PLAN)).andExpect(jsonPath("$.data.cardsInPlan").value(2))
                .andExpect(jsonPath("$.data.suggestions").doesNotExist());
    }

    @Test
    void plan_quotaReached_suggestsTheNextNewWordsOfTheDeckBeingLearned() throws Exception {
        UUID user = student(15);
        quotaReached(user);
        UUID deck = vocab.deck(base + "next", false);
        UUID part1 = vocab.group(deck, 1);
        UUID part2 = vocab.group(deck, 2);
        List<UUID> first = List.of(vocab.card(part1, 1, base + "a"), vocab.card(part1, 2, base + "b"));
        for (int i = 1; i <= 12; i++) {
            vocab.card(part2, i, base + "n" + i);
        }
        for (UUID card : first) {
            vocab.progress(user, card, 2, 6, "now() + interval '3 days'");   // đã học hết phần 1, chưa đến hạn
        }

        as(user, get(PLAN)).andExpect(jsonPath("$.data.cardsInPlan").value(0))
                .andExpect(jsonPath("$.data.suggestions.newWords.deckId").value(deck.toString()))
                .andExpect(jsonPath("$.data.suggestions.newWords.partNumber").value(2))
                .andExpect(jsonPath("$.data.suggestions.newWords.newCards").value(10))
                .andExpect(jsonPath("$.data.suggestions.newWords.continuing").value(true));
    }

    @Test
    void plan_quotaReached_neverStudied_suggestsAFirstPartToStartWith() throws Exception {
        UUID user = student(15);
        quotaReached(user);
        vocab.fill(vocab.deck(base + "start", false), 1, 3, base + "s");

        as(user, get(PLAN)).andExpect(jsonPath("$.data.suggestions.newWords.deckId").isNotEmpty())
                .andExpect(jsonPath("$.data.suggestions.newWords.partNumber").value(1))
                .andExpect(jsonPath("$.data.suggestions.newWords.continuing").value(false));
    }

    /** Một bài thư viện ở mức {@code level} mà {@code user} đã luyện nghe chép một câu (tính vào cấp độ hiện tại). */
    private void practiceLessonAt(UUID user, UUID topic, String level, String title) {
        UUID lesson = lessonTestData.lesson(topic, title + " " + base, false, "published", level, nextViews(), false);
        UUID sentence = lessonTestData.sentence(lesson, 0, "Hello there.");
        attempts.insertAttempt(user, sentence, "dictation", "normal", false, false, Instant.now());
    }

    @Test
    void plan_neverStudied_startsWithTheDeckAtTheLearnersLevel_BR_HT_32_AC_HT_81() throws Exception {
        UUID user = student(15);
        quotaReached(user);                       // gợi ý "Học từ mới" chỉ hiện khi phiên trống
        UUID a1 = vocab.deck(base + "lvA1", false);
        UUID b1 = vocab.deck(base + "lvB1", false);
        vocab.fill(a1, 1, 3, base + "la");
        vocab.fill(b1, 1, 3, base + "lb");
        jdbc.update("UPDATE vocab_decks SET cefr_level = 'A1' WHERE id = ?", a1);
        jdbc.update("UPDATE vocab_decks SET cefr_level = 'B1' WHERE id = ?", b1);

        // Chưa luyện bài nào: cấp độ hiện tại là A1.
        as(user, get(PLAN)).andExpect(jsonPath("$.data.suggestions.newWords.deckId").value(a1.toString()))
                .andExpect(jsonPath("$.data.suggestions.newWords.continuing").value(false));

        // Luyện 3 bài B1 và 1 bài A2 trong 30 ngày gần nhất: cấp độ hiện tại là B1.
        UUID topic = lessonTestData.topic("Level " + base);
        practiceLessonAt(user, topic, "B1", "B1 một");
        practiceLessonAt(user, topic, "B1", "B1 hai");
        practiceLessonAt(user, topic, "B1", "B1 ba");
        practiceLessonAt(user, topic, "A2", "A2 một");
        as(user, get(PLAN)).andExpect(jsonPath("$.data.suggestions.newWords.deckId").value(b1.toString()));

        // Bộ đang học luôn đứng trước quy tắc cấp độ: chấm một thẻ của bộ A1 thì gợi ý quay lại bộ đó.
        List<UUID> a1Cards = jdbc.queryForList("SELECT id FROM vocab_cards WHERE deck_id = ? ORDER BY created_at", UUID.class, a1);
        vocab.progress(user, a1Cards.get(0), 1, 1, "now() + interval '3 days'");
        as(user, get(PLAN)).andExpect(jsonPath("$.data.suggestions.newWords.deckId").value(a1.toString()))
                .andExpect(jsonPath("$.data.suggestions.newWords.continuing").value(true));
    }

    @Test
    void plan_chosenLevelWinsOverHistory_forNewWordsAndLessonSuggestions_AC_HT_82() throws Exception {
        UUID user = student(15);
        quotaReached(user);
        UUID a2Deck = vocab.deck(base + "chA2", false);
        UUID c1Deck = vocab.deck(base + "chC1", false);
        vocab.fill(a2Deck, 1, 3, base + "ca");
        vocab.fill(c1Deck, 1, 3, base + "cc");
        jdbc.update("UPDATE vocab_decks SET cefr_level = 'A2' WHERE id = ?", a2Deck);
        jdbc.update("UPDATE vocab_decks SET cefr_level = 'C1' WHERE id = ?", c1Deck);
        UUID topic = lessonTestData.topic("Chosen " + base);
        practiceLessonAt(user, topic, "A2", "Đã luyện");
        UUID c1Lesson = lessonTestData.lesson(topic, "C1 mới " + base, false, "published", "C1", nextViews(), false);
        lessonTestData.sentence(c1Lesson, 0, "Nevertheless, we carried on.");
        jdbc.update("UPDATE users SET cefr_level = 'C1' WHERE id = ?", user);

        as(user, get(PLAN)).andExpect(jsonPath("$.data.suggestions.newWords.deckId").value(c1Deck.toString()))
                .andExpect(jsonPath("$.data.suggestions.dictationLesson.id").value(c1Lesson.toString()));
    }

    @Test
    void plan_nothingToReview_suggestsAnUnpracticedDictationLessonOfTheLowestLevel_AC_HT_84() throws Exception {
        UUID user = student(15);
        quotaReached(user);
        UUID topic = lessonTestData.topic("Suggest " + base);
        UUID easy = lessonTestData.lesson(topic, "Easy " + base, false, "published", "A1", nextViews(), false);
        lessonTestData.sentence(easy, 0, "Hello there.");
        lessonTestData.sentence(easy, 1, "How are you.");

        as(user, get(PLAN)).andExpect(jsonPath("$.data.suggestions.dictationLesson.id").value(easy.toString()))
                .andExpect(jsonPath("$.data.suggestions.dictationLesson.cefrLevel").value("A1"))
                .andExpect(jsonPath("$.data.suggestions.dictationLesson.sentenceCount").value(2));

        // luyện nghe chép bài đó rồi thì không gợi ý lại
        UUID sentence = jdbc.queryForObject("SELECT id FROM sentences WHERE lesson_id = ? ORDER BY start_ms LIMIT 1",
                UUID.class, easy);
        attempts.insertAttempt(user, sentence, "dictation", "normal", false, false, Instant.now());
        as(user, get(PLAN)).andExpect(jsonPath("$.data.suggestions.dictationLesson.id").value(
                org.hamcrest.Matchers.not(easy.toString())));
    }

    @Test
    void plan_nothingToReview_suggestsShadowingOnALessonAlreadyDictated_beforeLowerLevelOnes() throws Exception {
        UUID user = student(15);
        quotaReached(user);
        UUID topic = lessonTestData.topic("Shadow suggest " + base);
        // bài mức thấp, rất nhiều lượt xem nhưng chưa nghe chép
        UUID untouched = lessonTestData.lesson(topic, "Untouched " + base, false, "published", "A1", nextViews(), false);
        lessonTestData.sentence(untouched, 0, "Plain sentence.");
        // bài mức cao hơn nhưng học viên đã nghe chép xong
        UUID dictated = lessonTestData.lesson(topic, "Dictated " + base, false, "published", "B2", 10, false);
        UUID sentence = lessonTestData.sentence(dictated, 0, "Heard before.");
        // điểm cao nên không phải câu luyện thêm (BR-HT-31): phiên vẫn trống và trang gợi ý việc khác
        long heard = attempts.insertAttempt(user, sentence, "dictation", "normal", false, false,
                Instant.now().minusSeconds(86_400));
        attempts.setScore(heard, "90");

        as(user, get(PLAN)).andExpect(jsonPath("$.data.suggestions.shadowingLesson.id").value(dictated.toString()))
                .andExpect(jsonPath("$.data.suggestions.shadowingLesson.sentenceCount").value(1));

        // luyện Shadowing bài đó rồi thì gợi ý chuyển sang bài khác
        attempts.insertAttempt(user, sentence, "shadowing", null, false, false, Instant.now());
        as(user, get(PLAN)).andExpect(jsonPath("$.data.suggestions.shadowingLesson.id").value(
                org.hamcrest.Matchers.not(dictated.toString())));
    }

    @Test
    void plan_nothingToReview_shadowingSuggestionSkipsProLessonsForFreeLearners_AC_HT_26() throws Exception {
        UUID free = student(15);
        UUID pro = users.newProUser();
        quotaReached(free);
        quotaReached(pro);
        UUID topic = lessonTestData.topic("Pro shadow " + base);
        UUID proLesson = lessonTestData.lesson(topic, "ProShadow " + base, true, "published", "A1", nextViews(), false);
        lessonTestData.sentence(proLesson, 0, "Pro shadow sentence.");

        as(free, get(PLAN)).andExpect(jsonPath("$.data.suggestions.shadowingLesson.id").value(
                org.hamcrest.Matchers.not(proLesson.toString())));
        as(pro, get(PLAN)).andExpect(jsonPath("$.data.suggestions.shadowingLesson.id").value(proLesson.toString()));
    }

    @Test
    void plan_nothingToReview_skipsProLessonsForFreeLearners_AC_HT_26() throws Exception {
        UUID free = student(15);
        UUID pro = users.newProUser();
        quotaReached(free);
        quotaReached(pro);
        UUID topic = lessonTestData.topic("Pro suggest " + base);
        UUID proLesson = lessonTestData.lesson(topic, "Pro " + base, true, "published", "A1", nextViews(), false);
        lessonTestData.sentence(proLesson, 0, "Pro sentence one.");

        as(free, get(PLAN)).andExpect(jsonPath("$.data.suggestions.dictationLesson.id").value(
                org.hamcrest.Matchers.not(proLesson.toString())));
        as(pro, get(PLAN)).andExpect(jsonPath("$.data.suggestions.dictationLesson.id").value(proLesson.toString()));
    }

    @Test
    void plan_carriesWhatThePlayerNeeds() throws Exception {
        UUID user = student(15);
        UUID lesson = lesson(false, "published", false);
        UUID sentence = sentenceIn(lesson, 2);
        list(user, sentence, "shadowing", "55", "1 hour");

        as(user, get(PLAN)).andExpect(jsonPath("$.data.sentences[0].lessonId").value(lesson.toString()))
                .andExpect(jsonPath("$.data.sentences[0].youtubeId").isNotEmpty())
                .andExpect(jsonPath("$.data.sentences[0].startMs").isNumber())
                .andExpect(jsonPath("$.data.sentences[0].endMs").isNumber())
                .andExpect(jsonPath("$.data.sentences[0].text").value("sentence 2"))
                .andExpect(jsonPath("$.data.sentences[0].lastScore").value(55.0));
    }

    @Test
    void plan_nothingToReview_returnsEmptyPlanAndNextDueTime_AC_HT_40() throws Exception {
        UUID user = student(15);
        List<UUID> cards = vocab.fill(vocab.deck(base + "later", false), 1, 2, base + "later");
        vocab.progress(user, cards.get(0), 2, 6, "now() + interval '2 days'");
        learnedEverything(user);                       // không còn từ mới hay thẻ củng cố để lấp (BR-HT-29)

        as(user, get(PLAN)).andExpect(jsonPath("$.data.cardsDue").value(0))
                .andExpect(jsonPath("$.data.cardsInPlan").value(0))
                .andExpect(jsonPath("$.data.sentences.length()").value(0))
                .andExpect(jsonPath("$.data.sentencesPending").value(0))
                .andExpect(jsonPath("$.data.nextCardDueAt").isNotEmpty());
    }

    @Test
    void sentencePlan_takesTwoPerModeByDefault_andTheNextGroupAfterMarking_BR_HT_20() throws Exception {
        UUID user = student(10);                          // mục tiêu ngày không ảnh hưởng phiên Ôn câu riêng
        UUID lesson = lesson(false, "published", false);
        List<UUID> dictation = new ArrayList<>();
        for (int i = 0; i < 3; i++) {
            UUID s = sentenceIn(lesson, i);
            dictation.add(s);
            list(user, s, "dictation", String.valueOf(10 + i), "1 hour");
        }
        UUID shadow = sentenceIn(lesson, 9);
        list(user, shadow, "shadowing", "30", "1 hour");

        as(user, get("/api/v1/review/sentence-plan")).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(3))
                .andExpect(jsonPath("$.data[0].sentenceId").value(dictation.get(0).toString()))
                .andExpect(jsonPath("$.data[1].sentenceId").value(dictation.get(1).toString()))
                .andExpect(jsonPath("$.data[2].sentenceId").value(shadow.toString()));

        attempts.insertAttempt(user, dictation.get(0), "dictation", "normal", true, false, Instant.now());
        as(user, post(reviewed(dictation.get(0), "dictation"))).andExpect(status().isOk());

        as(user, get("/api/v1/review/sentence-plan")).andExpect(jsonPath("$.data.length()").value(3))
                .andExpect(jsonPath("$.data[0].sentenceId").value(dictation.get(1).toString()))
                .andExpect(jsonPath("$.data[1].sentenceId").value(dictation.get(2).toString()));
        as(user, get("/api/v1/review/sentence-plan").param("perMode", "1"))
                .andExpect(jsonPath("$.data.length()").value(2));
    }

    @Test
    void sentencePlan_withSentenceAndMode_returnsOnlyThatSentence_UC_HT_05() throws Exception {
        UUID user = student(10);
        UUID lesson = lesson(false, "published", false);
        UUID wanted = sentenceIn(lesson, 0);
        UUID other = sentenceIn(lesson, 1);
        list(user, wanted, "dictation", "40", "1 hour");
        list(user, other, "dictation", "10", "1 hour");

        as(user, get("/api/v1/review/sentence-plan").param("sentenceId", wanted.toString()).param("mode", "dictation"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(1))
                .andExpect(jsonPath("$.data[0].sentenceId").value(wanted.toString()))
                .andExpect(jsonPath("$.data[0].mode").value("dictation"));
    }

    @Test
    void sentencePlan_withSentenceNotInTheList_orOtherMode_returnsEmpty_UC_HT_05() throws Exception {
        UUID user = student(10);
        UUID lesson = lesson(false, "published", false);
        UUID listed = sentenceIn(lesson, 0);
        UUID notListed = sentenceIn(lesson, 1);
        list(user, listed, "dictation", "40", "1 hour");

        as(user, get("/api/v1/review/sentence-plan").param("sentenceId", notListed.toString()).param("mode", "dictation"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(0));
        as(user, get("/api/v1/review/sentence-plan").param("sentenceId", listed.toString()).param("mode", "shadowing"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(0));
    }

    @Test
    void sentencePlan_withSentenceOfProLesson_returnsEmptyForFreeLearner_UC_HT_05() throws Exception {
        UUID user = student(10);
        UUID proLesson = lesson(true, "published", false);
        UUID sentence = sentenceIn(proLesson, 0);
        list(user, sentence, "dictation", "40", "1 hour");

        as(user, get("/api/v1/review/sentence-plan").param("sentenceId", sentence.toString()).param("mode", "dictation"))
                .andExpect(status().isOk()).andExpect(jsonPath("$.data.length()").value(0));
    }

    @Test
    void sentencePlan_withUnknownMode_returns400_UC_HT_05() throws Exception {
        UUID user = student(10);

        as(user, get("/api/v1/review/sentence-plan").param("sentenceId", UUID.randomUUID().toString()).param("mode", "karaoke"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void plan_withoutToken_returns401() throws Exception {
        mockMvc.perform(get(PLAN)).andExpect(status().isUnauthorized());
    }

    // ── Đánh dấu "đã ôn hôm nay" ──

    private String reviewed(UUID sentence, String mode) {
        return "/api/v1/review/" + mode + "/sentences/" + sentence + "/reviewed";
    }

    @Test
    void markReviewed_afterARealAttempt_removesTheSentenceFromTheNextPlan_AC_HT_38() throws Exception {
        UUID user = student(15);
        UUID lesson = lesson(false, "published", false);
        UUID sentence = sentenceIn(lesson, 0);
        UUID other = sentenceIn(lesson, 1);
        list(user, sentence, "dictation", "10", "2 hours");
        list(user, other, "dictation", "30", "2 hours");
        long attempt = attempts.insertAttempt(user, sentence, "dictation", "normal", true, false, Instant.now());
        attempts.setScore(attempt, "85");

        as(user, post(reviewed(sentence, "dictation"))).andExpect(status().isOk());
        as(user, post(reviewed(sentence, "dictation"))).andExpect(status().isOk());   // gọi lại không đổi gì

        as(user, get(PLAN)).andExpect(jsonPath("$.data.sentencesPending").value(1))
                .andExpect(jsonPath("$.data.sentences[0].sentenceId").value(other.toString()));
        Long marked = jdbc.queryForObject("SELECT count(*) FROM user_sentence_review "
                + "WHERE user_id = ? AND last_reviewed_at IS NOT NULL", Long.class, user);
        org.assertj.core.api.Assertions.assertThat(marked).isEqualTo(1);
    }

    @Test
    void markReviewed_withoutARecentAttempt_isRefusedAndNothingIsMarked_BR_HT_21_AC_HT_33() throws Exception {
        UUID user = student(15);
        UUID sentence = sentenceIn(lesson(false, "published", false), 0);
        list(user, sentence, "dictation", "10", "2 hours");     // lượt của list() đã cũ hơn 1 giờ

        as(user, post(reviewed(sentence, "dictation"))).andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("PRACTICE_SENTENCE_NOT_PRACTICED"));
        as(user, get(PLAN)).andExpect(jsonPath("$.data.sentencesPending").value(1));
    }

    @Test
    void markReviewed_aGaveUpAttemptDoesNotCount_BR_HT_21() throws Exception {
        UUID user = student(15);
        UUID sentence = sentenceIn(lesson(false, "published", false), 0);
        list(user, sentence, "dictation", "10", "2 hours");
        attempts.insertAttempt(user, sentence, "dictation", "normal", true, true, Instant.now());

        as(user, post(reviewed(sentence, "dictation"))).andExpect(status().isUnprocessableEntity());
    }

    @Test
    void markReviewed_sentenceNotInTheList_orInTheOtherMode_returns404() throws Exception {
        UUID user = student(15);
        UUID sentence = sentenceIn(lesson(false, "published", false), 0);
        list(user, sentence, "dictation", "10", "2 hours");

        // Chưa từng luyện ở Shadowing và không ở trong danh sách: không phải câu cần ôn cũng không phải câu luyện thêm.
        as(user, post(reviewed(sentence, "shadowing"))).andExpect(status().isNotFound());
        as(users.newUser(), post(reviewed(sentence, "dictation"))).andExpect(status().isNotFound());
    }

    // ── Câu luyện thêm lấp chỗ thiếu của danh sách Câu cần ôn (BR-HT-31) ──

    /** Học viên đã luyện câu ở {@code mode} với điểm {@code score} cách đây {@code daysAgo} ngày, không đưa câu vào danh sách. */
    private void practised(UUID user, UUID sentence, String mode, String score, int daysAgo) {
        long attempt = attempts.insertAttempt(user, sentence, mode, "dictation".equals(mode) ? "normal" : null, false,
                false, Instant.now().minusSeconds(86_400L * daysAgo));
        attempts.setScore(attempt, score);
    }

    @Test
    void plan_aShortListIsFilledWithPractisedSentencesBelowEighty_BR_HT_31_AC_HT_79() throws Exception {
        UUID user = student(15);                                   // 2 câu mỗi chế độ
        UUID lesson = lesson(false, "published", false);
        UUID inList = sentenceIn(lesson, 0);
        UUID x = sentenceIn(lesson, 1);
        UUID y = sentenceIn(lesson, 2);
        UUID z = sentenceIn(lesson, 3);
        list(user, inList, "dictation", "50", "1 hour");
        practised(user, x, "dictation", "45", 3);
        practised(user, y, "dictation", "70", 3);
        practised(user, z, "dictation", "90", 3);                  // từ 80 điểm và mới luyện 3 ngày: chưa là câu luyện thêm
        learnedEverything(user);

        as(user, get(PLAN)).andExpect(jsonPath("$.data.sentences.length()").value(2))
                .andExpect(jsonPath("$.data.sentences[0].sentenceId").value(inList.toString()))
                .andExpect(jsonPath("$.data.sentences[0].extra").value(false))
                .andExpect(jsonPath("$.data.sentences[1].sentenceId").value(x.toString()))
                .andExpect(jsonPath("$.data.sentences[1].extra").value(true))
                .andExpect(jsonPath("$.data.sentencesTarget").value(2))
                .andExpect(jsonPath("$.data.sentencesPending").value(1));        // chỉ tính Câu cần ôn

        // Luyện xong x: tính vào số câu đã ôn của chế độ, không bị chọn lại, không vào danh sách Câu cần ôn.
        attempts.insertAttempt(user, x, "dictation", "normal", true, false, Instant.now());
        as(user, post(reviewed(x, "dictation"))).andExpect(status().isOk());
        as(user, post(reviewed(x, "dictation"))).andExpect(status().isOk());      // gọi lại không đổi gì thêm

        as(user, get(PLAN)).andExpect(jsonPath("$.data.sentencesDoneToday").value(1))
                .andExpect(jsonPath("$.data.sentences.length()").value(1))
                .andExpect(jsonPath("$.data.sentences[0].sentenceId").value(inList.toString()));
        org.assertj.core.api.Assertions.assertThat(jdbc.queryForObject(
                "SELECT count(*) FROM user_sentence_review WHERE user_id = ? AND sentence_id = ?", Long.class, user, x))
                .isZero();
    }

    @Test
    void plan_highScoreSentencesNotPractisedForSevenDays_fillAfterLowScoreOnes_oldestFirst_AC_HT_83() throws Exception {
        UUID user = student(30);                                   // 3 câu mỗi chế độ
        UUID lesson = lesson(false, "published", false);
        UUID low = sentenceIn(lesson, 0);
        UUID oldest = sentenceIn(lesson, 1);
        UUID older = sentenceIn(lesson, 2);
        UUID sixDays = sentenceIn(lesson, 3);
        UUID spare = sentenceIn(lesson, 4);
        practised(user, low, "dictation", "60", 2);                // dưới 80 điểm: đứng trước mọi câu điểm cao
        practised(user, oldest, "dictation", "95", 20);
        practised(user, older, "dictation", "85", 8);
        practised(user, sixDays, "dictation", "99", 6);            // mới 6 ngày: chưa đủ lâu
        practised(user, spare, "dictation", "90", 7);              // 7 ngày nhưng định mức đã đủ 3 câu
        learnedEverything(user);

        as(user, get(PLAN)).andExpect(jsonPath("$.data.sentences.length()").value(3))
                .andExpect(jsonPath("$.data.sentences[0].sentenceId").value(low.toString()))
                .andExpect(jsonPath("$.data.sentences[1].sentenceId").value(oldest.toString()))
                .andExpect(jsonPath("$.data.sentences[1].extra").value(true))
                .andExpect(jsonPath("$.data.sentences[2].sentenceId").value(older.toString()))
                .andExpect(jsonPath("$.data.sentencesPending").value(0))
                .andExpect(jsonPath("$.data.sentenceGuide").doesNotExist());
        // Câu từ 80 điểm không tự vào danh sách Câu cần ôn
        org.assertj.core.api.Assertions.assertThat(jdbc.queryForObject(
                "SELECT count(*) FROM user_sentence_review WHERE user_id = ?", Long.class, user)).isZero();

        // Vừa luyện lại câu oldest hôm nay thì nó không được chọn lại, câu sixDays vẫn chưa đủ 7 ngày
        attempts.insertAttempt(user, oldest, "dictation", "normal", true, false, Instant.now());
        as(user, get(PLAN)).andExpect(jsonPath("$.data.sentences[?(@.sentenceId=='" + oldest + "')]").isEmpty())
                .andExpect(jsonPath("$.data.sentences[?(@.sentenceId=='" + sixDays + "')]").isEmpty())
                .andExpect(jsonPath("$.data.sentences[2].sentenceId").value(spare.toString()));
    }

    @Test
    void plan_highScoreSentences_skipProLessonsForFreeLearners_AC_HT_83() throws Exception {
        UUID free = student(15);
        UUID lesson = lesson(true, "published", false);
        UUID sentence = sentenceIn(lesson, 0);
        practised(free, sentence, "shadowing", "90", 30);
        learnedEverything(free);

        as(free, get(PLAN)).andExpect(jsonPath("$.data.sentences.length()").value(0));
    }

    @Test
    void plan_learnerWhoNeverPractisedASentence_isInvitedToStartWithSpecificLessons_AC_HT_84() throws Exception {
        UUID user = student(15);
        UUID topic = lessonTestData.topic("Start " + base);
        UUID dictation = lessonTestData.lesson(topic, "Mời đầu tiên " + base, false, "published", "A1", nextViews(), false);
        lessonTestData.sentence(dictation, 0, "Good morning, everyone.");

        // Còn thẻ để ôn nên phiên vẫn có việc, nhưng phần câu trống và được giải thích
        as(user, get(PLAN)).andExpect(jsonPath("$.data.sentences.length()").value(0))
                .andExpect(jsonPath("$.data.sentenceGuide.kind").value("START"))
                .andExpect(jsonPath("$.data.sentenceGuide.dictationLesson.id").value(dictation.toString()))
                .andExpect(jsonPath("$.data.sentenceGuide.shadowingLesson.id").value(dictation.toString()));
    }

    @Test
    void plan_firstPracticeToday_isToldTheSentenceWillBeReviewedLater_AC_HT_85() throws Exception {
        UUID user = student(15);
        UUID sentence = sentenceIn(lesson(false, "published", false), 0);
        long attempt = attempts.insertAttempt(user, sentence, "dictation", "normal", false, false, Instant.now());
        attempts.setScore(attempt, "50");
        learnedEverything(user);

        as(user, get(PLAN)).andExpect(jsonPath("$.data.sentenceGuide.kind").value("FIRST_DAY"))
                .andExpect(jsonPath("$.data.sentenceGuide.dictationLesson").doesNotExist());
    }

    @Test
    void plan_learnerWhoPractisedBefore_hasNoGuideEvenWhenNothingIsDue_AC_HT_85() throws Exception {
        UUID user = student(15);
        UUID sentence = sentenceIn(lesson(false, "published", false), 0);
        practised(user, sentence, "dictation", "90", 3);
        learnedEverything(user);

        as(user, get(PLAN)).andExpect(jsonPath("$.data.sentences.length()").value(0))
                .andExpect(jsonPath("$.data.sentenceGuide").doesNotExist());
    }

    @Test
    void plan_extraSentences_neverTopUpTheOtherMode_andOnlyFillWhatTheListLacks_BR_HT_31_AC_HT_79() throws Exception {
        UUID user = student(20);                                   // 2 câu mỗi chế độ
        UUID lesson = lesson(false, "published", false);
        for (int i = 0; i < 2; i++) {
            list(user, sentenceIn(lesson, i), "dictation", "30", "1 hour");   // danh sách Nghe chép đã đủ định mức
        }
        UUID spare = sentenceIn(lesson, 5);
        practised(user, spare, "dictation", "10", 2);                         // điểm rất thấp nhưng danh sách đã đủ
        UUID shadow = sentenceIn(lesson, 6);
        practised(user, shadow, "shadowing", "20", 2);
        learnedEverything(user);

        as(user, get(PLAN)).andExpect(jsonPath("$.data.sentences.length()").value(3))
                .andExpect(jsonPath("$.data.sentences[?(@.sentenceId=='" + spare + "')]").isEmpty())
                .andExpect(jsonPath("$.data.sentences[2].sentenceId").value(shadow.toString()))
                .andExpect(jsonPath("$.data.sentences[2].mode").value("shadowing"))
                .andExpect(jsonPath("$.data.sentences[2].extra").value(true));
    }

    @Test
    void plan_extraSentence_isSkippedForTheDay_andNotCountedAsReviewed_BR_HT_31_BR_HT_21_AC_HT_79() throws Exception {
        UUID user = student(15);
        UUID lesson = lesson(false, "published", false);
        UUID first = sentenceIn(lesson, 0);
        UUID second = sentenceIn(lesson, 1);
        practised(user, first, "dictation", "30", 2);
        practised(user, second, "dictation", "50", 2);
        learnedEverything(user);

        as(user, post(skipped(first, "dictation"))).andExpect(status().isOk());

        as(user, get(PLAN)).andExpect(jsonPath("$.data.sentences[0].sentenceId").value(second.toString()))
                .andExpect(jsonPath("$.data.sentences.length()").value(1))
                .andExpect(jsonPath("$.data.sentencesDoneToday").value(0));
        // Câu chưa từng luyện ở chế độ đó thì vẫn là 404
        as(user, post(skipped(first, "shadowing"))).andExpect(status().isNotFound());
    }

    @Test
    void markReviewed_extraSentenceWithoutARecentAttempt_isRefused_BR_HT_31_AC_HT_79() throws Exception {
        UUID user = student(15);
        UUID sentence = sentenceIn(lesson(false, "published", false), 0);
        practised(user, sentence, "dictation", "30", 2);           // lượt đã cũ hơn 1 giờ

        as(user, post(reviewed(sentence, "dictation"))).andExpect(status().isUnprocessableEntity())
                .andExpect(jsonPath("$.code").value("PRACTICE_SENTENCE_NOT_PRACTICED"));
    }

    @Test
    void plan_extraSentences_skipProLessonsForFreeLearners_AC_HT_80() throws Exception {
        UUID free = student(15);
        UUID pro = users.newProUser();
        UUID proLesson = lesson(true, "published", false);
        UUID sentence = sentenceIn(proLesson, 0);
        for (UUID user : List.of(free, pro)) {
            practised(user, sentence, "dictation", "30", 2);
            learnedEverything(user);
        }

        as(free, get(PLAN)).andExpect(jsonPath("$.data.sentences.length()").value(0));
        as(pro, get(PLAN)).andExpect(jsonPath("$.data.sentences[0].sentenceId").value(sentence.toString()))
                .andExpect(jsonPath("$.data.sentences[0].extra").value(true));
    }

    @Test
    void sentencePlan_separateReviewSession_neverUsesExtraSentences_BR_HT_31_AC_HT_79() throws Exception {
        UUID user = student(15);
        UUID sentence = sentenceIn(lesson(false, "published", false), 0);
        practised(user, sentence, "dictation", "30", 2);

        as(user, get("/api/v1/review/sentence-plan")).andExpect(status().isOk())
                .andExpect(jsonPath("$.data.length()").value(0));
    }

    @Test
    void markReviewed_withoutToken_returns401() throws Exception {
        mockMvc.perform(post(reviewed(UUID.randomUUID(), "dictation"))).andExpect(status().isUnauthorized());
    }

    // ── Bỏ qua câu: hoãn sang ngày mai (BR-HT-21) ──

    private String skipped(UUID sentence, String mode) {
        return "/api/v1/review/" + mode + "/sentences/" + sentence + "/skipped";
    }

    @Test
    void skip_postponesTheSentenceToTomorrow_withoutCountingItAsReviewed_AC_HT_32_AC_HT_61() throws Exception {
        UUID user = student(15);
        UUID lesson = lesson(false, "published", false);
        UUID lowest = sentenceIn(lesson, 0);
        UUID other = sentenceIn(lesson, 1);
        list(user, lowest, "dictation", "10", "2 hours");
        list(user, other, "dictation", "30", "2 hours");

        as(user, get(PLAN)).andExpect(jsonPath("$.data.sentences[0].sentenceId").value(lowest.toString()));
        as(user, post(skipped(lowest, "dictation"))).andExpect(status().isOk());
        as(user, post(skipped(lowest, "dictation"))).andExpect(status().isOk());   // gọi lại không đổi gì

        // câu bỏ qua không quay lại đầu danh sách; không tính là đã ôn nên tiến độ vẫn 0 và mục tiêu thu lại còn 1
        as(user, get(PLAN)).andExpect(jsonPath("$.data.sentences.length()").value(1))
                .andExpect(jsonPath("$.data.sentences[0].sentenceId").value(other.toString()))
                .andExpect(jsonPath("$.data.sentencesPending").value(1))
                .andExpect(jsonPath("$.data.sentencesDoneToday").value(0))
                .andExpect(jsonPath("$.data.sentencesTarget").value(1));
        as(user, get("/api/v1/review/sentence-plan")).andExpect(jsonPath("$.data.length()").value(1));
        // câu vẫn nằm trong danh sách Câu cần ôn
        Long inList = jdbc.queryForObject("SELECT count(*) FROM user_sentence_review "
                + "WHERE user_id = ? AND sentence_id = ? AND last_reviewed_at IS NULL", Long.class, user, lowest);
        org.assertj.core.api.Assertions.assertThat(inList).isEqualTo(1);
    }

    @Test
    void skip_cameBackTheNextDay_AC_HT_61() throws Exception {
        UUID user = student(15);
        UUID sentence = sentenceIn(lesson(false, "published", false), 0);
        list(user, sentence, "dictation", "10", "2 hours");
        as(user, post(skipped(sentence, "dictation"))).andExpect(status().isOk());
        as(user, get(PLAN)).andExpect(jsonPath("$.data.sentencesPending").value(0));

        // sang ngày hôm sau: lần bỏ qua đã cũ hơn đầu ngày nên câu được chọn lại
        jdbc.update("UPDATE user_sentence_review SET last_skipped_at = now() - interval '2 days' "
                + "WHERE user_id = ? AND sentence_id = ?", user, sentence);
        as(user, get(PLAN)).andExpect(jsonPath("$.data.sentencesPending").value(1))
                .andExpect(jsonPath("$.data.sentences[0].sentenceId").value(sentence.toString()));
    }

    @Test
    void skip_theOnlyRemainingSentence_letsTheDayFinish_AC_HT_61() throws Exception {
        UUID user = student(10);
        UUID sentence = sentenceIn(lesson(false, "published", false), 0);
        list(user, sentence, "shadowing", "10", "2 hours");

        as(user, post(skipped(sentence, "shadowing"))).andExpect(status().isOk());
        learnedEverything(user);                       // không còn từ mới hay thẻ củng cố để lấp (BR-HT-29)

        // không còn việc nào trong định mức: phiên trống thay vì đưa lại đúng câu vừa bỏ qua
        as(user, get(PLAN)).andExpect(jsonPath("$.data.cardsInPlan").value(0))
                .andExpect(jsonPath("$.data.sentences.length()").value(0))
                .andExpect(jsonPath("$.data.sentencesTarget").value(0))
                .andExpect(jsonPath("$.data.suggestions").exists());
    }

    @Test
    void skip_sentenceNotInTheList_orOfAnotherUser_returns404() throws Exception {
        UUID user = student(15);
        UUID sentence = sentenceIn(lesson(false, "published", false), 0);
        list(user, sentence, "dictation", "10", "2 hours");

        as(user, post(skipped(sentence, "shadowing"))).andExpect(status().isNotFound());
        as(users.newUser(), post(skipped(sentence, "dictation"))).andExpect(status().isNotFound());
    }

    @Test
    void skip_withoutToken_returns401() throws Exception {
        mockMvc.perform(post(skipped(UUID.randomUUID(), "dictation"))).andExpect(status().isUnauthorized());
    }
}
