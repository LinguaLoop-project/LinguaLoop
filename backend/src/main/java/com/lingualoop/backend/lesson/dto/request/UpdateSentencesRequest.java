package com.lingualoop.backend.lesson.dto.request;

import java.util.List;
import java.util.UUID;

public record UpdateSentencesRequest(List<SentenceEdit> sentences, List<UUID> deletedIds, List<NewSentence> added) {

    public UpdateSentencesRequest {
        sentences = sentences == null ? List.of() : List.copyOf(sentences);
        deletedIds = deletedIds == null ? List.of() : List.copyOf(deletedIds);
        added = added == null ? List.of() : List.copyOf(added);
    }

    public record SentenceEdit(UUID id, String textEn, String textVi, Integer startMs, Integer endMs) {
    }

    public record NewSentence(String key, String textEn, String textVi, Integer startMs, Integer endMs) {
    }
}
