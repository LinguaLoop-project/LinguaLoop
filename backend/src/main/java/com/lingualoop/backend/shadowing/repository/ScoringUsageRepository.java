package com.lingualoop.backend.shadowing.repository;

import java.time.LocalDate;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import lombok.RequiredArgsConstructor;

/** Bộ đếm lượt chấm phát âm theo ngày (bảng {@code scoring_daily_usage}). */
@Repository
@RequiredArgsConstructor
public class ScoringUsageRepository {

    private final JdbcClient jdbc;

    /** Cộng một lượt nếu còn dưới hạn mức, gói trong một câu lệnh nên các yêu cầu song song không vượt được trần. */
    public boolean tryAdd(UUID userId, LocalDate date, int limit) {
        return jdbc.sql("""
                INSERT INTO scoring_daily_usage (user_id, usage_date, attempts) VALUES (:user, :date, 1)
                ON CONFLICT (user_id, usage_date) DO UPDATE SET attempts = scoring_daily_usage.attempts + 1
                WHERE scoring_daily_usage.attempts < :limit""")
                .param("user", userId).param("date", date).param("limit", limit)
                .update() == 1;
    }

    /** Trả lại một lượt đã cộng (dịch vụ chấm không phục vụ được). */
    public void giveBack(UUID userId, LocalDate date) {
        jdbc.sql("""
                UPDATE scoring_daily_usage SET attempts = attempts - 1
                WHERE user_id = :user AND usage_date = :date AND attempts > 0""")
                .param("user", userId).param("date", date)
                .update();
    }
}
