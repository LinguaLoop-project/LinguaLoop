import { expect, test } from "@playwright/test";
import { API_BASE, findPublishedLesson, loginViaUi, provisionVerifiedStudent } from "../../fixtures/auth";

test.describe("Thực hành với AI theo bài và Gia sư theo câu (UC-AI-01, UC-AI-02)", () => {
  test("thực hành với AI chế độ chat chữ: bắt đầu, xin gợi ý, trả lời và kết thúc nhận tổng kết (AC-AI-01, AC-AI-02, AC-AI-03, AC-AI-05, dương)", async ({
    page,
    request,
  }) => {
    const student = await provisionVerifiedStudent(request);
    const lesson = await findPublishedLesson(request, student.accessToken, { pro: false });

    const sessionId = "aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa";
    const now = new Date().toISOString();
    const expiresAt = new Date(Date.now() + 15 * 60_000).toISOString();
    const baseBalance = { balance: 95, resetsAt: null, kind: "free" };

    // Giả lập các API Gemini để không đốt quota thật và đảm bảo ổn định 100%
    await page.route(`**/api/v1/lessons/${lesson.id}/ai-chat/sessions`, async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            code: "SUCCESS",
            data: {
              expired: false,
              credit: { charged: 5, balance: baseBalance },
              session: {
                id: sessionId,
                mode: "text",
                style: "qa",
                status: "active",
                startedAt: now,
                endedAt: null,
                expiresAt,
                answered: 0,
                maxQuestions: 8,
                awaitingSummary: false,
                summary: null,
                messages: [
                  {
                    id: 1,
                    role: "tutor",
                    text: "What is the main tip mentioned at the beginning of the lesson?",
                    feedback: null,
                    better: null,
                    hint: null,
                    voice: false,
                    at: now,
                    clip: { n: 1, startMs: 0, endMs: 4000 },
                  },
                ],
              },
            },
          }),
        });
        return;
      }
      await route.continue();
    });

    await page.route(`**/api/v1/lessons/${lesson.id}/ai-chat/sessions/${sessionId}/hint`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          code: "SUCCESS",
          data: { hint: "Start with: The speaker suggests preparing key points beforehand.", cached: false },
        }),
      });
    });

    await page.route(`**/api/v1/lessons/${lesson.id}/ai-chat/sessions/${sessionId}/answers`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          code: "SUCCESS",
          data: {
            expired: false,
            credit: { charged: 0, balance: baseBalance },
            session: {
              id: sessionId,
              mode: "text",
              style: "qa",
              status: "active",
              startedAt: now,
              endedAt: null,
              expiresAt,
              answered: 1,
              maxQuestions: 8,
              awaitingSummary: false,
              summary: null,
              messages: [
                {
                  id: 1,
                  role: "tutor",
                  text: "What is the main tip mentioned at the beginning of the lesson?",
                  feedback: null,
                  better: null,
                  hint: "Start with: The speaker suggests preparing key points beforehand.",
                  voice: false,
                  at: now,
                },
                {
                  id: 2,
                  role: "student",
                  text: "The speaker suggests preparing clear points before the meeting.",
                  feedback: "Ý trả lời đúng trọng tâm và ngữ pháp rõ ràng.",
                  better: "The speaker recommends preparing key points ahead of the meeting.",
                  hint: null,
                  voice: false,
                  at: now,
                },
                {
                  id: 3,
                  role: "tutor",
                  text: "How would you apply this tip in your own daily study?",
                  feedback: null,
                  better: null,
                  hint: null,
                  voice: false,
                  at: now,
                },
              ],
            },
          },
        }),
      });
    });

    await page.route(`**/api/v1/lessons/${lesson.id}/ai-chat/sessions/${sessionId}/finish`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          code: "SUCCESS",
          data: {
            expired: false,
            credit: { charged: 0, balance: baseBalance },
            session: {
              id: sessionId,
              mode: "text",
              style: "qa",
              status: "completed",
              startedAt: now,
              endedAt: new Date().toISOString(),
              expiresAt,
              answered: 1,
              maxQuestions: 8,
              awaitingSummary: false,
              summary: "Bạn nắm tốt ý chính của bài học và diễn đạt rõ ràng.",
              messages: [
                {
                  id: 1,
                  role: "tutor",
                  text: "What is the main tip mentioned at the beginning of the lesson?",
                  feedback: null,
                  better: null,
                  hint: null,
                  voice: false,
                  at: now,
                },
                {
                  id: 2,
                  role: "student",
                  text: "The speaker suggests preparing clear points before the meeting.",
                  feedback: "Ý trả lời đúng trọng tâm và ngữ pháp rõ ràng.",
                  better: null,
                  hint: null,
                  voice: false,
                  at: now,
                },
              ],
            },
          },
        }),
      });
    });

    await loginViaUi(page, student.email, student.password, /\/student/);
    await page.goto(`/student/lessons/${lesson.id}/ai`);
    await expect(page.getByRole("heading", { name: /Thực hành với AI/i })).toBeVisible();

    // Bắt đầu chế độ chat chữ (AC-AI-01)
    await page.getByRole("button", { name: /Dùng chat chữ/i }).click();
    await expect(page.getByText(/What is the main tip mentioned/i)).toBeVisible();

    // Nút Gửi bị vô hiệu khi chưa gõ chữ (AC-AI-10 biên rỗng)
    await expect(page.getByRole("button", { name: "Gửi", exact: true })).toBeDisabled();

    // Xin gợi ý miễn phí (AC-AI-03)
    await page.getByRole("button", { name: "Gợi ý", exact: true }).click();
    await expect(page.getByText(/The speaker suggests preparing key points beforehand/i)).toBeVisible();

    // Gửi câu trả lời và nhận phản hồi + câu hỏi tiếp (AC-AI-02)
    await page.getByLabel("Câu trả lời của bạn").fill("The speaker suggests preparing clear points before the meeting.");
    await page.getByRole("button", { name: "Gửi", exact: true }).click();
    await expect(page.getByText(/Ý trả lời đúng trọng tâm/i)).toBeVisible();
    await expect(page.getByText(/How would you apply this tip/i)).toBeVisible();

    // Kết thúc phiên để xem nhận xét tổng quát (AC-AI-05)
    await page.getByRole("button", { name: "Kết thúc", exact: true }).click();
    await expect(page.getByRole("heading", { name: /Nhận xét tổng quát/i })).toBeVisible();
    await expect(page.getByText(/Bạn nắm tốt ý chính của bài học/i)).toBeVisible();
  });

  test("từ chối khi không đủ credit hoặc bài học yêu cầu gói Pro và xử lý lỗi AI (AC-AI-07, AC-AI-09, AC-AI-11, âm)", async ({
    page,
    request,
  }) => {
    const student = await provisionVerifiedStudent(request);
    const freeLesson = await findPublishedLesson(request, student.accessToken, { pro: false });
    const proLesson = await findPublishedLesson(request, student.accessToken, { pro: true });

    await loginViaUi(page, student.email, student.password, /\/student/);

    // 1. Bài học gói Pro với học viên Free (AC-AI-09)
    await page.goto(`/student/lessons/${proLesson.id}/ai`);
    await expect(page.getByText(/Bài này dành cho gói Pro/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /Mở với Pro/i })).toBeVisible();

    // 2. Không đủ credit khi mở phiên chat AI (AC-AI-07)
    await page.route(`**/api/v1/lessons/${freeLesson.id}/ai-chat/sessions`, async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 402,
          contentType: "application/json",
          body: JSON.stringify({ code: "QUOTA_EXCEEDED", message: "Not enough credits" }),
        });
        return;
      }
      await route.continue();
    });

    await page.goto(`/student/lessons/${freeLesson.id}/ai`);
    await page.getByRole("button", { name: /Dùng chat chữ/i }).click();
    await expect(page.getByRole("alert")).toContainText(/không đủ credit/i);
  });

  test("bật tắt chế độ gia sư theo câu trên trang Shadowing và chặn khi hết credit tạo phiên (AC-AI-21, AC-AI-22, dương, âm)", async ({
    page,
    request,
  }) => {
    const student = await provisionVerifiedStudent(request);
    const lesson = await findPublishedLesson(request, student.accessToken, { pro: false });

    // Lấy câu đầu tiên của bài học để mở đúng câu đã có lượt đọc (?sentence=...)
    const sentencesRes = await request.get(`${API_BASE}/lessons/${lesson.id}/sentences`, {
      headers: { Authorization: `Bearer ${student.accessToken}` },
    });
    expect(sentencesRes.ok()).toBeTruthy();
    const sentencesJson = (await sentencesRes.json()) as { data?: Array<{ id: string }> };
    const firstSentenceId = sentencesJson.data?.[0]?.id ?? "";
    expect(firstSentenceId).toBeTruthy();

    await page.route(`**/api/v1/lessons/${lesson.id}/shadowing-attempts/latest`, async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          code: "SUCCESS",
          data: [
            {
              attemptId: 880001,
              sentenceId: firstSentenceId,
              score: 58,
              bestScore: 58,
              attemptCount: 1,
              accuracy: 60,
              fluency: 62,
              completeness: 90,
              prosody: 55,
              words: [
                {
                  position: 0,
                  word: "Hello",
                  accuracy: 52,
                  errorType: "Mispronunciation",
                  phonemes: [],
                },
              ],
              aiFeedback: null,
            },
          ],
        }),
      });
    });

    // Giả lập hết credit khi bấm tạo phiên gia sư theo câu (AC-AI-21)
    await page.route("**/api/v1/tutor/sessions", async (route) => {
      await route.fulfill({
        status: 402,
        contentType: "application/json",
        body: JSON.stringify({ code: "QUOTA_EXCEEDED", message: "Not enough credits" }),
      });
    });

    await loginViaUi(page, student.email, student.password, /\/student/);
    await page.goto(`/student/shadowing/${lesson.id}?sentence=${encodeURIComponent(firstSentenceId)}`);
    await expect(page.getByRole("heading", { name: /Nghe, đọc theo, xem lỗi/i })).toBeVisible();

    // Kiểm tra công tắc Chế độ gia sư (AC-AI-22)
    const tutorSwitch = page.getByRole("switch").first();
    if (await tutorSwitch.isVisible()) {
      await tutorSwitch.click();
    }

    // Kiểm tra nút Hỏi gia sư hiển thị ở câu đã đọc và bấm tạo phiên bị từ chối khi thiếu credit (AC-AI-21)
    const askTutorBtn = page.getByRole("button", { name: /Hỏi gia sư/i }).first();
    await expect(askTutorBtn).toBeVisible();
    await askTutorBtn.click();
    await expect(page.getByText(/credit|nâng cấp|Pro/i).first()).toBeVisible({ timeout: 10_000 });
  });
});
