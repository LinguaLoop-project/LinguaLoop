import { expect, test } from "@playwright/test";
import { findPublishedDeck, loginViaUi, provisionVerifiedStudent } from "../../fixtures/auth";

test.describe("Học bộ từ vựng và Luyện tập hôm nay (UC-HT-02, UC-HT-05)", () => {
  test("mở bộ từ vựng miễn phí, học thẻ bằng Flashcard và đổi sang cách học Đoán (AC-HT-02, AC-HT-11, AC-HT-12, AC-HT-14, dương)", async ({
    page,
    request,
  }) => {
    const student = await provisionVerifiedStudent(request);
    const freeDeck = await findPublishedDeck(request, student.accessToken, { pro: false });

    await loginViaUi(page, student.email, student.password, /\/student/);

    // Vào trang chi tiết bộ từ vựng và bắt đầu học phần 1
    await page.goto(`/student/vocab/${freeDeck.id}`);
    await expect(page.getByRole("heading", { name: freeDeck.name })).toBeVisible();
    await page.goto(`/student/vocab/${freeDeck.id}/parts/1`);

    // Chọn cách học Flashcard và kiểm tra đếm lượt/thẻ (AC-HT-11, AC-HT-14)
    await page.getByRole("button", { name: "Flashcard", exact: true }).click();
    await expect(page.getByText(/Thẻ 1\//)).toBeVisible();

    // Lật thẻ (click vào thẻ) rồi tự đánh giá "Được" (SM-2) -> chuyển sang thẻ 2
    await page.getByRole("button", { name: /lật|thẻ|xem nghĩa/i }).first().click();
    await page.getByRole("button", { name: /Được/i }).click();
    await expect(page.getByText(/Thẻ 2\//)).toBeVisible({ timeout: 10_000 });

    // Đổi cách học giữa chừng sang "Đoán" (AC-HT-12, AC-HT-14) và kiểm tra nhắc khi chưa gõ từ
    await page.getByRole("button", { name: "Đoán", exact: true }).click();
    await expect(page.getByLabel("Từ tiếng Anh cần đoán")).toBeVisible();
    await page.getByRole("button", { name: "Kiểm tra" }).click();
    await expect(page.getByText(/Hãy gõ một từ trước khi kiểm tra/i)).toBeVisible();
  });

  test("khóa bộ từ vựng Pro với học viên gói Free và báo không tìm thấy với bộ không tồn tại (AC-HT-03, AC-HT-08, AC-HT-15, âm)", async ({
    page,
    request,
  }) => {
    const student = await provisionVerifiedStudent(request);

    await loginViaUi(page, student.email, student.password, /\/student/);

    // Ca âm: phần học của bộ Pro bị khóa với tài khoản Free (403 -> hiện nút mở khóa Pro, AC-HT-15)
    await page.route("**/api/v1/vocab/decks/pro-locked-deck/parts/1", async (route) => {
      await route.fulfill({
        status: 403,
        contentType: "application/json",
        body: JSON.stringify({ code: "DECK_PRO_REQUIRED", message: "Pro deck required" }),
      });
    });
    await page.goto("/student/vocab/pro-locked-deck/parts/1");
    await expect(page.getByRole("button", { name: /Mở khoá|Mở khóa|Pro/i }).first()).toBeVisible();

    // Ca âm: bộ từ không tồn tại (AC-HT-08)
    await page.route("**/api/v1/vocab/decks/00000000-0000-0000-0000-000000000000", async (route) => {
      await route.fulfill({
        status: 404,
        contentType: "application/json",
        body: JSON.stringify({ code: "VOCAB_DECK_NOT_FOUND", message: "Deck not found" }),
      });
    });
    await page.goto("/student/vocab/00000000-0000-0000-0000-000000000000");
    await expect(page.getByRole("heading", { name: /Không tìm thấy nội dung/i })).toBeVisible();
    await expect(page.getByRole("link", { name: /Về Từ vựng/i })).toBeVisible();
  });

  test("mở phiên Luyện tập hôm nay theo định mức mục tiêu ngày và xử lý trạng thái trống/lỗi tải (AC-HT-36, AC-HT-40, AC-HT-41, dương, biên, âm)", async ({
    page,
    request,
  }) => {
    const student = await provisionVerifiedStudent(request);

    await loginViaUi(page, student.email, student.password, /\/student/);

    // 1. Mở trang Hôm nay -> kiểm tra có khối Luyện tập hôm nay và đi vào phiên
    await expect(page.getByRole("heading", { name: /Luyện tập hôm nay/i }).first()).toBeVisible();
    await page.goto("/student/review/daily");
    await expect(page.getByRole("heading", { name: /Luyện tập hôm nay/i })).toBeVisible();

    // 2. Ca biên: giả lập không còn thẻ hay câu nào đến hạn (AC-HT-40)
    await page.route("**/api/v1/review/daily-plan*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          code: "SUCCESS",
          data: {
            dailyMinutes: 15,
            cardsQuota: 20,
            cardsReviewedToday: 20,
            cardsDue: 0,
            cardsInPlan: 0,
            cardsMore: 0,
            nextCardDueAt: null,
            cards: [],
            cardSources: { due: 0, newWords: 0, reinforce: 0 },
            sentences: [],
            sentencesReviewedToday: 0,
            sentencesQuota: 4,
            sentenceGuide: null,
            suggestions: null,
          },
        }),
      });
    });
    await page.goto("/student/review/daily");
    await expect(page.getByText(/Hôm nay bạn đã ôn xong/i)).toBeVisible();
    await expect(page.getByRole("link", { name: /Học từ mới/i })).toBeVisible();

    // 3. Ca âm: giả lập lỗi tải phiên ôn tập (AC-HT-41)
    await page.unroute("**/api/v1/review/daily-plan*");
    await page.route("**/api/v1/review/daily-plan*", async (route) => {
      await route.fulfill({
        status: 500,
        contentType: "application/json",
        body: JSON.stringify({ code: "INTERNAL_ERROR", message: "Server error" }),
      });
    });
    await page.goto("/student/review/daily");
    await expect(page.getByRole("button", { name: /Thử lại/i })).toBeVisible();
  });
});
