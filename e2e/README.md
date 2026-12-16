# Kiểm thử E2E / UI (Playwright)

Bộ kiểm thử luồng người dùng đầu-cuối (End-to-End) trên trình duyệt **Chromium**, bao phủ trọn **12 Use Case tiêu biểu** (Mục 1.3.9 của `SRS_SDD_LingualLoop.docx`) và toàn bộ luồng tối thiểu trong `docs/convention/TESTING-CONVENTION.md` mục 3.2.

## 1. Cấu trúc thư mục

```text
e2e/
  README.md
  package.json
  playwright.config.ts                      # cấu hình Playwright (testDir: ./tests)
  fixtures/
    auth.ts                                 # tạo học viên test qua API + Mailpit, đăng nhập UI, lấy bài/bộ mẫu
    mockApi.ts                              # helper tạo ApiResponse/ErrorResponse khớp cấu trúc backend cho mock dịch vụ ngoài & lỗi mạng
  scripts/
    seed-ci.sql                             # dữ liệu mẫu tối thiểu (1 bài Free, 1 bài Pro, 1 bộ từ Free) cho DB trắng trên CI
  tests/
    auth/                                   # Nhóm Tài khoản & Xác thực
      tk-xac-thuc.spec.ts                   # UC-TK-01, 02, 05, 06, 08 (5 test)
    student/                                # Nhóm Học viên
      di-thuc-hanh-dictation.spec.ts        # UC-DI-01, 02 (3 test)
      sh-thuc-hanh-shadowing.spec.ts        # UC-SH-01, 02 (3 test)
      ht-hoc-the-va-on-tap.spec.ts          # UC-HT-02, 05 (3 test)
      pr-nang-cap-pro.spec.ts               # UC-PR-01, 02, 03 (2 test)
      ai-thuc-hanh-ai.spec.ts               # UC-AI-01, 02 (3 test)
    teacher/                                # Nhóm Giáo viên
      bh-tao-bai-youtube.spec.ts            # UC-BH-03 (2 test)
    admin/                                  # Nhóm Kiểm duyệt (GV + Admin) & Quản trị
      xl-kiem-duyet-bao-cao.spec.ts         # UC-XL-01, 02, 03, 04 (2 test)
      ga-cau-hinh-credit.spec.ts            # UC-GA-01, 02 (2 test)
```

Tổng cộng: **9 file · 25 test case** (gồm ca dương, ca âm và ca biên, gắn mã `AC-...` trong từng tiêu đề test).

---

## 2. Yêu cầu trước khi chạy

Đảm bảo đủ 3 thành phần sau đang chạy trên máy cục bộ:

1. **Docker (PostgreSQL `5432` + Mailpit `1025` / `8025`):**
   ```powershell
   docker compose -f backend/compose.yaml up -d
   ```
2. **Backend Spring Boot** đang lắng nghe tại `http://localhost:8080`:
   ```powershell
   cd backend; .\mvnw.cmd spring-boot:run
   ```
3. **Frontend Vite** đang lắng nghe tại `http://localhost:5173`:
   ```powershell
   cd frontend; npm run dev
   ```
4. **Cài đặt Playwright & trình duyệt Chromium** (chỉ cần làm lần đầu):
   ```powershell
   cd e2e; npm install; npx playwright install chromium
   ```

> **Lưu ý:** Các luồng nghiệp vụ nội bộ (`tk`, `di`, `ga`, `xl`, học từ vựng `ht`, kiểm chữ ký giả mạo `AC-PR-17`, kiểm quyền bài Pro) chạy trực tiếp qua **backend Spring Boot + PostgreSQL + Mailpit thật** (tài khoản học viên, bộ từ tạm được tạo mới tự động và dọn/khôi phục trong `finally`). Chỉ các điểm phụ thuộc dịch vụ bên ngoài (Azure Speech, Gemini, VNPAY callback, YouTube) hoặc ca mô phỏng lỗi `500`/`503` dùng `page.route(...)` thông qua `fixtures/mockApi.ts` đúng chuẩn `ApiResponse`/`ErrorResponse` của backend để chạy ổn định và không tốn hạn mức.

---

## 3. Hướng dẫn chạy (PowerShell)

Mở terminal tại thư mục gốc repo `LinguaLoopApp` (hoặc `cd e2e` trước):

### Chạy toàn bộ 9 file (25 test case)

```powershell
cd e2e; npm test
```

### Chạy theo từng nhóm vai trò

```powershell
# Nhóm Tài khoản & Xác thực (UC-TK-*)
cd e2e; npm run test:auth

# Nhóm Học viên (Dictation, Shadowing, Từ vựng/Ôn tập, Gói Pro, AI)
cd e2e; npm run test:student

# Nhóm Giáo viên (Tạo bài từ YouTube)
cd e2e; npm run test:teacher

# Nhóm Kiểm duyệt báo cáo & Quản trị Credit
cd e2e; npm run test:admin
```

