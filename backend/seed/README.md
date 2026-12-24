# Dữ liệu mẫu (seed)

## Cách nạp

1. Chạy backend một lần để Flyway tạo bảng, rồi dừng.
2. Trong thư mục `backend/`, chạy:

```bash
./seed/seed.sh       # Linux, macOS, Git Bash
.\seed\seed.ps1      # Windows PowerShell
```

- Chỉ nạp một phần: thêm tên phần, vd `./seed/seed.sh lessons`.
- Nạp vào DB khác: đặt `DATABASE_URL=postgresql://user:pass@host:5432/db` trước khi chạy (cần `psql`).
- Chạy lại nhiều lần vẫn an toàn: không tạo trùng, không đụng tiến độ học.

## Dữ liệu gồm những gì

| Phần | Nội dung |
|---|---|
| `lessons` | 25 chủ đề, 1.042 bài YouTube, 29.380 câu kèm IPA |
| `dictionary` | 157.644 từ: nghĩa tiếng Việt, ví dụ, IPA, âm thanh |
| `vocabulary` | 9 bộ từ hệ thống, 6.748 thẻ kèm IPA, âm thanh, ảnh |

Chưa nạp phần nào thì chỉ chức năng đó trống, phần còn lại vẫn chạy.

## Âm thanh và ảnh

DB chỉ lưu tên tệp (key), tệp thật nằm trên S3. Để giao diện phát được âm thanh và hiện ảnh, đặt hai biến:

- `AUDIO_BASE_URL`: thư mục âm thanh, vd `https://<bucket>.s3.<region>.amazonaws.com/dictionary/`
- `AWS_S3_PUBLIC_BASE_URL`: gốc bucket (hoặc CloudFront) chứa ảnh `vocab-decks/`

## Sửa seed

- Sửa xong nén bằng `gzip -9 -n` rồi commit đè tệp cũ.
- Câu INSERT phải có `ON CONFLICT` để chạy lại an toàn.
- Thêm phần mới: khai báo trong cả `seed.sh` và `seed.ps1`.
