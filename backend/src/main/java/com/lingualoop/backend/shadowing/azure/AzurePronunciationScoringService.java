package com.lingualoop.backend.shadowing.azure;

import java.io.IOException;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.ByteBuffer;
import java.nio.ByteOrder;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.ArrayList;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.lingualoop.backend.common.exception.BusinessException;
import com.lingualoop.backend.common.exception.ErrorCode;
import com.lingualoop.backend.config.AzureSpeechProperties;

import lombok.extern.slf4j.Slf4j;

/**
 * Chấm phát âm bằng Azure Speech Short Audio REST API (Pronunciation Assessment, mức âm vị, IPA, en-US,
 * hỗ trợ tối đa 30 giây theo BR-SHADOW-03). Dùng chung {@link HttpClient} để tái sử dụng kết nối TLS/HTTP
 * keep-alive thay vì mở lại kết nối WebSocket cho từng lượt chấm.
 */
@Slf4j
@Service
class AzurePronunciationScoringService implements PronunciationScoringService {

    private static final String LOCALE = "en-US";
    private static final String ENDPOINT_PATH =
            "/speech/recognition/conversation/cognitiveservices/v1?language=" + LOCALE + "&format=detailed";
    private static final Duration CONNECT_TIMEOUT = Duration.ofSeconds(5);
    /** Quá thời gian này mà Azure chưa trả lời thì coi như dịch vụ lỗi (kết nối treo không giữ luồng mãi). */
    private static final Duration REQUEST_TIMEOUT = Duration.ofSeconds(20);
    private static final ObjectMapper JSON = new ObjectMapper();
    private static final HttpClient SHARED_CLIENT = HttpClient.newBuilder()
            .connectTimeout(CONNECT_TIMEOUT)
            .build();

    private final AzureSpeechProperties properties;
    private final String baseUrl;
    private final HttpClient httpClient;

    @Autowired
    AzurePronunciationScoringService(AzureSpeechProperties properties) {
        this(properties, null, SHARED_CLIENT);
    }

    AzurePronunciationScoringService(AzureSpeechProperties properties, String baseUrl, HttpClient httpClient) {
        this.properties = properties;
        this.baseUrl = baseUrl;
        this.httpClient = httpClient;
    }

    @Override
    public PronunciationAssessment assess(byte[] wav, String referenceText) {
        if (!properties.configured()) {
            log.error("Azure Speech chưa cấu hình (AZURE_SPEECH_KEY trống)");
            throw new BusinessException(ErrorCode.SHADOWING_SCORING_UNAVAILABLE);
        }
        try {
            byte[] canonicalWav = wrapPcmAsWav(WavPcm.extract(wav));
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(endpointUri())
                    .timeout(REQUEST_TIMEOUT)
                    .header("Ocp-Apim-Subscription-Key", properties.key())
                    .header("Content-Type", "audio/wav; codecs=audio/pcm; samplerate=16000")
                    .header("Accept", "application/json")
                    .header("Pronunciation-Assessment", encodeAssessmentHeader(referenceText))
                    .POST(HttpRequest.BodyPublishers.ofByteArray(canonicalWav))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            int status = response.statusCode();
            if (status == 429) {
                log.warn("Azure Speech quá tải (HTTP 429)");
                throw new BusinessException(ErrorCode.SHADOWING_SCORING_BUSY);
            }
            if (status == 401 || status == 403) {
                log.error("Azure Speech từ chối xác thực (HTTP {}): kiểm tra AZURE_SPEECH_KEY/REGION", status);
                throw new BusinessException(ErrorCode.SHADOWING_SCORING_UNAVAILABLE);
            }
            if (status >= 400) {
                log.error("Azure chấm phát âm lỗi HTTP {}: {}", status, truncate(response.body()));
                throw new BusinessException(ErrorCode.SHADOWING_SCORING_UNAVAILABLE);
            }
            return parseAssessment(response.body());
        } catch (BusinessException e) {
            throw e;
        } catch (IOException | RuntimeException e) {
            log.error("Azure chấm phát âm lỗi", e);
            throw new BusinessException(ErrorCode.SHADOWING_SCORING_UNAVAILABLE);
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw new BusinessException(ErrorCode.SHADOWING_SCORING_UNAVAILABLE);
        }
    }

    private URI endpointUri() {
        String root = (baseUrl != null && !baseUrl.isBlank())
                ? baseUrl
                : "https://" + properties.region() + ".stt.speech.microsoft.com";
        if (root.endsWith("/")) {
            root = root.substring(0, root.length() - 1);
        }
        return URI.create(root + ENDPOINT_PATH);
    }

    static String encodeAssessmentHeader(String referenceText) throws IOException {
        Map<String, Object> params = new LinkedHashMap<>();
        params.put("ReferenceText", referenceText);
        params.put("GradingSystem", "HundredMark");
        params.put("Granularity", "Phoneme");
        params.put("Dimension", "Comprehensive");
        params.put("EnableMiscue", true);
        params.put("EnableProsodyAssessment", true);
        // IPA (θ, ð, ʃ…) thay cho SAPI mặc định (th, dh, sh…) để chuyển được sang bảng phonemes.
        params.put("PhonemeAlphabet", "IPA");
        params.put("NBestPhonemeCount", 5); // ứng viên âm để biết người học đọc gần âm nào
        return Base64.getEncoder().encodeToString(JSON.writeValueAsBytes(params));
    }

