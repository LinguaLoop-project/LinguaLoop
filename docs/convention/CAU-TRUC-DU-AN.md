# Cấu trúc dự án — LinguaLoop

Mô tả mỗi thư mục chứa gì và đặt code mới vào đâu. 

## 1. Tổng quan repo

```
LinguaLoop/
├── backend/        # Spring Boot API
├── frontend/       # React web app
├── e2e/            # test end-to-end (Playwright)
├── perf/           # test hiệu năng (k6, đo trên trình duyệt)
├── docs/
│   ├── srs/        #   đặc tả yêu cầu, mỗi module một thư mục
│   ├── adr/        #   quyết định kiến trúc
│   ├── convention/ #   quy ước (tài liệu này, coding, API, testing)
│   ├── test/       #   kế hoạch, ma trận truy vết, sổ lỗi
│   ├── progress/   #   tiến độ công việc hằng tuần
│   └── ai-usage-log/ # log sử dụng AI của mỗi thành viên
├── design/         # DESIGN.md (giao diện, token màu), logo, mockup
├── tools/          # script hỗ trợ (sinh báo cáo test)
├── .github/        # CI workflow, mẫu PR và issue
├── compose.yaml    # Postgres cho môi trường local
└── GLOSSARY.md     # thuật ngữ
```

## 2. Nguyên tắc chung

- **Chia theo feature, trong feature chia theo tầng.** Làm một chức năng thì gần như chỉ đụng vào một thư mục feature.
- **Feature là domain nghiệp vụ** (bài học, bộ thẻ, báo cáo...), không đặt theo tên trang (`mywords`, `today`) hay vai trò (`teacher`, `admin`).
- **Mỗi bảng thuộc đúng một feature.** Chỉ feature đó được ghi vào bảng. Feature khác cần dữ liệu thì gọi service interface của feature sở hữu.
- **Vai trò tách bên trong feature**: học viên, giáo viên, quản trị viên có controller, service, trang riêng trong cùng một feature.
- **Backend và frontend dùng cùng tên feature**, để từ API tìm được giao diện và ngược lại.

## 3. Backend

### 3.1 Cấp gốc

`backend/src/main/java/com/lingualoop/backend/`

```
├── BackendApplication.java
├── common/          # dùng chung, không phụ thuộc feature nào
│   ├── entity/      #   BaseEntity
│   ├── exception/   #   ErrorCode, BusinessException, GlobalExceptionHandler
│   ├── resilience/  #   ExternalCallGuard (bọc lời gọi dịch vụ ngoài)
│   ├── response/    #   ApiResponse, PageResponse
│   ├── validation/  #   annotation validate tự viết (MaxBytes, LetterAndDigit)
│   ├── web/         #   RequestIdFilter
│   └── util/
├── config/          # @Configuration, @ConfigurationProperties, bean
├── security/        # JWT, SecurityConfig, Role, phân quyền theo URL
└── <feature>/       # xem 3.2
```

Ngoài mã nguồn:

```
backend/src/main/resources/
├── application*.yml
└── db/migration/                              # Flyway
backend/src/test/java/com/lingualoop/backend/  # test, cùng package với code được test
backend/seed/                                  # dữ liệu mẫu (từ điển)
```

### 3.2 Danh sách feature

| Feature | Phạm vi | Bảng sở hữu |
|---|---|---|
| `auth` | Đăng ký, đăng nhập, xác thực email, token | `auth_*` |
| `user` | Tài khoản, hồ sơ, quản trị tài khoản, thông báo | `users`, `notifications` |
| `lesson` | Chủ đề, bài học, câu; tra cứu, xem và soạn bài | `topics`, `lessons`, `sentences`, `lesson_likes` |
| `vocab` | Danh mục, bộ thẻ, nhóm thẻ, thẻ; học và ôn thẻ | `deck_categories`, `vocab_*`, `user_card_progress` |
| `dictionary` | Từ điển | `dictionary_words` |
| `practice` | Lượt luyện tập, câu đã lưu, ghi chú | `sentence_attempt*`, `user_sentence_review`, `sentence_notes` |
| `dictation` | Nghe chép, chấm từng từ | không có (ghi qua `practice`) |
| `shadowing` | Ghi âm, chấm phát âm, nhận xét AI | `phonemes`, `ai_feedback` |
| `tutor` | Phiên gia sư luyện nói với AI | `tutor_*` |
| `aichat` | Hỏi đáp với AI về bài học | `ai_conversations`, `ai_conversation_messages` |
| `review` | Kế hoạch học hằng ngày | không có |
| `level` | Trình độ của học viên | không có |
| `subscription` | Gói Pro, đơn mua | `pro_plans`, `pro_orders` |
| `credit` | Cấu hình, ví và nhật ký trừ credit AI | `ai_settings`, `ai_feature_prices`, `ai_wallets`, `ai_usage_logs` |
| `report` | Báo cáo nội dung và xử lý báo cáo | `content_reports` |
| `audit` | Nhật ký thao tác | `audit_logs` |
| `stats` | Thống kê tổng hợp nhiều domain | không có |
| `storage` | Upload file lên S3 | không có |
| `ai` | Client gọi LLM | không có |
| `devtools` | Công cụ chỉ bật ở môi trường dev | không có |

