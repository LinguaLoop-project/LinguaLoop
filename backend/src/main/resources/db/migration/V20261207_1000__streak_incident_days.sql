-- Ngày hệ thống gặp sự cố do quản trị viên đánh dấu (BR-TH-24): học viên không học trong ngày này vẫn giữ chuỗi.
CREATE TABLE streak_incident_days (
    day        date PRIMARY KEY,
    note       varchar(200),
    created_by uuid NOT NULL REFERENCES users (id),
    created_at timestamptz NOT NULL DEFAULT now()
);
