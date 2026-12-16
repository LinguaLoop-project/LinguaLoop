-- =============================================================================
-- Dữ liệu mẫu tối thiểu cho môi trường CI chạy Playwright E2E trên DB trắng.
-- Chạy sau khi Flyway đã nạp db/migration + db/dev-seed (đã có tài khoản admin,
-- teacher, ai_settings, phonemes và pro_plans).
-- Script hoàn toàn idempotent (chạy lại nhiều lần không sinh trùng).
-- =============================================================================

-- 1. Chủ đề bài học (dùng cho bài seed và dropdown "Chủ đề" trong bh-tao-bai-youtube.spec.ts)
INSERT INTO topics (id, name) VALUES
    ('11111111-1111-4111-8111-111111111101', 'Giao tiếp hàng ngày'),
    ('11111111-1111-4111-8111-111111111102', 'Công việc & Kinh doanh')
ON CONFLICT DO NOTHING;

-- 2. Hai bài học đã xuất bản (1 Free + 1 Pro) thuộc giáo viên seed (00000000-0000-0000-0000-000000000002)
INSERT INTO lessons (
    id, owner_id, kind, topic_id, title, youtube_id, duration_sec,
    cefr_level, is_pro, status, first_published_at
) VALUES
    (
        '22222222-2222-4222-8222-222222222201',
        '00000000-0000-0000-0000-000000000002',
        'library',
        '11111111-1111-4111-8111-111111111101',
        'Everyday English Conversation (E2E Free)',
        'e2eFree0001',
        60,
        'B1',
        false,
        'published',
        now()
    ),
    (
        '22222222-2222-4222-8222-222222222202',
        '00000000-0000-0000-0000-000000000002',
        'library',
        '11111111-1111-4111-8111-111111111102',
        'Business Presentation Skills (E2E Pro)',
        'e2ePro00002',
        90,
        'B2',
        true,
        'published',
        now()
    )
ON CONFLICT DO NOTHING;

-- 3. Các câu của bài học Free và Pro (không chồng lấn thời gian, >= 500ms)
INSERT INTO sentences (id, lesson_id, text_en, text_vi, ipa_us, ipa_uk, start_ms, end_ms) VALUES
    (
        '22222222-2222-4222-8222-222222222101',
        '22222222-2222-4222-8222-222222222201',
        'Think about your daily habits.',
        'Hãy nghĩ về thói quen hằng ngày của bạn.',
        'θɪŋk əˈbaʊt jʊr ˈdeɪli ˈhæbɪts',
        'θɪŋk əˈbaʊt jɔː ˈdeɪli ˈhæbɪts',
        0,
        4000
    ),
    (
        '22222222-2222-4222-8222-222222222102',
        '22222222-2222-4222-8222-222222222201',
        'Good morning everyone and welcome back.',
        'Chào buổi sáng mọi người và chào mừng trở lại.',
        'ɡʊd ˈmɔrnɪŋ ˈɛvriˌwʌn ænd ˈwɛlkəm bæk',
        'ɡʊd ˈmɔːnɪŋ ˈevriwʌn ænd ˈwelkəm bæk',
        4500,
        9000
    ),
    (
        '22222222-2222-4222-8222-222222222103',
        '22222222-2222-4222-8222-222222222201',
        'Practice speaking clearly every single day.',
        'Hãy luyện nói rõ ràng mỗi ngày.',
        'ˈpræktɪs ˈspiːkɪŋ ˈklɪrli ˈɛvri ˈsɪŋɡəl deɪ',
        'ˈpræktɪs ˈspiːkɪŋ ˈklɪəli ˈevri ˈsɪŋɡəl deɪ',
        9500,
        14000
    ),
    (
        '22222222-2222-4222-8222-222222222211',
        '22222222-2222-4222-8222-222222222202',
        'Today we will review our quarterly roadmap.',
        'Hôm nay chúng ta sẽ xem lại lộ trình theo quý.',
        'təˈdeɪ wi wɪl rɪˈvjuː ˈaʊər ˈkwɔrtərli ˈroʊdmæp',
        'təˈdeɪ wiː wɪl rɪˈvjuː ˈaʊə ˈkwɔːtəli ˈrəʊdmæp',
        0,
        4500
    ),
    (
        '22222222-2222-4222-8222-222222222212',
        '22222222-2222-4222-8222-222222222202',
        'Please share any questions at the end.',
        'Vui lòng chia sẻ mọi câu hỏi vào cuối buổi.',
        'pliːz ʃɛr ˈɛni ˈkwɛstʃənz æt ði ɛnd',
        'pliːz ʃeə ˈeni ˈkwestʃənz æt ði end',
        5000,
        9500
    )
ON CONFLICT (id) DO NOTHING;

-- 4. Bộ từ vựng Free đã xuất bản (1 nhóm + 3 thẻ cho luồng Flashcard & Đoán)
INSERT INTO vocab_decks (id, owner_id, kind, category_id, name, is_pro, status) VALUES
    (
        '33333333-3333-4333-8333-333333333301',
        '00000000-0000-0000-0000-000000000002',
        'library',
        NULL,
        'Từ vựng giao tiếp cơ bản (E2E Free)',
        false,
        'published'
    )
ON CONFLICT DO NOTHING;

INSERT INTO vocab_groups (id, deck_id, name) VALUES
    (
        '33333333-3333-4333-8333-333333333311',
        '33333333-3333-4333-8333-333333333301',
        'Nhóm 1: Cơ bản'
    )
ON CONFLICT DO NOTHING;

INSERT INTO vocab_cards (
    id, deck_id, group_id, word, meaning_vi, pos, ipa_uk, ipa_us,
    definition_en, definition_vi, example_en, example_vi
) VALUES
    (
        '33333333-3333-4333-8333-333333333101',
        '33333333-3333-4333-8333-333333333301',
        '33333333-3333-4333-8333-333333333311',
        'habit',
        'thói quen',
        'noun',
        '/ˈhæb.ɪt/',
        '/ˈhæb.ɪt/',
        'Something that you do often and regularly.',
        'Điều bạn làm thường xuyên và đều đặn.',
        'Reading every morning is a good habit.',
        'Đọc sách mỗi sáng là một thói quen tốt.'
    ),
    (
        '33333333-3333-4333-8333-333333333102',
        '33333333-3333-4333-8333-333333333301',
        '33333333-3333-4333-8333-333333333311',
        'practice',
        'luyện tập',
        'verb',
        '/ˈpræk.tɪs/',
        '/ˈpræk.tɪs/',
        'To do something regularly to become better at it.',
        'Làm việc gì thường xuyên để giỏi hơn.',
        'You should practice speaking English every day.',
        'Bạn nên luyện nói tiếng Anh mỗi ngày.'
    ),
    (
        '33333333-3333-4333-8333-333333333103',
        '33333333-3333-4333-8333-333333333301',
        '33333333-3333-4333-8333-333333333311',
        'improve',
        'cải thiện',
        'verb',
        '/ɪmˈpruːv/',
        '/ɪmˈpruːv/',
        'To get better or make something better.',
        'Trở nên tốt hơn hoặc làm cho tốt hơn.',
        'Shadowing helps improve your pronunciation.',
        'Shadowing giúp cải thiện phát âm của bạn.'
    )
ON CONFLICT DO NOTHING;
