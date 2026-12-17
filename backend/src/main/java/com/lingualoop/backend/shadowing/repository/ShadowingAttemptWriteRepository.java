package com.lingualoop.backend.shadowing.repository;

import java.math.BigDecimal;
import java.sql.Array;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Types;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.springframework.jdbc.core.ConnectionCallback;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Repository;

import lombok.RequiredArgsConstructor;

/**
 * Ghi một lượt Shadowing (kèm toàn bộ từ và âm vị) bằng tối đa 3 lệnh SQL tĩnh thay vì chèn tuần tự từng dòng qua
 * Hibernate {@code IDENTITY}, giúp giảm số vòng mạng tới PostgreSQL từ hàng chục lần xuống 3 lần.
 */
@Repository
@RequiredArgsConstructor
public class ShadowingAttemptWriteRepository {

    private static final String INSERT_ATTEMPT_SQL = """
            INSERT INTO sentence_attempts
                (user_id, sentence_id, mode, total_score, azure_score,
                 accuracy_score, fluency_score, completeness_score, prosody_score, duration_ms)
            VALUES (?, ?, 'shadowing', ?, ?, ?, ?, ?, ?, ?)
            RETURNING id
            """;

    private static final String INSERT_WORDS_SQL = """
            INSERT INTO sentence_attempt_words
                (attempt_id, position, expected_word, actual_word, outcome, accuracy_score)
            SELECT ?, u.pos, u.expected_word, u.actual_word, u.outcome, u.accuracy_score
            FROM unnest(?::smallint[], ?::text[], ?::text[], ?::text[], ?::numeric[])
                 AS u(pos, expected_word, actual_word, outcome, accuracy_score)
            RETURNING position, id
            """;

    private static final String INSERT_PHONEMES_SQL = """
            INSERT INTO sentence_attempt_phonemes
                (attempt_word_id, position, azure_symbol, target_phoneme_id,
                 heard_phoneme_id, alt_phoneme_id, accuracy_score)
            SELECT u.attempt_word_id, u.pos, u.azure_symbol, u.target_id,
                   u.heard_id, u.alt_id, u.accuracy_score
            FROM unnest(?::bigint[], ?::smallint[], ?::text[], ?::smallint[],
                        ?::smallint[], ?::smallint[], ?::numeric[])
                 AS u(attempt_word_id, pos, azure_symbol, target_id, heard_id, alt_id, accuracy_score)
            """;

    private final JdbcTemplate jdbc;

    public record AttemptRow(
            UUID userId,
            UUID sentenceId,
            BigDecimal totalScore,
            BigDecimal azureScore,
            BigDecimal accuracyScore,
            BigDecimal fluencyScore,
            BigDecimal completenessScore,
            BigDecimal prosodyScore,
            int durationMs) {
    }

    public record WordRow(
            int position,
            String expectedWord,
            String actualWord,
            String outcome,
            BigDecimal accuracyScore,
            List<PhonemeRow> phonemes) {
        public WordRow {
            phonemes = phonemes == null ? List.of() : List.copyOf(phonemes);
        }
    }

    public record PhonemeRow(
            int position,
            String azureSymbol,
            Short targetPhonemeId,
            Short heardPhonemeId,
            Short altPhonemeId,
            BigDecimal accuracyScore) {
    }

    public long insertAttempt(AttemptRow attempt, List<WordRow> words) {
        Long attemptId = jdbc.execute((ConnectionCallback<Long>) conn -> {
            long id;
            try (PreparedStatement ps = conn.prepareStatement(INSERT_ATTEMPT_SQL)) {
                ps.setObject(1, attempt.userId());
                ps.setObject(2, attempt.sentenceId());
                ps.setBigDecimal(3, attempt.totalScore());
                ps.setBigDecimal(4, attempt.azureScore());
                ps.setBigDecimal(5, attempt.accuracyScore());
                ps.setBigDecimal(6, attempt.fluencyScore());
                ps.setBigDecimal(7, attempt.completenessScore());
                if (attempt.prosodyScore() == null) {
                    ps.setNull(8, Types.NUMERIC);
                } else {
                    ps.setBigDecimal(8, attempt.prosodyScore());
                }
                ps.setInt(9, attempt.durationMs());
                try (ResultSet rs = ps.executeQuery()) {
                    if (!rs.next()) {
                        throw new IllegalStateException("Không nhận được id sau khi lưu sentence_attempts");
                    }
                    id = rs.getLong(1);
                }
            }

            if (words.isEmpty()) {
                return id;
            }

            Map<Integer, Long> wordIdByPosition = insertWords(conn, id, words);
            insertPhonemes(conn, words, wordIdByPosition);
            return id;
        });
        if (attemptId == null) {
            throw new IllegalStateException("Không lưu được lượt shadowing");
        }
        return attemptId;
    }

