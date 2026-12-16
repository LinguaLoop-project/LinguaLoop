import { expect, type APIRequestContext, type Page } from "@playwright/test";

export const BASE_URL = process.env.E2E_BASE_URL || "http://localhost:5173";
export const API_BASE = process.env.E2E_API_URL || "http://localhost:8080/api/v1";
export const MAILPIT_URL = process.env.E2E_MAILPIT_URL || "http://localhost:8025";

export const ADMIN_CREDS = {
  email: process.env.E2E_ADMIN_EMAIL || "admin@lingualoop.local",
  password: process.env.E2E_ADMIN_PASSWORD || "Dev12345!",
};

export const TEACHER_CREDS = {
  email: process.env.E2E_TEACHER_EMAIL || "teacher@lingualoop.local",
  password: process.env.E2E_TEACHER_PASSWORD || "Dev12345!",
};

export const DEFAULT_TEST_PASSWORD = process.env.E2E_TEST_PASSWORD || "Dev12345!";

export interface TestStudent {
  email: string;
  password: string;
  displayName: string;
  accessToken: string;
}

export function uniqueEmail(prefix = "e2e"): string {
  const rand = Math.random().toString(36).slice(2, 8);
  return `${prefix}-${Date.now()}-${rand}@example.test`;
}

/**
 * Chờ thư mới nhất gửi tới `toEmail` trên Mailpit và trả nội dung text + HTML.
 * Dùng cho luồng xác thực email (UC-TK-05) và quên mật khẩu (UC-TK-06).
 */
export async function waitForMailpitMessage(
  request: APIRequestContext,
  toEmail: string,
  options: { subjectIncludes?: string; minCount?: number; timeoutMs?: number } = {},
): Promise<{ id: string; subject: string; text: string; html: string }> {
  const { subjectIncludes, minCount = 1, timeoutMs = 15_000 } = options;
  const deadline = Date.now() + timeoutMs;

  while (Date.now() < deadline) {
    const searchRes = await request.get(`${MAILPIT_URL}/api/v1/search`, {
      params: { query: `to:${toEmail}` },
    });
    if (searchRes.ok()) {
      const data = (await searchRes.json()) as {
        messages?: Array<{ ID: string; Subject: string }>;
      };
      const matches = (data.messages ?? []).filter((m) =>
        subjectIncludes ? m.Subject.toLowerCase().includes(subjectIncludes.toLowerCase()) : true,
      );
      if (matches.length >= minCount) {
        const latest = matches[0];
        const msgRes = await request.get(`${MAILPIT_URL}/api/v1/message/${latest.ID}`);
        if (msgRes.ok()) {
          const msg = (await msgRes.json()) as {
            ID: string;
            Subject: string;
            Text?: string;
            HTML?: string;
          };
          return {
            id: msg.ID,
            subject: msg.Subject,
            text: msg.Text ?? "",
            html: msg.HTML ?? "",
          };
        }
      }
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }

  throw new Error(`Không tìm thấy email gửi tới ${toEmail} trên Mailpit trong ${timeoutMs}ms.`);
}

export function extractTokenFromEmail(content: string, pathSegment: "verify-email" | "reset-password"): string {
  const regex = new RegExp(`/${pathSegment}\\?token=([A-Za-z0-9._~%+-]+)`, "i");
  const match = regex.exec(content);
  if (!match) {
    throw new Error(`Không tìm thấy liên kết /${pathSegment}?token=... trong nội dung email.`);
  }
  return decodeURIComponent(match[1]);
}

/**
 * Tạo nhanh một học viên mới qua API, xác thực email qua Mailpit và (tuỳ chọn) hoàn tất onboarding.
 * Giúp mỗi bài test độc lập hoàn toàn, không dính dữ liệu cũ hay trạng thái khóa của lần chạy trước.
 */
export async function provisionVerifiedStudent(
  request: APIRequestContext,
  options: { onboard?: boolean; displayName?: string; password?: string } = {},
): Promise<TestStudent> {
  const { onboard = true, displayName = "Học viên E2E", password = DEFAULT_TEST_PASSWORD } = options;
  const email = uniqueEmail("e2e-hv");

  const regRes = await request.post(`${API_BASE}/auth/register`, {
    data: { email, password, displayName, acceptTerms: true },
  });
  expect(regRes.status(), `Đăng ký tài khoản mẫu ${email} thất bại`).toBe(201);

  const mail = await waitForMailpitMessage(request, email);
  const token = extractTokenFromEmail(`${mail.text}\n${mail.html}`, "verify-email");

  const verifyRes = await request.post(`${API_BASE}/auth/verify-email`, {
    data: { token },
  });
  expect(verifyRes.ok(), `Xác thực email cho ${email} thất bại`).toBeTruthy();

  const loginRes = await request.post(`${API_BASE}/auth/login`, {
    data: { email, password },
  });
  expect(loginRes.ok(), `Đăng nhập tài khoản mẫu ${email} thất bại`).toBeTruthy();
  const loginBody = (await loginRes.json()) as { data: { accessToken: string } };
  const accessToken = loginBody.data.accessToken;

  if (onboard) {
    const profileRes = await request.put(`${API_BASE}/users/me/learning-profile`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      data: {
        displayName,
        dailyMinutes: 15,
        uiLanguage: "vi",
        timezone: "Asia/Ho_Chi_Minh",
        acceptTerms: true,
        cefrLevel: "B1",
      },
    });
    expect(profileRes.ok(), `Hoàn tất onboarding cho ${email} thất bại`).toBeTruthy();
  }

  return { email, password, displayName, accessToken };
}

