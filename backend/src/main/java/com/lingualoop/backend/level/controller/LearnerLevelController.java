package com.lingualoop.backend.level.controller;

import java.util.UUID;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.lingualoop.backend.common.response.ApiResponse;
import com.lingualoop.backend.level.domain.LearnerLevel;
import com.lingualoop.backend.level.service.LearnerLevelService;
import com.lingualoop.backend.security.CurrentUserId;

import lombok.RequiredArgsConstructor;

/** Trình độ đang dùng cho gợi ý của người đang đăng nhập, để giao diện gợi ý bài cùng trình độ (BR-TK-26). */
@RestController
@RequestMapping("/learner-level")
@RequiredArgsConstructor
class LearnerLevelController {

    private final LearnerLevelService levels;

    @GetMapping
    public ApiResponse<LearnerLevel> currentLevel(@CurrentUserId UUID userId) {
        return ApiResponse.ok(levels.currentLevel(userId));
    }
}
