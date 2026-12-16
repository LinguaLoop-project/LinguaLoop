import { expect, test } from "@playwright/test";
import { TEACHER_CREDS, loginViaUi } from "../../fixtures/auth";

test.describe("Tạo bài học từ link YouTube (UC-BH-03)", () => {
  test("báo lỗi khi link không hợp lệ, video đã có bài học hoặc thiếu chủ đề và trình độ (AC-BH-16, AC-BH-21, AC-BH-93, âm)", async ({
    page,
  }) => {
    await loginViaUi(page, TEACHER_CREDS.email, TEACHER_CREDS.password, /\/teacher/);
    await page.goto("/teacher/lessons");
    await expect(page.getByRole("heading", { name: /Bài học của tôi/i })).toBeVisible();

    const linkInput = page.getByLabel("Link YouTube");

    // 1. Ca âm: link không phải YouTube (AC-BH-16)
    await linkInput.fill("https://example.com/not-youtube");
    await expect(page.getByText(/Hãy nhập link video YouTube/i)).toBeVisible();

    // 2. Ca âm: video đã có bài học trên hệ thống (AC-BH-93)
    await page.route("**/api/v1/teacher/lessons/youtube/preview*", async (route) => {
      await route.fulfill({
        status: 409,
        contentType: "application/json",
        body: JSON.stringify({
          code: "LESSON_VIDEO_TAKEN",
          message: "Video already exists",
          details: { lessonId: "5df27b23-d3ac-4400-acff-9e40f9ac54d3", title: "Me at the zoo" },
        }),
      });
    });
    await linkInput.fill("https://www.youtube.com/watch?v=dQw4w9WgXcQ");
    await expect(page.getByText(/Video này đã có bài học trên hệ thống/i)).toBeVisible();

    // 3. Ca âm: thiếu chủ đề và trình độ khi bấm Bắt đầu tạo (AC-BH-21)
    await page.unroute("**/api/v1/teacher/lessons/youtube/preview*");
    await page.route("**/api/v1/teacher/lessons/youtube/preview*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          code: "SUCCESS",
          data: {
            youtubeId: "jNQXAC9IVRw",
            title: "Me at the zoo (E2E Preview)",
            durationSec: 19,
          },
        }),
      });
    });
    await linkInput.fill("https://www.youtube.com/watch?v=jNQXAC9IVRw");
    await expect(page.getByLabel("Tiêu đề", { exact: true })).toHaveValue("Me at the zoo (E2E Preview)");

    await page.getByRole("button", { name: /Bắt đầu tạo/i }).click();
    await expect(page.getByText(/Hãy chọn chủ đề/i)).toBeVisible();
    await expect(page.getByText(/Hãy chọn trình độ/i)).toBeVisible();
  });

  test("tạo bài học Nháp từ link YouTube hợp lệ thành công và hiển thị kết quả (AC-BH-14, dương)", async ({
    page,
  }) => {
    await page.route("**/api/v1/teacher/lessons/youtube/preview*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          code: "SUCCESS",
          data: {
            youtubeId: "9bZkp7q19f0",
            title: "Daily English Conversation E2E",
            durationSec: 125,
          },
        }),
      });
    });

    await page.route("**/api/v1/teacher/lessons/youtube", async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 201,
          contentType: "application/json",
          body: JSON.stringify({
            code: "SUCCESS",
            data: {
              id: "99999999-9999-9999-9999-999999999999",
              title: "Daily English Conversation E2E",
              sentenceCount: 12,
              ipaCount: 12,
              creditsCharged: 10,
              creditBalance: 190,
            },
          }),
        });
        return;
      }
      await route.continue();
    });

    await loginViaUi(page, TEACHER_CREDS.email, TEACHER_CREDS.password, /\/teacher/);
    await page.goto("/teacher/lessons");

    const createCard = page.getByRole("region", { name: /Tạo bài học từ video YouTube/i });
    await createCard.getByLabel("Link YouTube").fill("https://www.youtube.com/watch?v=9bZkp7q19f0");
    await expect(createCard.getByLabel("Tiêu đề", { exact: true })).toHaveValue("Daily English Conversation E2E");

    // Chọn chủ đề đầu tiên và trình độ B1 (SelectMenu dùng role="combobox")
    await createCard.getByRole("combobox", { name: "Chủ đề" }).click();
    await page.getByRole("option").nth(1).click();

    await createCard.getByRole("combobox", { name: "Trình độ" }).click();
    await page.getByRole("option", { name: "B1", exact: true }).click();

    await createCard.getByRole("button", { name: /Bắt đầu tạo/i }).click();
    await expect(page.getByText(/Đã tạo "Daily English Conversation E2E" gồm 12 câu/i)).toBeVisible({
      timeout: 15_000,
    });
  });
});
