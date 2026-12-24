# Quy ước kiểm thử

Quy ước này nói test đặt ở đâu, đặt tên thế nào và cần viết test gì. Chiến lược chung nằm ở `docs/test/TEST-PLAN.md`; bảng truy vết AC → test nằm ở `docs/test/TRACEABILITY-AC-TEST.md`.

## 1. Quy tắc chung

1. **Một nơi duy nhất cho mỗi loại test.** Không tạo thêm thư mục test ngoài các nơi nêu dưới đây.
2. **Gắn test với AC.** Test kiểm tra một tiêu chí chấp nhận phải ghi mã AC **mới** (`AC-TK-07`) trong tên hoặc mô tả test, để bảng truy vết tìm được. Không dùng mã cũ (`AC-AUTH-*`, `_AC08`).
3. **Mỗi AC cần ít nhất một ca dương. Nếu AC có điều kiện lỗi hoặc giới hạn, thêm ca âm và ca biên** (rỗng, quá dài, đúng ngưỡng, ngay trước và sau hạn).
4. **Test phải độc lập và lặp lại được.** Không phụ thuộc thứ tự chạy, giờ hệ thống thật hay mạng ngoài.
5. **Sửa lỗi thì thêm test hồi quy** tái hiện lỗi đó, ghi mã issue trong mô tả.
6. **Không gọi dịch vụ thật trong CI** (Azure, Gemini, VNPAY, Google). Dùng giả lập.

## 2. Bố trí thư mục

```
backend/src/test/java/com/lingualoop/backend/<package giống src/main>/
frontend/src/<đường dẫn giống file nguồn>/<tên>.test.ts(x)   # cạnh file nguồn
frontend/src/test/                                           # tiện ích dùng chung (setup, factory, mock)
e2e/                                                         # Playwright, luồng người dùng
perf/                                                        # test hiệu năng (k6)
```

### 2.1. Backend

| Loại | Tên file | Ghi chú |
|---|---|---|
| Unit | `<Lớp>Test.java` | Không khởi động Spring, không CSDL |
| Integration, API | `<Chức năng>IntegrationTest.java` | Testcontainers PostgreSQL; controller test dùng MockMvc |
| Gọi dịch vụ thật | `<Tên>ExternalTest.java` | Chạy tay, không nằm trong CI |
| Dữ liệu dùng chung | `<Module>TestData.java` | Đặt trong package test của module |
| Hạ tầng test | `TestBackendApplication`, `TestcontainersConfiguration`, `MutableClock`, `TestClockConfiguration` | Cấu hình chạy test, không phải test hay dữ liệu mẫu; thêm lớp mới vào danh sách ở `tools/test-report/generate.py` (`BACKEND_TEST_INFRA`) |

Package của lớp test **trùng package** của lớp được test. Riêng test tích hợp đặt tên theo chức năng được đặt ở gói gốc của module (`subscription/ProPaymentApiIntegrationTest`); test kiểm tra lược đồ đặt ở `schema/`.

Lớp nào khởi động Spring hoặc dùng Testcontainers thì tên phải kết thúc bằng `IntegrationTest` (hoặc `ExternalTest`), kể cả khi chỉ kiểm tra một service hay repository. Ngoại lệ duy nhất là `BackendApplicationTests` do Spring Initializr sinh. CI chạy `generate.py lint` để kiểm tra.

Tên phương thức theo dạng `hànhĐộng_điềuKiện_kếtQuả_AC_<MODULE>_<số>`. Java không cho dấu `-` trong tên phương thức, nên mã AC viết bằng dấu gạch dưới: `AC-TK-13` thành `AC_TK_13`.

Ví dụ: `login_fifthWrongPassword_locksAccountFor15Minutes_AC_TK_13`

