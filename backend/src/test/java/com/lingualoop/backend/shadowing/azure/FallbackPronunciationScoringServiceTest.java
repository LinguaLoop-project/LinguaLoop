package com.lingualoop.backend.shadowing.azure;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.Test;

import com.lingualoop.backend.common.exception.BusinessException;
import com.lingualoop.backend.common.exception.ErrorCode;

class FallbackPronunciationScoringServiceTest {

    private static final byte[] WAV = new byte[0];
    private static final PronunciationAssessment MAIN =
            new PronunciationAssessment("main", 90, 90, 90, 90, null, List.of());
    private static final PronunciationAssessment SPARE =
            new PronunciationAssessment("spare", 80, 80, 80, 80, null, List.of());

    private final AtomicInteger backupCalls = new AtomicInteger();

    private static PronunciationScoringService failing(ErrorCode code) {
        return (wav, text) -> {
            throw new BusinessException(code);
        };
    }

    private PronunciationScoringService counted(PronunciationScoringService delegate) {
        return (wav, text) -> {
            backupCalls.incrementAndGet();
            return delegate.assess(wav, text);
        };
    }

    private static void assertFailsWith(PronunciationScoringService service, ErrorCode code) {
        assertThatThrownBy(() -> service.assess(WAV, "hello"))
                .isInstanceOfSatisfying(BusinessException.class, e -> assertThat(e.getErrorCode()).isEqualTo(code));
    }

    @Test
    void primaryWorks_backupIsNotUsed() {
        var service = new FallbackPronunciationScoringService((wav, text) -> MAIN, counted((wav, text) -> SPARE));

        assertThat(service.assess(WAV, "hello")).isEqualTo(MAIN);
        assertThat(backupCalls.get()).isZero();
    }

    @Test
    void primaryBusyOrUnavailable_backupScores() {
        for (ErrorCode code : List.of(ErrorCode.SHADOWING_SCORING_BUSY, ErrorCode.SHADOWING_SCORING_UNAVAILABLE)) {
            var service = new FallbackPronunciationScoringService(failing(code), counted((wav, text) -> SPARE));

            assertThat(service.assess(WAV, "hello")).isEqualTo(SPARE);
        }
        assertThat(backupCalls.get()).isEqualTo(2);
    }

    @Test
    void noSpeechFromPrimary_isNotRetriedOnBackup() {
        var service = new FallbackPronunciationScoringService(failing(ErrorCode.SHADOWING_NO_SPEECH),
                counted((wav, text) -> SPARE));

        assertFailsWith(service, ErrorCode.SHADOWING_NO_SPEECH);
        assertThat(backupCalls.get()).isZero();
    }

    @Test
    void backupAlsoFails_primaryErrorIsReported_butNoSpeechFromBackupWins() {
        assertFailsWith(new FallbackPronunciationScoringService(failing(ErrorCode.SHADOWING_SCORING_BUSY),
                failing(ErrorCode.SHADOWING_SCORING_UNAVAILABLE)), ErrorCode.SHADOWING_SCORING_BUSY);
        assertFailsWith(new FallbackPronunciationScoringService(failing(ErrorCode.SHADOWING_SCORING_BUSY),
                failing(ErrorCode.SHADOWING_NO_SPEECH)), ErrorCode.SHADOWING_NO_SPEECH);
    }

    @Test
    void withoutBackup_primaryErrorIsReported() {
        assertFailsWith(new FallbackPronunciationScoringService(failing(ErrorCode.SHADOWING_SCORING_UNAVAILABLE),
                (PronunciationScoringService) null), ErrorCode.SHADOWING_SCORING_UNAVAILABLE);
    }
}
