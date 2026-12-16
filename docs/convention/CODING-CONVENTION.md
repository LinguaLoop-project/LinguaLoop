# Coding Convention — LinguaLoop

Áp dụng cho toàn bộ code merge vào `main`/`develop`. Convention bám theo tool đã cấu hình sẵn trong repo (SpotBugs, SonarCloud, JaCoCo, ESLint, CI), không đặt thêm quy tắc mà pipeline không kiểm được.

## 1. Git & commit

- Commit message theo **Conventional Commits**: `type(scope): mô tả ngắn`.
  Type dùng trong repo: `feat`, `fix`, `chore`, `refactor`, `test`, `docs`, `ci`.
  Ví dụ thật trong log: `fix(ci): pin third-party actions to SHA, use vars for staging url`.
- Nhánh đặt tên `type/mo-ta-ngan` (vd `chore/ci-pipeline`, `feat/shadowing-scoring`).
- Không commit thẳng vào `main`; qua PR để CI (6 job trong `.github/workflows/backend-ci.yml`) chạy trước khi merge.
- Không bao giờ commit secret (API key, mật khẩu DB, token). Gitleaks quét toàn bộ lịch sử ở job "4 · Quét bảo mật" — lỡ commit thì phải revoke key, không chỉ xoá dòng ở commit sau.

## 2. Backend (Java 21 / Spring Boot 4.1.1)

### 2.1 Cấu trúc package

Chia theo **feature**, trong mỗi feature chia theo **tầng**: `com.lingualoop.backend.<feature>.{controller,service,repository,entity,dto}`. Feature đặt theo domain (nhóm bảng), không theo trang hay vai trò: không tạo feature `instructor/`, `admin/`. Danh sách feature, bảng mỗi feature sở hữu và use case tương ứng xem [CAU-TRUC-DU-AN.md](CAU-TRUC-DU-AN.md).

Phần dùng chung ở cấp gốc `backend/src/main/java/com/lingualoop/backend/`:

```
common/exception/  mã lỗi, định dạng lỗi API, GlobalExceptionHandler (@RestControllerAdvice)
common/response/   ApiResponse, PageResponse
common/util/       tiện ích dùng chung, không phụ thuộc feature nào
config/            @Configuration, @ConfigurationProperties (đăng ký bằng @ConfigurationPropertiesScan), khai báo bean — không chứa business logic
security/          JWT (JwtConfig, JwtTokenService), SecurityConfig, filter, phân quyền theo vai trò — cấu hình thuộc bảo mật đặt ở đây, không đặt ở config/
```

Bên trong mỗi feature (ví dụ `dictation/`):

```
controller/  @RestController — chỉ nhận request, validate, gọi service, trả response
service/     business logic — nơi duy nhất được orchestrate nhiều repository; interface public cho feature khác nằm ở đây
repository/  interface Spring Data JPA cho bảng feature này sở hữu — không viết business logic
entity/      @Entity JPA và AttributeConverter của entity — chỉ mapping bảng, chỉ feature này được dùng
dto/         view trả cho feature khác (hậu tố View) — không mang logic
dto/request/ body client gửi lên (hậu tố Request), gắn annotation validate
dto/response/ body trả về client (hậu tố Response)
mapper/      (nếu cần) MapStruct, chuyển đổi entity <-> DTO — không đặt logic nghiệp vụ ở đây
exception/   (nếu cần) exception riêng của feature, kế thừa BusinessException
util/        (nếu cần) tiện ích chỉ dùng trong feature
web/         (nếu cần) phần phụ trợ của tầng web: cookie, Converter cho @PathVariable
```

Tầng nào chưa cần thì chưa tạo thư mục. Phần gọi dịch vụ ngoài đặt thư mục riêng trong feature (ví dụ `shadowing/azure/`).

Quy ước đặt lớp:
- **Không tạo thư mục `impl/`.** `XxxServiceImpl` nằm cùng package với interface `XxxService` và là **package-private** (bỏ `public`), để compiler chặn feature khác import thẳng Impl. Inject luôn theo interface.
- Chỉ tạo interface cho service mà feature khác cần gọi. Service chỉ dùng trong nội bộ feature thì để class cụ thể, không cần interface.
- Repository Spring Data chỉ là interface, không có Impl; chỉ khi viết custom fragment mới có `XxxRepositoryCustomImpl`, đặt cùng package `repository/`.
- Kết quả nội bộ của service (không phải body HTTP, ví dụ chứa token thô) là `record` đặt trong `service/`, không đặt trong `dto/`.
- `@ConfigurationProperties` đặt trong `config/` và được đăng ký bằng `@ConfigurationPropertiesScan` ở `BackendApplication`, không tạo `@Configuration` chỉ để `@EnableConfigurationProperties`.

