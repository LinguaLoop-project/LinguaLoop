package com.lingualoop.backend.shadowing.service;

import java.util.UUID;
import java.util.function.Supplier;

/**
 * Chặn lạm dụng dịch vụ chấm phát âm trả phí (BR-SH-24), dùng chung cho shadowing và Phiên gia sư: mỗi người chỉ một
 * lượt chấm đang chạy, và có hạn mức theo phút, theo ngày.
 */
public interface ScoringLimits {

    /**
     * Giữ chỗ chấm duy nhất của người học cho tới khi đóng.
     *
     * @throws com.lingualoop.backend.common.exception.BusinessException {@code SHADOWING_SCORING_IN_PROGRESS} khi
     *         người học đang có một lượt chấm chưa xong
     */
    Slot acquire(UUID userId);

    /** Chỗ chấm đang giữ. */
    interface Slot extends AutoCloseable {

        /**
         * Tính một lượt vào hạn mức rồi gọi dịch vụ chấm. Dịch vụ bận hoặc không dùng được thì lượt đó không tính vào
         * hạn mức ngày.
         *
         * @throws com.lingualoop.backend.common.exception.BusinessException {@code SHADOWING_RATE_LIMITED}
         *         ({@code limit} là {@code minute} hoặc {@code day}) khi đã hết hạn mức; dịch vụ chấm không bị gọi
         */
        <T> T charge(Supplier<T> scoring);

        @Override
        void close();
    }
}