| Phần | Ví dụ | Nghĩa |
|---|---|---|
| Hành động | `login` | Chức năng hoặc phương thức đang kiểm tra |
| Điều kiện | `fifthWrongPassword` | Tình huống đầu vào (lần sai thứ 5) |
| Kết quả | `locksAccountFor15Minutes` | Kết quả mong đợi (khóa 15 phút) |
| Mã AC | `AC_TK_13` | Tiêu chí chấp nhận được kiểm tra |

Một test kiểm tra nhiều AC thì nối thêm: `..._AC_TK_11_AC_TK_12`. Nếu tên quá dài, dùng `@DisplayName("AC-TK-13: Sai mật khẩu 5 lần thì khóa 15 phút")` để ghi mã AC dạng gốc.

### 2.2. Frontend

- Test **đặt cạnh file nguồn**, cùng thư mục, tên `<tênFile>.test.ts` hoặc `.test.tsx`. Không dùng thư mục `__tests__`.
  - `features/auth/passwordStrength.ts` → `features/auth/passwordStrength.test.ts`
  - `features/tutor/hooks/useTutorMode.ts` → `features/tutor/hooks/useTutorMode.test.ts`
- Một file test cho một file nguồn. Không gom test của nhiều file vào một file.
  - Ngoại lệ: test khai báo `i18n` (`i18n.test.ts`, `<tên>I18n.test.ts`) kiểm tra bộ khóa dịch của một namespace; test kiểm tra tĩnh toàn bộ mã nguồn (ví dụ `internalLinks.test.ts`) đặt ở `frontend/src/test/`; test của file không phải `.ts` đặt tên theo cả phần mở rộng (`index.css.test.ts`).
  - Chạy `python tools/test-report/generate.py lint` để kiểm tra tên và vị trí test theo mục này.
- Feature mới, hoặc feature được sửa khóa dịch, có file test (`i18n.test.ts` hoặc `<tên>I18n.test.ts`) kiểm tra khóa `vi` và `en` khớp nhau. Hiện 9/18 feature đã có; còn thiếu `aichat`, `audit`, `credit`, `dictionary`, `lesson`, `report`, `subscription`, `user`, `watch`.
- Tiện ích dùng chung (mock axios, tạo dữ liệu mẫu, cấu hình môi trường test) đặt trong `frontend/src/test/`, không đặt rải trong từng feature.
- Test E2E đặt ở `e2e/tests/<vai trò>/` (`auth`, `student`, `teacher`, `admin`), mỗi nhóm luồng một file `<luồng>.spec.ts`, tên tiếng Anh (`e2e/tests/student/dictation.spec.ts`).

## 3. Frontend cần viết test gì

### 3.1. Theo loại file

| Loại file | Có cần test | Test gì |
|---|---|---|
| `utils.ts`, `rules.ts`, hàm tính toán (`passwordStrength`, `aiEnergyMath`) | **Bắt buộc** | Đầu vào hợp lệ, rỗng, sai kiểu, giá trị biên; mọi nhánh |
| `validations/*Schemas.ts` (yup) | **Bắt buộc** | Từng quy tắc: hợp lệ, thiếu, sai định dạng, vượt độ dài (khớp BR trong SRS) |
| `stores/*Store.ts` (zustand) | **Bắt buộc** | Trạng thái ban đầu, từng hành động, đặt lại, hành động liên tiếp |
| `api.ts`, `services/*Service.ts` | **Bắt buộc** | Đường dẫn và tham số gửi đi, ánh xạ dữ liệu trả về, ánh xạ lỗi (401, 403, 409, 5xx, mất mạng). Giả lập axios |
| `hooks/*.ts` có logic | Nên | Trạng thái qua các bước, hủy khi gỡ, lỗi. Dùng `renderHook` nếu đã cài thư viện test |
| `errors.ts`, `navigation.ts` | Nên | Bảng ánh xạ mã lỗi → thông báo, quy tắc điều hướng sau đăng nhập |
| `i18n.ts` / file dịch | **Bắt buộc** với feature mới hoặc khi sửa khóa dịch | `vi` và `en` có cùng tập khóa |
| `types.ts`, `index.ts` chỉ xuất lại | Không | Không có logic |
| Component và page (`*.tsx`) | Theo tầng E2E | Hiện chưa có jsdom. Kiểm thử luồng bằng E2E; chỉ viết test component khi đã cài thư viện test cho React |

