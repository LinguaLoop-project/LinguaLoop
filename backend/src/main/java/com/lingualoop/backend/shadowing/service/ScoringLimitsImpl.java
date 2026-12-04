package com.lingualoop.backend.shadowing.service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayDeque;
import java.util.Deque;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;
import java.util.function.Supplier;

import org.springframework.stereotype.Service;

import com.lingualoop.backend.common.exception.BusinessException;
import com.lingualoop.backend.common.exception.ErrorCode;
import com.lingualoop.backend.config.ScoringLimitProperties;
import com.lingualoop.backend.shadowing.repository.ScoringUsageRepository;

import lombok.RequiredArgsConstructor;

/**
 * shortcut: lượt đang chạy và cửa sổ một phút nằm trong bộ nhớ, đúng khi backend chạy một bản; chạy nhiều bản thì
 * chuyển sang DB hoặc Redis. Hạn mức ngày đã nằm trong DB.
 */
@Service
@RequiredArgsConstructor
class ScoringLimitsImpl implements ScoringLimits {

    private static final ZoneId ZONE = ZoneId.of("Asia/Ho_Chi_Minh");
    private static final Duration WINDOW = Duration.ofMinutes(1);

    private final ScoringLimitProperties properties;
    private final ScoringUsageRepository usage;
    private final Clock clock;

    private final Set<UUID> running = ConcurrentHashMap.newKeySet();
    /** Thời điểm các lượt trong một phút gần nhất; hàng đợi của một người chỉ được đụng khi đang giữ chỗ của họ. */
    private final Map<UUID, Deque<Instant>> recent = new ConcurrentHashMap<>();

    @Override
    public Slot acquire(UUID userId) {
        if (!running.add(userId)) {
            throw new BusinessException(ErrorCode.SHADOWING_SCORING_IN_PROGRESS);
        }
        return new Slot() {
            @Override
            public <T> T charge(Supplier<T> scoring) {
                return ScoringLimitsImpl.this.charge(userId, scoring);
            }

            @Override
            public void close() {
                running.remove(userId);
            }
        };
    }

    private <T> T charge(UUID userId, Supplier<T> scoring) {
        Instant now = clock.instant();
        Deque<Instant> window = recent.computeIfAbsent(userId, id -> new ArrayDeque<>());
        while (!window.isEmpty() && !window.peekFirst().isAfter(now.minus(WINDOW))) {
            window.pollFirst();
        }
        if (window.size() >= properties.perMinute()) {
            throw limited("minute");
        }
        LocalDate today = LocalDate.ofInstant(now, ZONE);
        if (!usage.tryAdd(userId, today, properties.perDay())) {
            throw limited("day");
        }
        window.addLast(now);
        try {
            return scoring.get();
        } catch (BusinessException e) {
            if (e.getErrorCode() == ErrorCode.SHADOWING_SCORING_BUSY
                    || e.getErrorCode() == ErrorCode.SHADOWING_SCORING_UNAVAILABLE) {
                usage.giveBack(userId, today);
            }
            throw e;
        }
    }

    private static BusinessException limited(String limit) {
        return new BusinessException(ErrorCode.SHADOWING_RATE_LIMITED, Map.of("limit", limit));
    }
}
