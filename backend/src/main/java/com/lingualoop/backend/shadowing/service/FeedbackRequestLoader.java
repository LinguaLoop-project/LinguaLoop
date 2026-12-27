package com.lingualoop.backend.shadowing.service;

import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.lingualoop.backend.ai.feedback.FeedbackRequest;
import com.lingualoop.backend.common.exception.NotFoundException;
import com.lingualoop.backend.lesson.dto.SentenceView;
import com.lingualoop.backend.level.service.LearnerLevelService;
import com.lingualoop.backend.lesson.enums.PracticeMode;
import com.lingualoop.backend.lesson.service.SentenceQueryService;
import com.lingualoop.backend.shadowing.azure.ExpectedPhonemes;
import com.lingualoop.backend.practice.entity.AttemptPhoneme;
import com.lingualoop.backend.practice.entity.SentenceAttemptWord;
import com.lingualoop.backend.practice.entity.SentenceAttempt;
import com.lingualoop.backend.shadowing.repository.AttemptWordRepository;
import com.lingualoop.backend.shadowing.repository.PhonemeRepository;
import com.lingualoop.backend.shadowing.repository.ShadowingAttemptRepository;

import lombok.RequiredArgsConstructor;

/** Dựng dữ liệu đưa cho AI từ một Lượt shadowing đã lưu, kiểm tra lượt đó là của chính người gọi. */
@Service
@RequiredArgsConstructor
class FeedbackRequestLoader {

    /** Số lượt gần nhất trong bài được xem để tìm lượt trước của cùng câu. */
    private static final int PREVIOUS_LOOKBACK = 30;

    private final ShadowingAttemptRepository attempts;
    private final AttemptWordRepository wordRepository;
    private final PhonemeRepository phonemes;
    private final SentenceQueryService sentenceQueryService;
    private final AttemptSnapshots snapshots;
    private final PhonemeTips phonemeTips;
    private final LearnerLevelService levels;

    /** @throws NotFoundException lượt không tồn tại, không phải của người gọi, hoặc không phải lượt shadowing */
    @Transactional(readOnly = true)
    public FeedbackRequest load(UUID userId, long attemptId) {
        SentenceAttempt attempt = attempts.findById(attemptId)
                .filter(a -> a.getUserId().equals(userId) && a.getMode() == PracticeMode.shadowing)
                .orElseThrow(() -> new NotFoundException("Attempt not found"));
        SentenceView sentence = sentenceQueryService.findSentence(attempt.getSentenceId())
                .orElseThrow(() -> new NotFoundException("Sentence not found"));

        Map<Short, String> symbols = new HashMap<>();
        phonemes.findAll().forEach(p -> symbols.put(p.getId(), p.getSymbol()));

        List<SentenceAttemptWord> attemptWords = wordRepository.findByAttemptIds(List.of(attemptId));
        Map<Long, List<String>> expectedByWord = PhonemeTargets.expectedByWordId(sentence, attemptWords);
        List<FeedbackRequest.Word> words = attemptWords.stream()
                .map(w -> toWord(w, symbols, expectedByWord.get(w.getId())))
                .toList();
        return new FeedbackRequest(sentence.text(), value(attempt.getTotalScore()), nullable(attempt.getAccuracyScore()),
                nullable(attempt.getFluencyScore()), nullable(attempt.getCompletenessScore()),
                nullable(attempt.getProsodyScore()), words, previousOf(userId, attempt), tipsFor(words),
                levels.currentLevel(userId).level());
    }

    /** Lượt gần nhất trước đó của CÙNG câu (không phải cùng bài), để nhận xét nói rõ tiến bộ hay tụt lùi. */
    private FeedbackRequest.Previous previousOf(UUID userId, SentenceAttempt current) {
        return snapshots.previous(userId, current.getId(), PREVIOUS_LOOKBACK).stream()
                .filter(s -> s.sentenceId().equals(current.getSentenceId()))
                .findFirst()
                .flatMap(s -> attempts.findById(s.attemptId()).map(a -> {
                    Map<String, Double> byWord = new HashMap<>();
                    s.words().forEach(w -> byWord.putIfAbsent(w.text().toLowerCase(Locale.ROOT), w.accuracy()));
                    return new FeedbackRequest.Previous(value(a.getTotalScore()), byWord);
                }))
                .orElse(null);
    }

    /**
     * Mẹo khẩu hình cho các âm yếu của lượt, theo âm ĐÍCH (âm người học cần đọc) và cả âm Azure báo, để dù AI nêu âm nào thì
     * mẹo gắn vào vẫn nói về âm cần luyện. Âm đích được ưu tiên khi hai khóa trùng nhau.
     */
    private Map<String, String> tipsFor(List<FeedbackRequest.Word> words) {
        Map<String, String> tips = new HashMap<>();
        for (FeedbackRequest.Word w : words) {
            for (FeedbackRequest.Phoneme p : w.weakPhonemes()) {
                String target = p.expected() != null ? p.expected() : p.symbol();
                phonemeTips.tipFor(target).ifPresent(tip -> tips.put(target, tip));
            }
        }
        for (FeedbackRequest.Word w : words) {
            for (FeedbackRequest.Phoneme p : w.weakPhonemes()) {
                String target = p.expected() != null ? p.expected() : p.symbol();
                if (tips.containsKey(target)) {
                    tips.putIfAbsent(p.symbol(), tips.get(target));
                }
            }
        }
        return tips;
    }

    private static FeedbackRequest.Word toWord(SentenceAttemptWord w, Map<Short, String> symbols, List<String> expectedWord) {
        List<AttemptPhoneme> stored = w.getPhonemes();
        List<String> recomputed = ExpectedPhonemes.align(expectedWord, PhonemeTargets.heardCount(stored));
        List<FeedbackRequest.Phoneme> weak = stored.stream()
                .map(p -> toPhoneme(p, symbols, PhonemeTargets.targetSymbol(p, symbols, recomputed)))
                .filter(p -> PhonemeRules.needsFix(p.accuracy(), p.symbol(), p.expected() == null ? p.symbol() : p.expected()))
                .toList();
        return new FeedbackRequest.Word(w.getExpectedWord() != null ? w.getExpectedWord() : w.getActualWord(),
                value(w.getAccuracyScore()), w.getOutcome().name(), weak);
    }

    /** {@code expected} chỉ được giữ khi khác âm Azure báo, để lời nhắc ngắn gọn. */
    private static FeedbackRequest.Phoneme toPhoneme(AttemptPhoneme p, Map<Short, String> symbols, String expected) {
        String symbol = PhonemeTargets.reportedSymbol(p, symbols);
        return new FeedbackRequest.Phoneme(symbol, expected != null && !expected.equals(symbol) ? expected : null,
                p.getAccuracyScore().doubleValue());
    }

    private static double value(java.math.BigDecimal score) {
        return score == null ? 0 : score.doubleValue();
    }

    private static Double nullable(java.math.BigDecimal score) {
        return score == null ? null : score.doubleValue();
    }
}
