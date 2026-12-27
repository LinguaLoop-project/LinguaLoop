package com.lingualoop.backend.tutor.service;

import java.util.UUID;

import com.lingualoop.backend.common.exception.NotFoundException;
import com.lingualoop.backend.tutor.dto.TutorDtos;
import com.lingualoop.backend.tutor.entity.TutorLessonEvent;

/** Lời mời gia sư: xét sau một lượt, từ chối, và ghi sự kiện bật/tắt Chế độ gia sư (UC-TUTOR-01, 02, 09). */
public interface TutorOfferService {

    /**
     * Quyết định có tự mở gia sư sau lượt {@code attemptId} không. Chỉ lưu lời mời khi mời thật.
     *
     * @throws NotFoundException lượt không phải của người gọi hoặc không phải lượt shadowing
     */
    TutorDtos.OfferResponse evaluate(UUID userId, long attemptId);

    /** Học viên bấm "Bỏ qua câu này"; gọi lại không đổi gì. */
    void decline(UUID userId, Long offerId);

    /**
     * @throws IllegalArgumentException {@code event} không thuộc {@link TutorLessonEvent#EVENTS}
     * @throws NotFoundException không có bài {@code lessonId}
     */
    void recordLessonEvent(UUID userId, UUID lessonId, String event);
}
