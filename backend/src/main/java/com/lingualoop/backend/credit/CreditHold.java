package com.lingualoop.backend.credit;

import java.util.UUID;

/**
 * Credit đã tạm giữ khỏi số dư cho một lần dùng chưa xong (BR-BH-19). Bên gọi phải kết thúc bằng
 * {@link CreditService#settle} khi lần dùng thành công hoặc {@link CreditService#release} khi thất bại.
 *
 * @param userId chủ ví
 * @param feature tính năng đang dùng
 * @param credits số credit đã trừ khỏi số dư lúc giữ
 */
public record CreditHold(UUID userId, AiFeature feature, int credits) {
}
