package com.lingualoop.backend.lesson.service;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import com.lingualoop.backend.lesson.dto.response.LessonDetailResponse;
import com.lingualoop.backend.lesson.dto.response.LessonSuggestionResponse;
import com.lingualoop.backend.lesson.dto.response.LessonSummaryResponse;
import com.lingualoop.backend.lesson.dto.response.LibraryOverviewResponse;
import com.lingualoop.backend.lesson.dto.response.SentenceResponse;
import com.lingualoop.backend.lesson.dto.response.TopicResponse;
import com.lingualoop.backend.lesson.dto.response.TopicRowResponse;
import com.lingualoop.backend.lesson.enums.LessonState;

public interface LessonQueryService {

    default List<TopicResponse> getTopics(UUID userId) {
        return getTopics(userId, false);
    }

    /**
     * Danh sách chủ đề. {@code includeEmpty = false} lọc bỏ chủ đề chưa có bài học thư viện đã xuất bản cho học viên
     * (BR-CD-04); {@code true} trả đủ mọi chủ đề cho giáo viên/quản trị viên khi soạn bài (AC-CD-05).
     */
    List<TopicResponse> getTopics(UUID userId, boolean includeEmpty);

    default TopicRowResponse getTopic(UUID topicId, UUID userId) {
        return getTopic(topicId, userId, false);
    }

    TopicRowResponse getTopic(UUID topicId, UUID userId, boolean includeEmpty);

    /**
     * Tìm bài trong thư viện.
     *
     * @param cefrLevel một hoặc nhiều mức CEFR cách nhau dấu phẩy
     * @param state     lọc theo tiến độ của {@code userId}; null = không lọc
     */
    default Page<LessonSummaryResponse> searchLessons(String q, UUID topicId, String cefrLevel, Boolean free,
                                              LessonState state, UUID userId, Pageable pageable) {
        return searchLessons(q, topicId, cefrLevel, free, null, state, userId, pageable);
    }

    Page<LessonSummaryResponse> searchLessons(String q, UUID topicId, String cefrLevel, Boolean free,
                                      Integer maxDuration, LessonState state, UUID userId, Pageable pageable);

    LibraryOverviewResponse getOverview(UUID userId);

    /**
     * Một bài chưa từng luyện nghe chép để gợi ý khi người học không còn gì để ôn: mức CEFR thấp trước, rồi bài nhiều lượt
     * xem. Rỗng nếu người học đã luyện mọi bài họ xem được.
     */
    Optional<LessonSuggestionResponse> suggestDictationLesson(UUID userId, boolean userPro, String level);

    /**
     * Một bài chưa từng luyện Shadowing để gợi ý: bài đã luyện nghe chép đứng trước, rồi mức CEFR thấp và nhiều lượt xem.
     * Rỗng nếu người học đã luyện Shadowing mọi bài họ xem được.
     */
    Optional<LessonSuggestionResponse> suggestShadowingLesson(UUID userId, boolean userPro, String level);

    /**
     * Cấp độ hiện tại của người học (BR-HT-32): mức CEFR xuất hiện nhiều nhất trong các bài họ đã luyện Nghe chép hoặc
     * Shadowing từ {@code since}, bằng nhau thì mức thấp hơn. Rỗng nếu chưa luyện bài nào từ mốc đó.
     */
    Optional<String> mostPracticedLevel(UUID userId, Instant since);

    LessonDetailResponse getLessonDetail(UUID lessonId, UUID userId);

    List<SentenceResponse> getSentences(UUID lessonId, UUID userId);
}
