package com.lingualoop.backend.lesson.repository;

import java.time.Instant;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import com.lingualoop.backend.lesson.entity.Lesson;

import jakarta.persistence.LockModeType;

@Repository
public interface LessonRepository extends JpaRepository<Lesson, UUID>, JpaSpecificationExecutor<Lesson> {

    /** Số bài của một chủ đề. */
    interface TopicCount {
        UUID getTopicId();

        long getTotal();
    }

    /** Số câu của một bài (đọc từ view v_lesson_sentence_counts). */
    interface SentenceCount {
        UUID getLessonId();

        long getSentenceCount();
    }

    /** Số câu đã có ít nhất một lượt của người học, theo bài và chế độ. */
    interface AttemptedCount {
        UUID getLessonId();

        String getMode();

        long getAttempted();
    }

    /** Chỉ trả bài còn hiển thị cho học viên: thư viện chung, đã xuất bản, chưa xoá mềm. */
    @EntityGraph(attributePaths = "topic")
    @Query("""
            SELECT l FROM Lesson l
            WHERE l.id = :id AND l.kind = 'library'
              AND l.status = com.lingualoop.backend.lesson.enums.LessonStatus.PUBLISHED
              AND l.deletedAt IS NULL""")
    Optional<Lesson> findVisibleById(@Param("id") UUID id);

    /** Giáo viên đã có bài khác (chưa xóa) cùng tiêu đề, không phân biệt chữ hoa, chữ thường (BR-BH-08). */
    @Query("""
            SELECT COUNT(l) > 0 FROM Lesson l
            WHERE l.ownerId = :ownerId AND lower(l.title) = lower(:title) AND l.deletedAt IS NULL""")
    boolean existsActiveTitle(@Param("ownerId") UUID ownerId, @Param("title") String title);

    /** Như {@link #existsActiveTitle} nhưng bỏ qua chính bài {@code lessonId} (sửa hoặc khôi phục bài). */
    @Query("""
            SELECT COUNT(l) > 0 FROM Lesson l
            WHERE l.ownerId = :ownerId AND lower(l.title) = lower(:title) AND l.deletedAt IS NULL
              AND l.id <> :lessonId""")
    boolean existsOtherActiveTitle(@Param("ownerId") UUID ownerId, @Param("title") String title,
            @Param("lessonId") UUID lessonId);

    /** Bài thư viện chưa xóa đang giữ video (BR-BH-18); cùng điều kiện với chỉ mục {@code uq_lessons_library_video}. */
    @Query("""
            SELECT l FROM Lesson l
            WHERE l.youtubeId = :youtubeId AND l.kind = 'library' AND l.deletedAt IS NULL""")
    Optional<Lesson> findActiveByVideo(@Param("youtubeId") String youtubeId);

    /** Làm mới ngày cập nhật của bài sau khi sửa câu (trigger {@code set_updated_at} đặt giá trị). */
    @Modifying
    @Query(value = "UPDATE lessons SET updated_at = now() WHERE id = :id", nativeQuery = true)
    int touch(@Param("id") UUID id);

    /** Khóa dòng bài tới hết transaction, để hai thao tác đổi trạng thái không chen nhau. */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT l FROM Lesson l WHERE l.id = :id")
    Optional<Lesson> lockById(@Param("id") UUID id);

    @Query("""
            SELECT COUNT(l) FROM Lesson l
            WHERE l.topic.id = :topicId AND l.kind = 'library'
              AND l.status = com.lingualoop.backend.lesson.enums.LessonStatus.PUBLISHED AND l.deletedAt IS NULL""")
    long countVisibleByTopic(@Param("topicId") UUID topicId);

    @Query("""
            SELECT l.topic.id AS topicId, COUNT(l) AS total
            FROM Lesson l
            WHERE l.kind = 'library' AND l.status = com.lingualoop.backend.lesson.enums.LessonStatus.PUBLISHED
              AND l.deletedAt IS NULL
            GROUP BY l.topic.id""")
    List<TopicCount> countVisibleGroupByTopic();

    @Query(value = """
            SELECT lesson_id AS lessonId, sentence_count AS sentenceCount
            FROM v_lesson_sentence_counts
            WHERE lesson_id IN (:lessonIds)""", nativeQuery = true)
    List<SentenceCount> findSentenceCounts(@Param("lessonIds") Collection<UUID> lessonIds);

    /** {@code perTopic} bài xem nhiều nhất của mỗi chủ đề, trong một truy vấn. */
    @Query(value = """
            SELECT x.*
            FROM (
                SELECT l.*, row_number() OVER (
                           PARTITION BY l.topic_id ORDER BY l.view_count DESC, l.id) AS rn
                FROM lessons l
                WHERE l.kind = 'library' AND l.status = 'published' AND l.deleted_at IS NULL
            ) x
            WHERE x.rn <= :perTopic
            ORDER BY x.topic_id, x.rn""", nativeQuery = true)
    List<Lesson> findTopPopularPerTopic(@Param("perTopic") int perTopic);

