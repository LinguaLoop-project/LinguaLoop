package com.lingualoop.backend.tutor.service;

import java.time.Clock;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.support.TransactionTemplate;

import com.lingualoop.backend.tutor.domain.TutorThresholds;
import com.lingualoop.backend.tutor.entity.TutorSession;
import com.lingualoop.backend.tutor.repository.TutorSessionRepository;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;

/**
 * Dọn các phiên quá hạn: tạo xong mà không bao giờ {@code started} quá 15 giây thì {@code connect_failed}, không bị
 * trừ lượt (BR-TUTOR-06); đã started mà quá trần thời lượng cộng dung sai thì
 * {@code timeout}. Phiên cũng được đóng khi có ai chạm tới nó; job này chỉ để số liệu không còn phiên treo.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class TutorSessionCleanup {

    private final TutorSessionRepository sessions;
    private final TransactionTemplate tx;
    private final Clock clock;

    @Scheduled(fixedDelayString = "${app.tutor.cleanup-interval:PT10S}")
    public void scheduled() {
        int ended = sweep();
        if (ended > 0) {
            log.info("Đã đóng {} phiên gia sư quá hạn", ended);
        }
    }

    /** @return số phiên vừa được kết thúc */
    public int sweep() {
        Instant now = clock.instant();
        List<TutorSession> stale = sessions.findOverdue(now.minusSeconds(TutorThresholds.START_TIMEOUT_SECONDS),
                now.minusSeconds(TutorThresholds.SESSION_MAX_SECONDS + TutorThresholds.SESSION_GRACE_SECONDS));
        int ended = 0;
        for (UUID id : stale.stream().map(TutorSession::getId).toList()) {
            Boolean closed = tx.execute(status -> sessions.lockById(id).map(s -> {
                boolean open = s.open();
                s.expireIfOverdue(now);
                return open && !s.open();
            }).orElse(false));
            if (Boolean.TRUE.equals(closed)) {
                ended++;
            }
        }
        return ended;
    }
}
