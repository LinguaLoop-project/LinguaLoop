package com.lingualoop.backend.common.validation;

import java.lang.annotation.Documented;
import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

/**
 * Mật khẩu phải chứa ít nhất một chữ cái (A–Z, a–z) và ít nhất một chữ số (0–9) theo BR-TK-02.
 * Chuỗi rỗng, toàn khoảng trắng, ngắn hơn 8 ký tự hoặc dài quá 72 byte được bỏ qua để các constraint
 * {@code @NotBlank}, {@code @Size}, {@code @MaxBytes} báo đúng lỗi tương ứng.
 */
@Documented
@Constraint(validatedBy = LetterAndDigitValidator.class)
@Target({ ElementType.FIELD, ElementType.PARAMETER, ElementType.RECORD_COMPONENT })
@Retention(RetentionPolicy.RUNTIME)
public @interface LetterAndDigit {

    String message() default "must contain at least one letter and one digit";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
