package com.lingualoop.backend.stats.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Set;

import org.junit.jupiter.api.Test;

import com.lingualoop.backend.stats.service.StreakCalculator.RecoveryAttempts;
import com.lingualoop.backend.stats.dto.StatsOverviewView.Streak;

/** Ngày bảo vệ chuỗi, học bù và ngày sự cố (BR-TH-20 đến BR-TH-25). Mọi ngày dưới đây từ 07/12/2026 trở đi. */
class StreakProtectionTest {

    private static final ZoneId ZONE = ZoneId.of("UTC");
    private static final RecoveryAttempts NO_ATTEMPTS = (from, until) -> List.of();

    private static LocalDate d(int day) {
        return LocalDate.of(2026, 12, day);
    }

    /** Các ngày học liền nhau từ ngày {@code from} đến ngày {@code to} của tháng 12/2026. */
    private static Set<LocalDate> range(int from, int to) {
        Set<LocalDate> out = new HashSet<>();
        for (int i = from; i <= to; i++) {
            out.add(d(i));
        }
        return out;
    }

    private static Set<LocalDate> plus(Set<LocalDate> base, int... extra) {
        Set<LocalDate> out = new HashSet<>(base);
        for (int day : extra) {
            out.add(d(day));
        }
        return out;
    }

    private static Streak compute(Set<LocalDate> days, Set<LocalDate> incidents, int today, RecoveryAttempts attempts) {
        return StreakCalculator.compute(days, incidents, d(today), ZONE, d(today).atStartOfDay(ZONE).toInstant(), attempts);
    }

    private static Streak compute(Set<LocalDate> days, int today) {
        return compute(days, Set.of(), today, NO_ATTEMPTS);
    }

    /** {@code n} câu hợp lệ, mỗi câu cách nhau một phút từ đầu ngày {@code day}. */
    private static RecoveryAttempts attempts(int day, int n) {
        return (from, until) -> {
            List<Instant> all = new ArrayList<>();
            Instant at = d(day).atStartOfDay(ZONE).toInstant().plusSeconds(3600);
            for (int i = 0; i < n; i++) {
                Instant t = at.plusSeconds(60L * i);
                if (!t.isBefore(from) && t.isBefore(until)) {
                    all.add(t);
                }
            }
            return all;
        };
    }

    @Test
    void compute_sevenStudiedDays_earnsOneShield_AC_TH_36() {
        Streak s = compute(range(8, 14), 14);

        assertThat(s.current()).isEqualTo(7);
        assertThat(s.shields()).isEqualTo(1);
    }

    @Test
    void compute_manyStudiedDays_capsShieldsAtTwo_AC_TH_36() {
        Streak s = compute(range(8, 28), 28);

        assertThat(s.current()).isEqualTo(21);
        assertThat(s.shields()).isEqualTo(2);
    }

    @Test
    void compute_missedDayWithShield_usesShieldWithoutAddingToRun_AC_TH_37() {
        Streak s = compute(plus(range(8, 14), 16), 16);

        assertThat(s.current()).isEqualTo(8);
        assertThat(s.shields()).isZero();
        assertThat(s.weekMarks().subList(0, 3)).containsExactly("studied", "protected", "studied");
    }

    @Test
    void today_notStudiedYet_doesNotUseAShield_AC_TH_37() {
        Streak s = compute(range(8, 14), 15);

        assertThat(s.current()).isEqualTo(7);
        assertThat(s.shields()).isEqualTo(1);
        assertThat(s.studiedToday()).isFalse();
    }

    @Test
    void compute_missedDayWithoutShield_breaksTheRun_AC_TH_38() {
        Streak s = compute(range(8, 10), 12);

        assertThat(s.current()).isZero();
        assertThat(s.longest()).isEqualTo(3);
        assertThat(s.lostStreak()).isEqualTo(3);
        assertThat(s.recovery()).isNull();
    }

    @Test
    void compute_incidentDay_keepsRunWithoutSpendingShield_AC_TH_39() {
        Streak s = compute(range(8, 10), Set.of(d(11)), 12, NO_ATTEMPTS);

        assertThat(s.current()).isEqualTo(3);
        assertThat(s.shields()).isZero();

        Streak next = compute(plus(range(8, 10), 12), Set.of(d(11)), 12, NO_ATTEMPTS);
        assertThat(next.current()).isEqualTo(4);
        assertThat(next.weekMarks().get(4)).isEqualTo("incident"); // 11/12/2026 là thứ Sáu của tuần bắt đầu 07/12
    }