### 3.2. Luồng E2E tối thiểu (Playwright)

Mỗi luồng gắn với AC trong SRS:

| Luồng | Tệp trong `e2e/tests/` | AC chính |
|---|---|---|
| Đăng ký → xác thực email → đăng nhập | `auth/auth.spec.ts` | AC-TK-01, AC-TK-07, AC-TK-28 |
| Đăng nhập sai và bị khóa tạm | `auth/auth.spec.ts` | AC-TK-11, AC-TK-13 |
| Quên mật khẩu → đặt lại | `auth/auth.spec.ts` | AC-TK-33, AC-TK-35 |
| Học một bài shadowing | `student/shadowing.spec.ts` | AC-SH-01, AC-SH-13, AC-SH-15 |
| Nghe chép | `student/dictation.spec.ts` | AC-DI-01, AC-DI-13, AC-DI-18 |
| Thực hành với AI theo bài | `student/ai-practice.spec.ts` | AC-AI-01, AC-AI-02, AC-AI-05 |
| Ôn thẻ từ vựng | `student/vocab-learn-review.spec.ts` | AC-HT-02, AC-HT-03, AC-HT-11 |
| Nâng cấp gói Pro | `student/pro-upgrade.spec.ts` | AC-PR-06, AC-PR-12, AC-PR-14 |
| Giáo viên soạn bài từ YouTube | `teacher/youtube-lesson.spec.ts` | AC-BH-14, AC-BH-16, AC-BH-21 |
| Cấu hình credit AI | `admin/credit-config.spec.ts` | AC-GA-01, AC-GA-04, AC-GA-08 |
| Xử lý báo cáo nội dung | `admin/report-moderation.spec.ts` | AC-XL-01, AC-XL-17, AC-XL-38 |

### 3.3. Không cần test

- Màu sắc, bố cục, thứ tự thành phần (xem bằng mắt hoặc ảnh chụp E2E).
- Mã của thư viện bên thứ ba.
- Getter/setter, kiểu dữ liệu, tệp cấu hình.

## 4. Mẫu test frontend

```ts
// features/auth/passwordStrength.test.ts
import { describe, expect, it } from "vitest";
import { getPwScore, isPwValid } from "./passwordStrength";

describe("passwordStrength", () => {
  it("chuỗi rỗng là mức yếu nhất", () => {
    expect(getPwScore("")).toBe(0);
  });

  it("đúng ngưỡng 8 ký tự được tính hợp lệ (AC-TK-02, biên)", () => {
    expect(isPwValid("Abcdef1!")).toBe(true);
  });

  it("ngắn hơn 8 ký tự không hợp lệ (AC-TK-02, âm)", () => {
    expect(isPwValid("Abc1!")).toBe(false);
  });
});
```

Quy tắc đặt tên: `describe` là tên hàm hoặc module; `it` nêu hành vi bằng tiếng Việt, kèm mã AC và loại ca (dương, âm, biên) khi có.

## 5. Coverage

| Phần | Phép đo | Ngưỡng |
|---|---|---|
| Backend | JaCoCo, loại `config`, `dto`, `entity`, `BackendApplication` | Dòng ≥ 70% (cổng trong `pom.xml`) |
| Frontend | Vitest v8 trên `features/**`, `stores/**`, `hooks/**`, loại `*.tsx` giao diện và `types.ts` | Dòng ≥ 70% (cổng trong `vite.config.ts`) |

Không hạ ngưỡng để qua CI; thiếu thì viết thêm test.

## 6. Trước khi tạo pull request

- Chạy `./mvnw verify` (backend) và `npm test` (frontend) cục bộ.
- Mỗi chức năng mới có test và mã AC được ghi trong test.
- Cập nhật cột Test trong `docs/test/traceability/<module>.md`.