    @Query("""
            SELECT l FROM Lesson l
            WHERE l.topic.id = :topicId AND l.id <> :excludeLessonId AND l.kind = 'library'
              AND l.status = com.lingualoop.backend.lesson.enums.LessonStatus.PUBLISHED AND l.deletedAt IS NULL
            ORDER BY l.viewCount DESC""")
    List<Lesson> findRelatedLessons(@Param("topicId") UUID topicId,
                                    @Param("excludeLessonId") UUID excludeLessonId, Pageable pageable);

    // ---- Tiến độ của người học, tính từ sentence_attempts ----

    /** Số câu (chưa xoá) đã có ít nhất một lượt của người học, theo bài và chế độ. */
    @Query(nativeQuery = true, value = """
            SELECT s.lesson_id AS "lessonId", a.mode AS "mode", COUNT(DISTINCT a.sentence_id) AS "attempted"
            FROM sentence_attempts a
            JOIN sentences s ON s.id = a.sentence_id AND s.deleted_at IS NULL
            WHERE a.user_id = :userId AND s.lesson_id IN (:lessonIds)
            GROUP BY s.lesson_id, a.mode""")
    List<AttemptedCount> countAttemptedSentences(@Param("userId") UUID userId,
            @Param("lessonIds") Collection<UUID> lessonIds);

    /** Bài đã có ít nhất một lượt làm của người học. */
    @Query(nativeQuery = true, value = """
            SELECT DISTINCT s.lesson_id
            FROM sentence_attempts a
            JOIN sentences s ON s.id = a.sentence_id
            WHERE a.user_id = :userId""")
    List<UUID> findAttemptedLessonIds(@Param("userId") UUID userId);

    /**
     * Bài đã hoàn thành: ở CẢ HAI chế độ (Nghe chép và Shadowing), mọi câu chưa xoá của bài đều có ít nhất một
     * lượt. Xong một chế độ thì bài vẫn là "Đang học". Bài không có câu không bao giờ hoàn thành.
     */
    @Query(nativeQuery = true, value = """
            WITH user_lessons AS (
                SELECT DISTINCT s.lesson_id
                FROM sentence_attempts a
                JOIN sentences s ON s.id = a.sentence_id
                WHERE a.user_id = :userId
            ),
            totals AS (
                SELECT s.lesson_id, count(*) AS total_cnt
                FROM sentences s
                JOIN user_lessons ul ON ul.lesson_id = s.lesson_id
                WHERE s.deleted_at IS NULL
                GROUP BY s.lesson_id
            ),
            attempted AS (
                SELECT s.lesson_id, a.mode, count(DISTINCT s.id) AS done_cnt
                FROM sentence_attempts a
                JOIN sentences s ON s.id = a.sentence_id AND s.deleted_at IS NULL
                WHERE a.user_id = :userId AND a.mode IN ('dictation', 'shadowing')
                GROUP BY s.lesson_id, a.mode
            )
            SELECT t.lesson_id
            FROM totals t
            JOIN attempted ad ON ad.lesson_id = t.lesson_id AND ad.mode = 'dictation' AND ad.done_cnt = t.total_cnt
            JOIN attempted asw ON asw.lesson_id = t.lesson_id AND asw.mode = 'shadowing' AND asw.done_cnt = t.total_cnt
            WHERE t.total_cnt > 0""")
    List<UUID> findCompletedLessonIds(@Param("userId") UUID userId);

    /** Một bài gợi ý cho người học: id, tên, mức CEFR và số câu. */
    interface SuggestedLesson {
        UUID getId();

        String getTitle();

        String getCefrLevel();

        long getSentenceCount();
    }

    /**
     * Bài chưa từng luyện nghe chép để gợi ý, đúng cấp độ trước, rồi cấp gần nhất thấp hơn, cao hơn, rồi bài nhiều lượt xem trước. Bỏ bài Pro khi người học
     * dùng gói Free và bài chưa có câu nào.
     */
    @Query(nativeQuery = true, value = """
            WITH practiced AS (
                SELECT DISTINCT s.lesson_id
                FROM sentence_attempts a
                JOIN sentences s ON s.id = a.sentence_id
                WHERE a.user_id = :userId AND a.mode = 'dictation'
            ),
            picked AS (
                SELECT l.id, l.title, l.cefr_level
                FROM lessons l
                WHERE l.kind = 'library' AND l.status = 'published' AND l.deleted_at IS NULL
                  AND (NOT l.is_pro OR :userPro)
                  AND EXISTS (SELECT 1 FROM sentences s WHERE s.lesson_id = l.id AND s.deleted_at IS NULL)
                  AND NOT EXISTS (SELECT 1 FROM practiced p WHERE p.lesson_id = l.id)
                ORDER BY sign(strpos('A1A2B1B2C1C2', l.cefr_level) - strpos('A1A2B1B2C1C2', :level)) > 0,
                         abs(strpos('A1A2B1B2C1C2', l.cefr_level) - strpos('A1A2B1B2C1C2', :level)),
                         l.view_count DESC, l.created_at, l.id
                LIMIT 1
            )
            SELECT p.id AS id, p.title AS title, p.cefr_level AS cefrLevel,
                   (SELECT count(*) FROM sentences s WHERE s.lesson_id = p.id AND s.deleted_at IS NULL) AS sentenceCount
            FROM picked p""")
    List<SuggestedLesson> findUnpracticedDictationLesson(@Param("userId") UUID userId, @Param("userPro") boolean userPro,
            @Param("level") String level);

