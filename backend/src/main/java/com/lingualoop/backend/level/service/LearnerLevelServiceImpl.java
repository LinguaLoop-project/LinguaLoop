package com.lingualoop.backend.level.service;

import java.time.Clock;
import java.time.Duration;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.lingualoop.backend.common.exception.BusinessException;
import com.lingualoop.backend.common.exception.ErrorCode;
import com.lingualoop.backend.lesson.service.LessonQueryService;
import com.lingualoop.backend.level.domain.LearnerLevel;
import com.lingualoop.backend.user.dto.UserAccountView;
import com.lingualoop.backend.user.service.UserAccountService;

import lombok.RequiredArgsConstructor;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
class LearnerLevelServiceImpl implements LearnerLevelService {

    private static final String DEFAULT_LEVEL = "A1";

    /** Khoảng thời gian suy trình độ từ lịch sử luyện (BR-HT-32). */
    private static final Duration HISTORY_WINDOW = Duration.ofDays(30);

    private final UserAccountService users;
    private final LessonQueryService lessons;
    private final Clock clock;

    @Override
    public LearnerLevel currentLevel(UUID userId) {
        UserAccountView user = users.findById(userId).orElseThrow(() -> new BusinessException(ErrorCode.UNAUTHORIZED));
        if (user.cefrLevel() != null) {
            return new LearnerLevel(user.cefrLevel(), LearnerLevel.Source.CHOSEN);
        }
        return lessons.mostPracticedLevel(userId, clock.instant().minus(HISTORY_WINDOW))
                .map(level -> new LearnerLevel(level, LearnerLevel.Source.HISTORY))
                .orElseGet(() -> new LearnerLevel(DEFAULT_LEVEL, LearnerLevel.Source.DEFAULT));
    }
}
