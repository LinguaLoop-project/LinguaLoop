package com.lingualoop.backend.level.service;

import java.util.UUID;

import com.lingualoop.backend.level.domain.LearnerLevel;

/** Nơi duy nhất xác định trình độ của học viên (BR-HT-32, BR-TK-26). */
public interface LearnerLevelService {

    /**
     * Mức học viên đã chọn; chưa chọn hoặc chưa chắc thì mức CEFR luyện nhiều nhất trong 30 ngày gần nhất, chưa luyện
     * bài nào thì A1.
     */
    LearnerLevel currentLevel(UUID userId);
}
