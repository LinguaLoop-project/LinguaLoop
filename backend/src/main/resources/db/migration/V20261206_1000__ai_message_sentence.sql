-- Số câu (từ 1, theo thứ tự thời gian của bài) mà câu hỏi của gia sư liên quan nhất, để nút "Nghe lại đoạn này" của chat
-- chữ biết phát đoạn nào (BR-AI-22). NULL: câu hỏi không gắn với câu cụ thể, hoặc không phải dòng của gia sư.
ALTER TABLE ai_conversation_messages ADD COLUMN sentence_no smallint CHECK (sentence_no IS NULL OR sentence_no > 0);
