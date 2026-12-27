package com.lingualoop.backend.aichat.gemini;

import java.time.Duration;
import java.util.List;
import java.util.Map;

import com.google.genai.types.FunctionDeclaration;
import com.google.genai.types.Schema;
import com.google.genai.types.Type;
import com.lingualoop.backend.aichat.dto.LessonChatStyle;
import com.lingualoop.backend.aichat.gemini.LessonChatAi.Lesson;
import com.lingualoop.backend.tutor.live.LiveTokenIssuer.LiveSpec;

/**
 * Cấu hình Gemini Live cho gia sư giọng nói của Thực hành với AI theo bài: lời nhắc, ba tool và thời hạn token. Tên tool
 * phải khớp với {@link LessonChatPrompts#live} và với bộ điều khiển phía trình duyệt.
 */
public final class LessonChatLive {

    /** Token sống lâu hơn trần 15 phút của phiên (BR-AI-11) một chút, vì giờ chỉ bắt đầu tính khi gia sư nói câu đầu. */
    public static final Duration TOKEN_LIFETIME = Duration.ofMinutes(17);

    private LessonChatLive() {
    }

    public static LiveSpec spec(Lesson lesson, LessonChatStyle style, int maxQuestions) {
        return new LiveSpec(LessonChatPrompts.live(lesson, style, maxQuestions), tools(), TOKEN_LIFETIME, true);
    }

    public static List<FunctionDeclaration> tools() {
        return List.of(
                declaration("next_question",
                        "Ghi lại câu hỏi (hoặc lời mời người học nói) mà bạn sắp hỏi. Gọi trước khi đọc, mỗi câu một lần.",
                        Map.of(
                                "question", string("Câu hỏi hoặc lời mời nói bằng tiếng Anh", null),
                                "sentence", integerParam("Số của câu trong lời thoại (số trong ngoặc vuông) mà câu hỏi "
                                        + "liên quan nhất; bỏ trống nếu không gắn với câu cụ thể")),
                        "question"),
                declaration("give_feedback",
                        "Ghi lại câu trả lời của người học cho câu hỏi hiện tại cùng nhận xét và câu hỏi tiếp theo. Gọi MỘT "
                                + "lần ngay sau khi họ trả lời, trước khi bạn nói.",
                        Map.of(
                                "answer", string("Điều người học vừa nói, giữ nguyên lỗi", null),
                                "feedback", string("Nhận xét tiếng Việt 2-3 câu so với lời thoại", null),
                                "better", string("Một câu tiếng Anh tự nhiên hơn", null),
                                "next_question", string("Đúng câu hỏi tiếp theo bạn sắp hỏi, tiếng Anh; bỏ trống ở lượt cuối", null),
                                "sentence", integerParam("Số của câu trong lời thoại mà câu hỏi tiếp theo liên quan nhất; "
                                        + "bỏ trống nếu không gắn với câu cụ thể")),
                        "answer", "feedback", "better"),
                declaration("play_clip",
                        "Phát lại đoạn video của một câu trong lời thoại cho người học nghe. Chỉ trả về khi đoạn đã phát xong; "
                                + "sau đó hãy hỏi về đoạn vừa nghe.",
                        Map.of("sentence", integerParam("Số của câu trong lời thoại (số trong ngoặc vuông)")), "sentence"),
                declaration("end_session",
                        "Kết thúc phiên khi đã đủ số câu hỏi hoặc người học muốn dừng.",
                        Map.of("reason", string("Lý do kết thúc", List.of("completed", "learner_exit"))), "reason"));
    }

    private static Schema integerParam(String description) {
        return Schema.builder().type(Type.Known.INTEGER).description(description).build();
    }

    private static Schema string(String description, List<String> values) {
        Schema.Builder property = Schema.builder().type(Type.Known.STRING).description(description);
        if (values != null) {
            property.enum_(values);
        }
        return property.build();
    }

    private static FunctionDeclaration declaration(String name, String description, Map<String, Schema> properties,
            String... required) {
        return FunctionDeclaration.builder()
                .name(name)
                .description(description)
                .parameters(Schema.builder().type(Type.Known.OBJECT).properties(properties).required(required))
                .build();
    }
}
