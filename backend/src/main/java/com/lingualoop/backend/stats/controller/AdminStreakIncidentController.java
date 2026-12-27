package com.lingualoop.backend.stats.controller;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import com.lingualoop.backend.common.response.ApiResponse;
import com.lingualoop.backend.security.CurrentUserId;
import com.lingualoop.backend.stats.repository.StreakIncidentRepository.Incident;
import com.lingualoop.backend.stats.service.StreakIncidentService;

import lombok.RequiredArgsConstructor;

/** Quản trị viên đánh dấu và bỏ đánh dấu ngày sự cố (UC-NK-04). */
@RestController
@RequestMapping("/admin/streak-incidents")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
class AdminStreakIncidentController {

    private final StreakIncidentService service;

    record IncidentRequest(LocalDate day, String note) {
    }

    @GetMapping
    ApiResponse<List<Incident>> list() {
        return ApiResponse.ok(service.list());
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    ApiResponse<Incident> add(@CurrentUserId UUID adminId, @RequestBody IncidentRequest request) {
        return ApiResponse.ok(service.add(adminId, request.day(), request.note()));
    }

    @DeleteMapping("/{day}")
    ApiResponse<Void> remove(@PathVariable LocalDate day) {
        service.remove(day);
        return ApiResponse.ok(null);
    }
}
