package com.lingualoop.backend.lesson.youtube;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.List;
import java.util.Map;

import org.junit.jupiter.api.Test;

import com.lingualoop.backend.common.exception.BusinessException;
import com.lingualoop.backend.common.exception.ErrorCode;
import com.lingualoop.backend.config.LessonImportProperties;

import feign.FeignException;
import feign.Request;
import feign.RetryableException;

/** Lần gọi đầu tới YouTube Data API hay hỏng vì kết nối (hết giờ, 5xx): thử lại trước khi báo lỗi (UC-BH-03 nhánh 6d). */
class YouTubeVideoLookupTest {

    private static final String VIDEO = "dQw4w9WgXcQ";
    private static final Request REQUEST = Request.create(Request.HttpMethod.GET, "https://yt/videos", Map.of(),
            null, StandardCharsets.UTF_8, null);

    private final YouTubeDataClient client = mock(YouTubeDataClient.class);
    private final LessonImportProperties properties = new LessonImportProperties("key", null, null, null, null, null,
            null, null, null, null, null);
    private final YouTubeVideoLookup lookup = new YouTubeVideoLookup(client, properties);

    private static YouTubeVideoListResponse ok() {
        return new YouTubeVideoListResponse(List.of(new YouTubeVideoListResponse.Item(VIDEO,
                new YouTubeVideoListResponse.Snippet("Title", "none"),
                new YouTubeVideoListResponse.ContentDetails("PT3M", null),
                new YouTubeVideoListResponse.Status("public", "processed"))));
    }

    private static RetryableException timeout() {
        return new RetryableException(-1, "Read timed out", Request.HttpMethod.GET, (Long) null, REQUEST);
    }

    private static FeignException status(int code) {
        return FeignException.errorStatus("YouTubeDataClient#videos",
                feign.Response.builder().status(code).reason("x").request(REQUEST).headers(Map.of()).build());
    }

    @Test
    void fetch_firstCallTimesOut_retriesAndSucceeds_AC_BH_23() {
        when(client.videos(anyString(), anyString(), anyString())).thenThrow(timeout()).thenReturn(ok());

        YouTubeVideoInfo info = lookup.fetch(VIDEO);

        assertThat(info.duration()).isEqualTo(Duration.ofMinutes(3));
        verify(client, times(2)).videos(anyString(), anyString(), anyString());
    }

    @Test
    void fetch_serverErrorThenOk_retries_AC_BH_23() {
        when(client.videos(anyString(), anyString(), anyString())).thenThrow(status(503)).thenReturn(ok());

        assertThat(lookup.fetch(VIDEO).videoId()).isEqualTo(VIDEO);
    }

    @Test
    void fetch_keepsFailing_givesUpWithYoutubeUnavailable_AC_BH_23() {
        when(client.videos(anyString(), anyString(), anyString())).thenThrow(timeout());

        assertThatThrownBy(() -> lookup.fetch(VIDEO)).isInstanceOf(BusinessException.class)
                .extracting(e -> ((BusinessException) e).getErrorCode()).isEqualTo(ErrorCode.YOUTUBE_UNAVAILABLE);
        verify(client, times(YouTubeVideoLookup.MAX_RETRIES + 1)).videos(anyString(), anyString(), anyString());
    }

    @Test
    void fetch_forbiddenKeyOrQuota_doesNotRetry_AC_BH_23() {
        when(client.videos(anyString(), anyString(), anyString())).thenThrow(status(403));

        assertThatThrownBy(() -> lookup.fetch(VIDEO)).isInstanceOf(BusinessException.class);
        verify(client, times(1)).videos(anyString(), anyString(), anyString());
    }
}
