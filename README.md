<div align="center">
  <img src="./frontend/public/svg/app-icon-light.svg" alt="LinguaLoop" width="88" />
  <h1>LinguaLoop</h1>
  <p>
    Ứng dụng web luyện tiếng Anh theo từng câu: Shadowing có chấm phát âm, Dictation,<br />
    thẻ từ vựng có lịch ôn tập và thực hành với AI.
  </p>
  <p>
    <a href="https://github.com/LinguaLoop-project/LinguaLoop/actions/workflows/backend-ci.yml"><img src="https://github.com/LinguaLoop-project/LinguaLoop/actions/workflows/backend-ci.yml/badge.svg" alt="Backend CI" /></a>
    <a href="https://github.com/LinguaLoop-project/LinguaLoop/actions/workflows/frontend-ci.yml"><img src="https://github.com/LinguaLoop-project/LinguaLoop/actions/workflows/frontend-ci.yml/badge.svg" alt="Frontend CI" /></a>
    <img src="https://img.shields.io/badge/Java-21-orange" alt="Java 21" />
    <img src="https://img.shields.io/badge/Spring%20Boot-4.1-6DB33F" alt="Spring Boot 4.1" />
    <img src="https://img.shields.io/badge/React-19%20%2B%20Vite-61DAFB" alt="React 19 + Vite" />
    <img src="https://img.shields.io/badge/PostgreSQL-17-336791" alt="PostgreSQL 17" />
  </p>
  <p>
    <a href="https://www.lingualoop.tech">www.lingualoop.tech</a> ·
    <a href="https://api.lingualoop.tech/actuator/health">api.lingualoop.tech</a>
  </p>
</div>

---

## Mục lục

