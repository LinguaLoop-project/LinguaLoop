package com.lingualoop.backend.aichat.gemini;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;

import org.junit.jupiter.api.Test;

import com.lingualoop.backend.aichat.dto.LessonChatStyle;
import com.lingualoop.backend.level.domain.LevelGuidance;

/** Nội dung lời nhắc của gia sư: trải đều nội dung, tránh câu đã hỏi và lời AI theo trình độ học viên (BR-AI-25, BR-AI-26). */
class LessonChatPromptsTest {

    private static LessonChatAi.Lesson lesson(String learnerLevel, List<String> earlier) {
        return new LessonChatAi.Lesson("Morning", "B1", "[1] I woke up early.\n[2] Then I went to work.", learnerLevel, earlier);
    }

    @Test
    void textPrompt_walksTheVideoInOrderAndNamesTheQuestionLimit_AC_AI_34() {
        String prompt = LessonChatPrompts.system(lesson("B1", List.of()), 8);

        assertThat(prompt).contains("at most 8 questions", "from the beginning to the end", "a later part of the transcript")
                .doesNotContain("ALREADY ASKED");
    }

    @Test
    void textPrompt_listsEarlierQuestionsSoTheyAreNotAskedAgain_AC_AI_34() {
        String prompt = LessonChatPrompts.system(lesson("B1", List.of("Who is talking?", "Where did he go?")), 8);

        assertThat(prompt).contains("ALREADY ASKED", "- Who is talking?", "- Where did he go?");
    }

    @Test
    void livePrompt_spreadsQuestionsAndListsEarlierOnes_AC_AI_34() {
        String prompt = LessonChatPrompts.live(lesson("B1", List.of("Who is talking?")), LessonChatStyle.QA, 8);

        assertThat(prompt).contains("tối đa 8 câu hỏi", "Đi theo thứ tự video, từ đầu đến cuối", "- Who is talking?")
                .contains("Nếu đã đủ 8 lượt");
    }

    @Test
    void levelGuide_differsBetweenA2AndC1AndUsesTheLearnerLevelNotTheLessonLevel_AC_AI_35() {
        String a2 = LessonChatPrompts.live(lesson("A2", List.of()), LessonChatStyle.QA, 8);
        String c1 = LessonChatPrompts.live(lesson("C1", List.of()), LessonChatStyle.QA, 8);

        assertThat(a2).contains("Trình độ của người học: A2", "Trình độ của bài: B1", "MỘT từ vượt trình độ")
                .doesNotContain("hàm ý");
        assertThat(c1).contains("Trình độ của người học: C1", "hàm ý").doesNotContain("MỘT từ vượt trình độ");
        assertThat(LessonChatPrompts.system(lesson("A2", List.of()), 8)).contains("Learner level: A2");
    }

    @Test
    void levelGuide_groupsLevelsAndFallsBackToA1_AC_AI_35() {
        assertThat(LevelGuidance.forChat("B1")).isEqualTo(LevelGuidance.forChat("B1")).contains("Mức B1-B2");
        assertThat(LevelGuidance.forChat("B2")).contains("Mức B1-B2");
        assertThat(LevelGuidance.forChat(null)).contains("Mức A1-A2").contains("(A1)");
        assertThat(LevelGuidance.forChat("zz")).contains("Mức A1-A2");
        assertThat(LevelGuidance.forTutor("A1")).contains("đơn giản");
        assertThat(LevelGuidance.forFeedback("C2")).contains("C2").doesNotContain("đơn giản");
    }

    @Test
    void openAndReply_askForTheSentenceNumberOfTheNextQuestion_AC_AI_36() {
        assertThat(LessonChatPrompts.open()).contains("\"sentence\"");
        assertThat(LessonChatPrompts.reply(List.of(), "A man.", false)).contains("nextSentence", "LATER part");
        assertThat(LessonChatPrompts.reply(List.of(), "A man.", true)).contains("leave \"nextQuestion\" empty");
    }

    @Test
    void transcriptLimit_isWideEnoughForAFifteenMinuteVideoWithNumbering() {
        assertThat(LessonChatPrompts.MAX_TRANSCRIPT_CHARS).isGreaterThanOrEqualTo(20_000);
    }
}
