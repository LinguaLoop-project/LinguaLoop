package com.lingualoop.backend.user.dto;

import java.util.UUID;

import com.lingualoop.backend.security.Role;

/**
 * Bản chụp tài khoản cho feature {@code auth}, không lộ entity ra ngoài feature {@code user}.
 * Có {@code passwordHash} để auth so khớp mật khẩu; không được đưa thẳng ra response.
 */
public record UserAccountView(
        UUID id,
        String email,
        String displayName,
        String avatarUrl,
        String passwordHash,
        Role role,
        String uiLanguage,
        boolean emailVerified,
        boolean locked,
        boolean onboarded,
        boolean googleLinked,
        int dailyMinutes,
        String timezone,
        boolean termsAccepted,
        /** Khóa ảnh đại diện tự tải lên; null nếu dùng ảnh Google hoặc chưa có ảnh. */
        String avatarKey,
        /** Trình độ CEFR học viên tự chọn; null khi chưa chọn hoặc chưa chắc. */
        String cefrLevel,
        /** Học viên đã trả lời câu hỏi trình độ (BR-TK-26). */
        boolean levelAsked) {

    public boolean hasPassword() {
        return passwordHash != null;
    }
}
