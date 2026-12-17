package com.lingualoop.backend.shadowing.azure;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.http.HttpClient;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.List;
import java.util.concurrent.atomic.AtomicReference;

import org.junit.jupiter.api.Test;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.lingualoop.backend.common.exception.BusinessException;
import com.lingualoop.backend.common.exception.ErrorCode;
import com.lingualoop.backend.config.AzureSpeechProperties;
import com.lingualoop.backend.shadowing.azure.PronunciationAssessment.ErrorType;
import com.lingualoop.backend.support.WavTestData;
import com.sun.net.httpserver.HttpServer;

class AzurePronunciationScoringServiceTest {

    private static final ObjectMapper JSON = new ObjectMapper();

    @Test
    void parseWords_readsWordsPhonemesAndErrorTypes() {
        String json = """
                {"NBest":[{"Words":[
                  {"Word":"hello","PronunciationAssessment":{"AccuracyScore":91.0,"ErrorType":"None"},
                   "Phonemes":[{"Phoneme":"h","PronunciationAssessment":{"AccuracyScore":99}},
                               {"Phoneme":"oʊ","PronunciationAssessment":{"AccuracyScore":80.5}}]},
                  {"Word":"the","PronunciationAssessment":{"AccuracyScore":0,"ErrorType":"Omission"},"Phonemes":[]},
                  {"Word":"uh","PronunciationAssessment":{"AccuracyScore":0,"ErrorType":"Insertion"}},
                  {"Word":"world","PronunciationAssessment":{"AccuracyScore":40,"ErrorType":"Mispronunciation"}}
                ]}]}""";

        List<PronunciationAssessment.WordResult> words = AzurePronunciationScoringService.parseWords(json);

        assertThat(words).extracting(PronunciationAssessment.WordResult::word)
                .containsExactly("hello", "the", "uh", "world");
        assertThat(words).extracting(PronunciationAssessment.WordResult::errorType)
                .containsExactly(ErrorType.NONE, ErrorType.OMISSION, ErrorType.INSERTION, ErrorType.MISPRONUNCIATION);
        assertThat(words.get(0).phonemes()).extracting(PronunciationAssessment.PhonemeResult::symbol)
                .containsExactly("h", "oʊ");
        assertThat(words.get(0).phonemes().get(1).accuracyScore()).isEqualTo(80.5);
        assertThat(words.get(2).phonemes()).isEmpty();
    }

    @Test
    void parseWords_readsNBestPhonemesMeasuredFromAzure() {
        // Rút gọn từ JSON Azure thật khi đọc "iv" với lời mẫu "if" (en-US, NBestPhonemeCount = 5)
        String json = """
                {"NBest":[{"Words":[{"Word":"if","PronunciationAssessment":{"AccuracyScore":100.0,"ErrorType":"None"},
                  "Phonemes":[
                   {"Phoneme":"ɪ","PronunciationAssessment":{"AccuracyScore":100.0,"NBestPhonemes":[
                      {"Phoneme":"ɪ","Score":100.0},{"Phoneme":"eɪ","Score":46.0}]}},
                   {"Phoneme":"v","PronunciationAssessment":{"AccuracyScore":100.0,"NBestPhonemes":[
                      {"Phoneme":"v","Score":100.0},{"Phoneme":"f","Score":43.0}]}}]}]}]}""";

        PronunciationAssessment.PhonemeResult v = AzurePronunciationScoringService.parseWords(json).get(0).phonemes().get(1);

        assertThat(v.symbol()).isEqualTo("v");
        assertThat(v.alternatives()).extracting(PronunciationAssessment.Candidate::symbol).containsExactly("v", "f");
        assertThat(v.alternatives().get(1).score()).isEqualTo(43.0);
    }

    @Test
    void parseAssessment_readsFlatRestResponseWithProsodyAndIpaPhonemes() {
        String restJson = """
                {"RecognitionStatus":"Success","DisplayText":"Hello world.","NBest":[{
                  "Display":"Hello world.",
                  "PronScore":84.2,"AccuracyScore":88.0,"FluencyScore":82.0,"CompletenessScore":100.0,"ProsodyScore":79.5,
                  "Words":[
                    {"Word":"hello","AccuracyScore":92.0,"ErrorType":"None",
                     "Phonemes":[
                       {"Phoneme":"h","AccuracyScore":95.0,"NBestPhonemes":[{"Phoneme":"h","Score":95.0}]},
                       {"Phoneme":"oʊ","AccuracyScore":81.0,"NBestPhonemes":[{"Phoneme":"oʊ","Score":81.0},{"Phoneme":"ɔ","Score":44.0}]}
                     ]}
                  ]}]}""";

        PronunciationAssessment result = AzurePronunciationScoringService.parseAssessment(restJson);

        assertThat(result.recognizedText()).isEqualTo("Hello world.");
        assertThat(result.pronunciationScore()).isEqualTo(84.2);
        assertThat(result.accuracyScore()).isEqualTo(88.0);
        assertThat(result.fluencyScore()).isEqualTo(82.0);
        assertThat(result.completenessScore()).isEqualTo(100.0);
        assertThat(result.prosodyScore()).isEqualTo(79.5);
        assertThat(result.words()).hasSize(1);
        assertThat(result.words().get(0).phonemes()).extracting(PronunciationAssessment.PhonemeResult::symbol)
                .containsExactly("h", "oʊ");
        assertThat(result.words().get(0).phonemes().get(1).alternatives()).hasSize(2);
    }

