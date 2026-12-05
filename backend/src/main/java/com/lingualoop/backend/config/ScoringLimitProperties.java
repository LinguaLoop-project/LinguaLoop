package com.lingualoop.backend.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Bind từ {@code app.shadowing.limits}: hạn mức lượt chấm phát âm của mỗi người, tính chung shadowing và Phiên gia
 * sư (BR-SH-24).
 */
@ConfigurationProperties("app.shadowing.limits")
public record ScoringLimitProperties(Integer perMinute, Integer perDay) {

    public ScoringLimitProperties {
        perMinute = perMinute == null ? 20 : perMinute;
        perDay = perDay == null ? 300 : perDay;
        if (perMinute < 1 || perDay < 1) {
            throw new IllegalArgumentException("app.shadowing.limits phải là số dương");
        }
    }
}