- Bảng mới phải được gán cho một feature trong bảng này. Có nhóm bảng mới không thuộc domain nào thì tạo feature mới.
- Feature không có bảng thì không có `entity/`, `repository/`.
- Ngoại lệ: `stats` có `repository/` **chỉ đọc** (chỉ `SELECT`, tham số truyền bằng bind) để tổng hợp số liệu nhiều bảng trong một câu truy vấn.

### 3.3 Bên trong một feature

Mọi feature đều chia thư mục theo tầng, kể cả feature nhỏ:

```
<feature>/
├── controller/      # @RestController
├── service/         # nghiệp vụ; interface cho feature khác gọi nằm ở đây
├── repository/      # truy cập DB: Spring Data JPA, hoặc JdbcClient cho truy vấn SQL phức tạp
├── entity/          # @Entity
├── dto/             # View trả cho feature khác
│   ├── request/     #   body client gửi lên
│   └── response/    #   body trả về client
├── mapper/          # (nếu cần) MapStruct, chuyển entity <-> DTO
├── exception/       # (nếu cần)
├── util/            # (nếu cần)
├── web/             # (nếu cần) cookie, Converter cho @PathVariable
└── <dich-vu-ngoai>/ # (nếu cần) client gọi dịch vụ ngoài, vd shadowing/azure/, storage/s3/
```

Tầng nào chưa cần thì chưa tạo thư mục. Không để file nằm thẳng trong thư mục feature.

### 3.4 Tách theo vai trò

| Vai trò | Tiền tố URL | Controller | Service |
|---|---|---|---|
| Học viên | `/api/v1/` | `XxxController` | `XxxQueryService`, service nghiệp vụ của học viên |
| Giáo viên | `/api/v1/teacher/` | `TeacherXxxController` | `XxxAuthoringService` |
| Quản trị viên | `/api/v1/admin/` | `AdminXxxController` | `XxxAdminService` |

```
lesson/
├── controller/
│   ├── LessonController.java          # /api/v1/lessons
│   ├── TeacherLessonController.java   # /api/v1/teacher/lessons
│   └── AdminLessonController.java     # /api/v1/admin/lessons
├── service/
│   ├── LessonQueryService.java        # đọc, cho học viên và feature khác
│   ├── LessonQueryServiceImpl.java
│   ├── LessonAuthoringService.java    # ghi, cho giáo viên
│   └── LessonAuthoringServiceImpl.java
├── repository/                        # dùng chung các vai trò
├── entity/                            # dùng chung các vai trò
└── dto/
```

## 4. Frontend

### 4.1 Cấp gốc

`frontend/src/`

```
├── main.tsx, App.tsx
├── app/             # router (routes.tsx), provider, guard theo đăng nhập và vai trò
├── api/             # axiosClient, queryClient, gắn token, xử lý lỗi
├── components/
│   ├── common/      #   component dùng chung: Button, Card, Dialog...
│   └── layouts/     #   khung trang: học viên, giáo viên, quản trị viên, xác thực
├── hooks/           # hook dùng ở nhiều feature
├── lib/             # tiện ích không phụ thuộc React
├── stores/          # state toàn cục (Zustand)
├── i18n/            # cấu hình và file dịch vi/en
├── styles/
└── features/        # xem 4.2
```

Code chỉ một feature dùng thì đặt trong feature đó. Chỉ chuyển lên `components/`, `hooks/`, `lib/` khi từ hai feature trở lên cùng dùng.

### 4.2 Bên trong một feature

`features/<feature>/` trùng tên feature backend. Chỉ tạo khi feature đó có giao diện (không có `ai`, `devtools`, `storage`...).

```
features/<feature>/
├── pages/           # trang học viên, gắn với route
│   ├── teacher/     #   trang giáo viên
│   └── admin/       #   trang quản trị viên
├── components/      # component chỉ dùng trong feature
├── api.ts           # gọi API backend của feature
├── hooks.ts         # hook TanStack Query bọc api.ts
├── types.ts         # type của request/response
└── index.ts         # chỉ export những gì feature khác và router được dùng
```

- `api.ts`, `hooks.ts`, `types.ts` dài quá thì đổi thành thư mục cùng tên (`api/`, `hooks/`, `types/`), không tạo file lẻ ở gốc feature.
- Feature khác và router chỉ import qua `index.ts`.
- Trang dùng dữ liệu của nhiều feature đặt ở feature chính của trang.
- Test `*.test.ts(x)` đặt cạnh file được test.

## 5. Đặt code mới vào đâu

1. **Chức năng ghi vào bảng nào?** Feature sở hữu bảng đó là nơi đặt code (mục 3.2).
2. **Chỉ đọc, tổng hợp từ nhiều feature?** Đặt ở `stats`. Chỉ đọc từ một feature thì đặt ở feature đó.
3. **Ai dùng?** Chọn tiền tố URL, tên controller, service (mục 3.4) và thư mục trang (mục 4.2) theo vai trò.
4. **Cần dữ liệu feature khác?** Gọi service interface của feature đó. Chưa có interface thì feature sở hữu tạo interface kèm stub trước, làm phần thật sau.
5. **Dùng chung cho mọi feature, không thuộc nghiệp vụ nào?** Backend đặt ở `common/`, frontend đặt ở `components/`, `hooks/`, `lib/`.
