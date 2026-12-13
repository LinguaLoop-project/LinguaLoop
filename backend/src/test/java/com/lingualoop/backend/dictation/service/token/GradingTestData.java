package com.lingualoop.backend.dictation.service.token;

/** Dựng SentenceTokenService cho test ở package khác (Impl là package-private). */
public final class GradingTestData {

    private GradingTestData() {
    }

    public static SentenceTokenService tokenService() {
        return new SentenceTokenServiceImpl();
    }
}
