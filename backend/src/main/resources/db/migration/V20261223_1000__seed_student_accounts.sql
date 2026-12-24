-- Tài khoản học viên dùng thử (Free và Pro)

INSERT INTO users (id, email, password_hash, display_name, role, email_verified_at, terms_accepted_at, onboarded_at) VALUES
    ('00000000-0000-0000-0000-000000000003', 'student@lingualoop.local', '$2a$10$URb.Tafv63DdbrJlwCQOyOmrZ.a5boJLUmT6bdnY3OZ0A/e5LWJBe', 'Học viên Free', 'student', now(), now(), now()),
    ('00000000-0000-0000-0000-000000000004', 'pro@lingualoop.local',     '$2a$10$URb.Tafv63DdbrJlwCQOyOmrZ.a5boJLUmT6bdnY3OZ0A/e5LWJBe', 'Học viên Pro',  'student', now(), now(), now())
ON CONFLICT DO NOTHING;

-- Gói Pro 12 tháng đã thanh toán (amount_vnd = 0, không qua VNPAY)
INSERT INTO pro_orders (user_id, plan_name, months, credits_per_month, amount_vnd, status, expires_at, paid_at, starts_at, ends_at)
SELECT '00000000-0000-0000-0000-000000000004', 'Pro 12 tháng', 12, 500, 0, 'paid', now(), now(), now(), now() + interval '12 months'
WHERE EXISTS (SELECT 1 FROM users WHERE id = '00000000-0000-0000-0000-000000000004')
  AND NOT EXISTS (SELECT 1 FROM pro_orders WHERE user_id = '00000000-0000-0000-0000-000000000004');