    private static Map<Integer, Long> insertWords(java.sql.Connection conn, long attemptId, List<WordRow> words)
            throws java.sql.SQLException {
        int n = words.size();
        Short[] positions = new Short[n];
        String[] expected = new String[n];
        String[] actual = new String[n];
        String[] outcomes = new String[n];
        BigDecimal[] scores = new BigDecimal[n];
        for (int i = 0; i < n; i++) {
            WordRow w = words.get(i);
            positions[i] = (short) w.position();
            expected[i] = w.expectedWord();
            actual[i] = w.actualWord();
            outcomes[i] = w.outcome();
            scores[i] = w.accuracyScore();
        }

        Array posArr = conn.createArrayOf("int2", positions);
        Array expArr = conn.createArrayOf("text", expected);
        Array actArr = conn.createArrayOf("text", actual);
        Array outArr = conn.createArrayOf("text", outcomes);
        Array scoreArr = conn.createArrayOf("numeric", scores);
        try (PreparedStatement ps = conn.prepareStatement(INSERT_WORDS_SQL)) {
            ps.setLong(1, attemptId);
            ps.setArray(2, posArr);
            ps.setArray(3, expArr);
            ps.setArray(4, actArr);
            ps.setArray(5, outArr);
            ps.setArray(6, scoreArr);
            Map<Integer, Long> ids = new HashMap<>(n * 2);
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    ids.put(rs.getInt(1), rs.getLong(2));
                }
            }
            return ids;
        } finally {
            freeQuietly(posArr, expArr, actArr, outArr, scoreArr);
        }
    }

    private static void insertPhonemes(java.sql.Connection conn, List<WordRow> words,
            Map<Integer, Long> wordIdByPosition) throws java.sql.SQLException {
        int total = 0;
        for (WordRow w : words) {
            total += w.phonemes().size();
        }
        if (total == 0) {
            return;
        }

        Long[] wordIds = new Long[total];
        Short[] positions = new Short[total];
        String[] symbols = new String[total];
        Short[] targetIds = new Short[total];
        Short[] heardIds = new Short[total];
        Short[] altIds = new Short[total];
        BigDecimal[] scores = new BigDecimal[total];

        int idx = 0;
        for (WordRow w : words) {
            Long wordId = wordIdByPosition.get(w.position());
            for (PhonemeRow p : w.phonemes()) {
                wordIds[idx] = wordId;
                positions[idx] = (short) p.position();
                symbols[idx] = p.azureSymbol();
                targetIds[idx] = p.targetPhonemeId();
                heardIds[idx] = p.heardPhonemeId();
                altIds[idx] = p.altPhonemeId();
                scores[idx] = p.accuracyScore();
                idx++;
            }
        }

        Array wordIdArr = conn.createArrayOf("int8", wordIds);
        Array posArr = conn.createArrayOf("int2", positions);
        Array symArr = conn.createArrayOf("text", symbols);
        Array targetArr = conn.createArrayOf("int2", targetIds);
        Array heardArr = conn.createArrayOf("int2", heardIds);
        Array altArr = conn.createArrayOf("int2", altIds);
        Array scoreArr = conn.createArrayOf("numeric", scores);
        try (PreparedStatement ps = conn.prepareStatement(INSERT_PHONEMES_SQL)) {
            ps.setArray(1, wordIdArr);
            ps.setArray(2, posArr);
            ps.setArray(3, symArr);
            ps.setArray(4, targetArr);
            ps.setArray(5, heardArr);
            ps.setArray(6, altArr);
            ps.setArray(7, scoreArr);
            ps.executeUpdate();
        } finally {
            freeQuietly(wordIdArr, posArr, symArr, targetArr, heardArr, altArr, scoreArr);
        }
    }

    private static void freeQuietly(Array... arrays) {
        for (Array arr : arrays) {
            if (arr != null) {
                try {
                    arr.free();
                } catch (java.sql.SQLException ignored) {
                    // Driver đã tự giải phóng mảng khi đóng statement
                }
            }
        }
    }
}
