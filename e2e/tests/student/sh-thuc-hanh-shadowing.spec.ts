import { expect, test } from "@playwright/test";
import { findPublishedLesson, loginViaUi, provisionVerifiedStudent } from "../../fixtures/auth";

const MOCK_SHADOWING_ASSESSMENT = {
  code: "SUCCESS",
  message: "OK",
  data: {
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
  },
};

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
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify(MOCK_SHADOWING_ASSESSMENT),
        });
        return;
      }
      await route.continue();
    });
    await page.route("**/api/v1/tutor/offers", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ code: "SUCCESS", data: { offer: false } }),
      });
    });

    await loginViaUi(page, student.email, student.password, /\/student/);
    await page.goto(`/student/shadowing/${lesson.id}`);
    await expect(page.getByRole("heading", { name: /Nghe, đọc theo, xem lỗi/i })).toBeVisible();

    // Ghi âm ngắn với micro giả lập rồi dừng để gửi chấm
    await page.getByRole("button", { name: /Bấm để đọc/i }).click();
    await expect(page.getByRole("button", { name: /Đang ghi/i })).toBeVisible();
    await page.waitForTimeout(1200);
    await page.getByRole("button", { name: /Đang ghi/i }).click();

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
        await route.fulfill({
          status: 422,
          contentType: "application/json",
          body: JSON.stringify({ code: "SHADOWING_NO_SPEECH", message: "No speech detected" }),
        });
      } else {
        await route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({ code: "SHADOWING_SERVICE_BUSY", message: "Service busy" }),
        });
      }
    });

    await loginViaUi(page, student.email, student.password, /\/student/);
    await page.goto(`/student/shadowing/${lesson.id}`);
    await expect(page.getByRole("heading", { name: /Nghe, đọc theo, xem lỗi/i })).toBeVisible();

    // Lần 1: không nghe thấy giọng nói (AC-SH-13)
    await page.getByRole("button", { name: /Bấm để đọc/i }).click();
    await page.waitForTimeout(1200);
    await page.getByRole("button", { name: /Đang ghi/i }).click();
    await expect(page.getByText(/Không nghe thấy giọng nói/i)).toBeVisible({ timeout: 15_000 });

    // Lần 2: dịch vụ chấm quá tải / sự cố (AC-SH-14)
    await page.getByRole("button", { name: /Bấm để đọc/i }).click();
    await page.waitForTimeout(1200);
    await page.getByRole("button", { name: /Đang ghi/i }).click();
    await expect(page.getByRole("button", { name: /Thử lại/i })).toBeVisible({ timeout: 15_000 });
  });

  test("từ chối mở bài học gói Pro với tài khoản Free và báo lỗi bài không tồn tại (AC-SH-10, âm)", async ({
    page,
    request,
  }) => {
    const student = await provisionVerifiedStudent(request);
    const proLesson = await findPublishedLesson(request, student.accessToken, { pro: true });

    await loginViaUi(page, student.email, student.password, /\/student/);

    // Bài Pro với tài khoản Free
    await page.goto(`/student/shadowing/${proLesson.id}`);
    await expect(page.getByRole("button", { name: /Mở với Pro|Nâng cấp/i })).toBeVisible();

    // Bài không tồn tại
    await page.goto("/student/shadowing/00000000-0000-0000-0000-000000000000");
    await expect(page.getByRole("link", { name: /Thư viện|Quay lại/i }).first()).toBeVisible();
  });
});
