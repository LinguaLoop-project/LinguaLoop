-- Số lượt chấm phát âm (shadowing và Phiên gia sư) mỗi người trong một ngày, để chặn lạm dụng dịch vụ trả phí
-- (BR-SH-24). Ngày tính theo giờ Việt Nam. Lưu trong DB để hạn mức không bị đặt lại khi khởi động lại máy chủ.
CREATE TABLE scoring_daily_usage (
    user_id    uuid    NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    usage_date date    NOT NULL,
    attempts   integer NOT NULL CHECK (attempts >= 0),
    PRIMARY KEY (user_id, usage_date)
);