    @Test
    void compute_brokenStreakOfSeven_opensRecoveryWithProgressAndDeadline_AC_TH_40() {
        // 7 ngày học (được 1 ngày bảo vệ), lỡ 15 dùng bảo vệ, lỡ 16 thì đứt
        Streak s = compute(range(8, 14), Set.of(), 17, attempts(17, 4));

        assertThat(s.current()).isZero();
        assertThat(s.lostStreak()).isEqualTo(7);
        assertThat(s.recovery()).isNotNull();
        assertThat(s.recovery().lostStreak()).isEqualTo(7);
        assertThat(s.recovery().done()).isEqualTo(4);
        assertThat(s.recovery().required()).isEqualTo(10);
        assertThat(s.recovery().deadline()).isEqualTo(d(19).atStartOfDay(ZONE).toInstant());
    }

    @Test
    void compute_tenSentencesInTime_restoresOldStreakWithoutMissedDays_AC_TH_41() {
        Streak s = compute(plus(range(8, 14), 17, 18), Set.of(), 18, attempts(17, 10));

        assertThat(s.current()).isEqualTo(9); // 7 ngày cũ + 17 và 18, không cộng ngày lỡ 15 và 16
        assertThat(s.recovery()).isNull();
        assertThat(s.lostStreak()).isNull();
        assertThat(s.longest()).isEqualTo(9);
    }

    @Test
    void compute_after48Hours_recoveryExpires_AC_TH_42() {
        Streak s = compute(range(8, 14), Set.of(), 25, attempts(17, 9));

        assertThat(s.current()).isZero();
        assertThat(s.lostStreak()).isEqualTo(7);
        assertThat(s.recovery()).isNull();
    }

    @Test
    void compute_streakUnderSeven_cannotBeRecovered_AC_TH_42() {
        Streak s = compute(range(8, 12), Set.of(), 15, attempts(14, 10));

        assertThat(s.current()).isZero();
        assertThat(s.recovery()).isNull();
    }

    @Test
    void compute_secondBreakWithin30Days_noRecovery_AC_TH_43() {
        // đã lấy lại chuỗi ngày 17; chuỗi 9 ngày đứt lần nữa vào 19 thì không được học bù, dù đủ 10 câu
        RecoveryAttempts both = (from, until) -> {
            List<Instant> all = new ArrayList<>(attempts(17, 10).between(from, until));
            all.addAll(attempts(20, 10).between(from, until));
            return all;
        };
        Streak s = compute(plus(range(8, 14), 17, 18), Set.of(), 20, both);

        assertThat(s.current()).isZero();
        assertThat(s.lostStreak()).isEqualTo(9);
        assertThat(s.recovery()).isNull();
    }

    @Test
    void compute_brokenBeforeFeatureStart_keepsOldRules_AC_TH_38() {
        Set<LocalDate> days = new HashSet<>();
        for (int i = 10; i <= 20; i++) {
            days.add(LocalDate.of(2026, 11, i));
        }
        Streak s = StreakCalculator.compute(days, Set.of(), LocalDate.of(2026, 11, 22), ZONE,
                Instant.parse("2026-11-22T10:00:00Z"), (from, until) -> attempts(21, 10).between(from, until));

        assertThat(s.current()).isZero();
        assertThat(s.shields()).isZero();
        assertThat(s.recovery()).isNull();
    }

    @Test
    void compute_sevenDayStreakOnReleaseDay_getsOneShield_AC_TH_36() {
        Set<LocalDate> days = new HashSet<>();
        for (int i = 30; i <= 30; i++) {
            days.add(LocalDate.of(2026, 11, i));
        }
        for (int i = 1; i <= 8; i++) {
            days.add(d(i));
        }
        Streak s = compute(days, 8);

        assertThat(s.current()).isEqualTo(9);
        assertThat(s.shields()).isEqualTo(1);
    }

    @Test
    void compute_lostStreak_keepsTotalDaysAndNextMilestone_AC_TH_44() {
        Streak lost = compute(range(8, 10), 20);
        assertThat(lost.totalDays()).isEqualTo(3);
        assertThat(lost.nextMilestone().target()).isEqualTo(7);
        assertThat(lost.nextMilestone().remaining()).isEqualTo(7);

        Streak running = compute(range(8, 25), 25);
        assertThat(running.nextMilestone().target()).isEqualTo(30);
        assertThat(running.nextMilestone().remaining()).isEqualTo(12);
    }
}