Quy tắc phụ thuộc:
- `controller -> service -> repository`. Controller không được gọi thẳng repository; service không được biết `HttpServletRequest`/`HttpServletResponse`/cookie. Service được nhận DTO `request` và trả DTO `response` hoặc `View`, nhưng không được nhận hay trả entity ra ngoài feature.
- Feature gọi feature khác **chỉ qua service interface**, không import repository hay entity của feature khác.
- Mỗi bảng do một feature ghi; feature khác cần dữ liệu thì gọi qua service interface của feature đó.
- Feature không sở hữu bảng (`stats`, `ai`) không có `entity/`, `repository/`; chỉ gọi service interface của feature khác.

Tách theo tác nhân trong cùng feature:

| Tác nhân | URL | Controller | Service |
|---|---|---|---|
| Học viên | `/api/v1/...` | `XxxController` | `XxxQueryService` (đọc), service nghiệp vụ của học viên |
| Giáo viên | `/api/v1/teacher/...` | `TeacherXxxController` | `XxxAuthoringService` |
| Quản trị viên | `/api/v1/admin/...` | `AdminXxxController` | `XxxAdminService` |

- Phân quyền theo tiền tố URL đã cấu hình trong `SecurityConfig`; không đặt endpoint giáo viên hay quản trị viên dưới `/api/v1/` thường.
- Controller của tác nhân nào chỉ gọi service của tác nhân đó (hoặc service đọc dùng chung). Service ghi của giáo viên không nằm chung class với service của học viên.
- `entity/`, `repository/` dùng chung giữa các tác nhân; sửa chúng phải qua PR được người phụ trách tác nhân còn lại duyệt.

### 2.2 Naming

- Class: `PascalCase`, hậu tố theo vai trò rõ ràng — `UserController`, `UserService`, `UserRepository`, `UserMapper`, `UserResponse`/`UserRequest` (DTO), `UserNotFoundException`.
- Method: `camelCase`, động từ đầu câu (`findById`, `registerUser`, `calculateScore`).
- Field/biến local: `camelCase`; hằng số: `UPPER_SNAKE_CASE` + `static final`.
- Test class: `<ClassDuocTest>Test.java` (vd `UserServiceTest.java`), đặt cùng package tương ứng dưới `src/test/java`.

### 2.3 Lombok

- Dùng Lombok để giảm boilerplate (`@Getter`, `@Setter`, `@Builder`, `@RequiredArgsConstructor`) — đã khai báo trong `pom.xml`.
- Inject dependency bằng **constructor injection** qua `@RequiredArgsConstructor` + field `private final`, không dùng `@Autowired` trên field.
- Không dùng `@Data` trên `@Entity` (sinh `equals`/`hashCode`/`toString` dựa toàn bộ field dễ gây lỗi lazy-loading và vòng lặp quan hệ JPA); dùng `@Getter`/`@Setter` riêng lẻ cho entity.

### 2.4 Exception & validation

- Validate input ở DTO bằng annotation của `spring-boot-starter-validation` (`@NotNull`, `@Size`, `@Email`, ...), không tự viết if-check trùng lặp trong controller.
- Lỗi nghiệp vụ ném exception riêng (dùng chung trong `common/exception/`), xử lý tập trung bằng `@RestControllerAdvice`, trả response lỗi có cấu trúc thống nhất (status, message, timestamp) — không để exception mặc định của Spring lộ ra ngoài.
- Định dạng response, bảng mã lỗi, header và cách lấy người dùng hiện tại: xem [API-CONVENTION.md](API-CONVENTION.md).

### 2.5 Database & migration

- Mọi thay đổi schema đi qua Flyway migration trong `src/main/resources/db/migration`, **không sửa lại migration đã merge** (kể cả `V1__init_schema.sql`, `V2__seed_reference_data.sql`) — muốn sửa thì tạo migration mới.
- Migration mới đặt tên theo thời gian `V<yyyyMMdd_HHmm>__mo_ta.sql` (vd `V20261001_1530__them_cot_streak.sql`) để hai người tạo song song không trùng version. Bật `spring.flyway.out-of-order=true` cho dev và test.
- Ưu tiên thêm cột nullable hoặc có giá trị mặc định. Migration sửa bảng của người kia phải qua PR và được người đó duyệt.
- Không dùng `ddl-auto: update/create` ở môi trường không phải local dev.

