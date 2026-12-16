import { expect, test } from "@playwright/test";
import { ADMIN_CREDS, TEACHER_CREDS, loginViaUi } from "../../fixtures/auth";

const REPORT_ID_ERROR = "33333333-3333-3333-3333-333333333331";
const REPORT_ID_OFFENSIVE = "33333333-3333-3333-3333-333333333332";

const MOCK_TEACHER_REPORT_ITEM = {
  id: REPORT_ID_ERROR,
  targetType: "sentence",
  targetId: "44444444-4444-4444-4444-444444444441",
  content: "I am going to the market.",
  containerId: "55555555-5555-5555-5555-555555555551",
  containerName: "Everyday English Lesson",
  reason: "translation",
  reportCount: 1,
  firstReportedAt: "2026-12-15T08:00:00Z",
  lastReportedAt: "2026-12-15T08:00:00Z",
  status: "waiting_teacher",
  overdue: false,
  ownerId: "00000000-0000-0000-0000-000000000002",
  ownerName: "LinguaLoop Teacher",
  noHandler: false,
  containerDeleted: false,
};

const MOCK_TEACHER_REPORT_DETAIL = {
  item: MOCK_TEACHER_REPORT_ITEM,
  snapshot: { text_en: "I am going to the market.", text_vi: "Tôi đi ra công viên." },
  current: { text_en: "I am going to the market.", text_vi: "Tôi đi ra công viên." },
  reports: [
    {
      id: "66666666-6666-6666-6666-666666666661",
      reportedAt: "2026-12-15T08:00:00Z",
      suggestedFix: "Tôi đang đi ra chợ.",
      fixField: "text_vi",
      description: "Bản dịch nhầm chợ thành công viên.",
      status: "waiting_teacher",
      handledAt: null,
      handledBy: null,
      handlingNote: null,
      reporterId: null,
      reporterName: null,
      reporterStats: null,
    },
  ],
  actions: ["resolve", "reject"],
  takedownCount: 0,
  imageUrl: null,
};

const MOCK_ADMIN_OFFENSIVE_ITEM = {
  id: REPORT_ID_OFFENSIVE,
  targetType: "sentence",
  targetId: "44444444-4444-4444-4444-444444444442",
  content: "Inappropriate sentence sample",
  containerId: "55555555-5555-5555-5555-555555555552",
  containerName: "Sample Lesson For Moderation",
  reason: "offensive",
  reportCount: 2,
  firstReportedAt: "2026-12-14T08:00:00Z",
  lastReportedAt: "2026-12-15T09:00:00Z",
  status: "waiting_admin",
  overdue: false,
  ownerId: "00000000-0000-0000-0000-000000000002",
  ownerName: "LinguaLoop Teacher",
  noHandler: false,
  containerDeleted: false,
};

const MOCK_ADMIN_OFFENSIVE_DETAIL = {
  item: MOCK_ADMIN_OFFENSIVE_ITEM,
  snapshot: { text_en: "Inappropriate sentence sample", text_vi: "Câu vi phạm tiêu chuẩn" },
  current: { text_en: "Inappropriate sentence sample", text_vi: "Câu vi phạm tiêu chuẩn" },
  reports: [
    {
      id: "66666666-6666-6666-6666-666666666662",
      reportedAt: "2026-12-15T09:00:00Z",
      suggestedFix: null,
      fixField: null,
      description: "Nội dung mang tính xúc phạm.",
      status: "waiting_admin",
      handledAt: null,
      handledBy: null,
      handlingNote: null,
      reporterId: "77777777-7777-7777-7777-777777777771",
      reporterName: "Nguyễn Văn A",
      reporterStats: { submitted: 3, rejected: 0 },
    },
  ],
  actions: ["takedown", "reject"],
  takedownCount: 2,
  imageUrl: null,
};

