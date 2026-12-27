package com.lingualoop.backend.level.domain;

/** Trình độ dùng cho gợi ý và nguồn của nó: học viên tự chọn, suy từ lịch sử luyện, hoặc mặc định. */
public record LearnerLevel(String level, Source source) {

    public enum Source {
        CHOSEN, HISTORY, DEFAULT
    }
}
