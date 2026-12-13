package com.lingualoop.backend.stats.dto;

import java.util.List;

import com.lingualoop.backend.lesson.dto.LessonStateCounts;
import com.lingualoop.backend.practice.dto.SentenceCountsView;
import com.lingualoop.backend.vocab.dto.VocabStatsView;

/** Trang Thống kê học tập (UC-TH-01). Số liệu theo hoạt động đi theo {@code range}; số liệu hiện trạng thì không. */
public record StatsOverviewView(String range, Streak streak, SentenceCountsView sentences, LessonStateCounts lessons,
        Vocab vocab, Comparison comparison) {

    /**
     * So với khoảng liền trước cùng độ dài (BR-TH-13). Cả record là null với {@code all} hoặc khi khoảng liền trước chưa có lượt
     * luyện nào.
     *
     * @param previousSentences số câu khác nhau đã luyện ở khoảng liền trước
     * @param sentencesDelta    chênh lệch số câu so với khoảng liền trước, âm khi giảm
     */
    public record Comparison(long previousSentences, long sentencesDelta) {
    }

    /**
     * Chuỗi ngày học (BR-TH-02, BR-TH-20 đến BR-TH-25).
     *
     * @param studiedToday hôm nay đã học; false thì giao diện nhắc học để giữ chuỗi
     * @param week         7 ngày của tuần hiện tại từ thứ Hai, true là ngày đã học
     * @param todayIndex   vị trí của hôm nay trong {@code week} (0 là thứ Hai)
     * @param shields      số ngày bảo vệ chuỗi đang có (BR-TH-20)
     * @param weekMarks    trạng thái từng ngày của {@code week}: {@code studied}, {@code protected}, {@code recovered},
     *                     {@code incident} hoặc {@code none}
     * @param totalDays    tổng số ngày đã học, không bao giờ giảm (BR-TH-25)
     * @param lostStreak   chuỗi gần nhất vừa đứt khi chuỗi hiện tại bằng 0, null nếu chưa từng có chuỗi bị đứt
     * @param nextMilestone mốc chuỗi kế tiếp, null khi đã qua mốc cao nhất
     * @param recovery     thẻ học bù đang mở, null khi không có (BR-TH-22)
     */
    public record Streak(int current, int longest, boolean studiedToday, List<Boolean> week, int todayIndex, int shields,
            List<String> weekMarks, int totalDays, Integer lostStreak, Milestone nextMilestone, Recovery recovery) {

        public Streak {
            week = List.copyOf(week);
            weekMarks = List.copyOf(weekMarks);
        }

        /** Chuỗi chưa có ngày bảo vệ, học bù hay ngày sự cố: dùng cho test và nơi chỉ cần số ngày. */
        public Streak(int current, int longest, boolean studiedToday, List<Boolean> week, int todayIndex) {
            this(current, longest, studiedToday, week, todayIndex, 0,
                    week.stream().map(d -> d ? "studied" : "none").toList(), 0, null, null, null);
        }
    }

    /** Mốc chuỗi kế tiếp (7, 30, 100, 365) và số ngày còn thiếu. */
    public record Milestone(int target, int remaining) {
    }

    /**
     * Thẻ "Lấy lại chuỗi" (BR-TH-22).
     *
     * @param lostStreak chuỗi đã đứt cần lấy lại
     * @param done       số câu khác nhau đã luyện hợp lệ trong thời hạn
     * @param required   số câu cần luyện
     * @param deadline   hết hạn học bù
     */
    public record Recovery(int lostStreak, int done, int required, java.time.Instant deadline) {
    }

    /**
     * Học từ vựng: số thẻ theo trạng thái là hiện trạng; số lần trả lời theo khoảng.
     *
     * @param accuracyPercent phần trăm trả lời đúng, null khi chưa trả lời lần nào
     */
    public record Vocab(VocabStatsView.CardCounts cards, long answered, long correct, Integer accuracyPercent) {
    }
}
