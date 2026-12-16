package com.lingualoop.backend.lesson.controller;

import java.util.List;
import java.util.UUID;

import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.lingualoop.backend.common.response.ApiResponse;
import com.lingualoop.backend.lesson.dto.response.TopicResponse;
import com.lingualoop.backend.lesson.dto.response.TopicRowResponse;
import com.lingualoop.backend.lesson.service.LessonQueryService;
import com.lingualoop.backend.security.CurrentUserId;
import com.lingualoop.backend.security.Role;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/topics")
@RequiredArgsConstructor
public class TopicController {

    private final LessonQueryService lessonQueryService;

    @GetMapping
    public ApiResponse<List<TopicResponse>> getTopics(@CurrentUserId UUID userId, Authentication authentication) {
        return ApiResponse.ok(lessonQueryService.getTopics(userId, canSeeEmptyTopics(authentication)));
    }

    @GetMapping("/{id}")
    public ApiResponse<TopicRowResponse> getTopic(@CurrentUserId UUID userId, @PathVariable UUID id,
            Authentication authentication) {
        return ApiResponse.ok(lessonQueryService.getTopic(id, userId, canSeeEmptyTopics(authentication)));
    }

    /** Giáo viên và quản trị viên cần chọn được cả chủ đề Chưa hiển thị (BR-CD-04, AC-CD-05). */
    private static boolean canSeeEmptyTopics(Authentication authentication) {
        if (authentication == null) {
            return false;
        }
        String teacher = Role.TEACHER.authority();
        String admin = Role.ADMIN.authority();
        return authentication.getAuthorities().stream()
                .anyMatch(a -> teacher.equals(a.getAuthority()) || admin.equals(a.getAuthority()));
    }
}
