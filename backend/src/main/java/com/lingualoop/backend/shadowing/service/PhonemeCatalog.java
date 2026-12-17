package com.lingualoop.backend.shadowing.service;

import java.util.HashMap;
import java.util.List;
import java.util.Map;

import org.springframework.stereotype.Service;

import com.lingualoop.backend.shadowing.entity.Phoneme;
import com.lingualoop.backend.shadowing.repository.PhonemeRepository;

import lombok.RequiredArgsConstructor;

/**
 * Bộ nhớ đệm danh mục 44 âm vị tham chiếu (bảng {@code phonemes} nạp cố định bởi Flyway, không thay đổi khi chạy).
 * Tránh phải truy vấn lặp {@code SELECT * FROM phonemes} hai lần trong mỗi lượt chấm Shadowing.
 */
@Service
@RequiredArgsConstructor
class PhonemeCatalog {

    private record Snapshot(
            Map<String, Short> idsBySymbol,
            Map<Short, String> symbolById,
            Map<String, Phoneme> bySymbol) {
    }

    private final PhonemeRepository repository;
    private volatile Snapshot cached;

    Map<String, Short> idsBySymbol() {
        return snapshot().idsBySymbol();
    }

    Map<Short, String> symbolById() {
        return snapshot().symbolById();
    }

    Map<String, Phoneme> bySymbol() {
        return snapshot().bySymbol();
    }

    private Snapshot snapshot() {
        Snapshot current = cached;
        if (current != null) {
            return current;
        }
        synchronized (this) {
            current = cached;
            if (current != null) {
                return current;
            }
            List<Phoneme> all = repository.findAll();
            Map<String, Short> ids = new HashMap<>(all.size() * 2);
            Map<Short, String> symbols = new HashMap<>(all.size() * 2);
            Map<String, Phoneme> entities = new HashMap<>(all.size() * 2);
            for (Phoneme p : all) {
                ids.put(p.getSymbol(), p.getId());
                symbols.put(p.getId(), p.getSymbol());
                entities.put(p.getSymbol(), p);
            }
            current = new Snapshot(Map.copyOf(ids), Map.copyOf(symbols), Map.copyOf(entities));
            cached = current;
            return current;
        }
    }
}
