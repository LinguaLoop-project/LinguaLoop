package com.lingualoop.backend.tutor.service;

import java.util.UUID;

import com.lingualoop.backend.common.exception.BusinessException;
import com.lingualoop.backend.common.exception.NotFoundException;
import com.lingualoop.backend.tutor.domain.TutorThresholds;
import com.lingualoop.backend.tutor.dto.TutorDtos;
import com.lingualoop.backend.tutor.entity.TutorSession;

/**
 * Điều phối Phiên gia sư. Luật nằm ở TutorOfferPolicy, PracticeWordSelector, AttemptRule và TutorSession; lớp này chỉ
 * ghép chúng với dữ liệu, hạn mức và Gemini. Cố ý không có {@code @Transactional} ở mức lớp để lời gọi
 * Gemini không giữ kết nối DB.
 */
public interface TutorSessionService {

    /**
     * Tạo phiên về câu của lượt {@code attemptId}. Câu đọc tốt vẫn mở được (Danh sách từ lỗi rỗng). Chỉ kiểm tra
     * hạn mức, lượt được trừ khi {@code started} (UC-TUTOR-04).
     *
     * @param offerId null khi học viên tự bấm "Hỏi gia sư"
     * @throws NotFoundException lượt hoặc lời mời không phải của người gọi, hoặc lời mời không thuộc lượt này
     * @throws BusinessException hết lượt, quá nhiều phiên chưa started trong ngày, hoặc không cấp được
     *         token (kèm Danh sách từ lỗi)
     */
    TutorDtos.SessionResponse createSession(UUID userId, long attemptId, Long offerId);

    /**
     * Gia sư đã nói câu đầu: lúc này mới trừ lượt (BR-TUTOR-07). Gọi lại không trừ thêm. Hết lượt giữa lúc tạo và lúc
     * này (vd hai tab) thì phiên kết thúc {@code connect_failed} và báo hết hạn mức.
     */
    void started(UUID userId, UUID sessionId);

    /**
     * Trình duyệt báo tổng số đơn vị xử lý của phiên khi phiên đóng để ghi chi phí (BR-GA-12); không đổi lượt, gọi lại
     * không ghi thêm.
     *
     * @throws NotFoundException phiên không phải của người gọi
     */
    void reportUsage(UUID userId, UUID sessionId, long inputTokens, long outputTokens);

    /** Đổi Từ đang luyện sang một từ trong câu (gia sư gọi switch_word, hoặc học viên bấm chip). */
    TutorDtos.SwitchResponse switchWord(UUID userId, UUID sessionId, String input);

    /**
     * Ghi một lượt học viên nói (gia sư báo qua log_turn): đủ {@link TutorThresholds#OFF_TOPIC_END_STREAK} lượt lạc
     * đề liên tiếp thì backend kết thúc phiên (BR-TUTOR-05).
     */
    TutorDtos.EventResponse recordTopic(UUID userId, UUID sessionId, String topicWire);

    /**
     * Kết thúc phiên theo yêu cầu của trình duyệt hoặc tool end_session. Gọi lại khi đã kết thúc thì giữ nguyên kết
     * quả cũ. Backend chỉ tin "hoàn thành" và "lạc đề" do chính nó quyết định; trình duyệt tự quan sát được "học
     * viên thoát", "im lặng" và "hết giờ" nên các giá trị đó được nhận nguyên (UC-TUTOR-08).
     */
    TutorDtos.EventResponse end(UUID userId, UUID sessionId, String outcomeWire);

    /** Xem lại phiên: lý do kết thúc, tiến độ và điểm trước/sau từng từ (UC-TUTOR-08). */
    TutorDtos.SessionSummary get(UUID userId, UUID sessionId);
}
