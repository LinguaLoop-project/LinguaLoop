package com.lingualoop.backend.stats.service;

import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.time.temporal.TemporalAdjusters;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;

import com.lingualoop.backend.stats.dto.StatsOverviewView.Milestone;
import com.lingualoop.backend.stats.dto.StatsOverviewView.Recovery;
import com.lingualoop.backend.stats.dto.StatsOverviewView.Streak;

/**
 * Tính Chuỗi ngày học, Kỷ lục chuỗi, ngày bảo vệ và học bù từ lịch sử (BR-TH-02, BR-TH-20 đến BR-TH-25). Không lưu số
 * cộng dồn: mỗi lần tính đi từ ngày học đầu tiên đến hôm nay, nên kết quả luôn khớp dữ liệu gốc (BR-TH-04).
 *
 * <p>Mỗi ngày đã trôi qua trọn vẹn mà học viên chưa học: ngày sự cố thì giữ chuỗi, còn ngày bảo vệ thì tự dùng một ngày,
 * hết ngày bảo vệ thì chuỗi đứt. Chuỗi từ {@value #MIN_RECOVERABLE_STREAK} ngày bị đứt còn được học bù trong
 * {@value #RECOVERY_DAYS} ngày kế tiếp.
 */
final class StreakCalculator {

    /** Ngày bắt đầu áp dụng ngày bảo vệ; lịch sử trước ngày này tính theo luật cũ để không đổi chuỗi đã đứt. */
    static final LocalDate PROTECTION_STARTS_ON = LocalDate.of(2026, 12, 7);
    static final int DAYS_PER_SHIELD = 7;
    static final int MAX_SHIELDS = 2;
    static final int MIN_RECOVERABLE_STREAK = 7;
    /** Hạn học bù tính từ lúc chuỗi đứt (đầu ngày sau ngày lỡ), tròn 2 ngày lịch = 48 giờ. */
    static final int RECOVERY_DAYS = 2;
    static final int RECOVERY_SENTENCES = 10;
    static final int RECOVERY_COOLDOWN_DAYS = 30;
    private static final int[] MILESTONES = {7, 30, 100, 365};

    private StreakCalculator() {
    }

    /** Các lượt luyện hợp lệ cho học bù: thời điểm lượt đầu của mỗi câu khác nhau trong {@code [from, until)}, tăng dần. */
    @FunctionalInterface
    interface RecoveryAttempts {
        List<Instant> between(Instant from, Instant until);
    }

    /** Tính chuỗi khi không có ngày sự cố và không có dữ liệu học bù. */
    static Streak compute(Set<LocalDate> days, LocalDate today) {
        return compute(days, Set.of(), today, ZoneId.of("UTC"), Instant.EPOCH, (from, until) -> List.of());
    }

    /**
     * @param days      ngày đã học theo múi giờ của học viên
     * @param incidents ngày sự cố do quản trị viên đánh dấu
     * @param today     hôm nay theo múi giờ của học viên
     * @param zone      múi giờ của học viên, để đổi ngày lịch sang thời điểm
     * @param now       thời điểm hiện tại, để biết hạn học bù còn hay hết
     */
    static Streak compute(Set<LocalDate> days, Set<LocalDate> incidents, LocalDate today, ZoneId zone, Instant now,
            RecoveryAttempts attempts) {
        Map<LocalDate, String> marks = new HashMap<>();
        int run = 0;
        int longest = 0;
        int shields = 0;
        int lost = 0;
        boolean hasLost = false;
        LocalDate bridgeUntil = null;
        LocalDate lastRecoveryOn = null;
        Recovery open = null;

        LocalDate first = days.isEmpty() ? today : new TreeSet<>(days).first();
        for (LocalDate d = first; !d.isAfter(today); d = d.plusDays(1)) {
            if (d.equals(PROTECTION_STARTS_ON) && run >= MIN_RECOVERABLE_STREAK) {
                shields = Math.min(MAX_SHIELDS, shields + 1); // cấp trước cho người đang có chuỗi từ 7 ngày
            }
            if (days.contains(d)) {
                run++;
                longest = Math.max(longest, run);
                marks.put(d, "studied");
                if (!d.isBefore(PROTECTION_STARTS_ON) && run % DAYS_PER_SHIELD == 0 && shields < MAX_SHIELDS) {
                    shields++;
                }
                continue;
            }
            if (!d.isBefore(today)) {
                continue; // hôm nay chưa học: chưa tính là lỡ
            }
            if (incidents.contains(d)) {
                marks.put(d, "incident");
                continue;
            }
            if (run == 0) {
                continue;
            }
            if (bridgeUntil != null && d.isBefore(bridgeUntil)) {
                marks.put(d, "recovered");
                continue;
            }
            if (!d.isBefore(PROTECTION_STARTS_ON) && shields > 0) {
                shields--;
                marks.put(d, "protected");
                continue;
            }

            // Chuỗi đứt vào cuối ngày d
            int broken = run;
            run = 0;
            lost = broken;
            hasLost = true;
            open = null;
            if (broken < MIN_RECOVERABLE_STREAK || d.isBefore(PROTECTION_STARTS_ON)) {
                continue;
            }
            Instant from = d.plusDays(1).atStartOfDay(zone).toInstant();
            Instant deadline = d.plusDays(1 + RECOVERY_DAYS).atStartOfDay(zone).toInstant();
            boolean coolingDown = lastRecoveryOn != null && d.isBefore(lastRecoveryOn.plusDays(RECOVERY_COOLDOWN_DAYS));
            if (coolingDown) {
                continue;
            }
            List<Instant> done = attempts.between(from, deadline);
            if (done.size() >= RECOVERY_SENTENCES) {
                LocalDate recoveredOn = done.get(RECOVERY_SENTENCES - 1).atZone(zone).toLocalDate();
                marks.put(d, "recovered");
                bridgeUntil = recoveredOn;
                lastRecoveryOn = recoveredOn;
                run = broken;
                hasLost = false;
            } else if (now.isBefore(deadline)) {
                open = new Recovery(broken, done.size(), RECOVERY_SENTENCES, deadline);
            }
        }

        boolean studiedToday = days.contains(today);
        LocalDate monday = today.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY));
        List<Boolean> week = new ArrayList<>(7);
        List<String> weekMarks = new ArrayList<>(7);
        for (int i = 0; i < 7; i++) {
            LocalDate d = monday.plusDays(i);
            week.add(days.contains(d));
            weekMarks.add(marks.getOrDefault(d, "none"));
        }
        return new Streak(run, Math.max(longest, run), studiedToday, week, today.getDayOfWeek().getValue() - 1, shields,
                weekMarks, days.size(), run == 0 && hasLost ? lost : null, nextMilestone(run), open);
    }

    private static Milestone nextMilestone(int current) {
        for (int target : MILESTONES) {
            if (current < target) {
                return new Milestone(target, target - current);
            }
        }
        return null;
    }
}
