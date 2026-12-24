# Coding Convention — LinguaLoop

Quy ước viết code chung cho cả nhóm. 

---

## 1. GitHub

### 1.1 Commit message

Theo [Conventional Commits](https://www.conventionalcommits.org): `type(scope): mô tả`

| Type | Dùng khi |
|---|---|
| `feat` | Thêm chức năng |
| `fix` | Sửa lỗi |
| `refactor` | Sửa code, không đổi hành vi |
| `test` | Thêm hoặc sửa test |
| `docs` | Tài liệu |
| `chore` | Cấu hình, dependency, việc vặt |
| `ci` | Pipeline CI/CD |

- `scope` là tên feature: `feat(dictation): ...`, `fix(auth): ...`.
- Mô tả bằng tiếng Anh hoặc tiếng Việt, viết thường, dạng mệnh lệnh, không dấu chấm cuối, tối đa 72 ký tự.
- Mỗi commit một việc. Không gộp "sửa lỗi + thêm tính năng" vào một commit.

```
feat(shadowing): add pronunciation score per word
fix(auth): reset failed attempts after password reset
```

### 1.2 Branch

| Nhánh | Vai trò |
|---|---|
| `main` | Bản ổn định, là bản người dùng đang dùng |
| `develop` | Staging: code được gom và kiểm tra ở đây trước khi lên `main` |
| `<type>/<mo-ta-ngan>` | Nhánh làm một chức năng hoặc một lỗi |

Luồng merge thay đổi theo giai đoạn:

| Giai đoạn | Luồng |
|---|---|
| Phát triển (chưa có người dùng) | nhánh tính năng → `main` |
| Thực nghiệm với người dùng | nhánh tính năng → `develop` → `main` |
| Sau khi release | nhánh tính năng → `develop` (deploy môi trường staging để kiểm tra) → `main` |

- Từ giai đoạn thực nghiệm, nhánh tính năng tách từ `develop`. `main` chỉ nhận merge từ `develop`.
- Tên nhánh bằng tiếng Anh, viết thường, nối bằng `-`: `feat/dictation-word-scoring`, `fix/refresh-token-race`.
- Không commit thẳng vào `main` hay `develop`. Không force push lên nhánh chung.

### 1.3 Pull Request & Review

- Mỗi PR một chức năng hoặc một lỗi. Nên dưới ~800 dòng thay đổi; lớn hơn thì tách PR.
- Tiêu đề PR theo định dạng commit. Nội dung điền đủ [pull_request_template.md](../../.github/pull_request_template.md).
- Điều kiện merge: CI xanh và được **người còn lại** approve.
- Người review kiểm tra: đúng yêu cầu, đúng kiến trúc, có test, không lộ secret.
- Comment review phải chỉ ra vấn đề và cách sửa. Tác giả trả lời hoặc sửa xong mới resolve.
- Không bao giờ commit secret. Lỡ commit thì phải **thu hồi key**; xoá ở commit sau là chưa đủ vì Gitleaks quét toàn bộ lịch sử.

---

## 2. Backend (Java 21, Spring Boot)

### 2.1 Naming & Formatting

**Đặt tên:** tên phải nói lên mục đích, không viết tắt khó hiểu (`usr`, `tmp`, `data2`).

| Thành phần | Quy tắc | Ví dụ |
|---|---|---|
| Package | viết thường, không gạch | `com.lingualoop.backend.dictation` |
| Class, interface, enum, record | `PascalCase`, danh từ | `LessonService`, `CefrLevel` |
| Method | `camelCase`, bắt đầu bằng động từ | `findById`, `calculateScore` |
| Biến boolean | tiền tố `is`/`has`/`can` | `isPublished`, `hasPassword` |
| Biến, tham số | `camelCase`, danh từ | `lessonId`, `remainingAttempts` |
| Hằng số | `UPPER_SNAKE_CASE`, `static final` | `MAX_PAGE_SIZE` |

Hậu tố theo vai trò:

| Vai trò | Hậu tố | Ví dụ |
|---|---|---|
| Controller | `Controller` (giáo viên/admin thêm tiền tố) | `LessonController`, `TeacherLessonController` |
| Service | `Service`, cài đặt là `ServiceImpl` | `LessonService`, `LessonServiceImpl` |
| Repository | `Repository` | `LessonRepository` |
| Body client gửi lên | `Request` | `RestoreLessonRequest` |
| Body trả về client | `Response` | `LessonSummaryResponse` |
| Dữ liệu trả cho feature khác | `View` | `SentenceView` |
| Exception | `Exception` | `NotFoundException` |
| Test | `Test` | `LessonServiceTest` |

**Định dạng:**

- Thụt lề 4 dấu cách, không dùng tab.
- Ngoặc `{` cùng dòng với lệnh. Luôn có `{}` kể cả `if` một dòng.
- Mỗi dòng một câu lệnh. Không `import *`.
- Thứ tự trong class: hằng số → field → constructor → method public → method private.

### 2.2 Architecture & Layering

- **Chia theo feature, trong feature chia theo tầng**: `com.lingualoop.backend.<feature>.{controller, service, repository, entity, dto}`. Phần dùng chung ở `common/`, `config/`, `security/`.
- **Luồng gọi một chiều**: `controller → service → repository`.

| Tầng | Được làm | Không được làm |
|---|---|---|
| Controller | Nhận request, `@Valid`, gọi service, trả `ApiResponse` | Gọi repository, chứa logic nghiệp vụ |
| Service | Logic nghiệp vụ, transaction | Biết `HttpServletRequest`, cookie; trả entity ra ngoài feature |
| Repository | Truy vấn DB | Chứa logic nghiệp vụ |

- **Gọi feature khác chỉ qua service interface** (`SentenceQueryService`, `QuotaService`...). Không import repository hay entity của feature khác.
- Chỉ tạo interface khi feature khác cần gọi. `XxxServiceImpl` để package-private, cùng package với interface.
- Inject bằng constructor (`@RequiredArgsConstructor` + `private final`). Không `@Autowired` trên field.
- Entity không dùng `@Data`; dùng `@Getter`/`@Setter`. Entity có `id`, `created_at`, `updated_at` thì kế thừa `BaseEntity`.
- Gọi dịch vụ ngoài (Azure, Google, S3...) đặt trong thư mục con riêng của feature, vd `shadowing/azure/`.

### 2.3 Exception & Logging

**Exception:**

- Validate input bằng annotation trên DTO (`@NotBlank`, `@Size`, `@Email`...), không tự viết `if` kiểm tra trong controller.
- Lỗi nghiệp vụ ném `BusinessException(ErrorCode.X)` hoặc lớp con (`NotFoundException`, `ConflictException`, `ForbiddenException`).
- Không `try/catch` trong controller; `GlobalExceptionHandler` xử lý tập trung.
- Không nuốt exception (`catch (Exception e) {}`). Bắt thì phải xử lý, log hoặc ném lại.
- Không bắt `Exception` chung chung khi biết loại cụ thể.

**Logging:**

- Dùng `@Slf4j`. Không dùng `System.out.println` hay `e.printStackTrace()`.
- Dùng placeholder: `log.info("Lesson {} published", lessonId)`, không nối chuỗi.

| Level | Khi nào |
|---|---|
| `ERROR` | Lỗi cần người xử lý: gọi dịch vụ ngoài thất bại, lỗi 500 |
| `WARN` | Bất thường nhưng hệ thống vẫn chạy: retry, dữ liệu lạ |
| `INFO` | Sự kiện nghiệp vụ quan trọng: đăng nhập, thanh toán, xuất bản |
| `DEBUG` | Chi tiết để debug, tắt ở prod |

- **Không log dữ liệu nhạy cảm**: mật khẩu, token, cookie, secret, nội dung file ghi âm.
- Log exception kèm stack trace một lần ở nơi xử lý cuối, không log lại ở mỗi tầng.

### 2.4 Database

- Mọi thay đổi schema đi qua **Flyway migration**. Không sửa migration đã merge; muốn sửa thì tạo migration mới.
- Tên migration theo thời gian: `V<yyyyMMdd>_<HHmm>__mo_ta.sql`, vd `V20261001_1530__add_streak_column.sql`.
- Ưu tiên thêm cột nullable hoặc có giá trị mặc định để không làm hỏng dữ liệu cũ.

| Thành phần | Quy tắc | Ví dụ |
|---|---|---|
| Bảng | `snake_case`, số nhiều | `lessons`, `auth_refresh_tokens` |
| Cột | `snake_case` | `created_at`, `ui_language` |
| Khoá chính | `id uuid` | |
| Khoá ngoại | `<bảng số ít>_id` | `lesson_id` |
| Index | `ix_<bảng>_<cột hoặc mục đích>` | `ix_lessons_owner` |
| Unique | `uq_<bảng>_<cột>` | `uq_deck_categories_name` |
| Check | `chk_<bảng>_<ý nghĩa>` | `chk_order_paid` |

- Thời gian lưu kiểu `timestamptz`, ở UTC.

### 2.5 Transaction & Performance

- `@Transactional` đặt ở **service**, không đặt ở controller hay repository.
- Method chỉ đọc dùng `@Transactional(readOnly = true)`.
- **Không gọi HTTP ra ngoài** (Azure, Google, AI...) bên trong transaction: giữ kết nối DB lâu và rollback không huỷ được lời gọi ngoài.
- Quan hệ JPA để `LAZY`. Cần dữ liệu liên quan thì dùng `JOIN FETCH` hoặc `@EntityGraph`, tránh N+1 query.
- Danh sách có thể dài phải phân trang. Không `findAll()` không giới hạn.
- Chỉ lấy cột cần dùng (projection, DTO query) khi bảng lớn.
- Cột thường dùng trong `WHERE`, `JOIN`, `ORDER BY` phải có index.

### 2.6 Quality Gate

CI chặn merge nếu không đạt:

| Kiểm tra | Điều kiện đạt |
|---|---|
| Build + test (`./mvnw verify`) | Mọi test pass |
| JaCoCo | Line coverage ≥ 70% |
| SpotBugs | Không có lỗi mức High |
| SonarCloud | Quality Gate passed |
| Gitleaks | Không có secret trong lịch sử |
| Trivy | Không có CVE HIGH/CRITICAL đã có bản vá |

- Test tích hợp dùng Testcontainers Postgres (không H2). Dịch vụ ngoài mock bằng WireMock, không gọi API thật.

### 2.7 Rules regarding quantity

| Đối tượng | Giới hạn |
|---|---|
| Độ dài một dòng | ≤ 120 ký tự |
| Độ dài method | ≤ 30 dòng |
| Số tham số của method | ≤ 5 (nhiều hơn thì gom thành object/record) |
| Độ lồng (`if`, `for`, `try`...) | ≤ 3 cấp |
| Độ dài class | ≤ 500 dòng |

- Mỗi method làm **một việc**. Làm hai việc thì tách method, hoặc tên phải nói rõ cả hai (`saveAndPublish`).
- Giảm độ lồng bằng **return sớm** (guard clause):

```java
// Không nên
if (lesson != null) {
    if (lesson.isPublished()) {
        return toView(lesson);
    }
}
throw new NotFoundException();

// Nên
if (lesson == null || !lesson.isPublished()) {
    throw new NotFoundException();
}
return toView(lesson);
```

### 2.8 Line break rules

- Dòng vượt 120 ký tự thì xuống dòng. Dòng tiếp theo thụt **8 dấu cách** so với dòng đầu.
- **Xuống dòng trước toán tử**, không phải sau:

```java
int total = baseScore
        + bonusScore
        - penalty;
```

- Gọi chuỗi (stream, builder) từ 2 lời gọi trở lên thì **mỗi lời gọi một dòng**:

```java
List<String> words = sentences.stream()
        .map(Sentence::getText)
        .filter(text -> !text.isBlank())
        .toList();
```

- Danh sách tham số dài thì **mỗi tham số một dòng**:

```java
public LessonView createLesson(
        UUID teacherId,
        CreateLessonRequest request,
        MultipartFile audio) {
```

- Một dòng trống giữa các method. Không để nhiều dòng trống liên tiếp.

### 2.9 Commenting rules

- **Code tự giải thích trước**: đặt tên rõ ràng thay vì comment giải thích code đơn giản.
- Comment để giải thích **tại sao**, không giải thích **làm gì**:

```java
// Không nên: tăng count lên 1
count++;

// Nên: cho phép dùng lại refresh token trong 10 giây để nhiều tab refresh cùng lúc không bị đăng xuất
```

- Comment cảnh báo hậu quả khi sửa, vd `// Đổi giá trị này phải đổi cả cấu hình CORS ở prod`.
- Comment logic phức tạp, và ghi mã quy tắc nghiệp vụ khi có (`// BR-AUTH-08`).
- Interface service public cho feature khác phải có Javadoc ngắn cho mỗi method.
- **Không để code bị comment** (code chết): xoá đi, Git đã lưu lịch sử.
- `TODO` phải kèm lý do: `// TODO: chuyển sang batch khi số câu > 1000`.
- Viết comment bằng tiếng Việt.

---

## 3. Frontend (React 19, TypeScript, Vite, Tailwind 4)

### 3.1 Naming & Structure

| Thành phần | Quy tắc | Ví dụ |
|---|---|---|
| Component, file component | `PascalCase` | `LessonCard.tsx` |
| Hook | `camelCase`, tiền tố `use` | `useLessons.ts` |
| Hàm, biến | `camelCase` | `formatDuration` |
| Type, interface | `PascalCase` | `LessonSummary` |
| Hằng số | `UPPER_SNAKE_CASE` | `MAX_FILE_SIZE` |
| Hàm xử lý sự kiện | `handle` + sự kiện; prop là `on` + sự kiện | `handleSubmit`, `onSubmit` |

- Feature đặt ở `src/features/<feature>/`, dùng cùng tên với feature backend. Trong feature: `pages/`, `components/`, `api.ts`, `hooks.ts`, `types.ts`, `index.ts`.
- Feature khác chỉ import qua `index.ts`, không import sâu vào bên trong.
- Phần dùng chung: `src/components/` (UI chung), `src/api/` (HTTP client), `src/app/` (router, provider).

### 3.2 TypeScript

- Không dùng `any`. Chưa rõ kiểu thì dùng `unknown` rồi thu hẹp kiểu.
- Không tắt strict mode. Không dùng `// @ts-ignore`.
- Mỗi response API có type tương ứng trong `types.ts` của feature.

### 3.3 Component

- Chỉ dùng function component + hooks.
- Một file một component chính. Component dài quá ~200 dòng thì tách thành component con.
- Component chỉ lo hiển thị; logic lấy dữ liệu và xử lý đặt trong hook.
- Không gọi hook trong `if`/vòng lặp. Khai báo đủ dependency của `useEffect`.

### 3.4 State & API

| Loại dữ liệu | Dùng |
|---|---|
| Dữ liệu từ server | TanStack Query (`useQuery`, `useMutation`) |
| State dùng chung toàn app | Zustand (`src/stores/`) |
| State của riêng một component | `useState` |
| Form | React Hook Form |

- Gọi API chỉ qua `axiosClient` trong `api.ts` của feature. Không gọi `fetch`/`axios` trực tiếp trong component.
- Không lưu access token vào `localStorage`.

### 3.5 Styling & i18n

- Dùng Tailwind utility class. Không viết CSS riêng trừ khi Tailwind không làm được.
- Màu, font lấy từ token CSS variable trong [design/DESIGN.v2.md](../../design/DESIGN.v2.md). **Không hardcode màu** (`#7c3aed`, `bg-purple-600`).
- Không hardcode chữ hiển thị. Mọi câu chữ qua `react-i18next` (`t('lesson.title')`), có đủ cả `vi` và `en`.

### 3.6 Quality Gate

| Kiểm tra | Lệnh | Điều kiện đạt |
|---|---|---|
| Type check + build | `npm run build` | Không lỗi |
| Lint | `npx eslint . --max-warnings 0` | Không lỗi, không cảnh báo |
| Test | `npx vitest run --coverage` | Mọi test pass |
