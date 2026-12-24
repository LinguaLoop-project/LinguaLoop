# Frontend LinguaLoop

Ứng dụng web React 19 + TypeScript + Vite, giao diện cho học viên, giáo viên và quản trị viên.

## Chạy

Cần Node.js 20 và backend đang chạy. Sao chép `.env.example` thành `.env` rồi điền biến cần dùng.

```bash
npm ci
npm run dev            # http://localhost:5173
```

| Lệnh | Việc |
|---|---|
| `npm run build` | Kiểm tra kiểu và đóng gói |
| `npm run lint` | ESLint |
| `npm test` | Test (Vitest) |
| `npm run test:coverage` | Test kèm độ phủ, ngưỡng dòng 70% |

## Cấu trúc `src/`

| Thư mục | Nội dung |
|---|---|
| `app/` | Khai báo route và guard theo vai trò |
| `features/<tên>/` | Mỗi chức năng một thư mục, tên trùng feature của backend khi có |
| `api/` | HTTP client, token, xử lý lỗi |
| `components/`, `hooks/`, `stores/`, `lib/` | Phần dùng chung |
| `i18n/` | Bản dịch `vi` và `en` |
| `styles/` | Token màu và CSS chung |
| `test/` | Tiện ích dùng chung cho test |

Quy ước: [CODING-CONVENTION.md](../docs/convention/CODING-CONVENTION.md), [TESTING-CONVENTION.md](../docs/convention/TESTING-CONVENTION.md), giao diện theo [DESIGN.v2.md](../design/DESIGN.v2.md).
