package com.lingualoop.backend.tutor.entity;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.lingualoop.backend.tutor.domain.AttemptTarget;
import com.lingualoop.backend.tutor.domain.SessionOutcome;
import com.lingualoop.backend.tutor.domain.TutorThresholds;
import com.lingualoop.backend.tutor.domain.WordStatus;
import com.lingualoop.backend.tutor.entity.TutorSession.WordSeed;

/** Chuyển trạng thái của Phiên gia sư (không cần DB): từ luyện, Lượt chấm, lạc đề, kết thúc. */
class TutorSessionTest {

    private static final Instant T0 = Instant.parse("2026-10-21T08:00:00Z");

    private static WordSeed seed(String word, double before) {
        return new WordSeed(word, word.toLowerCase(), (short) 1, before);
    }

    private static TutorSession session(WordSeed... seeds) {
        return TutorSession.open(UUID.randomUUID(), 7L, T0, List.of(seeds));
    }

    // --- tạo và vòng đời ---

    @Test
    void open_wordList_startsOnFirstWord() {
        TutorSession s = session(seed("think", 40), seed("this", 30));

        assertThat(s.getWords()).extracting(TutorSessionWord::getWord).containsExactly("think", "this");
        assertThat(s.getWords()).extracting(w -> (int) w.getPosition()).containsExactly(0, 1);
        assertThat(s.currentWord()).get().extracting(TutorSessionWord::getWord).isEqualTo("think");
        assertThat(s.open()).isTrue();
    }

    @Test
    void open_emptyList_isAllowedWithNoCurrentWord() {
        TutorSession s = session();

        assertThat(s.currentWord()).isEmpty();
        assertThatThrownBy(() -> s.prepareAttempt(AttemptTarget.WORD)).hasMessageContaining("switch_word");
    }

    @Test
    void expireIfOverdue_notStartedWithin15Seconds_isConnectFailed_AC_AI_14() {
        TutorSession s = session(seed("think", 40));

        s.expireIfOverdue(T0.plusSeconds(14));
        assertThat(s.open()).isTrue();

        s.expireIfOverdue(T0.plusSeconds(TutorThresholds.START_TIMEOUT_SECONDS));
        assertThat(s.getOutcome()).isEqualTo(SessionOutcome.CONNECT_FAILED);
        assertThat(s.getEndedAt()).isEqualTo(T0.plusSeconds(15)); // thời điểm hết hạn, không phải lúc quét
    }

    @Test
    void markStarted_startedSession_notClosedByStartTimeoutAndReportedOnce_AC_AI_14() {
        TutorSession s = session(seed("think", 40));

        assertThat(s.markStarted(T0.plusSeconds(3))).isTrue();
        assertThat(s.markStarted(T0.plusSeconds(4))).isFalse();
        s.expireIfOverdue(T0.plusSeconds(600));

        assertThat(s.open()).isTrue();
        assertThat(s.getStartedAt()).isEqualTo(T0.plusSeconds(3));
    }

    @Test
    void expireIfOverdue_atMaxPlusGrace_timesOutAndStaysEnded_AC_AI_20() {
        TutorSession s = session(seed("think", 40));
        s.markStarted(T0.plusSeconds(3));
        Instant deadline = T0.plusSeconds(3 + TutorThresholds.SESSION_MAX_SECONDS + TutorThresholds.SESSION_GRACE_SECONDS);

        s.expireIfOverdue(deadline.minusMillis(1));
        assertThat(s.open()).isTrue();

        s.expireIfOverdue(deadline);
        assertThat(s.getOutcome()).isEqualTo(SessionOutcome.TIMEOUT);
        assertThat(s.getEndedAt()).isEqualTo(deadline);

        s.expireIfOverdue(deadline.plusSeconds(60)); // gọi lại không đổi kết quả
        assertThat(s.getOutcome()).isEqualTo(SessionOutcome.TIMEOUT);
        assertThat(s.getEndedAt()).isEqualTo(deadline);
        assertThatThrownBy(() -> s.prepareAttempt(AttemptTarget.SENTENCE)).isInstanceOf(IllegalStateException.class);
    }

    @Test
    void markStarted_unstartedSession_becomesCharged_AC_AI_14() {
        TutorSession s = session(seed("think", 40));

        assertThat(s.charged()).isFalse();
        s.markStarted(T0);
        assertThat(s.charged()).isTrue();
    }

