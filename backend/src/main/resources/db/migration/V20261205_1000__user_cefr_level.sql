-- Trình độ CEFR học viên tự chọn (BR-TK-26). NULL: chưa chọn hoặc chưa chắc, hệ thống suy từ lịch sử luyện.
-- cefr_asked_at: học viên đã trả lời câu hỏi trình độ (kể cả "chưa chắc" hay đóng lời nhắc) thì không nhắc nữa.
ALTER TABLE users
    ADD COLUMN cefr_level    text CHECK (cefr_level IN ('A1','A2','B1','B2','C1','C2')),
    ADD COLUMN cefr_asked_at timestamptz;
