-- Tối ưu truy vấn kế hoạch ôn tập (GET /review/daily-plan) và thống kê từ vựng (GET /stats/overview).
-- 1. Đếm từ mới theo bộ (VocabReviewRepository.countNewWords) và thống kê thẻ theo bộ đã học (VocabStatsRepository.cardCounts).
CREATE INDEX ix_vocab_cards_deck ON vocab_cards(deck_id) WHERE deleted_at IS NULL;

-- 2. Sắp thứ tự nhóm thẻ trong bộ (VocabSuggestionRepository.findParts, VocabLearnRepository.findGroupAt).
CREATE INDEX ix_vocab_groups_deck_order ON vocab_groups(deck_id, created_at, id) WHERE deleted_at IS NULL;

-- 3. Kiểm tra thẻ đã ôn hôm nay khi chọn thẻ củng cố (REINFORCE) và đếm từ mới đã bắt đầu trong ngày.
CREATE INDEX ix_vrl_user_card_time ON vocab_review_logs(user_id, card_id, created_at DESC);
