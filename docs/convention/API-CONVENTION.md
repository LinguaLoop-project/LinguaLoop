# API Convention — LinguaLoop

Quy ước chung khi thiết kế REST API của backend.

## 1. Base URL and Version Prefix

| Môi trường | Base URL |
|---|---|
| Local | `http://localhost:8080/api/v1` |
| Production | `https://api.lingualoop.tech/api/v1` |

- Tiền tố `/api/v1` do `WebConfig` tự gắn cho mọi controller, nên trong `@RequestMapping` chỉ viết phần sau, vd `@RequestMapping("/lessons")`.
- Đường dẫn chia theo tác nhân:

| Tiền tố | Ai được gọi |
|---|---|
| `/api/v1/teacher/**` | `TEACHER`, `ADMIN` |
| `/api/v1/admin/**` | `ADMIN` |
| Còn lại | Mọi người dùng đã đăng nhập |

- Không cần token: `/auth/**`, `GET /public/lessons/showcase`, `/payments/vnpay/ipn`, `/actuator/health`, Swagger (`/swagger-ui.html`, `/v3/api-docs`).

## 2. HTTP Methods

| Method | Dùng để | Status thành công |
|---|---|---|
| `GET` | Đọc dữ liệu, không thay đổi gì | `200` |
| `POST` | Tạo mới, hoặc gọi một hành động (`/decks/{id}/publish`) | `201` khi tạo, `200`/`202`/`204` khi là hành động |
| `PUT` | Cập nhật tài nguyên | `200` (trả bản mới) hoặc `204` |
| `DELETE` | Xoá | `204` |

Dự án không dùng `PATCH`.

## 3. Request Headers

| Header | Ý nghĩa |
|---|---|
| `Authorization: Bearer <accessToken>` | Bắt buộc với mọi endpoint cần đăng nhập |
| `Content-Type: application/json` | Body JSON. Upload file dùng `multipart/form-data` (tối đa 2 MB/file) |
| `X-Request-Id` | Tuỳ chọn, UUID. Client không gửi thì server sinh. Luôn trả lại ở response và trùng `traceId` của lỗi |

## 4. Response Success

Mọi response thành công bọc trong `ApiResponse<T>`:

```json
{
  "success": true,
  "data": { "id": "6f1c...", "title": "Daily routine" },
  "timestamp": "2026-10-02T08:00:00Z"
}
```

| Field | Kiểu | Ý nghĩa |
|---|---|---|
| `success` | `boolean` | Luôn `true` (lỗi dùng `ErrorResponse`, xem mục 5) |
| `data` | `T` | Dữ liệu trả về |
| `timestamp` | `Instant` | Thời điểm server trả response, UTC |

`T` là kiểu dữ liệu nằm trong `data`. Ví dụ method `public ApiResponse<ProPlanView> create(...)` thì `data` là một `ProPlanView`. Các dạng thường gặp:

| Kiểu trả về | `data` là |
|---|---|
| `ApiResponse<ProPlanView>` | Một object |
| `ApiResponse<List<AdminTopicResponse>>` | Mảng, không phân trang |
| `ApiResponse<PageResponse<LessonSummaryResponse>>` | Một trang dữ liệu (xem Pagination bên dưới) |
| `ApiResponse<Void>` | `null`, chỉ báo thành công |

Controller luôn tạo bằng `ApiResponse.ok(dto)`. Frontend lấy `data` bằng `response.data.data` và khai báo type cho `T` trong `types.ts` của feature.

- Không có `message`: frontend tự hiện câu thông báo. Endpoint có nhiều kiểu kết quả thì trả field enum trong `data`, vd `"result": "PERFECT"`.
- JSON field viết `camelCase`. Thời gian ở UTC, định dạng ISO-8601.
- `204` không có body.

**Pagination.** Danh sách dài trả `ApiResponse<PageResponse<T>>`, tạo bằng `PageResponse.from(page)`:

```json
{
  "success": true,
  "data": { "items": [ ... ], "page": 0, "size": 20, "totalElements": 57, "totalPages": 3 },
  "timestamp": "2026-10-02T08:00:00Z"
}
```

Query param: `page` (đếm từ 0, mặc định 0), `size` (mỗi endpoint tự đặt mặc định và mức tối đa), `sort` nếu endpoint hỗ trợ.

## 5. Response Error

Mọi lỗi, kể cả 401/403 của Spring Security, đều trả `ErrorResponse`:

```json
{
  "status": 400,
  "code": "VALIDATION_FAILED",
  "message": "Dữ liệu không hợp lệ",
  "path": "/api/v1/dictation/attempts",
  "traceId": "3f2c1d4e-5b6a-4c7d-8e9f-0a1b2c3d4e5f",
  "timestamp": "2026-10-02T08:00:00Z",
  "errors": [
    { "field": "answer", "code": "Size", "params": { "min": 1, "max": 500 }, "message": "size must be between 1 and 500" }
  ],
  "details": {}
}
```

