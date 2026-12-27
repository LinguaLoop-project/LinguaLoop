package com.lingualoop.backend.tutor.service;

import java.util.UUID;

import com.lingualoop.backend.tutor.domain.AttemptRule;
import com.lingualoop.backend.tutor.dto.TutorDtos;

/**
 * Lượt chấm của Phiên gia sư (UC-TUTOR-06): học viên giữ nút để đọc một từ hoặc cả câu, Azure chấm, luật AttemptRule
 * quyết định bước tiếp theo. Không trừ lượt {@code shadowing_assess} và không tạo Lượt shadowing mới. Lời gọi Azure
 * nằm ngoài transaction: kiểm tra trước, chấm, rồi khoá phiên để ghi kết quả.
 */
public interface TutorAttemptService {

    /**
     * @param wav        bản ghi WAV PCM 16-bit mono 16 kHz (cùng quy tắc với Lượt shadowing)
     * @param targetWire {@code word} (Từ đang luyện) hoặc {@code sentence}
     */
    TutorDtos.AttemptResponse attempt(UUID userId, UUID sessionId, byte[] wav, String targetWire);
}
