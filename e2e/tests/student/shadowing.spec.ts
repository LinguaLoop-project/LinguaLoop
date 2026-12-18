import { expect, test, type Page } from "@playwright/test";
import { findPublishedLesson, loginViaUi, provisionVerifiedStudent } from "../../fixtures/auth";
import { fulfillApiError, fulfillApiOk } from "../../fixtures/mockApi";

const MOCK_SHADOWING_ASSESSMENT_DATA = {
  attemptId: 990001,
  score: 72,
  accuracy: 74,
  fluency: 78,
  completeness: 100,
  prosody: 66,
  words: [
    {
      position: 0,
      word: "Think",
      accuracy: 48,
      outcome: "mispronounced",
      phonemes: [
        {
          symbol: "t",
          expected: "θ",
          accuracy: 42,
          needsFix: true,
          tip: "Đặt đầu lưỡi nhẹ giữa hai hàm răng và thổi hơi đều, không bật mạnh như âm /t/.",
          mouthVideo: {
            url: null,
            locked: true,
          },
        },
        {
          symbol: "ɪ",
          expected: "ɪ",
          accuracy: 88,
          needsFix: false,
          tip: null,
          mouthVideo: null,
        },
      ],
    },
    {
      position: 1,
      word: "about",
      accuracy: 91,
      outcome: "correct",
      phonemes: [
        {
          symbol: "ə",
          expected: "ə",
          accuracy: 91,
          needsFix: false,
          tip: null,
          mouthVideo: null,
        },
      ],
    },
  ],
};

/**
 * Bắt đầu ghi âm, chờ AudioWorklet thu đủ >= 16 khối PCM (mỗi khối 40ms -> >= 640ms, vượt ngưỡng tối thiểu 0,5s
 * theo BR-SHADOW-03 trong `useWavRecorder.ts`) thông qua số cột sóng âm hiển thị trên DOM, rồi bấm dừng.
 */
async function recordValidAudioClip(page: Page): Promise<void> {
  await page.getByRole("button", { name: /Bấm để đọc/i }).click();
  const stopBtn = page.getByRole("button", { name: /Đang ghi/i });
  await expect(stopBtn).toBeVisible();
  await expect
    .poll(async () => page.locator('div[aria-hidden="true"] > span.bg-danger').count(), {
      message: "Chờ AudioWorklet thu đủ >= 16 khối PCM (> 0,5 giây theo BR-SHADOW-03)",
      timeout: 10_000,
    })
    .toBeGreaterThanOrEqual(16);
  await stopBtn.click();
}

test.describe("Thực hành Shadowing và xem điểm phát âm (UC-SH-01, UC-SH-02)", () => {
  test("ghi âm, chấm phát âm giả lập Azure và hiển thị đủ 4 chỉ số, từ sai, mẹo tiếng Việt và khóa video khẩu hình gói Free (AC-SH-01, AC-SH-15, AC-SH-17, AC-SH-18, AC-SH-19, dương)", async ({
    page,
    request,
  }) => {
    const student = await provisionVerifiedStudent(request);
    const lesson = await findPublishedLesson(request, student.accessToken, { pro: false });

    // Giả lập dịch vụ chấm phát âm Azure để không tốn hạn mức F0 và kết quả ổn định
    await page.route("**/api/v1/sentences/*/shadowing-attempts", async (route) => {
      if (route.request().method() === "POST") {
        await fulfillApiOk(route, MOCK_SHADOWING_ASSESSMENT_DATA);
        return;
      }
      await route.continue();
    });
    await page.route("**/api/v1/tutor/offers", async (route) => {
      await fulfillApiOk(route, { offer: false });
    });

    await loginViaUi(page, student.email, student.password, /\/student/);
    await page.goto(`/student/shadowing/${lesson.id}`);
    await expect(page.getByRole("heading", { name: /Nghe, đọc theo, xem lỗi/i })).toBeVisible();

    // Ghi âm ngắn với micro giả lập chờ theo điều kiện sóng âm rồi dừng để gửi chấm
    await recordValidAudioClip(page);

    // Kiểm tra điểm tổng và 4 chỉ số thành phần (AC-SH-15)
    await expect(page.getByText("Chính xác 74")).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText("Trôi chảy 78")).toBeVisible();
    await expect(page.getByText("Đầy đủ 100")).toBeVisible();
    await expect(page.getByText("Ngữ điệu 66")).toBeVisible();

    // Bấm vào từ đọc chưa chuẩn để xem âm vị sai, mẹo tiếng Việt và nút mở khóa video khẩu hình (AC-SH-17, AC-SH-18, AC-SH-19)
    await page.getByRole("button", { name: /Think/i }).first().click();
    await expect(page.getByText(/Đặt đầu lưỡi nhẹ giữa hai hàm răng/i)).toBeVisible();
    await expect(page.getByRole("button", { name: /Mở với Pro/i })).toBeVisible();
  });

  test("thông báo rõ khi không nghe thấy tiếng nói hoặc dịch vụ chấm quá tải (AC-SH-13, AC-SH-14, âm)", async ({
    page,
    request,
  }) => {
    const student = await provisionVerifiedStudent(request);
    const lesson = await findPublishedLesson(request, student.accessToken, { pro: false });

    let attemptCall = 0;
    await page.route("**/api/v1/sentences/*/shadowing-attempts", async (route) => {
      if (route.request().method() !== "POST") {
        await route.continue();
        return;
      }
      attemptCall += 1;
      if (attemptCall === 1) {
        await fulfillApiError(route, 422, "SHADOWING_NO_SPEECH", "No speech detected");
      } else {
        await fulfillApiError(route, 503, "SHADOWING_SERVICE_BUSY", "Service busy");
      }
    });

    await loginViaUi(page, student.email, student.password, /\/student/);
    await page.goto(`/student/shadowing/${lesson.id}`);
    await expect(page.getByRole("heading", { name: /Nghe, đọc theo, xem lỗi/i })).toBeVisible();

    // Lần 1: không nghe thấy giọng nói (AC-SH-13)
    await recordValidAudioClip(page);
    await expect(page.getByText(/Không nghe thấy giọng nói/i)).toBeVisible({ timeout: 15_000 });

    // Lần 2: dịch vụ chấm quá tải / sự cố (AC-SH-14)
    await recordValidAudioClip(page);
    await expect(page.getByRole("button", { name: /Thử lại/i })).toBeVisible({ timeout: 15_000 });
  });

  test("từ chối mở bài học gói Pro với tài khoản Free và báo lỗi bài không tồn tại (AC-SH-10, âm)", async ({
    page,
    request,
  }) => {
    const student = await provisionVerifiedStudent(request);
    const proLesson = await findPublishedLesson(request, student.accessToken, { pro: true });

    await loginViaUi(page, student.email, student.password, /\/student/);

    // Bài Pro với tài khoản Free (chạy thật qua backend)
    await page.goto(`/student/shadowing/${proLesson.id}`);
    await expect(page.getByRole("button", { name: /Mở với Pro|Nâng cấp/i })).toBeVisible();

    // Bài không tồn tại (chạy thật qua backend)
    await page.goto("/student/shadowing/00000000-0000-0000-0000-000000000000");
    await expect(page.getByRole("link", { name: /Thư viện|Quay lại/i }).first()).toBeVisible();
  });
});
