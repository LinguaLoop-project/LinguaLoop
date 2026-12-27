package com.lingualoop.backend.level.domain;

import com.lingualoop.backend.level.service.LearnerLevelService;

/**
 * Lời dặn về cách nói cho từng mức CEFR, dùng chung cho các lời nhắc AI (BR-AI-26). Mức lấy từ
 * {@link LearnerLevelService}; giá trị lạ hoặc rỗng được xem như A1 để lời AI luôn dễ hiểu hơn là quá khó.
 */
public final class LevelGuidance {

    private LevelGuidance() {
    }

    /** Nhóm mức: A1-A2, B1-B2, C1-C2. */
    enum Band {
        A, B, C
    }

    static Band band(String level) {
        if (level != null && level.length() == 2) {
            return switch (level.charAt(0)) {
                case 'B', 'b' -> Band.B;
                case 'C', 'c' -> Band.C;
                default -> Band.A;
            };
        }
        return Band.A;
    }

    /** Mức hợp lệ để ghi vào lời nhắc; không hợp lệ thì A1. */
    public static String normalise(String level) {
        if (level != null && level.strip().toUpperCase(java.util.Locale.ROOT).matches("[ABC][12]")) {
            return level.strip().toUpperCase(java.util.Locale.ROOT);
        }
        return "A1";
    }

    /**
     * Cách hỏi, giải thích và dùng tiếng Việt của gia sư khi trò chuyện theo bài. Từ khó của bài vẫn được dùng; câu hỏi
     * chỉ về nội dung video.
     */
    public static String forChat(String level) {
        String shown = normalise(level);
        String common = "Ngôn ngữ theo trình độ người học (" + shown + "), nội dung theo bài: từ và cấu trúc bạn tự đặt phải "
                + "hợp trình độ này, còn câu hỏi vẫn chỉ về nội dung video. Từ khó của chính bài học vẫn được dùng. "
                + "Câu mẫu \"nói hay hơn\" ngang trình độ người học hoặc cao hơn một chút. ";
        return switch (band(shown)) {
            case A -> common + "Mức A1-A2: câu ngắn, từ thông dụng, hỏi chi tiết cụ thể, có thể cho lựa chọn (\"Is it A or "
                    + "B?\"). Mỗi câu hỏi không quá MỘT từ vượt trình độ, và từ đó phải kèm nghĩa ngắn bằng tiếng Việt. "
                    + "Giải thích đơn giản, ít thuật ngữ, dùng tiếng Việt hỗ trợ khi cần.";
            case B -> common + "Mức B1-B2: hỏi lý do, trình tự sự việc, suy luận đơn giản. Chỉ dùng tiếng Việt khi người học "
                    + "không hiểu.";
            case C -> common + "Mức C1-C2: hỏi quan điểm, hàm ý, cách diễn đạt tự nhiên. Gần như chỉ dùng tiếng Việt ở "
                    + "phần nhận xét.";
        };
    }

    /** Độ phức tạp khi gia sư phát âm giải thích; câu đang học và từ cần luyện giữ nguyên. */
    public static String forTutor(String level) {
        String shown = normalise(level);
        return switch (band(shown)) {
            case A -> "Người học ở mức " + shown + ": giải thích thật đơn giản, ít thuật ngữ ngữ âm, ví dụ ngắn; câu tiếng "
                    + "Anh bạn tự đặt thêm chỉ dùng từ thông dụng.";
            case B -> "Người học ở mức " + shown + ": giải thích rõ ràng, dùng thuật ngữ ngữ âm cơ bản khi cần; câu tiếng "
                    + "Anh bạn tự đặt thêm ở mức trung bình.";
            case C -> "Người học ở mức " + shown + ": có thể giải thích ngắn gọn, dùng thuật ngữ ngữ âm và ví dụ tự nhiên, "
                    + "phong phú hơn.";
        };
    }

    /** Cách diễn đạt nhận xét tiếng Việt của Shadowing; điểm và ngưỡng không đổi. */
    public static String forFeedback(String level) {
        String shown = normalise(level);
        return switch (band(shown)) {
            case A -> "Người học ở mức " + shown + ": viết tiếng Việt thật đơn giản, ít thuật ngữ, tránh từ chuyên môn.";
            case B -> "Người học ở mức " + shown + ": viết rõ ràng, được dùng một vài thuật ngữ phát âm thông dụng.";
            case C -> "Người học ở mức " + shown + ": viết ngắn gọn, được dùng thuật ngữ phát âm khi cần.";
        };
    }
}