    /** Đóng gói PCM 16kHz 16-bit mono thành WAV 44-byte chuẩn để loại bỏ chunk lạ hoặc header luồng 0xFFFFFFFF. */
    static byte[] wrapPcmAsWav(byte[] pcm) {
        int dataSize = pcm.length;
        byte[] wav = new byte[44 + dataSize];
        ByteBuffer buf = ByteBuffer.wrap(wav).order(ByteOrder.LITTLE_ENDIAN);
        buf.put((byte) 'R').put((byte) 'I').put((byte) 'F').put((byte) 'F');
        buf.putInt(36 + dataSize);
        buf.put((byte) 'W').put((byte) 'A').put((byte) 'V').put((byte) 'E');
        buf.put((byte) 'f').put((byte) 'm').put((byte) 't').put((byte) ' ');
        buf.putInt(16);          // PCM chunk size
        buf.putShort((short) 1); // PCM format
        buf.putShort((short) 1); // mono
        buf.putInt(16_000);      // sample rate
        buf.putInt(32_000);      // byte rate (16000 * 1 * 16/8)
        buf.putShort((short) 2); // block align
        buf.putShort((short) 16);// bits per sample
        buf.put((byte) 'd').put((byte) 'a').put((byte) 't').put((byte) 'a');
        buf.putInt(dataSize);
        System.arraycopy(pcm, 0, wav, 44, dataSize);
        return wav;
    }

    static PronunciationAssessment parseAssessment(String json) {
        if (json == null || json.isBlank()) {
            throw new BusinessException(ErrorCode.SHADOWING_SCORING_UNAVAILABLE);
        }
        try {
            JsonNode root = JSON.readTree(json);
            String status = root.path("RecognitionStatus").asText("");
            if ("NoMatch".equals(status) || "InitialSilenceTimeout".equals(status) || "BabbleTimeout".equals(status)) {
                throw new BusinessException(ErrorCode.SHADOWING_NO_SPEECH);
            }
            if (!"Success".equals(status)) {
                log.error("Azure trả RecognitionStatus không mong đợi: {}", status);
                throw new BusinessException(ErrorCode.SHADOWING_SCORING_UNAVAILABLE);
            }
            JsonNode nBest = root.path("NBest");
            if (!nBest.isArray() || nBest.isEmpty()) {
                throw new BusinessException(ErrorCode.SHADOWING_NO_SPEECH);
            }
            JsonNode best = nBest.get(0);
            JsonNode overall = best.has("PronunciationAssessment") ? best.path("PronunciationAssessment") : best;
            Double prosody = overall.has("ProsodyScore") && !overall.get("ProsodyScore").isNull()
                    ? overall.get("ProsodyScore").asDouble()
                    : null;
            String recognized = best.path("Display").asText(root.path("DisplayText").asText(""));
            return new PronunciationAssessment(
                    recognized,
                    overall.path("PronScore").asDouble(0),
                    overall.path("AccuracyScore").asDouble(0),
                    overall.path("FluencyScore").asDouble(0),
                    overall.path("CompletenessScore").asDouble(0),
                    prosody,
                    parseWordsNode(nBest));
        } catch (BusinessException e) {
            throw e;
        } catch (IOException e) {
            throw new IllegalStateException("Không đọc được JSON kết quả chấm của Azure", e);
        }
    }

    /** Đọc {@code NBest[0].Words[]} trong JSON Azure (hỗ trợ cả dạng REST phẳng lẫn dạng SDK lồng {@code PronunciationAssessment}). */
    static List<PronunciationAssessment.WordResult> parseWords(String json) {
        if (json == null || json.isBlank()) {
            return List.of();
        }
        try {
            return parseWordsNode(JSON.readTree(json).path("NBest"));
        } catch (IOException e) {
            throw new IllegalStateException("Không đọc được JSON kết quả chấm của Azure", e);
        }
    }

    private static List<PronunciationAssessment.WordResult> parseWordsNode(JsonNode best) {
        List<PronunciationAssessment.WordResult> words = new ArrayList<>();
        if (!best.isArray() || best.isEmpty()) {
            return words;
        }
        for (JsonNode wordNode : best.get(0).path("Words")) {
            JsonNode assessment = wordNode.has("PronunciationAssessment")
                    ? wordNode.path("PronunciationAssessment")
                    : wordNode;
            List<PronunciationAssessment.PhonemeResult> phonemes = new ArrayList<>();
            for (JsonNode phoneNode : wordNode.path("Phonemes")) {
                JsonNode phoneAssessment = phoneNode.has("PronunciationAssessment")
                        ? phoneNode.path("PronunciationAssessment")
                        : phoneNode;
                List<PronunciationAssessment.Candidate> candidates = new ArrayList<>();
                for (JsonNode candidate : phoneAssessment.path("NBestPhonemes")) {
                    candidates.add(new PronunciationAssessment.Candidate(
                            candidate.path("Phoneme").asText(), candidate.path("Score").asDouble(0)));
                }
                phonemes.add(new PronunciationAssessment.PhonemeResult(
                        phoneNode.path("Phoneme").asText(),
                        phoneAssessment.path("AccuracyScore").asDouble(0), candidates));
            }
            words.add(new PronunciationAssessment.WordResult(
                    wordNode.path("Word").asText(),
                    assessment.path("AccuracyScore").asDouble(0),
                    PronunciationAssessment.ErrorType.fromAzure(assessment.path("ErrorType").asText(null)),
                    phonemes));
        }
        return words;
    }

    private static String truncate(String body) {
        if (body == null) {
            return "";
        }
        return body.length() <= 300 ? body : body.substring(0, 300) + "...";
    }
}
