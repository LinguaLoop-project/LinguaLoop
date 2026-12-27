package com.lingualoop.backend.stats.service;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.lingualoop.backend.common.exception.BusinessException;
import com.lingualoop.backend.common.exception.ErrorCode;
import com.lingualoop.backend.stats.repository.StreakIncidentRepository;
import com.lingualoop.backend.stats.repository.StreakIncidentRepository.Incident;

import lombok.RequiredArgsConstructor;

/**
 * Đánh dấu ngày hệ thống gặp sự cố (BR-TH-24). Ngày được hiểu là ngày lịch theo múi giờ của từng học viên; học viên
 * không học trong ngày này vẫn giữ chuỗi mà không tốn ngày bảo vệ.
 */
@Service
@RequiredArgsConstructor
@Transactional
public class StreakIncidentService {

    static final int NOTE_MAX = 200;

    private final StreakIncidentRepository repository;
    private final Clock clock;

    @Transactional(readOnly = true)
    public Set<LocalDate> days() {
        return repository.days();
    }

    @Transactional(readOnly = true)
    public List<Incident> list() {
        return repository.list();
    }

    /** Không đánh dấu ngày tương lai: sự cố chỉ có thể xảy ra, không thể báo trước. */
    public Incident add(UUID adminId, LocalDate day, String note) {
        String cleaned = note == null || note.isBlank() ? null : note.strip();
        if (day == null || day.isAfter(LocalDate.now(clock.withZone(ZoneOffset.UTC)).plusDays(1))
                || (cleaned != null && cleaned.length() > NOTE_MAX)) {
            throw new BusinessException(ErrorCode.VALIDATION_FAILED);
        }
        if (!repository.add(day, cleaned, adminId)) {
            throw new BusinessException(ErrorCode.CONFLICT);
        }
        return new Incident(day, cleaned);
    }

    public void remove(LocalDate day) {
        if (!repository.remove(day)) {
            throw new BusinessException(ErrorCode.NOT_FOUND);
        }
    }
}