### Chạy 1 file cụ thể

```powershell
cd e2e; npx playwright test tests/student/di-thuc-hanh-dictation.spec.ts
```

### Chạy có giao diện trình duyệt (dễ quan sát / trình diễn cho hội đồng)

```powershell
# Hiện cửa sổ Chromium chạy trực tiếp
cd e2e; npm run test:headed

# Mở Playwright UI Mode (chọn từng test, xem timeline từng bước)
cd e2e; npm run test:ui
```

### Xem báo cáo HTML sau khi chạy

```powershell
cd e2e; npm run report
```

---

## 4. Biến môi trường tùy chọn

Nếu backend/frontend hoặc tài khoản seed khác mặc định, truyền biến môi trường trước khi chạy:

| Biến | Mặc định | Ý nghĩa |
|---|---|---|
| `E2E_BASE_URL` | `http://localhost:5173` | Địa chỉ giao diện frontend |
| `E2E_API_URL` | `http://localhost:8080/api/v1` | Địa chỉ backend API |
| `E2E_MAILPIT_URL` | `http://localhost:8025` | Địa chỉ Mailpit HTTP API (đọc link xác thực / đặt lại mật khẩu) |
| `E2E_TEACHER_EMAIL` / `E2E_TEACHER_PASSWORD` | `teacher@lingualoop.local` / `Dev12345!` | Tài khoản giáo viên seed (`V2__seed_reference_data.sql`) |
| `E2E_ADMIN_EMAIL` / `E2E_ADMIN_PASSWORD` | `admin@lingualoop.local` / `Dev12345!` | Tài khoản quản trị viên seed (`V2__seed_reference_data.sql`) |

Ví dụ chạy với cổng tùy chỉnh trên PowerShell:

```powershell
$env:E2E_BASE_URL="http://localhost:5173"; $env:E2E_API_URL="http://localhost:8080/api/v1"; cd e2e; npm test
```

---

## 5. Quy ước viết thêm test E2E

- Đặt file mới đúng thư mục vai trò trong `e2e/tests/{auth,student,teacher,admin}/` theo định dạng `<module>-<luồng>.spec.ts`.
- Mỗi `test(...)` ghi rõ mã `AC-...` mới và loại ca (`dương`, `âm`, `biên`) trong tiêu đề.
- Ưu tiên locator theo vai trò và nhãn (`getByRole`, `getByLabel`, `getByPlaceholder`), không phụ thuộc class CSS.
- Sau khi thêm/sửa test, cập nhật bảng truy vết trong `docs/test/traceability/<module>.md` và kiểm tra bằng:
  ```powershell
  python tools/test-report/generate.py sync; python tools/test-report/generate.py check; python tools/test-report/generate.py lint
  ```

## 6. Chạy trên GitHub Actions CI

Workflow [`.github/workflows/e2e.yml`](../.github/workflows/e2e.yml) chạy tách riêng khỏi CI backend/frontend thường ngày để không làm chậm các PR nhỏ:

- **Tự động chạy** khi `push` vào `main`, hoặc trên PR có thay đổi trong `e2e/**` / `.github/workflows/e2e.yml`.
- **Chạy thủ công** bất cứ lúc nào từ tab **Actions → E2E Tests (Playwright) → Run workflow** (`workflow_dispatch`).
- **Hạ tầng trên runner:** PostgreSQL 17 + Mailpit (service containers) → đóng gói & chạy Backend (`SPRING_PROFILES_ACTIVE=dev`) → nạp `e2e/scripts/seed-ci.sql` → build & chạy Frontend (`vite preview :5173`) → chạy toàn bộ **25 test case** và tải artifact `playwright-report`.

## 7. Xử lý lỗi thường gặp

- **`ERR_CONNECTION_REFUSED` ở `localhost:5173` hoặc `8080`:** kiểm tra frontend (`npm run dev`) và backend (`mvnw spring-boot:run`) đã khởi động xong chưa.
- **`Không tìm thấy email gửi tới ... trên Mailpit`:** kiểm tra container `backend-mailpit-1` đang chạy ở cổng `8025` (`docker ps`) và cấu hình SMTP backend trỏ về `localhost:1025`.
- **`API login thất bại cho teacher@lingualoop.local` / `admin@lingualoop.local`:** đảm bảo DB local đã chạy migration `V2__seed_reference_data.sql` hoặc truyền tài khoản qua biến `E2E_TEACHER_*` / `E2E_ADMIN_*`.
