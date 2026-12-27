package com.lingualoop.backend.credit.controller;

import java.util.LinkedHashMap;
import java.util.Map;
import java.util.UUID;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.lingualoop.backend.common.response.ApiResponse;
import com.lingualoop.backend.credit.service.CreditService;
import com.lingualoop.backend.credit.dto.CreditBalance;
import com.lingualoop.backend.security.CurrentUserId;

import lombok.RequiredArgsConstructor;

@RestController
@RequestMapping("/credits")
@RequiredArgsConstructor
public class CreditController {

    private final CreditService creditService;

    @GetMapping("/balance")
    public ApiResponse<CreditBalance> balance(@CurrentUserId UUID userId) {
        return ApiResponse.ok(creditService.balanceOf(userId));
    }

    /** Credit mỗi đơn vị của từng tính năng, để hiển thị giá trước khi dùng (BR-GA-06). Khóa là mã tính năng. */
    @GetMapping("/prices")
    public ApiResponse<Map<String, Integer>> prices() {
        Map<String, Integer> prices = new LinkedHashMap<>();
        creditService.prices().forEach((feature, credits) -> prices.put(feature.dbValue(), credits));
        return ApiResponse.ok(prices);
    }
}
