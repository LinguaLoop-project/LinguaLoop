package com.lingualoop.backend.review.service;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.function.ToIntFunction;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.lingualoop.backend.common.exception.BusinessException;
import com.lingualoop.backend.common.exception.ErrorCode;
import com.lingualoop.backend.lesson.enums.PracticeMode;
import com.lingualoop.backend.lesson.service.LessonQueryService;
import com.lingualoop.backend.level.service.LearnerLevelService;
import com.lingualoop.backend.practice.dto.ReviewPlanSentence;
import com.lingualoop.backend.practice.service.SentenceReviewService;
import com.lingualoop.backend.review.dto.DailyCardsView;
import com.lingualoop.backend.review.dto.DailyPlanView;
import com.lingualoop.backend.review.dto.TodaySuggestions;
import com.lingualoop.backend.subscription.service.SubscriptionQueryService;
import com.lingualoop.backend.user.dto.UserAccountView;
import com.lingualoop.backend.user.service.UserAccountService;
import com.lingualoop.backend.vocab.dto.LearnView;
import com.lingualoop.backend.vocab.dto.NewWordsSuggestion;
import com.lingualoop.backend.vocab.dto.ReviewView;
import com.lingualoop.backend.vocab.service.VocabReviewService;
import com.lingualoop.backend.vocab.service.VocabSuggestionService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
class DailyReviewServiceImpl implements DailyReviewService {

    /** Số câu tối đa mỗi chế độ cho phiên Ôn câu riêng. */
    private static final int MAX_PER_MODE = 10;

    /** Câu từ 80 điểm chỉ được lấp lại khi đã ít nhất ngần này ngày không luyện (BR-HT-31). */
    private static final int IDLE_DAYS = 7;

    private static final List<PracticeMode> SENTENCE_MODES = List.of(PracticeMode.dictation, PracticeMode.shadowing);

    private final UserAccountService users;
    private final SubscriptionQueryService subscriptions;
    private final VocabReviewService vocabReview;
    private final SentenceReviewService sentenceReview;
    private final VocabSuggestionService vocabSuggestions;
    private final LessonQueryService lessons;
    private final LearnerLevelService levels;
    private final Clock clock;