    @Test
    void parseAssessment_noSpeechStatusesThrowNoSpeechError() {
        for (String status : List.of("NoMatch", "InitialSilenceTimeout", "BabbleTimeout")) {
            String json = "{\"RecognitionStatus\":\"" + status + "\"}";
            assertThatThrownBy(() -> AzurePronunciationScoringService.parseAssessment(json))
                    .isInstanceOfSatisfying(BusinessException.class,
                            e -> assertThat(e.getErrorCode()).isEqualTo(ErrorCode.SHADOWING_NO_SPEECH));
        }
        assertThatThrownBy(() -> AzurePronunciationScoringService.parseAssessment(
                "{\"RecognitionStatus\":\"Success\",\"NBest\":[]}"))
                .isInstanceOfSatisfying(BusinessException.class,
                        e -> assertThat(e.getErrorCode()).isEqualTo(ErrorCode.SHADOWING_NO_SPEECH));
    }

    @Test
    void assess_callsRestEndpointWithPronunciationHeaderAndHandlesStatusCodes() throws Exception {
        AtomicReference<String> capturedHeader = new AtomicReference<>();
        AtomicReference<String> capturedKey = new AtomicReference<>();
        AtomicReference<byte[]> capturedBody = new AtomicReference<>();
        AtomicReference<Integer> responseStatus = new AtomicReference<>(200);
        AtomicReference<String> responseBody = new AtomicReference<>("""
                {"RecognitionStatus":"Success","NBest":[{
                  "Display":"Hello","PronScore":90.0,"AccuracyScore":92.0,"FluencyScore":88.0,"CompletenessScore":100.0,
                  "Words":[{"Word":"hello","AccuracyScore":92.0,"ErrorType":"None","Phonemes":[]}]}]}""");

        HttpServer server = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        server.createContext("/speech/recognition/conversation/cognitiveservices/v1", exchange -> {
            capturedHeader.set(exchange.getRequestHeaders().getFirst("Pronunciation-Assessment"));
            capturedKey.set(exchange.getRequestHeaders().getFirst("Ocp-Apim-Subscription-Key"));
            capturedBody.set(exchange.getRequestBody().readAllBytes());
            byte[] out = responseBody.get().getBytes(StandardCharsets.UTF_8);
            exchange.sendResponseHeaders(responseStatus.get(), out.length);
            try (OutputStream os = exchange.getResponseBody()) {
                os.write(out);
            }
        });
        server.start();
        try {
            String baseUrl = "http://127.0.0.1:" + server.getAddress().getPort();
            var service = new AzurePronunciationScoringService(
                    new AzureSpeechProperties("test-key", "southeastasia"), baseUrl, HttpClient.newHttpClient());

            PronunciationAssessment result = service.assess(WavTestData.valid(1_000), "Hello");
            assertThat(result.accuracyScore()).isEqualTo(92.0);
            assertThat(result.prosodyScore()).isNull();
            assertThat(capturedKey.get()).isEqualTo("test-key");
            assertThat(capturedBody.get()).startsWith('R', 'I', 'F', 'F');

            JsonNode pa = JSON.readTree(Base64.getDecoder().decode(capturedHeader.get()));
            assertThat(pa.path("ReferenceText").asText()).isEqualTo("Hello");
            assertThat(pa.path("PhonemeAlphabet").asText()).isEqualTo("IPA");
            assertThat(pa.path("EnableProsodyAssessment").asBoolean()).isTrue();
            assertThat(pa.path("NBestPhonemeCount").asInt()).isEqualTo(5);

            responseStatus.set(429);
            responseBody.set("Too Many Requests");
            assertThatThrownBy(() -> service.assess(WavTestData.valid(1_000), "Hello"))
                    .isInstanceOfSatisfying(BusinessException.class,
                            e -> assertThat(e.getErrorCode()).isEqualTo(ErrorCode.SHADOWING_SCORING_BUSY));

            responseStatus.set(500);
            responseBody.set("Server Error");
            assertThatThrownBy(() -> service.assess(WavTestData.valid(1_000), "Hello"))
                    .isInstanceOfSatisfying(BusinessException.class,
                            e -> assertThat(e.getErrorCode()).isEqualTo(ErrorCode.SHADOWING_SCORING_UNAVAILABLE));
        } finally {
            server.stop(0);
        }
    }

    @Test
    void parseWords_toleratesMissingOrEmptyJson() {
        assertThat(AzurePronunciationScoringService.parseWords(null)).isEmpty();
        assertThat(AzurePronunciationScoringService.parseWords(" ")).isEmpty();
        assertThat(AzurePronunciationScoringService.parseWords("{}")).isEmpty();
    }

    @Test
    void unknownErrorType_isTreatedAsNone() {
        assertThat(ErrorType.fromAzure("UnexpectedBreak")).isEqualTo(ErrorType.NONE);
        assertThat(ErrorType.fromAzure(null)).isEqualTo(ErrorType.NONE);
    }

    @Test
    void withoutKey_reportsScoringUnavailableInsteadOfCrashing() {
        var service = new AzurePronunciationScoringService(new AzureSpeechProperties("", "southeastasia"));

        assertThatThrownBy(() -> service.assess(new byte[100], "hello"))
                .isInstanceOfSatisfying(BusinessException.class,
                        e -> assertThat(e.getErrorCode()).isEqualTo(ErrorCode.SHADOWING_SCORING_UNAVAILABLE));
    }
}