    /**
     * Bài chưa từng luyện Shadowing để gợi ý. Bài người học đã luyện nghe chép đứng trước (nghe rồi mới nói), sau đó tới
     * cấp độ gần học viên nhất rồi bài nhiều lượt xem. Bỏ bài Pro khi người học dùng gói Free và bài chưa có câu nào.
     */
    @Query(nativeQuery = true, value = """
            WITH practiced AS (
                SELECT DISTINCT s.lesson_id, a.mode
                FROM sentence_attempts a
                JOIN sentences s ON s.id = a.sentence_id
                WHERE a.user_id = :userId AND a.mode IN ('dictation', 'shadowing')
            ),
            picked AS (
                SELECT l.id, l.title, l.cefr_level
                FROM lessons l
                WHERE l.kind = 'library' AND l.status = 'published' AND l.deleted_at IS NULL
                  AND (NOT l.is_pro OR :userPro)
                  AND EXISTS (SELECT 1 FROM sentences s WHERE s.lesson_id = l.id AND s.deleted_at IS NULL)
                  AND NOT EXISTS (SELECT 1 FROM practiced p WHERE p.lesson_id = l.id AND p.mode = 'shadowing')
                ORDER BY EXISTS (SELECT 1 FROM practiced p WHERE p.lesson_id = l.id AND p.mode = 'dictation') DESC,
                         sign(strpos('A1A2B1B2C1C2', l.cefr_level) - strpos('A1A2B1B2C1C2', :level)) > 0,
                         abs(strpos('A1A2B1B2C1C2', l.cefr_level) - strpos('A1A2B1B2C1C2', :level)),
                         l.view_count DESC, l.created_at, l.id
                LIMIT 1
            )
            SELECT p.id AS id, p.title AS title, p.cefr_level AS cefrLevel,
                   (SELECT count(*) FROM sentences s WHERE s.lesson_id = p.id AND s.deleted_at IS NULL) AS sentenceCount
            FROM picked p""")
    List<SuggestedLesson> findUnpracticedShadowingLesson(@Param("userId") UUID userId, @Param("userPro") boolean userPro,
            @Param("level") String level);

    /**
     * Mức CEFR của bài người học luyện nhiều nhất (đếm số bài khác nhau có lượt Nghe chép hoặc Shadowing từ
     * {@code since}); bằng nhau thì mức thấp hơn. Rỗng khi người học chưa luyện bài nào từ mốc đó (BR-HT-32).
     */
    @Query(nativeQuery = true, value = """
            SELECT l.cefr_level
            FROM sentence_attempts a
            JOIN sentences s ON s.id = a.sentence_id
            JOIN lessons l ON l.id = s.lesson_id
            WHERE a.user_id = :userId AND a.created_at >= :since
            GROUP BY l.cefr_level
            ORDER BY count(DISTINCT l.id) DESC, l.cefr_level
            LIMIT 1""")
    List<String> findMostPracticedLevel(@Param("userId") UUID userId, @Param("since") Instant since);

    /** Bài người học làm gần nhất, mới trước (kể cả bài đã hoàn thành). */
    @Query(nativeQuery = true, value = """
            SELECT s.lesson_id
            FROM sentence_attempts a
            JOIN sentences s ON s.id = a.sentence_id
            JOIN lessons l ON l.id = s.lesson_id
            WHERE a.user_id = :userId AND l.kind = 'library' AND l.status = 'published' AND l.deleted_at IS NULL
            GROUP BY s.lesson_id
            ORDER BY max(a.created_at) DESC""")
    List<UUID> findRecentLessonIds(@Param("userId") UUID userId, Pageable pageable);

    /**
     * Bài thư viện chưa xóa, khóa dòng tới hết transaction để giáo viên không sửa câu giữa lúc kiểm điều kiện và lúc
     * đổi trạng thái theo quyết định xử lý báo cáo (UC-XL-04, UC-XL-05).
     */
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("SELECT l FROM Lesson l WHERE l.id = :id AND l.kind = 'library' AND l.deletedAt IS NULL")
    Optional<Lesson> findLibraryForUpdate(@Param("id") UUID id);
}
