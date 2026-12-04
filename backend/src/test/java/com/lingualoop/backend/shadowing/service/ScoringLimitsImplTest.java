package com.lingualoop.backend.shadowing.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.lingualoop.backend.common.exception.BusinessException;
import com.lingualoop.backend.common.exception.ErrorCode;
import com.lingualoop.backend.config.ScoringLimitProperties;
import com.lingualoop.backend.shadowing.repository.ScoringUsageRepository;

class ScoringLimitsImplTest {

    /** 17:30 UTC đã sang ngày hôm sau theo giờ Việt Nam. */
    private static final Instant START = Instant.parse("2026-12-02T17:30:00Z");

    private final ScoringUsageRepository usage = mock(ScoringUsageRepository.class);
    private final UUID user = UUID.randomUUID();
    private Instant now = START;
    private ScoringLimits limits;

    @BeforeEach
    void setUp() {
        when(usage.tryAdd(any(), any(), anyInt())).thenReturn(true);
        Clock clock = new Clock() {
            @Override
            public ZoneId getZone() {
                return ZoneOffset.UTC;
            }

            @Override
            public Clock withZone(ZoneId zone) {
                return this;
            }

            @Override
            public Instant instant() {
                return now;
            }
        };
        limits = new ScoringLimitsImpl(new ScoringLimitProperties(2, 100), usage, clock);
    }

    private String score(UUID who) {
        try (ScoringLimits.Slot slot = limits.acquire(who)) {
            return slot.charge(() -> "ok");
        }
    }

    @Test
    void acquire_secondSlotOfSameUser_isRejectedUntilTheFirstCloses_AC_SH_30() {
        ScoringLimits.Slot first = limits.acquire(user);

        assertThatThrownBy(() -> limits.acquire(user))
                .isInstanceOfSatisfying(BusinessException.class,
                        e -> assertThat(e.getErrorCode()).isEqualTo(ErrorCode.SHADOWING_SCORING_IN_PROGRESS));
        assertThat(score(UUID.randomUUID())).isEqualTo("ok");

        first.close();
        assertThat(score(user)).isEqualTo("ok");
    }

    @Test
    void charge_overPerMinuteLimit_isRejectedUntilTheWindowPasses_AC_SH_31() {
        score(user);
        score(user);

        assertThatThrownBy(() -> score(user)).isInstanceOfSatisfying(BusinessException.class, e -> {
            assertThat(e.getErrorCode()).isEqualTo(ErrorCode.SHADOWING_RATE_LIMITED);
            assertThat(e.getDetails()).containsEntry("limit", "minute");
        });
        assertThat(score(UUID.randomUUID())).isEqualTo("ok");

        now = START.plusSeconds(60);
        assertThat(score(user)).isEqualTo("ok");
    }

    @Test
    void charge_dayLimitReached_doesNotCallScoring_AC_SH_32() {
        when(usage.tryAdd(any(), any(), anyInt())).thenReturn(false);

        try (ScoringLimits.Slot slot = limits.acquire(user)) {
            assertThatThrownBy(() -> slot.charge(() -> {
                throw new AssertionError("không được gọi dịch vụ chấm");
            })).isInstanceOfSatisfying(BusinessException.class,
                    e -> assertThat(e.getDetails()).containsEntry("limit", "day"));
        }
        verify(usage).tryAdd(user, LocalDate.of(2026, 12, 3), 100);
    }

    @Test
    void charge_serviceBusy_givesTheDailyAttemptBack_butNoSpeechDoesNot_AC_SH_32() {
        for (ErrorCode code : new ErrorCode[] {ErrorCode.SHADOWING_SCORING_BUSY, ErrorCode.SHADOWING_NO_SPEECH}) {
            UUID who = UUID.randomUUID();
            try (ScoringLimits.Slot slot = limits.acquire(who)) {
                assertThatThrownBy(() -> slot.charge(() -> {
                    throw new BusinessException(code);
                })).isInstanceOf(BusinessException.class);
            }
            if (code == ErrorCode.SHADOWING_SCORING_BUSY) {
                verify(usage).giveBack(who, LocalDate.of(2026, 12, 3));
            } else {
                verify(usage, never()).giveBack(who, LocalDate.of(2026, 12, 3));
            }
        }
    }
}