export async function loginApi(
  request: APIRequestContext,
  email: string,
  password: string,
): Promise<string> {
  const res = await request.post(`${API_BASE}/auth/login`, {
    data: { email, password },
  });
  expect(res.ok(), `API login thất bại cho ${email} (${res.status()})`).toBeTruthy();
  const body = (await res.json()) as { data: { accessToken: string } };
  return body.data.accessToken;
}

/** Đăng nhập qua giao diện thật (`/auth/login`) dùng locator theo nhãn và vai trò. */
export async function loginViaUi(
  page: Page,
  email: string,
  password: string,
  expectedUrl: RegExp = /\/(student|teacher|admin|onboarding)/,
): Promise<void> {
  await page.goto("/auth/login");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(expectedUrl, { timeout: 15_000 });
}

export interface PublishedLessonSummary {
  id: string;
  title: string;
  pro?: boolean;
  isPro?: boolean;
  locked?: boolean;
}

/** Lấy một bài học đã xuất bản (Free hoặc Pro) đang có trong hệ thống để chạy test. */
export async function findPublishedLesson(
  request: APIRequestContext,
  accessToken: string,
  options: { pro?: boolean } = {},
): Promise<PublishedLessonSummary> {
  const { pro = false } = options;
  const res = await request.get(`${API_BASE}/lessons`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    params: { page: 0, size: 50 },
  });
  expect(res.ok(), "Không tải được danh sách bài học").toBeTruthy();
  const body = (await res.json()) as {
    data: { content?: PublishedLessonSummary[]; items?: PublishedLessonSummary[] };
  };
  const items = body.data.content ?? body.data.items ?? [];
  const match = items.find((lesson) => {
    const isPro = Boolean(lesson.pro ?? lesson.isPro ?? lesson.locked);
    return isPro === pro;
  });
  expect(match, `Không tìm thấy bài học đã xuất bản (pro=${pro}) trong dữ liệu mẫu`).toBeTruthy();
  return match!;
}

export interface PublishedDeckSummary {
  id: string;
  name: string;
  pro?: boolean;
  isPro?: boolean;
  locked?: boolean;
}

/** Lấy một bộ từ vựng đã xuất bản (Free hoặc Pro) đang có trong hệ thống. */
export async function findPublishedDeck(
  request: APIRequestContext,
  accessToken: string,
  options: { pro?: boolean } = {},
): Promise<PublishedDeckSummary> {
  const { pro = false } = options;
  const res = await request.get(`${API_BASE}/vocab/decks`, {
    headers: { Authorization: `Bearer ${accessToken}` },
  });
  expect(res.ok(), "Không tải được danh sách bộ từ vựng").toBeTruthy();
  const body = (await res.json()) as {
    data: {
      decks?: PublishedDeckSummary[];
      systemDecks?: PublishedDeckSummary[];
      explore?: PublishedDeckSummary[];
    } | PublishedDeckSummary[];
  };
  const raw = Array.isArray(body.data)
    ? body.data
    : (body.data.decks ?? body.data.systemDecks ?? body.data.explore ?? []);
  const match = raw.find((deck) => {
    const isPro = Boolean(deck.pro ?? deck.isPro ?? deck.locked);
    return isPro === pro;
  });
  expect(match, `Không tìm thấy bộ từ vựng đã xuất bản (pro=${pro})`).toBeTruthy();
  return match!;
}