| Field | Ý nghĩa |
|---|---|
| `code` | Mã lỗi (`ErrorCode`). Frontend dịch theo khoá `errors.<code>` |
| `message` | Câu dự phòng cho dev, không hiển thị cho người dùng |
| `errors` | Chỉ có phần tử khi lỗi validate. `code` là tên constraint (`NotBlank`, `Size`...), `params` để chèn vào câu dịch `validation.<code>` |
| `details` | Dữ liệu kèm lỗi nghiệp vụ, vd `remainingAttempts`. Luôn có, rỗng là `{}`. Không chứa dữ liệu nhạy cảm |
| `traceId` | Tra log theo mã này. Lỗi 500 không bao giờ lộ chi tiết exception |

**Status code và mã lỗi chung:**

| HTTP | `code` | Khi nào |
|---|---|---|
| 400 | `VALIDATION_FAILED` | Body hoặc tham số không qua `@Valid` |
| 400 | `BAD_REQUEST` | JSON sai cú pháp, thiếu hoặc sai kiểu tham số |
| 401 | `UNAUTHORIZED` | Không gửi token |
| 401 | `TOKEN_INVALID` | Token sai hoặc hết hạn |
| 403 | `FORBIDDEN` | Đăng nhập rồi nhưng không đủ quyền |
| 404 | `NOT_FOUND` | Không có dữ liệu hoặc endpoint |
| 405 | `METHOD_NOT_ALLOWED` | Sai HTTP method |
| 409 | `CONFLICT` | Trùng dữ liệu, sai trạng thái |
| 413 | `PAYLOAD_TOO_LARGE` | File upload quá lớn |
| 415 | `UNSUPPORTED_MEDIA_TYPE` | Sai `Content-Type` |
| 422 | `<FEATURE>_...` | Dữ liệu đúng định dạng nhưng vi phạm quy tắc nghiệp vụ |
| 429 | `QUOTA_EXCEEDED` | Hết credit AI |
| 503 | `<FEATURE>_UNAVAILABLE` | Dịch vụ ngoài (Google, Azure, YouTube, S3) không gọi được |
| 500 | `INTERNAL_ERROR` | Lỗi không lường trước |

Mã lỗi riêng của từng feature xem trong `common/exception/ErrorCode.java`.

**Thêm mã lỗi mới:** thêm hằng `<FEATURE>_<VAN_DE>` vào `ErrorCode` (kèm HTTP status và message dự phòng), service ném `new BusinessException(ErrorCode.X, Map.of(...))`, và thêm khoá dịch `errors.<code>` vào cả `vi` lẫn `en`. Controller không tự bắt exception; `GlobalExceptionHandler` lo phần này.

## 6. Authentication

- **Access token**: JWT, hạn 1 giờ, trả trong body `AuthResponse { accessToken, expiresAt, user }`. Frontend giữ trong bộ nhớ và gửi qua `Authorization: Bearer`.
- **Claim**: `sub` = id người dùng (UUID), `role` (`student` | `teacher` | `admin`), `sid` = mã phiên, `iss` = `lingualoop`, `exp`.
- **Refresh token**: nằm trong cookie `ll_refresh` (`HttpOnly`, `Path=/api/v1/auth`, 30 ngày, trượt theo lần dùng), không nằm trong body. Frontend gọi với `credentials: 'include'`.
- **Khi token hết hạn**: gặp `401 TOKEN_INVALID` thì gọi `POST /auth/refresh` một lần rồi thử lại; gặp `AUTH_REFRESH_INVALID` thì về trang đăng nhập.
- **CSRF**: chặn bằng CORS allow-list (`app.cors.allowed-origins`), không dùng `*`.
- **Lấy người dùng hiện tại**: trong controller dùng `@CurrentUserId UUID userId`, ngoài controller dùng `SecurityUtils.currentUserId()`. Không bao giờ đọc `userId` từ body hay query.
- **Phân quyền** chi tiết hơn mức URL thì dùng `@PreAuthorize`.

## 7. RESTful Rules

1. URL là **danh từ số nhiều**, viết thường, nối bằng `-`: `/shadowing-attempts`, `/vocab/saved-words`.
2. Tài nguyên con lồng dưới tài nguyên cha: `/lessons/{lessonId}/sentences`, `/decks/{deckId}/groups`.
3. Hành động không phải CRUD dùng `POST /{id}/<động-từ>`: `/decks/{deckId}/publish`, `/reports/{reportId}/takedown`.
4. Dữ liệu của chính người đang đăng nhập dùng `/me` (`/users/me`), không truyền id người dùng.
5. Id trong path là UUID.
6. Lọc, tìm kiếm, sắp xếp, phân trang qua **query param**, không qua body của `GET`.
7. Method và status code đúng nghĩa như mục 2. Không trả `200` kèm `success: false`.
8. Request và response dùng DTO riêng, không trả entity.
9. Backend chỉ trả mã (`code`, enum), không trả câu hiển thị cho người dùng. Ngoại lệ là email, backend tự dịch theo `users.ui_language`.
10. Mọi lỗi đi qua `GlobalExceptionHandler` để có cùng một dạng `ErrorResponse`.