### 2.6 Test & coverage

- Test bắt buộc chạy qua `mvn verify` (Surefire + JaCoCo), khớp job "3 · Kiểm thử & coverage" trong CI.
- Ngưỡng coverage dòng hiện tại: **≥ 70%** toàn bundle (cấu hình trong `pom.xml`) — không hạ ngưỡng này để né lỗi CI, thay vào đó viết thêm test.
- Chi tiết vị trí đặt test, cách đặt tên và nội dung cần test (cả frontend): xem `TESTING-CONVENTION.md`.
- `config/`, `dto/`, `entity/`, `BackendApplication` được loại khỏi phép đo coverage (ít logic) — service/mapper/exception-handler là nơi bắt buộc phải có test.
- Test tích hợp dùng Testcontainers (Postgres) đã cấu hình sẵn (`TestcontainersConfiguration.java`), không mock DB bằng H2 để né setup — tránh sai khác hành vi so với Postgres prod.
- Gọi API ngoài (dịch, TTS...) trong test dùng WireMock (`wiremock-standalone` đã có trong `pom.xml`), không gọi API thật trong test.

### 2.7 Static analysis

- SpotBugs chạy ở job lint với `failOnError=true`, `failThreshold=High`: cảnh báo mức High chặn build; Medium/Low chỉ ghi vào report nhưng vẫn phải đọc và dọn dần, không để tích tồn warning.
- SonarCloud (backend và frontend, hai project riêng) chạy khi có `SONAR_TOKEN`; ở PR và `main` bật `sonar.qualitygate.wait=true`: Quality Gate Failed thì job đỏ, PR không merge được. Push lên `develop` chỉ gửi kết quả vì gói SonarCloud miễn phí không cho đọc gate của nhánh khác `main`.
- Trivy (job bảo mật) chặn build khi có CVE mức HIGH/CRITICAL đã có bản vá trong dependency backend hoặc frontend.

## 3. Frontend (React 19 + TypeScript + Vite + Tailwind 4)

### 3.1 Naming & cấu trúc

- Component: `PascalCase`, file trùng tên component (`LoginForm.tsx`).
- Hook tự viết: tiền tố `use` (`useAuth.ts`).
- Biến/hàm: `camelCase`; type/interface: `PascalCase`.
- Ưu tiên function component + hooks, không dùng class component.
- `src/features/<feature>/` dùng cùng tên feature backend (trừ `ai`, `devtools`). Không tạo feature theo tên trang (`mywords`, `today`) hay theo vai trò (`instructor`, `admin`).
- Trang học viên đặt trong `pages/`; trang giáo viên trong `pages/teacher/`; trang quản trị viên trong `pages/admin/`. Router ở `src/app/routes.tsx` gắn chúng vào layout tương ứng.
- Feature khác chỉ import qua `index.ts` của feature, không import sâu vào `components/`, `api.ts`.
- Cây thư mục đầy đủ xem [CAU-TRUC-DU-AN.md](CAU-TRUC-DU-AN.md).

### 3.2 TypeScript

- Không dùng `any` — nếu chưa rõ kiểu, khai báo `unknown` rồi narrow, hoặc định nghĩa type/interface cụ thể.
- Bật strict mode theo `tsconfig.app.json`/`tsconfig.json` hiện có — không tắt strict để code cho nhanh.

### 3.3 Lint

- Code phải pass `npm run lint` (ESLint flat config ở `eslint.config.js`: `@eslint/js` recommended + `typescript-eslint` recommended + `react-hooks` recommended + `react-refresh`) trước khi commit.
- Tuân thủ rule của `eslint-plugin-react-hooks` (không gọi hook có điều kiện, khai đủ dependency array) — đây là lỗi hay bị AI-generated code mắc phải, phải tự kiểm tra lại chứ không tin annotation AI đưa ra.

### 3.4 Styling

- Dùng Tailwind utility class trực tiếp trong JSX, không tự viết CSS module song song trừ khi Tailwind không đáp ứng được (animation phức tạp, v.v).
