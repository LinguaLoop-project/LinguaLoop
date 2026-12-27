package com.lingualoop.backend.tutor.live;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Duration;

import org.junit.jupiter.api.Test;

import com.google.genai.types.EndSensitivity;
import com.lingualoop.backend.config.GeminiLiveProperties;
import com.lingualoop.backend.config.GeminiProperties;

class GeminiLiveTokenIssuerTest {

    @Test
    void httpOptions_configuredTimeout_isUsedAndKeepsV1alpha() {
        GeminiProperties props = new GeminiProperties("key", "text-model", null, Duration.ofSeconds(7));

        var options = GeminiLiveTokenIssuer.httpOptions(props);

        assertThat(options.timeout()).contains(7_000);
        assertThat(options.apiVersion()).contains("v1alpha");
    }

    @Test
    void liveConfig_speechRecognition_isHintedToEnglishAndVietnamese() {
        var issuer = new GeminiLiveTokenIssuer(new GeminiProperties("key", "text-model", null, Duration.ofSeconds(7)),
                new GeminiLiveProperties("live-model", ""), java.time.Clock.systemUTC());

        var config = issuer.liveConfig(new LiveTokenIssuer.LiveSpec("prompt", GeminiLiveTokenIssuer.tools(), Duration.ofMinutes(1), false));

        var hints = config.inputAudioTranscription().orElseThrow().languageHints().orElseThrow();
        assertThat(hints.languageCodes().orElseThrow()).containsExactly("en-US", "vi-VN");
    }

    @Test
    void liveConfig_voiceActivityDetection_waitsThroughThinkingPausesAndConsecutiveSentences() {
        var issuer = new GeminiLiveTokenIssuer(new GeminiProperties("key", "text-model", null, Duration.ofSeconds(7)),
                new GeminiLiveProperties("live-model", ""), java.time.Clock.systemUTC());

        var config = issuer.liveConfig(
                new LiveTokenIssuer.LiveSpec("prompt", GeminiLiveTokenIssuer.tools(), Duration.ofMinutes(1), false));

        var vad = config.realtimeInputConfig().orElseThrow().automaticActivityDetection().orElseThrow();
        assertThat(vad.endOfSpeechSensitivity().orElseThrow().knownEnum())
                .isEqualTo(EndSensitivity.Known.END_SENSITIVITY_LOW);
        assertThat(vad.silenceDurationMs().orElseThrow())
                .isEqualTo(GeminiLiveTokenIssuer.END_OF_SPEECH_SILENCE_MS)
                .isGreaterThanOrEqualTo(1_500);
    }
}