test.describe("Xử lý báo cáo của Giáo viên và Kiểm duyệt gỡ nội dung của Quản trị viên (UC-XL-01, UC-XL-02, UC-XL-03, UC-XL-04)", () => {
  test("giáo viên xem báo cáo lỗi, ẩn tên người báo, kiểm tra ràng buộc ghi chú và áp dụng bản sửa đề xuất (AC-XL-01, AC-XL-08, AC-XL-19, AC-XL-25, AC-XL-35, dương, âm)", async ({
    page,
  }) => {
    let appliedFix = false;

    await page.route(/\/api\/v1\/teacher\/reports(\/|\?|$)/, async (route) => {
      const url = route.request().url();
      const method = route.request().method();

      if (url.includes(`/teacher/reports/${REPORT_ID_ERROR}/apply-fix`) && method === "POST") {
        appliedFix = true;
        await route.fulfill({ status: 204, body: "" });
        return;
      }
      if (url.includes(`/teacher/reports/${REPORT_ID_ERROR}/resolve`) && method === "POST") {
        await route.fulfill({ status: 204, body: "" });
        return;
      }
      if (url.includes(`/teacher/reports/${REPORT_ID_ERROR}`) && method === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            success: true,
            data: appliedFix
              ? {
                  ...MOCK_TEACHER_REPORT_DETAIL,
                  current: { text_en: "I am going to the market.", text_vi: "Tôi đang đi ra chợ." },
                }
              : MOCK_TEACHER_REPORT_DETAIL,
          }),
        });
        return;
      }
      if (method === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            success: true,
            data: {
              items: [MOCK_TEACHER_REPORT_ITEM],
              page: 0,
              size: 20,
              totalElements: 1,
              totalPages: 1,
            },
          }),
        });
        return;
      }
      await route.continue();
    });

    await loginViaUi(page, TEACHER_CREDS.email, TEACHER_CREDS.password, /\/teacher/);
    await page.goto("/teacher/reports");
    await expect(page.getByRole("heading", { name: /Báo cáo nội dung/i })).toBeVisible();
    await expect(page.getByText("Everyday English Lesson")).toBeVisible();

    // Mở chi tiết báo cáo -> giáo viên không thấy tên người báo (AC-XL-08)
    await page.goto(`/teacher/reports/${REPORT_ID_ERROR}`);
    await expect(page.getByRole("heading", { name: "I am going to the market." })).toBeVisible();
    await expect(page.getByText(/Học viên:/)).toHaveCount(0);

    // Ca âm: bấm Từ chối báo cáo mà bỏ trống lý do -> hiện lỗi bắt buộc (AC-XL-35)
    await page.getByRole("button", { name: "Từ chối báo cáo" }).click();
    const rejectDialog = page.getByRole("dialog");
    await rejectDialog.getByRole("button", { name: "Từ chối", exact: true }).click();
    await expect(rejectDialog.getByText(/Lý do từ chối là bắt buộc/i)).toBeVisible();
    await rejectDialog.getByRole("button", { name: "Hủy", exact: true }).click();

    // Ca dương: áp dụng bản sửa đề xuất (AC-XL-19)
    await page.getByRole("button", { name: /Áp dụng bản sửa đề xuất/i }).click();
    const applyDialog = page.getByRole("dialog");
    await expect(applyDialog.getByText("Tôi đang đi ra chợ.")).toBeVisible();
    await applyDialog.getByRole("button", { name: "Áp dụng", exact: true }).click();
    await expect(page.getByText(/Đã áp dụng bản sửa/i)).toBeVisible();

    // Ca âm + dương: đánh dấu đã xử lý -> kiểm tra bắt buộc ghi chú (AC-XL-25), sau đó nhập ghi chú và xác nhận (AC-XL-17)
    await page.getByRole("button", { name: "Đánh dấu đã xử lý" }).click();
    const resolveDialog = page.getByRole("dialog");
    await resolveDialog.getByRole("button", { name: "Đánh dấu đã xử lý" }).click();
    await expect(resolveDialog.getByText(/Ghi chú xử lý là bắt buộc/i)).toBeVisible();

    await resolveDialog.getByLabel(/Ghi chú xử lý/i).fill("Đã cập nhật lại bản dịch đúng.");
    await resolveDialog.getByRole("button", { name: "Đánh dấu đã xử lý" }).click();
    await expect(page).toHaveURL(/\/teacher\/reports$/);
  });

  test("quản trị viên xem tên người báo, kiểm tra bắt buộc lý do gỡ, hủy gỡ và gỡ nội dung đóng báo cáo Phản cảm (AC-XL-02, AC-XL-08, AC-XL-39, AC-XL-45, AC-XL-46, dương, âm)", async ({
    page,
  }) => {
    await page.route(/\/api\/v1\/admin\/reports(\/|\?|$)/, async (route) => {
      const url = route.request().url();
      const method = route.request().method();

      if (url.includes("/admin/reports/owners") && method === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            success: true,
            data: [{ id: "00000000-0000-0000-0000-000000000002", name: "LinguaLoop Teacher" }],
          }),
        });
        return;
      }
      if (url.includes(`/admin/reports/${REPORT_ID_OFFENSIVE}/takedown`) && method === "POST") {
        await route.fulfill({ status: 204, body: "" });
        return;
      }
      if (url.includes(`/admin/reports/${REPORT_ID_OFFENSIVE}`) && method === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({ success: true, data: MOCK_ADMIN_OFFENSIVE_DETAIL }),
        });
        return;
      }
      if (method === "GET") {
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            success: true,
            data: {
              items: [MOCK_ADMIN_OFFENSIVE_ITEM],
              page: 0,
              size: 20,
              totalElements: 1,
              totalPages: 1,
            },
          }),
        });
        return;
      }
      await route.continue();
    });

    await loginViaUi(page, ADMIN_CREDS.email, ADMIN_CREDS.password, /\/admin/);
    await page.goto(`/admin/reports/${REPORT_ID_OFFENSIVE}`);

    // Quản trị viên thấy tên và thống kê người báo (AC-XL-08)
    await expect(page.getByText(/Học viên: Nguyễn Văn A/i)).toBeVisible();
    await expect(page.getByText(/3 báo cáo, 0 bị từ chối/i)).toBeVisible();

    // Ca âm & hủy: mở hộp gỡ nội dung, bỏ trống lý do -> lỗi bắt buộc (AC-XL-46), bấm Hủy -> đóng hộp (AC-XL-45)
    await page.getByRole("button", { name: /Gỡ nội dung và đóng báo cáo/i }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: /Gỡ và đóng báo cáo/i }).click();
    await expect(dialog.getByText(/Lý do gỡ là bắt buộc/i)).toBeVisible();
    await dialog.getByRole("button", { name: "Hủy", exact: true }).click();
    await expect(dialog).toBeHidden();

    // Ca dương: nhập lý do gỡ hợp lệ và xác nhận gỡ bài + đóng 2 báo cáo Phản cảm (AC-XL-39)
    await page.getByRole("button", { name: /Gỡ nội dung và đóng báo cáo/i }).click();
    const confirmDialog = page.getByRole("dialog");
    await confirmDialog.getByLabel(/Lý do gỡ/i).fill("Nội dung vi phạm quy chuẩn cộng đồng.");
    await confirmDialog.getByRole("button", { name: /Gỡ và đóng báo cáo/i }).click();
    await expect(page).toHaveURL(/\/admin\/reports$/);
  });
});