- [Tổng quan](#tổng-quan)
- [Yêu cầu môi trường](#yêu-cầu-môi-trường)
- [Cài đặt và chạy local](#cài-đặt-và-chạy-local)
- [Hướng dẫn sử dụng các chức năng chính](#hướng-dẫn-sử-dụng-các-chức-năng-chính)
- [Kiểm thử và triển khai](#kiểm-thử-và-triển-khai)
- [Tài liệu liên quan](#tài-liệu-liên-quan)

---

## Tổng quan

LinguaLoop là ứng dụng web luyện tiếng Anh trên từng câu của video YouTube: nghe chép lại câu (Dictation), đọc nhại theo
câu và được Azure AI Speech chấm phát âm (Shadowing), học thẻ từ vựng theo lịch ôn tập, và luyện hội thoại với AI (Google
Gemini, Gemini Live).

### AI trong LinguaLoop

Người tự học nói tiếng Anh hay gặp một vấn đề: đọc xong không có ai nghe giúp, nên không biết mình sai chỗ nào và sửa
thế nào. Trong LinguaLoop, AI làm người nghe đó. Ví dụ học viên luyện câu *"I think we should watch it again"*:

1. **AI chấm tới từng âm.** Học viên đọc theo câu trong video. Azure AI Speech chấm từng âm vị và báo *think* bị đọc
   thành *sink*, kèm điểm chính xác, trôi chảy, ngữ điệu và độ đầy đủ. *(Shadowing, F-09)*
2. **AI giải thích bằng tiếng Việt.** Gemini đọc kết quả chấm rồi viết nhận xét: âm /θ/ đang sai, cách đặt lưỡi để đọc
   đúng ("đặt đầu lưỡi giữa hai hàm răng rồi thổi hơi ra nhẹ"), và so với lượt trước thì tiến bộ hay chưa
   (*"watch tăng từ 43 lên 61"*). *(F-13)*
3. **Gia sư AI luyện lại bằng giọng nói.** Học viên mở phiên gia sư và nói chuyện trực tiếp với AI. Gia sư cho đọc lại
   đúng những từ vừa sai cho đến khi đạt. *(Gemini Live, F-12)*
4. **Trò chuyện về nội dung bài.** Học xong, AI hỏi về nội dung video. Học viên trả lời bằng cách gõ chữ hoặc nói, rồi
   AI nhận xét câu trả lời. *(Gemini, Gemini Live, F-11)*

AI cũng giúp giáo viên. Giáo viên dán link YouTube, hệ thống tách câu, và Gemini gợi ý bản dịch cho cả bài. Trong thực
nghiệm, cách này giảm từ 77% đến hơn 80% thời gian soạn một bài so với làm thủ công. *(F-17, F-18)*

**Kiểm soát AI ở cấp sản phẩm bằng mô hình credit:**

- Mỗi lượt dùng tính năng AI trừ credit trong ví AI của người dùng. Gói Pro cấp credit hằng tháng theo từng gói.
- Quản trị viên cấu hình mức trừ của từng tính năng và credit của từng gói ở trang `/admin/credit` (F-26), không cần sửa code.
- Hết credit thì hệ thống chặn lượt gọi và gợi ý nâng cấp gói. Lời gọi AI bị lỗi không trừ credit.
- Lời gọi AI có giới hạn thời gian, thử lại bằng mô hình dự phòng, và bộ ngắt mạch cho Azure, nên dịch vụ AI gặp sự cố không làm hỏng các chức năng khác.

Sản phẩm gồm **26 chức năng cốt lõi (F-01 → F-26)**, danh mục đầy đủ ở Phụ lục A (Bảng A.2) của báo cáo. Cách dùng từng
chức năng xem [Hướng dẫn sử dụng](#hướng-dẫn-sử-dụng-các-chức-năng-chính).

| Vai trò | Quyền chính | Khu vực giao diện |
|---|---|---|
| Khách | Xem trang giới thiệu, đăng ký, đăng nhập | `/`, `/auth/*` |
| Học viên (Free, Pro) | Học bài, Shadowing, Dictation, thẻ từ vựng, thực hành với AI, nâng cấp Pro | `/student/*` |
| Giáo viên | Soạn và xuất bản bài học, bộ thẻ; xử lý báo cáo nội dung của mình | `/teacher/*` |
| Quản trị viên | Quản lý tài khoản, nội dung, chủ đề, báo cáo, credit AI | `/admin/*` |

```mermaid
flowchart LR
  U[Trình duyệt] --> FE[Frontend<br/>React 19 + Vite<br/>Vercel]
  FE -->|REST /api/v1, JWT| BE[Backend<br/>Spring Boot 4<br/>VPS Hostinger, Docker]
  FE -->|WebSocket thoại trực tiếp| GL[Gemini Live]
  BE -->|cấp ephemeral token| GL
  BE --> DB[(PostgreSQL 17<br/>Flyway)]
  BE --> AZ[Azure AI Speech<br/>chấm phát âm]
  BE --> GM[Google Gemini<br/>nhận xét, gợi ý dịch, chat]
  BE --> YT[YouTube Data API<br/>+ TranscriptAPI]
  FE -->|PUT ảnh bằng presigned URL| S3[AWS S3<br/>ảnh, audio từ điển]
  BE -->|ký presigned URL| S3
  BE --> VP[VNPAY<br/>thanh toán Pro]
  BE --> GO[Google OAuth]
  BE --> SMTP[Brevo SMTP<br/>Mailpit khi dev]
```

| Tầng | Công nghệ |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, TanStack Query, Zustand, i18next |
| Backend | Java 21, Spring Boot 4.1, Spring Security (JWT), Spring Data JPA, Flyway |
| Cơ sở dữ liệu | PostgreSQL 17 |
| AI và dịch vụ ngoài | Azure AI Speech, Google Gemini, Gemini Live, Google OAuth, YouTube Data API, TranscriptAPI (lấy lời thoại video), VNPAY, AWS S3, Brevo (gửi mail qua SMTP) |

Kiến trúc và cấu trúc thư mục chi tiết: [docs/convention/CAU-TRUC-DU-AN.md](docs/convention/CAU-TRUC-DU-AN.md).

## Yêu cầu môi trường

| Công cụ | Phiên bản | Ghi chú |
|---|---|---|
| Git | bất kỳ bản mới | |
| Docker Desktop | có Docker Compose v2 | Bắt buộc: Postgres, Mailpit và Testcontainers đều chạy trong Docker |
| JDK | 21 | Chỉ cần khi chạy backend ngoài Docker. Maven có sẵn qua `mvnw` |
| Node.js | 20 (cùng bản với CI) | Chỉ cần khi chạy frontend ngoài Docker |
| eSpeak NG | bất kỳ | Sinh IPA khi giáo viên tạo bài. Ảnh Docker của backend đã có sẵn |
| Trình duyệt | Chrome, Edge bản mới | Cần quyền micro cho Shadowing và phiên gia sư AI |

Khóa dịch vụ ngoài (để trống thì chức năng tương ứng báo "tạm thời không dùng được", phần còn lại vẫn chạy):

| Biến | Dùng cho | Chức năng | Lấy khóa ở đâu |
|---|---|---|---|
| `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` | Chấm phát âm | F-09 | [Azure Portal](https://portal.azure.com): tạo tài nguyên Speech, mục **Keys and Endpoint** |
| `GEMINI_API_KEY` | Nhận xét AI, gợi ý dịch, chat, gia sư | F-11, F-12, F-13, F-18 | [Google AI Studio](https://aistudio.google.com/apikey) |
| `YOUTUBE_API_KEY` | Đọc thông tin video khi tạo bài | F-17 | [Google Cloud Console](https://console.cloud.google.com/apis/library/youtube.googleapis.com): bật YouTube Data API v3, tạo API key |
| `TRANSCRIPT_API_KEY` | Lấy lời thoại video khi tạo bài | F-17 | [transcriptapi.com](https://transcriptapi.com) |
| `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET` | Thanh toán Pro (sandbox) | F-16 | [VNPAY sandbox](https://sandbox.vnpayment.vn/devreg): VNPAY gửi mã qua email |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Đăng nhập Google | F-02 | [Google Cloud Console](https://console.cloud.google.com/apis/credentials): tạo OAuth client ID loại Web |
| `AWS_S3_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Ảnh đại diện, ảnh bộ thẻ và thẻ | F-06, F-20, F-21 | [AWS Console](https://console.aws.amazon.com/s3): tạo bucket S3, rồi tạo access key ở IAM |
| `AUDIO_BASE_URL` | Audio phát âm của từ điển (thiếu thì dùng giọng đọc của trình duyệt) | F-08 | Đường dẫn thư mục audio trên S3 hoặc CDN, ví dụ `https://<bucket>.s3.<region>.amazonaws.com/dictionary/` |
| `MAIL_HOST`, `MAIL_USERNAME`, `MAIL_PASSWORD` | Gửi mail thật qua Brevo SMTP (dev dùng Mailpit, không cần đặt) | F-01, F-04 | [Brevo](https://app.brevo.com/settings/keys/smtp): mục **SMTP & API** |

## Cài đặt và chạy local

### 1. Clone repository

```bash
git clone https://github.com/LinguaLoop-project/LinguaLoop.git
cd LinguaLoop
```

### 2. Tạo biến môi trường backend

```bash
cp backend/.env.example backend/.env
```

Giữ `SPRING_PROFILES_ACTIVE=dev`. Profile `dev` đã có sẵn giá trị cho JWT, CORS, `FRONTEND_URL` và mail (Mailpit), nên chỉ
cần điền khóa của những dịch vụ muốn thử ở bảng trên. Mục `DEPLOY` trong file chỉ dùng cho profile `prod`.

> `backend/.env` đã nằm trong `.gitignore`. Không commit file này: Gitleaks quét toàn bộ lịch sử, khóa lỡ commit phải
> thu hồi ngay.

### 3. Tạo biến môi trường frontend

```bash
cp frontend/.env.example frontend/.env.local
```

```env
VITE_API_URL=http://localhost:8080/api/v1
# Cùng giá trị GOOGLE_CLIENT_ID của backend; để trống thì ẩn nút đăng nhập Google
VITE_GOOGLE_CLIENT_ID=
VITE_GOOGLE_REDIRECT_URI=
# Đặt true để hiện nút thử Free/Pro và đặt lại lượt (chỉ khi backend chạy profile dev)
VITE_DEV_TOOLS=
```

### 4. Chạy hệ thống

**Cách A: một lệnh bằng Docker Compose** (không cần cài JDK, Node)

```bash
docker compose up --build
```

**Cách B: chạy từng phần** (tiện khi sửa code)

```bash
# Terminal 1: backend (tự bật Postgres + Mailpit từ backend/compose.yaml)
cd backend
./mvnw spring-boot:run          # Windows: .\mvnw.cmd spring-boot:run

# Terminal 2: frontend
cd frontend
npm ci
npm run dev
```

| Dịch vụ | Địa chỉ |
|---|---|
| Web | http://localhost:5173 |
| API | http://localhost:8080/api/v1 |
| Health check | http://localhost:8080/actuator/health |
| Hộp thư giả (Mailpit) | http://localhost:8025 |
| PostgreSQL | `localhost:5432`, DB/user/mật khẩu `lingualoop` |

Lần chạy đầu, Flyway tạo lược đồ và dữ liệu tham chiếu. Mail xác thực và đặt lại mật khẩu khi dev được giữ trong Mailpit.

### 5. Nạp dữ liệu mẫu

Sau khi backend khởi động một lần (Flyway đã tạo bảng), chạy trong `backend/`:

```bash
./seed/seed.sh       # Linux, macOS, Git Bash
.\seed\seed.ps1      # Windows PowerShell
```

Script nạp 25 chủ đề, 1.042 bài, 29.380 câu; từ điển 157.644 từ; 9 bộ từ vựng hệ thống với 6.748 thẻ. Chạy lại an toàn.
Chi tiết: [backend/seed/README.md](backend/seed/README.md).

### 6. Tài khoản dùng thử

Migration tạo sẵn bốn tài khoản dùng thử:

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Quản trị viên | `admin@lingualoop.local` | `Dev12345!` |
| Giáo viên | `teacher@lingualoop.local` | `Dev12345!` |
| Học viên Free | `student@lingualoop.local` | `Dev12345!` |
| Học viên Pro (gói 12 tháng) | `pro@lingualoop.local` | `Dev12345!` |

Muốn thử luồng đăng ký: tự đăng ký ở `/auth/register`, mở mail xác thực trong Mailpit (http://localhost:8025).


## Hướng dẫn sử dụng các chức năng chính

### Tài khoản (F-01 → F-06)

**F-01. Đăng ký tài khoản và xác thực email**
1. Vào `/auth/register`, nhập email, mật khẩu, tên hiển thị, đồng ý điều khoản.
2. Mở mail xác thực (Mailpit khi dev), bấm liên kết để kích hoạt tài khoản.

**F-02. Đăng nhập bằng email và Google**
1. Vào `/auth/login`, nhập email và mật khẩu, hoặc bấm **Tiếp tục với Google**.

**F-03. Đăng xuất**
1. Mở menu tài khoản ở thanh trên, chọn **Đăng xuất**.

**F-04. Quên và đặt lại mật khẩu**
1. Ở trang đăng nhập chọn **Quên mật khẩu**, nhập email.
2. Mở mail, bấm liên kết, đặt mật khẩu mới.

**F-05. Tạo hoặc đổi mật khẩu**
1. Khi đã đăng nhập, vào **Cài đặt** (`/student/settings`).
2. Tài khoản đã có mật khẩu: nhập mật khẩu hiện tại và mật khẩu mới. Tài khoản Google chưa có mật khẩu: tạo mật khẩu mới.

**F-06. Thiết lập hồ sơ học tập**
1. Lần đăng nhập đầu, hệ thống chuyển tới `/onboarding`.
2. Nhập tên hiển thị, chọn thời lượng học mỗi ngày (quyết định chỉ tiêu học hằng ngày), đồng ý điều khoản.
3. Sửa lại sau ở **Hồ sơ** (`/student/profile`).

### Học viên (F-07 → F-16)

**F-07. Tra cứu và xem chi tiết bài học**
1. Vào **Bài học** (`/student/lessons`) hoặc **Chủ đề** (`/student/topics`), lọc theo chủ đề, trình độ, tìm theo tên.
2. Mở một bài để xem video, danh sách câu, phiên âm và bản dịch.

**F-08. Tra từ điển**
1. Bấm vào một từ trong câu để xem nghĩa, phiên âm Anh, Mỹ và nghe phát âm.

**F-09. Shadowing có chấm phát âm**
1. Vào **Shadowing** (`/student/shadowing`), chọn bài.
2. Nghe câu mẫu, bấm ghi âm và đọc theo (trình duyệt hỏi quyền micro).
3. Xem điểm tổng và điểm từng từ, từng âm; từ đọc sai được tô màu.
4. Đọc lại hoặc chuyển câu tiếp. Gói Free có giới hạn lượt chấm mỗi ngày.

**F-10. Dictation**
1. Vào **Nghe chép** (`/student/dictation`), chọn bài.
2. Nghe từng câu (phát lại, chỉnh tốc độ), gõ lại câu đã nghe.
3. Nộp để xem kết quả chấm từng từ: đúng, sai, thiếu.

**F-11. Thực hành với AI theo bài học**
1. Trong trang bài học, mở **Thực hành với AI** (`/student/lessons/:id/ai`).
2. Chọn trả lời bằng văn bản, hoặc bằng giọng nói (mỗi phiên tối đa 15 phút); AI hỏi theo nội dung bài và nhận xét câu trả lời.
3. Mỗi phiên trừ credit AI.

**F-12. Phiên gia sư AI theo câu**
1. Khi vào bài Shadowing, chọn **Bật gia sư** (đổi lại bất cứ lúc nào bằng công tắc **Gia sư**).
2. Sau câu có từ cần sửa, gia sư AI (Gemini Live) vào nói chuyện bằng giọng nói để luyện từng từ.
3. Mỗi phiên có giới hạn thời gian và trừ credit; hết credit thì công tắc báo "không đủ credit".

**F-13. Nhận xét AI cho lượt đọc**
1. Sau một lượt Shadowing đã chấm điểm, bấm **Nhận xét AI**.
2. Đọc nhận xét về lỗi phát âm và cách sửa; mỗi lần nhận xét trừ credit.

**F-14. Học và ôn thẻ từ vựng**
1. Vào **Từ vựng** (`/student/vocab`), chọn bộ thẻ và nhóm thẻ để học thẻ mới.
2. Ôn thẻ đến hạn ở **Ôn tập hằng ngày** (`/student/review/daily`); tự đánh giá mức nhớ để hệ thống xếp lịch ôn tiếp.

**F-15. Lưu và quản lý từ, câu đã lưu**
1. Khi học bài hoặc tra từ, bấm **Lưu** trên từ hoặc câu.
2. Xem và quản lý từ đã lưu ở **Từ của tôi** (`/student/mywords`), ôn câu đã lưu ở `/student/review/sentences`.

**F-16. Gói Pro và thanh toán VNPAY**
1. Vào **Gói đăng ký** (`/student/subscription`) để so sánh Free và các gói Pro.
2. Chọn gói, bấm **Nâng cấp**, hệ thống chuyển sang cổng VNPAY.
3. Thanh toán (môi trường sandbox dùng thẻ thử của VNPAY); trang `/payment/vnpay-return` báo kết quả và kích hoạt Pro.

### Giáo viên (F-17 → F-22)

Đăng nhập bằng tài khoản giáo viên, hệ thống chuyển vào `/teacher`.

**F-17. Soạn bài học từ YouTube**
1. Vào **Bài học** → **Tạo bài** (`/teacher/lessons/new`), dán link YouTube có phụ đề tiếng Anh.
2. Hệ thống lấy tiêu đề, thời lượng và lời thoại, tách câu, sinh phiên âm IPA.
3. Sửa thông tin bài (chủ đề, trình độ, mô tả) và từng câu (nội dung, thời điểm, bản dịch).

**F-18. Gợi ý bản dịch bằng AI khi soạn bài**
1. Khi sửa câu, bấm **Gợi ý dịch** để Gemini đề xuất bản dịch; mỗi lần gợi ý trừ credit của giáo viên.

**F-19. Xuất bản, gỡ xuất bản, xóa bài học**
1. Trong trang chi tiết bài (`/teacher/lessons/:id`), bấm **Xuất bản** khi bài đủ điều kiện.
2. **Gỡ xuất bản** để ẩn bài khỏi thư viện học viên; **Xóa** để xóa bài.
3. Quản trị viên làm được các thao tác tương tự ở `/admin/lessons`.

**F-20. Quản lý bộ thẻ từ vựng**
1. Vào **Bộ thẻ** (`/teacher/decks`) → **Tạo bộ thẻ**.
2. Sửa, xóa, xuất bản bộ thẻ. Quản trị viên quản lý ở `/admin/decks`.

**F-21. Quản lý nhóm thẻ và thẻ từ vựng**
1. Trong bộ thẻ, thêm nhóm thẻ, rồi thêm thẻ (từ, nghĩa, phiên âm, ví dụ, ảnh).
2. Sửa, sắp xếp, xóa nhóm thẻ và thẻ.

**F-22. Xử lý báo cáo nội dung**
1. Học viên báo cáo một câu hoặc một thẻ sai từ trang học.
2. Giáo viên xem báo cáo về nội dung của mình ở `/teacher/reports`, sửa nội dung rồi đóng báo cáo hoặc từ chối kèm lý do.
3. Quản trị viên xem toàn bộ báo cáo ở `/admin/reports`.

### Quản trị viên (F-23 → F-26)

Đăng nhập bằng tài khoản quản trị viên, hệ thống chuyển vào `/admin`.

**F-23. Quản trị tài khoản**
1. Vào **Người dùng** (`/admin/users`), tìm theo email, lọc theo vai trò, trạng thái.
2. Mở chi tiết để xem thông tin, **Khóa** hoặc **Mở khóa** tài khoản, **Đổi vai trò**.

**F-24. Giao lại nội dung của giáo viên**
1. Vào **Giao lại nội dung** (`/admin/transfers`).
2. Chọn giáo viên nguồn, chọn toàn bộ hoặc từng bài học, bộ thẻ cần chuyển, chọn giáo viên nhận rồi xác nhận.

**F-25. Quản lý chủ đề**
1. Vào `/admin/topics` để thêm, sửa, ẩn chủ đề bài học.

**F-26. Cấu hình credit AI**
1. Vào `/admin/credit`, chỉnh mức trừ của từng tính năng AI và credit hằng tháng theo gói.

## Kiểm thử và triển khai

```bash
cd backend && ./mvnw verify               # test backend + JaCoCo (coverage dòng >= 70%), cần Docker
cd frontend && npm run test:coverage      # test frontend (Vitest)
```

CI trên GitHub Actions (`backend-ci.yml`, `frontend-ci.yml`) chạy build, phân tích tĩnh, test, quét bảo mật rồi triển khai.

| Thành phần | Môi trường |
|---|---|
| Frontend | Vercel, https://www.lingualoop.tech |
| Backend + PostgreSQL | VPS Hostinger (Docker Compose), https://api.lingualoop.tech |

## Tài liệu liên quan

- [docs/srs/](docs/srs/): đặc tả use case và tiêu chí chấp nhận theo phân hệ
- [docs/adr/](docs/adr/): các quyết định kiến trúc
- [docs/test/](docs/test/): kế hoạch kiểm thử, ma trận truy vết AC → test, sổ lỗi
- [docs/convention/](docs/convention/): quy ước code và cấu trúc dự án
- [design/DESIGN.v2.md](design/DESIGN.v2.md): hệ thống thiết kế giao diện
- [backend/seed/README.md](backend/seed/README.md): dữ liệu mẫu và script seed
- [GLOSSARY.md](GLOSSARY.md): thuật ngữ

---

<div align="center">
  <strong>LinguaLoop</strong><br />
  Luyện tiếng Anh theo từng câu, có AI đồng hành.
</div>