    @Override
    public DailyPlanView plan(UUID userId) {
        UserAccountView user = users.findById(userId).orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHORIZED));
        DailyQuota quota = DailyQuota.of(user.dailyMinutes());
        Instant dayStart = dayStart(user);
        boolean userPro = subscriptions.isPro(userId);

        ReviewView.DueSummary due = vocabReview.dueSummary(userId);
        List<ReviewPlanSentence> reviewable = sentenceReview.findReviewableToday(userId, userPro, dayStart);
        int cardsDone = vocabReview.countReviewedSince(userId, dayStart);
        Map<PracticeMode, Integer> sentencesDone = sentenceReview.countReviewedSince(userId, dayStart);

        // Giữ lại kết quả level và gợi ý từ mới trong phạm vi 1 request để không truy vấn lặp khi lập suggestions/guide.
        PlanCache cache = new PlanCache(userId, userPro);

        // Định mức tính cho cả ngày (BR-HT-34): phiên chỉ lấy phần còn lại sau những gì đã ôn hôm nay, lấp theo khung bài
        // ngày: thẻ đến hạn, rồi từ mới, rồi thẻ củng cố (BR-HT-29).
        DailyFrame frame = cardFrame(user, quota, dayStart, cardsDone, due.dueTotal(), cache);
        int cardsInPlan = frame.total();
        // Câu: Câu cần ôn trước, chế độ nào thiếu thì lấp bằng câu luyện thêm của chính chế độ đó (BR-HT-31).
        List<ReviewPlanSentence> extras = sentenceReview.findExtraToday(userId, userPro, dayStart,
                idleBefore(user), quota.sentencesPerMode());
        List<ReviewPlanSentence> chosen = choose(reviewable, extras, mode ->
                Math.max(0, quota.sentencesPerMode() - sentencesDone.getOrDefault(mode, 0)));

        // Mục tiêu của ngày: định mức, hoặc ít hơn nếu cả ba nguồn cộng lại không đủ; tiến độ không vượt mục tiêu.
        int cardsTarget = Math.min(quota.cards(), cardsDone + cardsInPlan);
        int sentencesTarget = 0;
        int sentencesDoneCapped = 0;
        for (PracticeMode mode : SENTENCE_MODES) {
            int done = sentencesDone.getOrDefault(mode, 0);
            long pending = reviewable.stream().filter(s -> s.mode() == mode).count()
                    + extras.stream().filter(s -> s.mode() == mode).count();
            int target = (int) Math.min(quota.sentencesPerMode(), done + pending);
            sentencesTarget += target;
            sentencesDoneCapped += Math.min(done, target);
        }

        // Đã đủ định mức hoặc hết việc thì đề xuất việc khác thay vì để học viên đứng trước một màn trống.
        TodaySuggestions suggestions = cardsInPlan == 0 && chosen.isEmpty() ? suggestionsFor(cache) : null;
        DailyPlanView.SentenceGuide guide = chosen.isEmpty() ? sentenceGuide(userId, dayStart, suggestions, cache) : null;

        return new DailyPlanView(user.dailyMinutes(), quota.cards(), due.dueTotal(), cardsInPlan,
                new DailyPlanView.CardSources(frame.due(), frame.newWords(), frame.reinforce()),
                Math.min(cardsDone, cardsTarget), cardsTarget, Math.min(quota.cards(), due.dueTotal()), due.nextDueAt(),
                quota.sentencesPerMode(), reviewable.size(), sentencesDoneCapped, sentencesTarget, chosen, suggestions,
                guide);
    }

    /**
     * Hướng dẫn ở phần câu cho học viên mới (BR-HT-37): chưa luyện câu nào thì mời luyện một bài kèm bài cụ thể; lượt luyện
     * câu đầu tiên là hôm nay thì báo câu vừa luyện sẽ được ôn lại sau. Bài gợi ý dùng lại của {@code suggestions} khi đã tính.
     */
    private DailyPlanView.SentenceGuide sentenceGuide(UUID userId, Instant dayStart, TodaySuggestions suggestions,
            PlanCache cache) {
        Instant first = sentenceReview.firstAttemptAt(userId).orElse(null);
        if (first != null) {
            return first.isBefore(dayStart) ? null : new DailyPlanView.SentenceGuide(DailyPlanView.SentenceGuide.Kind.FIRST_DAY,
                    null, null);
        }
        if (suggestions != null) {
            return new DailyPlanView.SentenceGuide(DailyPlanView.SentenceGuide.Kind.START,
                    suggestions.dictationLesson(), suggestions.shadowingLesson());
        }
        String level = cache.level();
        return new DailyPlanView.SentenceGuide(DailyPlanView.SentenceGuide.Kind.START,
                lessons.suggestDictationLesson(userId, cache.userPro, level).orElse(null),
                lessons.suggestShadowingLesson(userId, cache.userPro, level).orElse(null));
    }

    @Override
    public DailyCardsView dailyCards(UUID userId, boolean extra) {
        UserAccountView user = users.findById(userId).orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHORIZED));
        DailyQuota quota = DailyQuota.of(user.dailyMinutes());
        List<DailyCardsView.Item> items = new ArrayList<>();
        if (extra) {
            // "Ôn thêm" chỉ gồm thẻ đến hạn, không tính định mức (BR-HT-36).
            addAll(items, vocabReview.queue(userId, null, quota.cards()).cards(), DailyCardsView.Source.DUE);
            return new DailyCardsView(items);
        }
        Instant dayStart = dayStart(user);
        PlanCache cache = new PlanCache(userId, subscriptions.isPro(userId));
        DailyFrame frame = cardFrame(user, quota, dayStart, vocabReview.countReviewedSince(userId, dayStart),
                vocabReview.dueSummary(userId).dueTotal(), cache);
        if (frame.due() > 0) {
            addAll(items, vocabReview.queue(userId, null, frame.due()).cards(), DailyCardsView.Source.DUE);
        }
        if (frame.newWords() > 0) {
            addAll(items, vocabReview.newWordCards(userId, frame.newWordsDeck(), frame.newWords()),
                    DailyCardsView.Source.NEW_WORD);
        }
        if (frame.reinforce() > 0) {
            addAll(items, vocabReview.reinforceCards(userId, dayStart, frame.reinforce()),
                    DailyCardsView.Source.REINFORCE);
        }
        return new DailyCardsView(items);
    }

    private static void addAll(List<DailyCardsView.Item> items, List<LearnView.Card> cards,
            DailyCardsView.Source source) {
        cards.forEach(card -> items.add(new DailyCardsView.Item(card, source)));
    }

    /**
     * Lấp phần thẻ còn lại của định mức (BR-HT-29). Chỉ truy vấn nguồn dưới khi nguồn trên chưa lấp đủ: ngày nhiều thẻ đến
     * hạn thì không phải tìm từ mới hay thẻ củng cố.
     */
    private DailyFrame cardFrame(UserAccountView user, DailyQuota quota, Instant dayStart, int cardsDone, int dueTotal,
            PlanCache cache) {
        UUID userId = user.id();
        int remaining = Math.max(0, quota.cards() - cardsDone);
        if (remaining <= dueTotal) {
            return DailyFrame.fill(remaining, dueTotal, 0, 0, 0, null);
        }
        int left = remaining - dueTotal;

        int newWordsAllowed = 0;
        int newWordsAvailable = 0;
        UUID newWordsDeck = null;
        int cap = DailyFrame.newWordCap(quota.cards(), scheduledTomorrow(user));
        newWordsAllowed = Math.max(0, cap - vocabReview.countNewWordsStartedSince(userId, dayStart));
        if (newWordsAllowed > 0) {
            newWordsDeck = cache.nextNewWords().map(NewWordsSuggestion::deckId).orElse(null);
            if (newWordsDeck != null) {
                newWordsAvailable = vocabReview.countNewWords(userId, newWordsDeck, Math.min(left, newWordsAllowed));
            }
        }
        int reinforceAvailable = vocabReview.countReinforce(userId, dayStart, left);
        return DailyFrame.fill(remaining, dueTotal, newWordsAllowed, newWordsAvailable, reinforceAvailable, newWordsDeck);
    }

    /** Số thẻ hẹn ôn vào ngày mai theo múi giờ của học viên, để giới hạn từ mới của hôm nay (BR-HT-29). */
    private int scheduledTomorrow(UserAccountView user) {
        ZoneId zone = ZoneId.of(user.timezone());
        LocalDate today = clock.instant().atZone(zone).toLocalDate();
        return vocabReview.countScheduledBetween(user.id(), today.plusDays(1).atStartOfDay(zone).toInstant(),
                today.plusDays(2).atStartOfDay(zone).toInstant());
    }

    private TodaySuggestions suggestionsFor(PlanCache cache) {
        String level = cache.level();
        return new TodaySuggestions(
                cache.nextNewWords().orElse(null),
                lessons.suggestDictationLesson(cache.userId, cache.userPro, level).orElse(null),
                lessons.suggestShadowingLesson(cache.userId, cache.userPro, level).orElse(null));
    }

    /** Cấp độ hiện tại của học viên (BR-HT-32). */
    private String currentLevel(UUID userId) {
        return levels.currentLevel(userId).level();
    }

    /** Bộ đệm cục bộ cho một lần gọi {@link #plan} / {@link #dailyCards}, tránh truy vấn lặp cùng thông tin. */
    private final class PlanCache {
        final UUID userId;
        final boolean userPro;
        private String level;
        private boolean newWordsLoaded;
        private NewWordsSuggestion nextNewWords;

        PlanCache(UUID userId, boolean userPro) {
            this.userId = userId;
            this.userPro = userPro;
        }

        String level() {
            if (level == null) {
                level = currentLevel(userId);
            }
            return level;
        }

        Optional<NewWordsSuggestion> nextNewWords() {
            if (!newWordsLoaded) {
                nextNewWords = vocabSuggestions.nextNewWords(userId, level()).orElse(null);
                newWordsLoaded = true;
            }
            return Optional.ofNullable(nextNewWords);
        }
    }

    @Override
    public List<ReviewPlanSentence> sentencePlan(UUID userId, int perMode) {
        UserAccountView user = users.findById(userId).orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHORIZED));
        int limit = Math.max(1, Math.min(perMode, MAX_PER_MODE));
        // Phiên Ôn câu riêng chỉ có Câu cần ôn, không lấp bằng câu luyện thêm (BR-HT-31).
        return choose(reviewableToday(userId, dayStart(user)), List.of(), mode -> limit);
    }

    @Override
    public List<ReviewPlanSentence> sentencePlan(UUID userId, int perMode, UUID sentenceId, PracticeMode mode) {
        if (sentenceId != null && mode != null) {
            return sentenceReview.findSingleReviewSentence(userId, sentenceId, mode, subscriptions.isPro(userId));
        }
        return sentencePlan(userId, perMode);
    }

    /**
     * Mốc để một câu điểm cao được coi là đã lâu chưa luyện (BR-HT-31): đầu ngày cách hôm nay 6 ngày, tức câu có lượt luyện
     * cuối từ 7 ngày lịch trước trở về trước.
     */
    private Instant idleBefore(UserAccountView user) {
        ZoneId zone = ZoneId.of(user.timezone());
        return clock.instant().atZone(zone).toLocalDate().minusDays(IDLE_DAYS - 1L).atStartOfDay(zone).toInstant();
    }

    /** "Hôm nay" tính theo múi giờ của học viên (BR-HT-21). */
    private Instant dayStart(UserAccountView user) {
        ZoneId zone = ZoneId.of(user.timezone());
        return clock.instant().atZone(zone).toLocalDate().atStartOfDay(zone).toInstant();
    }

    private List<ReviewPlanSentence> reviewableToday(UUID userId, Instant dayStart) {
        return sentenceReview.findReviewableToday(userId, subscriptions.isPro(userId), dayStart);
    }

    /**
     * Mỗi chế độ lấy tối đa {@code limitOf(mode)} câu, Nghe chép trước rồi tới Shadowing; chế độ thiếu câu thì không lấy bù
     * từ chế độ kia (BR-HT-20). Trong một chế độ, Câu cần ôn đứng trước rồi mới tới câu luyện thêm lấp chỗ còn thiếu
     * (BR-HT-31).
     */
    private static List<ReviewPlanSentence> choose(List<ReviewPlanSentence> reviewable, List<ReviewPlanSentence> extras,
            ToIntFunction<PracticeMode> limitOf) {
        List<ReviewPlanSentence> chosen = new ArrayList<>();
        for (PracticeMode mode : SENTENCE_MODES) {
            int limit = limitOf.applyAsInt(mode);
            List<ReviewPlanSentence> fromList = reviewable.stream().filter(s -> s.mode() == mode).limit(limit).toList();
            chosen.addAll(fromList);
            extras.stream().filter(s -> s.mode() == mode).limit(Math.max(0, limit - fromList.size())).forEach(chosen::add);
        }
        return chosen;
    }
}
