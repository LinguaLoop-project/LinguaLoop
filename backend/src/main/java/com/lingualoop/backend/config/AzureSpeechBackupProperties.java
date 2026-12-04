package com.lingualoop.backend.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * Bind từ {@code app.azure.speech-backup}: tài nguyên Azure Speech dự phòng (thường là bậc F0), chỉ dùng khi tài
 * nguyên chính không chấm được. Key rỗng thì không có dự phòng. Bậc F0 chỉ cho 1 yêu cầu đồng thời.
 */
@ConfigurationProperties("app.azure.speech-backup")
public record AzureSpeechBackupProperties(String key, String region, Integer maxConcurrent) {

    public AzureSpeechBackupProperties {
        key = key == null ? "" : key.trim();
        region = region == null || region.isBlank() ? "southeastasia" : region.trim();
        maxConcurrent = maxConcurrent == null ? 1 : maxConcurrent;
    }

    public boolean configured() {
        return !key.isEmpty();
    }
}
