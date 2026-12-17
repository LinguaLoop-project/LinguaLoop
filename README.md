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
- [19 chức năng cốt lõi](#19-chức-năng-cốt-lõi)
- [Kiến trúc](#kiến-trúc)
- [Công nghệ](#công-nghệ)
- [Cấu trúc thư mục](#cấu-trúc-thư-mục)
- [Yêu cầu môi trường](#yêu-cầu-môi-trường)
- [Cài đặt và chạy local](#cài-đặt-và-chạy-local)
- [Hướng dẫn sử dụng các chức năng chính](#hướng-dẫn-sử-dụng-các-chức-năng-chính)
- [Kiểm thử và CI/CD](#kiểm-thử-và-cicd)
- [Triển khai](#triển-khai)
- [Tài liệu liên quan](#tài-liệu-liên-quan)

---

## Tổng quan

LinguaLoop là đồ án Tiểu luận chuyên ngành của nhóm hai sinh viên Nguyễn Văn Kế và Nguyễn Trí Lâm, giảng viên hướng dẫn
TS. Mai Anh Thơ. Người học luyện nghe và nói trên từng câu của video YouTube: nghe chép lại câu (Dictation), đọc nhại theo
câu và được Azure AI Speech chấm phát âm (Shadowing), học thẻ từ vựng theo lịch ôn tập, và luyện hội thoại với AI (Google
Gemini, Gemini Live).

Hệ thống có bốn nhóm người dùng:

| Vai trò | Quyền chính | Khu vực giao diện |
|---|---|---|
| Khách | Xem trang giới thiệu, đăng ký, đăng nhập | `/`, `/auth/*` |
| Học viên (Free, Pro) | Học bài, Shadowing, Dictation, thẻ từ vựng, thực hành với AI, nâng cấp Pro | `/student/*` |
| Giáo viên | Soạn và xuất bản bài học, bộ thẻ; xử lý báo cáo nội dung của mình | `/teacher/*` |
| Quản trị viên | Quản lý tài khoản, nội dung, chủ đề, báo cáo, credit AI, gói Pro | `/admin/*` |

Sản phẩm chạy trên môi trường production công khai tại https://www.lingualoop.tech (frontend) và
https://api.lingualoop.tech (backend).

## 19 chức năng cốt lõi

Danh mục dưới đây khớp Bản cam kết sản phẩm ký ngày 12/12/2026 (Phụ lục A của báo cáo). Mỗi chức năng gom các use case
cùng luồng nghiệp vụ; đặc tả và tiêu chí chấp nhận nằm trong [docs/srs/](docs/srs/).

| Mã | Chức năng | Tác nhân | Use case |
|---|---|---|---|
| F-01 | Đăng ký, đăng nhập (email, Google), xác thực email, đăng xuất | Khách, người dùng | UC-TK-01 → 05 |
| F-02 | Quên, đặt lại và đổi mật khẩu | Khách, người dùng | UC-TK-06, 07 |
| F-03 | Thiết lập hồ sơ học tập | Học viên | UC-TK-08 |
| F-04 | Tra cứu, xem chi tiết bài học và tra từ điển | Học viên | UC-TC-01, 02, 03 |
| F-05 | Thực hành Shadowing có chấm phát âm | Học viên | UC-SH-01, 02 |
| F-06 | Thực hành Dictation | Học viên | UC-DI-01 |
| F-07 | Thực hành với AI theo bài học | Học viên | UC-AI-01 |
| F-08 | Phiên gia sư AI theo câu | Học viên | UC-AI-02 |
| F-09 | Nhận xét AI cho lượt đọc | Học viên | UC-AI-03 |
| F-10 | Học và ôn thẻ từ vựng | Học viên | UC-HT-01, 02, 03 |
| F-11 | Lưu và quản lý từ, câu đã lưu | Học viên | UC-HT-06, 07 |
| F-12 | Gói Pro: xem gói, nâng cấp, thanh toán qua VNPAY | Học viên | UC-PR-01, 02, 03 |
| F-13 | Soạn bài học từ YouTube (thêm, sửa thông tin, sửa câu, gợi ý bản dịch bằng AI) | Giáo viên | UC-BH-01, 03, 04, 05, 10 |
| F-14 | Xuất bản, gỡ xuất bản, xóa bài học | Giáo viên, quản trị viên | UC-BH-06, 07, 08 |
| F-15 | Quản lý bộ thẻ, nhóm thẻ và thẻ từ vựng | Giáo viên, quản trị viên | UC-BT-01 → 07, UC-NT-01 → 06 |
| F-16 | Xử lý báo cáo nội dung | Giáo viên, quản trị viên | UC-XL-01 → 05 |
| F-17 | Quản trị tài khoản (xem, khóa, mở khóa, đổi vai trò) | Quản trị viên | UC-QT-01 → 04 |
| F-18 | Giao lại nội dung của giáo viên | Quản trị viên | UC-QT-05, 06, 07 |
| F-19 | Quản lý chủ đề và cấu hình credit AI | Quản trị viên | UC-CD-01 → 03, UC-GA-01, 02 |

Cách dùng từng chức năng: xem [Hướng dẫn sử dụng các chức năng chính](#hướng-dẫn-sử-dụng-các-chức-năng-chính).

## Kiến trúc

### Sơ đồ tổng thể

```mermaid
flowchart LR
  U[Trình duyệt] --> FE[Frontend<br/>React 19 + Vite<br/>Vercel]
  FE -->|REST /api/v1, JWT| BE[Backend<br/>Spring Boot 4<br/>VPS Hostinger, Docker]
  FE -->|WebSocket, ephemeral token| GL[Gemini Live]
  BE --> DB[(PostgreSQL 17<br/>Flyway)]
  BE --> AZ[Azure AI Speech<br/>chấm phát âm]
  BE --> GM[Google Gemini<br/>nhận xét, gợi ý dịch, chat]
  BE --> YT[YouTube Data API<br/>+ TranscriptAPI]
  BE --> S3[AWS S3<br/>tệp tải lên]
  BE --> VP[VNPAY<br/>thanh toán Pro]
  BE --> GO[Google OAuth]
  BE --> SMTP[SMTP<br/>Mailpit khi dev]
```

### Backend

Tổ chức theo feature, chia tầng bên trong mỗi feature:
`com.lingualoop.backend.<feature>.{controller, service, repository, entity, dto}`.

- Luồng gọi một chiều `controller → service → repository`; controller không gọi repository.
- Feature này gọi feature khác chỉ qua interface service (ví dụ `SentenceQueryService`, `QuotaService`), không import
  repository hay entity của feature khác.
- Tích hợp bên ngoài đặt trong thư mục con riêng (ví dụ `shadowing/azure/`), tách khỏi nghiệp vụ.
- Lược đồ CSDL do Flyway quản lý, `ddl-auto: validate`; mọi thay đổi lược đồ đi qua migration mới.

### Frontend

Dùng cùng tên feature với backend trong `src/features/<feature>/` (`pages/`, `components/`, `api.ts`, `hooks.ts`,
`types.ts`, `index.ts`). Phần dùng chung: `src/app/` (router, provider, guard theo vai trò), `src/api/` (HTTP client,
token, xử lý lỗi), `src/components/` (layout cho học viên, giáo viên, quản trị viên). Giao diện theo
[design/DESIGN.md](design/DESIGN.md) (theme "Cosmic Violet", token CSS, tối mặc định và sáng).

### Luồng Shadowing có chấm phát âm

```mermaid
flowchart TD
  A[Học viên mở bài Shadowing] --> B[Nghe câu mẫu]
  B --> C[Ghi âm lượt đọc]
  C --> D[Backend gửi âm thanh tới Azure AI Speech]
  D -->|Lỗi hoặc bận| E[Thử tài nguyên dự phòng]
  D --> F[Điểm tổng, điểm từng từ, từng âm vị]
  E --> F
  F --> G[Hiển thị kết quả, lưu lượt luyện]
  G --> H{Muốn nhận xét AI?}
  H -->|Có, trừ credit| I[Gemini nhận xét lượt đọc]
  H -->|Không| J[Sang câu tiếp]
```

### Luồng soạn và xuất bản bài học

```mermaid
flowchart LR
  A[Giáo viên dán link YouTube] --> B[YouTube Data API: tiêu đề, thời lượng]
  B --> C[TranscriptAPI: phụ đề tiếng Anh]
  C --> D[Tách câu, sinh IPA bằng eSpeak NG]
  D --> E[Sửa thông tin, sửa câu,<br/>gợi ý dịch bằng Gemini]
  E --> F[Xuất bản]
  F --> G[Học viên thấy bài trong thư viện]
  F -.-> H[Gỡ xuất bản hoặc xóa]
```

## Công nghệ

| Tầng | Công nghệ |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS 4, React Router 7, TanStack Query, Zustand, React Hook Form + Yup, i18next |
| Backend | Java 21, Spring Boot 4.1, Spring Security (JWT), Spring Data JPA, Flyway, MapStruct, Lombok |
| Cơ sở dữ liệu | PostgreSQL 17 |
| AI và giọng nói | Azure AI Speech (Pronunciation Assessment), Google Gemini, Gemini Live, eSpeak NG (IPA) |
| Dịch vụ ngoài | Google OAuth, YouTube Data API v3, TranscriptAPI, VNPAY, AWS S3 |
| Kiểm thử | JUnit 5, Testcontainers (Postgres), WireMock, JaCoCo, Vitest |
| Chất lượng | SpotBugs, SonarCloud, ESLint, Gitleaks, Trivy |
| Triển khai | Docker, GitHub Actions, GitHub Container Registry, Caddy, Vercel, Better Stack |

## Cấu trúc thư mục

```text
LinguaLoop/
├── backend/                 # Spring Boot (Maven wrapper)
│   ├── src/main/java/com/lingualoop/backend/
│   │   ├── auth/ user/      # tài khoản, xác thực, hồ sơ
│   │   ├── lesson/ dictionary/ practice/
│   │   ├── shadowing/ dictation/
│   │   ├── ai/ aichat/ tutor/ credit/
│   │   ├── vocab/ review/   # thẻ từ vựng, lịch ôn tập
│   │   ├── subscription/    # gói Pro, VNPAY
│   │   ├── report/ audit/ stats/ storage/
│   │   └── common/ config/ security/
│   ├── src/main/resources/db/migration/   # Flyway
│   ├── seed/                # dữ liệu mẫu: bài học, từ điển, bộ từ vựng
│   ├── compose.yaml         # Postgres 17 + Mailpit cho dev
│   ├── Dockerfile
│   └── .env.example
├── frontend/                # React + Vite
│   ├── src/app/             # router, guard
│   ├── src/api/             # HTTP client
│   ├── src/features/        # cùng tên feature với backend
│   └── .env.example
├── design/                  # DESIGN.md, logo, mascot
├── docs/                    # SRS, ADR, thiết kế, kiểm thử, tiến độ
├── e2e/ perf/               # chỗ đặt test E2E (Playwright) và tải (k6)
├── compose.yaml             # chạy cả hệ thống bằng một lệnh
└── .github/workflows/       # backend-ci.yml, frontend-ci.yml
```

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

| Biến | Dùng cho | Chức năng |
|---|---|---|
| `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION` | Chấm phát âm | F-05 |
| `GEMINI_API_KEY` | Nhận xét AI, gợi ý dịch, chat, gia sư | F-07, F-08, F-09, F-13 |
| `YOUTUBE_API_KEY`, `TRANSCRIPT_API_KEY` | Tạo bài từ YouTube | F-13 |
| `VNPAY_TMN_CODE`, `VNPAY_HASH_SECRET` | Thanh toán Pro (sandbox) | F-12 |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Đăng nhập Google | F-01 |
| `AWS_S3_BUCKET`, `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY` | Ảnh đại diện, ảnh thẻ | F-03, F-15 |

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
./seed/seed-lessons.sh          # 25 chủ đề, 1.068 bài, khoảng 29.700 câu
./seed/seed-dictionary.sh       # 157.644 từ cho tra từ điển
./seed/seed-vocabulary.sh       # 9 bộ từ vựng hệ thống, 6.748 thẻ
# Windows PowerShell: .\seed\seed-lessons.ps1, .\seed\seed-dictionary.ps1, .\seed\seed-vocabulary.ps1
```

Các script chạy lại an toàn (`ON CONFLICT DO NOTHING`). Chi tiết: [backend/README.md](backend/README.md).

### 6. Tài khoản dùng thử

Migration dữ liệu tham chiếu tạo sẵn hai tài khoản cho môi trường dev:

| Vai trò | Email | Mật khẩu |
|---|---|---|
| Quản trị viên | `admin@lingualoop.local` | `Dev12345!` |
| Giáo viên | `teacher@lingualoop.local` | `Dev12345!` |

Tài khoản học viên: tự đăng ký ở `/auth/register`, mở mail xác thực trong Mailpit (http://localhost:8025).

> Hai tài khoản trên chỉ dành cho local. Trên môi trường thật phải đổi mật khẩu.

## Hướng dẫn sử dụng các chức năng chính

### Tài khoản (F-01 → F-03)

**F-01. Đăng ký, đăng nhập, xác thực email, đăng xuất**
1. Vào `/auth/register`, nhập email, mật khẩu, tên hiển thị, đồng ý điều khoản.
2. Mở mail xác thực (Mailpit khi dev), bấm liên kết để kích hoạt tài khoản.
3. Đăng nhập ở `/auth/login` bằng email hoặc nút **Tiếp tục với Google**.
4. Đăng xuất từ menu tài khoản ở thanh trên.

**F-02. Quên, đặt lại và đổi mật khẩu**
1. Ở trang đăng nhập chọn **Quên mật khẩu**, nhập email.
2. Mở mail, bấm liên kết, đặt mật khẩu mới.
3. Khi đã đăng nhập: vào **Cài đặt** (`/student/settings`) để đổi mật khẩu.

**F-03. Thiết lập hồ sơ học tập**
1. Lần đăng nhập đầu, hệ thống chuyển tới `/onboarding`.
2. Nhập tên hiển thị, chọn thời lượng học mỗi ngày (quyết định chỉ tiêu học hằng ngày), đồng ý điều khoản.
3. Sửa lại sau ở **Hồ sơ** (`/student/profile`).

### Học viên (F-04 → F-12)

**F-04. Tra cứu bài học và tra từ điển**
1. Vào **Bài học** (`/student/lessons`) hoặc **Chủ đề** (`/student/topics`), lọc theo chủ đề, trình độ, tìm theo tên.
2. Mở một bài để xem video, danh sách câu, phiên âm và bản dịch.
3. Bấm vào một từ trong câu để xem nghĩa, phiên âm Anh, Mỹ và nghe phát âm.

**F-05. Shadowing có chấm phát âm**
1. Vào **Shadowing** (`/student/shadowing`), chọn bài.
2. Nghe câu mẫu, bấm ghi âm và đọc theo (trình duyệt hỏi quyền micro).
3. Xem điểm tổng và điểm từng từ, từng âm; từ đọc sai được tô màu.
4. Đọc lại hoặc chuyển câu tiếp. Gói Free có giới hạn lượt chấm mỗi ngày.

**F-06. Dictation**
1. Vào **Nghe chép** (`/student/dictation`), chọn bài.
2. Nghe từng câu (phát lại, chỉnh tốc độ), gõ lại câu đã nghe.
3. Nộp để xem kết quả chấm từng từ: đúng, sai, thiếu.

**F-07. Thực hành với AI theo bài học**
1. Trong trang bài học, mở **Thực hành với AI** (`/student/lessons/:id/ai`).
2. Trò chuyện bằng văn bản với AI theo nội dung bài; mỗi lượt trừ credit AI.

**F-08. Phiên gia sư AI theo câu**
1. Khi vào bài Shadowing, chọn **Bật gia sư** (đổi lại bất cứ lúc nào bằng công tắc **Gia sư**).
2. Sau câu có từ cần sửa, gia sư AI (Gemini Live) vào nói chuyện bằng giọng nói để luyện từng từ.
3. Mỗi phiên có giới hạn thời gian và trừ credit; hết credit thì công tắc báo "không đủ credit".

**F-09. Nhận xét AI cho lượt đọc**
1. Sau một lượt Shadowing đã chấm điểm, bấm **Nhận xét AI**.
2. Đọc nhận xét về lỗi phát âm và cách sửa; mỗi lần nhận xét trừ credit.

**F-10. Học và ôn thẻ từ vựng**
1. Vào **Từ vựng** (`/student/vocab`), chọn bộ thẻ và nhóm thẻ để học thẻ mới.
2. Ôn thẻ đến hạn ở **Ôn tập hằng ngày** (`/student/review/daily`); tự đánh giá mức nhớ để hệ thống xếp lịch ôn tiếp.

**F-11. Từ và câu đã lưu**
1. Khi học bài hoặc tra từ, bấm **Lưu** trên từ hoặc câu.
2. Xem và quản lý từ đã lưu ở **Từ của tôi** (`/student/mywords`), ôn câu đã lưu ở `/student/review/sentences`.

**F-12. Gói Pro và thanh toán VNPAY**
1. Vào **Gói đăng ký** (`/student/subscription`) để so sánh Free và các gói Pro.
2. Chọn gói, bấm **Nâng cấp**, hệ thống chuyển sang cổng VNPAY.
3. Thanh toán (môi trường sandbox dùng thẻ thử của VNPAY); trang `/payment/vnpay-return` báo kết quả và kích hoạt Pro.

### Giáo viên (F-13 → F-16)

Đăng nhập bằng tài khoản giáo viên, hệ thống chuyển vào `/teacher`.

**F-13. Soạn bài học từ YouTube**
1. Vào **Bài học** → **Tạo bài** (`/teacher/lessons/new`), dán link YouTube có phụ đề tiếng Anh.
2. Hệ thống lấy tiêu đề, thời lượng và lời thoại, tách câu, sinh phiên âm IPA.
3. Sửa thông tin bài (chủ đề, trình độ, mô tả) và từng câu (nội dung, thời điểm, bản dịch).
4. Bấm **Gợi ý dịch** để Gemini đề xuất bản dịch cho câu; mỗi lần gợi ý trừ credit của giáo viên.

**F-14. Xuất bản, gỡ xuất bản, xóa bài học**
1. Trong trang chi tiết bài (`/teacher/lessons/:id`), bấm **Xuất bản** khi bài đủ điều kiện.
2. **Gỡ xuất bản** để ẩn bài khỏi thư viện học viên; **Xóa** để xóa bài.
3. Quản trị viên làm được các thao tác tương tự ở `/admin/lessons`.

**F-15. Bộ thẻ, nhóm thẻ và thẻ từ vựng**
1. Vào **Bộ thẻ** (`/teacher/decks`) → **Tạo bộ thẻ**.
2. Trong bộ thẻ, thêm nhóm thẻ, rồi thêm thẻ (từ, nghĩa, phiên âm, ví dụ, ảnh).
3. Sửa, sắp xếp, xóa, xuất bản bộ thẻ. Quản trị viên quản lý ở `/admin/decks`.

**F-16. Xử lý báo cáo nội dung**
1. Học viên báo cáo một câu hoặc một thẻ sai từ trang học.
2. Giáo viên xem báo cáo về nội dung của mình ở `/teacher/reports`, sửa nội dung rồi đóng báo cáo hoặc từ chối kèm lý do.
3. Quản trị viên xem toàn bộ báo cáo ở `/admin/reports`.

### Quản trị viên (F-17 → F-19)

Đăng nhập bằng tài khoản quản trị viên, hệ thống chuyển vào `/admin`.

**F-17. Quản trị tài khoản**
1. Vào **Người dùng** (`/admin/users`), tìm theo email, lọc theo vai trò, trạng thái.
2. Mở chi tiết để xem thông tin, **Khóa** hoặc **Mở khóa** tài khoản, **Đổi vai trò**.

**F-18. Giao lại nội dung của giáo viên**
1. Vào **Giao lại nội dung** (`/admin/transfers`).
2. Chọn giáo viên nguồn, chọn toàn bộ hoặc từng bài học, bộ thẻ cần chuyển, chọn giáo viên nhận rồi xác nhận.

**F-19. Chủ đề và cấu hình credit AI**
1. Quản lý chủ đề bài học ở `/admin/topics` và danh mục ở `/admin/categories`: thêm, sửa, ẩn.
2. Cấu hình credit AI ở `/admin/credit`: mức trừ của từng tính năng AI và credit hằng tháng theo gói.

## Kiểm thử và CI/CD

### Backend

```bash
cd backend
./mvnw verify                        # test + JaCoCo, coverage dòng >= 70% (giống CI)
./mvnw test -Dtest=UserServiceTest   # chạy một lớp test
./mvnw compile spotbugs:check        # SpotBugs
```

Test tích hợp dùng Testcontainers Postgres (không dùng H2) và WireMock giả lập Azure, Gemini, VNPAY. Docker phải đang chạy.

### Frontend

```bash
cd frontend
npm run build                        # tsc -b && vite build
npx eslint . --max-warnings 0        # một cảnh báo cũng làm CI fail
npm run test:coverage                # Vitest
```

### GitHub Actions

| Workflow | Các job |
|---|---|
| `backend-ci.yml` | Phát hiện thay đổi → Quy ước test → Build → SpotBugs + SonarCloud → Test + coverage → Gitleaks + Trivy → Docker image → Deploy |
| `frontend-ci.yml` | Phát hiện thay đổi → Build (tsc + vite) → ESLint + SonarCloud → Vitest → Deploy Vercel |

Cả hai workflow chạy trên `main`, `develop` và Pull Request, chỉ khi thư mục tương ứng có thay đổi.

## Triển khai

| Thành phần | Môi trường |
|---|---|
| Frontend | Vercel, https://www.lingualoop.tech |
| Backend | VPS Hostinger, https://api.lingualoop.tech. Pipeline build ảnh Docker, đẩy lên GitHub Container Registry, triển khai qua SSH, kiểm tra `/actuator/health` sau mỗi lần |
| Cơ sở dữ liệu | PostgreSQL 17 chạy cùng backend bằng Docker Compose, Flyway quản lý lược đồ |
| Giám sát | Better Stack gọi `/actuator/health` mỗi 3 phút, cảnh báo khi có sự cố |

Profile `prod` bắt buộc các biến `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`, `JWT_SECRET`, `CORS_ALLOWED_ORIGINS`,
`FRONTEND_URL`, `MAIL_HOST`, `GOOGLE_REDIRECT_URI` (xem mục `DEPLOY` trong [backend/.env.example](backend/.env.example)).

## Tài liệu liên quan

- [docs/srs/](docs/srs/): đặc tả use case và tiêu chí chấp nhận theo phân hệ
- [docs/adr/](docs/adr/): các quyết định kiến trúc
- [docs/test/](docs/test/): kế hoạch kiểm thử, ma trận truy vết AC → test, sổ lỗi
- [docs/convention/](docs/convention/): quy ước code và cấu trúc dự án
- [design/DESIGN.md](design/DESIGN.md): hệ thống thiết kế giao diện
- [backend/README.md](backend/README.md): dữ liệu mẫu và script seed
- [GLOSSARY.md](GLOSSARY.md): thuật ngữ

---

<div align="center">
  <strong>LinguaLoop</strong><br />
  Luyện tiếng Anh theo từng câu, có AI đồng hành.
</div>
