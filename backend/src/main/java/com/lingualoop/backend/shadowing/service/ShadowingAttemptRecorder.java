package com.lingualoop.backend.shadowing.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.lingualoop.backend.shadowing.azure.AzurePhonemeMapper;
import com.lingualoop.backend.shadowing.azure.PronunciationAssessment;
import com.lingualoop.backend.shadowing.repository.ShadowingAttemptWriteRepository;
import com.lingualoop.backend.shadowing.repository.ShadowingAttemptWriteRepository.AttemptRow;
import com.lingualoop.backend.shadowing.repository.ShadowingAttemptWriteRepository.PhonemeRow;
import com.lingualoop.backend.shadowing.repository.ShadowingAttemptWriteRepository.WordRow;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Lưu một Lượt shadowing trong một giao dịch. Tách khỏi {@link ShadowingAttemptService} để lời gọi Azure
 * không giữ giao dịch hay kết nối DB, đồng thời ghi hàng loạt từ và âm vị trong 3 lệnh SQL tĩnh.
 */
@Slf4j
@Service
@RequiredArgsConstructor
class ShadowingAttemptRecorder {

    private final ShadowingAttemptWriteRepository writer;
    private final PhonemeCatalog phonemeCatalog;

    @Transactional
    public long save(UUID userId, UUID lessonId, UUID sentenceId, PronunciationAssessment assessment,
            List<List<String>> targets, int durationMs) {
        AttemptRow attempt = new AttemptRow(
                userId,
                sentenceId,
                scale(assessment.overallScore()),
                scale(assessment.pronunciationScore()),
                scale(assessment.accuracyScore()),
                scale(assessment.fluencyScore()),
                scale(assessment.completenessScore()),
                assessment.prosodyScore() == null ? null : scale(assessment.prosodyScore()),
                durationMs);

        Map<String, Short> phonemeIds = phonemeCatalog.idsBySymbol();
        List<WordRow> words = new ArrayList<>(assessment.words().size());
        int position = 0;
        for (PronunciationAssessment.WordResult word : assessment.words()) {
            words.add(toWordRow(position, word, targets.get(position), phonemeIds));
            position++;
        }
        return writer.insertAttempt(attempt, words);
    }

    /** Loại lỗi của Azure đổi sang {@code outcome} của DB; ràng buộc: từ thừa không có từ mong đợi, từ bỏ sót không có từ thực tế. */
    static String outcomeOf(PronunciationAssessment.ErrorType type) {
        return switch (type) {
            case NONE -> "correct";
            case MISPRONUNCIATION -> "mispronounced";
            case OMISSION -> "omitted";
            case INSERTION -> "inserted";
        };
    }

    /** Ràng buộc của DB: từ thừa không có từ mong đợi, từ bỏ sót không có từ thực tế. */
    private WordRow toWordRow(int position, PronunciationAssessment.WordResult word,
            List<String> targets, Map<String, Short> phonemeIds) {
        String outcome = outcomeOf(word.errorType());
        String expectedWord = "inserted".equals(outcome) ? null : word.word();
        String actualWord = "omitted".equals(outcome) ? null : word.word();

        List<String> azure = word.phonemes().stream().map(PronunciationAssessment.PhonemeResult::symbol).toList();
        List<String> table = AzurePhonemeMapper.toTableSymbols(azure);
        List<PhonemeRow> phonemes = new ArrayList<>(table.size());
        for (int i = 0; i < table.size(); i++) {
            PronunciationAssessment.PhonemeResult p = word.phonemes().get(i);
            Short id = table.get(i) == null ? null : phonemeIds.get(table.get(i));
            Short target = targets.get(i) == null ? null : phonemeIds.get(targets.get(i));
            if (id == null) {
                // Vẫn lưu (heard rỗng, giữ ký hiệu gốc) để hiển thị và xử lý lại khi bổ sung bộ chuyển đổi
                log.warn("Âm vị Azure '{}' chưa chuyển được sang bảng phonemes (từ '{}'), lưu với ký hiệu gốc",
                        azure.get(i), word.word());
            }
            PronunciationAssessment.Candidate alt = topAlternative(p, table.get(i), phonemeIds);
            Short altId = alt == null ? null : phonemeIds.get(toTable(alt.symbol()));
            phonemes.add(new PhonemeRow(i, p.symbol(), target, id, altId, scale(p.accuracyScore())));
        }
        return new WordRow(position, expectedWord, actualWord, outcome, scale(word.accuracyScore()), phonemes);
    }

    /** Ứng viên cao điểm nhất mà chuyển được sang bảng phonemes và khác cách đọc Azure báo. */
    private static PronunciationAssessment.Candidate topAlternative(PronunciationAssessment.PhonemeResult p,
            String reported, Map<String, Short> phonemeIds) {
        PronunciationAssessment.Candidate best = null;
        for (PronunciationAssessment.Candidate c : p.alternatives()) {
            String symbol = toTable(c.symbol());
            if (symbol == null || symbol.equals(reported) || !phonemeIds.containsKey(symbol)) {
                continue;
            }
            if (best == null || c.score() > best.score()) {
                best = c;
            }
        }
        return best;
    }

    private static String toTable(String azureSymbol) {
        return AzurePhonemeMapper.toTableSymbols(List.of(azureSymbol)).get(0);
    }

    /** Điểm của Azure có thể lệch khỏi 0..100 vài phần nên kẹp lại để không vi phạm CHECK của DB. */
    private static BigDecimal scale(double value) {
        return BigDecimal.valueOf(Math.max(0, Math.min(100, value))).setScale(2, RoundingMode.HALF_UP);
    }
}
