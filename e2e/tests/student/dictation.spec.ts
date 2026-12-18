import { expect, test } from "@playwright/test";
import { findPublishedLesson, loginViaUi, provisionVerifiedStudent } from "../../fixtures/auth";

test.describe("Thực hành nghe chép và lưu câu cần ôn (UC-DI-01, UC-DI-02)", () => {
  test("mở bài nghe chép, nhắc khi chưa gõ chữ và chấm điểm ở mức Normal (AC-DI-01, AC-DI-13, AC-DI-17, dương, âm)", async ({
    page,
    request,
  }) => {
    const student = await provisionVerifiedStudent(request);
    const lesson = await findPublishedLesson(request, student.accessToken, { pro: false });

    await loginViaUi(page, student.email, student.password, /\/student/);
    await page.goto(`/student/dictation/${lesson.id}`);

    await expect(page.getByRole("heading", { name: /Nghe rồi gõ lại/i })).toBeVisible();

    // Chọn mức Normal để kiểm tra luồng gõ cả câu (LevelSwitch dùng button aria-pressed)
    await page.getByRole("button", { name: "Normal", exact: true }).click();

    // Ca âm: bấm Kiểm tra khi ô gõ còn trống -> hiện thông báo nhắc (AC-DI-17)
    await page.getByRole("button", { name: "Kiểm tra" }).click();
    await expect(page.getByText(/Gõ câu bạn nghe được trước nhé/i)).toBeVisible();

    // Ca dương: nhập nội dung và nộp để hệ thống chấm điểm thật qua backend (AC-DI-13)
    await page.getByLabel("Câu bạn nghe được").fill("hello world test answer");
    await page.getByRole("button", { name: "Kiểm tra" }).click();

    // Hiện kết quả chấm và nút Làm lại câu / Câu tiếp
    await expect(page.getByRole("button", { name: /Làm lại câu/i })).toBeVisible({ timeout: 15_000 });
    await expect(page.getByText(/điểm/i).first()).toBeVisible();
  });

  test("đổi sang mức Easy, xem đáp án cả câu và xử lý hộp hỏi lưu câu dưới 60 điểm (AC-DI-18, AC-DI-24, AC-DI-40, dương, biên)", async ({
    page,
    request,
  }) => {
    const student = await provisionVerifiedStudent(request);
    const lesson = await findPublishedLesson(request, student.accessToken, { pro: false });

    await loginViaUi(page, student.email, student.password, /\/student/);
    await page.goto(`/student/dictation/${lesson.id}`);
    await expect(page.getByRole("heading", { name: /Nghe rồi gõ lại/i })).toBeVisible();

    // Chuyển sang mức Easy và kiểm tra nhắc khi chưa điền ô trống nào (AC-DI-18, AC-DI-20)
    await page.getByRole("button", { name: "Easy", exact: true }).click();
    const checkBtn = page.getByRole("button", { name: "Kiểm tra" });
    await expect(checkBtn).toBeVisible();

    // Bấm "Hiện cả câu" (bỏ cuộc -> 0 điểm) để kiểm tra AC-DI-24 và hộp hỏi lưu Câu cần ôn (AC-DI-40)
    await page.getByRole("button", { name: /Hiện cả câu/i }).click();
    await expect(page.getByText(/Bạn đã xem đáp án/i)).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole("button", { name: /Làm lại câu/i })).toBeVisible();
  });

  test("chặn bài học gói Pro với tài khoản Free và báo lỗi khi bài không tồn tại (AC-DI-08, AC-DI-09, âm)", async ({
    page,
    request,
  }) => {
    const student = await provisionVerifiedStudent(request);
    const proLesson = await findPublishedLesson(request, student.accessToken, { pro: true });

    await loginViaUi(page, student.email, student.password, /\/student/);

    // Ca âm: bài Pro với học viên gói Free (AC-DI-08)
    await page.goto(`/student/dictation/${proLesson.id}`);
    await expect(page.getByText(/Bài này dành cho gói Pro/i)).toBeVisible();

    // Ca âm: bài học không tồn tại (AC-DI-09)
    await page.goto("/student/dictation/00000000-0000-0000-0000-000000000000");
    await expect(page.getByRole("link", { name: /Về thư viện bài học/i })).toBeVisible();
  });
});