    @Test
    void change_finishedSession_isRejected_AC_AI_20() {
        TutorSession s = session(seed("think", 40));
        s.end(SessionOutcome.LEARNER_EXIT, T0);

        assertThatThrownBy(() -> s.end(SessionOutcome.COMPLETED, T0)).hasMessageContaining("đã kết thúc");
        assertThatThrownBy(() -> s.markStarted(T0)).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> s.switchTo("think", () -> seed("think", 40))).isInstanceOf(IllegalStateException.class);
        assertThatThrownBy(() -> s.logTopic(true)).isInstanceOf(IllegalStateException.class);
    }

    // --- đổi từ ---

    @Test
    void switchTo_wordNotInList_addsItAtTheEnd_AC_AI_15() {
        TutorSession s = session(seed("think", 40));

        TutorSessionWord word = s.switchTo("sing", () -> seed("sing", 90));

        assertThat(word.getPosition()).isEqualTo((short) 1);
        assertThat(s.getCurrentPosition()).isEqualTo((short) 1);
        assertThat(s.getWords()).hasSize(2);
    }

    @Test
    void switchTo_backAndForthOnUnfinishedWord_keepsAttempts_AC_AI_15() {
        TutorSession s = session(seed("think", 40), seed("this", 30));
        s.recordWordAttempt(50); // think: 1 lượt, chưa đạt

        s.switchTo("this", () -> seed("this", 30));
        TutorSessionWord back = s.switchTo("think", () -> seed("think", 40));

        assertThat(back.getAttempts()).isEqualTo((short) 1); // không lách được giới hạn bằng cách đổi qua đổi lại
    }

    @Test
    void switchTo_exhaustedWord_givesNewAttemptsAndPassedWordStaysPassed_AC_AI_16() {
        TutorSession s = session(seed("think", 40), seed("this", 30));
        for (int i = 0; i < 3; i++) {
            s.recordWordAttempt(50);
        }
        TutorSessionWord think = s.getWords().get(0);
        assertThat(think.getStatus()).isEqualTo(WordStatus.NEEDS_PRACTICE);

        s.switchTo("think", () -> seed("think", 40));
        assertThat(think.getAttempts()).isZero();
        assertThat(think.getStatus()).isEqualTo(WordStatus.PENDING);

        s.recordWordAttempt(95);
        s.switchTo("think", () -> seed("think", 40));
        assertThat(think.getStatus()).isEqualTo(WordStatus.PASSED);
        assertThat(think.getAttempts()).isZero();
    }

    // --- Lượt chấm ---

    @Test
    void recordWordAttempt_pass_marksWordAndPointsToNextPending_AC_AI_16() {
        TutorSession s = session(seed("think", 40), seed("this", 30));

        TutorSession.WordAttempt attempt = s.recordWordAttempt(TutorThresholds.PASS_SCORE);

        assertThat(attempt.passed()).isTrue();
        assertThat(attempt.attemptNumber()).isEqualTo(1);
        assertThat(attempt.word().getStatus()).isEqualTo(WordStatus.PASSED);
        assertThat(attempt.nextPending()).get().extracting(TutorSessionWord::getWordKey).isEqualTo("this");
    }

    @Test
    void recordWordAttempt_thirdFailure_exhaustsWordAndFourthIsRejected_AC_AI_16() {
        TutorSession s = session(seed("think", 40));

        s.recordWordAttempt(50);
        s.recordWordAttempt(55);
        TutorSession.WordAttempt third = s.recordWordAttempt(52);

        assertThat(third.passed()).isFalse();
        assertThat(third.word().getStatus()).isEqualTo(WordStatus.NEEDS_PRACTICE);
        assertThat(third.nextPending()).isEmpty();
        assertThatThrownBy(() -> s.prepareAttempt(AttemptTarget.WORD)).hasMessageContaining("hết 3 lượt");
    }

    @Test
    void recordWordAttempt_manyAttempts_keepsBestScoreAndCountsEvery_AC_AI_16() {
        TutorSession s = session(seed("think", 40));

        s.recordWordAttempt(70);
        s.recordWordAttempt(60);
        TutorSessionWord word = s.getWords().get(0);

        assertThat(word.best()).isEqualTo(70.0);
        assertThat(word.getAttempts()).isEqualTo((short) 2);
    }

    @Test
    void recordSentenceAttempt_manyAttempts_areCappedWithoutTouchingWordResults_AC_AI_17() {
        TutorSession s = session(seed("think", 40));

        assertThat(s.recordSentenceAttempt()).isEqualTo(1);
        assertThat(s.recordSentenceAttempt()).isEqualTo(2);
        assertThat(s.recordSentenceAttempt()).isEqualTo(3);

        assertThatThrownBy(() -> s.prepareAttempt(AttemptTarget.SENTENCE)).hasMessageContaining("cả câu");
        assertThat(s.getWords().get(0).getAttempts()).isZero();
    }

    // --- lạc đề ---

    @Test
    void recordTurn_offTopicStreak_countsInARowAndOnTopicResetsIt_AC_AI_19() {
        TutorSession s = session(seed("think", 40));

        assertThat(s.logTopic(false)).isEqualTo(1);
        assertThat(s.logTopic(false)).isEqualTo(2);
        assertThat(s.logTopic(true)).isZero();
        assertThat(s.logTopic(false)).isEqualTo(1);
    }
}
