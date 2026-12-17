package com.lingualoop.backend.auth.dto.request;

import com.lingualoop.backend.common.validation.LetterAndDigit;
import com.lingualoop.backend.common.validation.MaxBytes;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Ô nhập lại mật khẩu chỉ kiểm tra ở frontend. */
public record ResetPasswordRequest(
        @NotBlank String token,
        // BCrypt chỉ dùng 72 byte đầu nên giới hạn theo byte, giống RegisterRequest (BR-TK-02, BUG-015 #152)
        @NotBlank @Size(min = 8, max = 72) @MaxBytes(72) @LetterAndDigit String newPassword) {
}
