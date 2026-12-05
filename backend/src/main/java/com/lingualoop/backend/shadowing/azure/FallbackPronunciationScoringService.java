package com.lingualoop.backend.shadowing.azure;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.annotation.Primary;
import org.springframework.stereotype.Service;

import com.lingualoop.backend.common.exception.BusinessException;
import com.lingualoop.backend.common.exception.ErrorCode;
import com.lingualoop.backend.config.AzureSpeechBackupProperties;
import com.lingualoop.backend.config.AzureSpeechProperties;
import com.lingualoop.backend.config.ScoringGuardProperties;

import lombok.extern.slf4j.Slf4j;

/**
 * Chấm bằng tài nguyên Azure chính; chính bận hoặc không dùng được (gồm cả mạch đang mở) thì chấm bằng tài nguyên dự
 * phòng, nếu có cấu hình. Dự phòng có circuit breaker và giới hạn đồng thời riêng. Dự phòng cũng không chấm được thì
 * trả lỗi của tài nguyên chính.
 */
@Slf4j
@Primary
@Service
class FallbackPronunciationScoringService implements PronunciationScoringService {

    private final PronunciationScoringService primary;
    /** null khi không cấu hình khoá dự phòng. */
    private final PronunciationScoringService backup;

    @Autowired
    FallbackPronunciationScoringService(GuardedPronunciationScoringService primary,
            AzureSpeechBackupProperties backup, ScoringGuardProperties guard) {
        this(primary, backup.configured() ? guarded(backup, guard) : null);
    }

    FallbackPronunciationScoringService(PronunciationScoringService primary, PronunciationScoringService backup) {
        this.primary = primary;
        this.backup = backup;
    }

    private static PronunciationScoringService guarded(AzureSpeechBackupProperties backup,
            ScoringGuardProperties guard) {
        return new GuardedPronunciationScoringService(
                new AzurePronunciationScoringService(new AzureSpeechProperties(backup.key(), backup.region())),
                new ScoringGuardProperties(guard.windowSize(), guard.minimumCalls(), guard.failureRatePercent(),
                        guard.openFor(), backup.maxConcurrent(), guard.queueWait()),
                "azure-scoring-backup");
    }

    @Override
    public PronunciationAssessment assess(byte[] wav, String referenceText) {
        try {
            return primary.assess(wav, referenceText);
        } catch (BusinessException e) {
            if (backup == null || !isServiceProblem(e)) {
                throw e;
            }
            log.warn("Azure chính không chấm được ({}), chuyển sang tài nguyên dự phòng", e.getErrorCode());
            try {
                return backup.assess(wav, referenceText);
            } catch (BusinessException fromBackup) {
                throw isServiceProblem(fromBackup) ? e : fromBackup;
            }
        }
    }

    private static boolean isServiceProblem(BusinessException e) {
        return e.getErrorCode() == ErrorCode.SHADOWING_SCORING_BUSY
                || e.getErrorCode() == ErrorCode.SHADOWING_SCORING_UNAVAILABLE;
    }
}
