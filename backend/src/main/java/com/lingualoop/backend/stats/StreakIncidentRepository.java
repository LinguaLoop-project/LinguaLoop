package com.lingualoop.backend.stats;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.stereotype.Repository;

import lombok.RequiredArgsConstructor;

/** Ngày sự cố do quản trị viên đánh dấu (BR-TH-24). */
@Repository
@RequiredArgsConstructor
class StreakIncidentRepository {

    private final JdbcClient jdbc;

    Set<LocalDate> days() {
        return Set.copyOf(jdbc.sql("SELECT day FROM streak_incident_days").query(LocalDate.class).list());
    }

    List<Incident> list() {
        return jdbc.sql("SELECT day, note FROM streak_incident_days ORDER BY day DESC")
                .query((rs, i) -> new Incident(rs.getObject("day", LocalDate.class), rs.getString("note"))).list();
    }

    /** @return true nếu ngày chưa được đánh dấu và đã thêm mới */
    boolean add(LocalDate day, String note, UUID adminId) {
        return jdbc.sql("""
                INSERT INTO streak_incident_days (day, note, created_by) VALUES (:day, :note, :admin)
                ON CONFLICT (day) DO NOTHING""")
                .param("day", day).param("note", note).param("admin", adminId).update() > 0;
    }

    /** @return true nếu ngày đã được đánh dấu và đã bỏ */
    boolean remove(LocalDate day) {
        return jdbc.sql("DELETE FROM streak_incident_days WHERE day = :day").param("day", day).update() > 0;
    }

    record Incident(LocalDate day, String note) {
    }
}
