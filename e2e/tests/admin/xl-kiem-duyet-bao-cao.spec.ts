import { expect, test, type APIRequestContext } from "@playwright/test";
import {
  ADMIN_CREDS,
  API_BASE,
  TEACHER_CREDS,
  loginApi,
  loginViaUi,
  provisionVerifiedStudent,
} from "../../fixtures/auth";

interface TempDeckFixture {
  deckId: string;
  deckName: string;
  cardId: string;
  word: string;
}

/**
 * Tạo bộ từ vựng tạm (1 nhóm + 1 thẻ) và xuất bản qua API thật của giáo viên
 * để luồng báo cáo & kiểm duyệt chạy 100% qua backend thật, sau đó xóa sạch trong `finally`.
 */
async function createPublishedTempDeck(
  request: APIRequestContext,
  teacherToken: string,
  options: { prefix: string; word: string; meaningVi: string },
): Promise<TempDeckFixture> {
  const headers = { Authorization: `Bearer ${teacherToken}` };
  const suffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const deckName = `${options.prefix} ${suffix}`;

  const deckRes = await request.post(`${API_BASE}/teacher/vocab/decks`, {
    headers,
    data: { name: deckName, categoryId: null, cefrLevel: "B1", pro: false, imageKey: null },
  });
  expect(deckRes.status(), `Tạo bộ từ tạm thất bại (${deckRes.status()})`).toBe(201);
  const deckBody = (await deckRes.json()) as { data: { id: string } };
  const deckId = deckBody.data.id;

  const groupRes = await request.post(`${API_BASE}/teacher/vocab/decks/${deckId}/groups`, {
    headers,
    data: { name: "Nhóm kiểm thử E2E" },
  });
  expect(groupRes.status(), `Tạo nhóm thẻ tạm thất bại (${groupRes.status()})`).toBe(201);
  const groupBody = (await groupRes.json()) as { data: { id: string } };
  const groupId = groupBody.data.id;

  const cardRes = await request.post(`${API_BASE}/teacher/vocab/decks/${deckId}/groups/${groupId}/cards`, {
    headers,
    data: {
      word: options.word,
      meaningVi: options.meaningVi,
      ipaUk: "/ˈmɑː.kɪt/",
      ipaUs: "/ˈmɑːr.kɪt/",
      pos: "noun",
      definitionEn: "A place where goods are bought and sold",
      definitionVi: "Nơi mua bán hàng hóa",
      exampleEn: "I am going to the market.",
      exampleVi: "Tôi đi ra công viên.",
      imageKey: null,
      removeImage: false,
    },
  });
  expect(cardRes.status(), `Tạo thẻ tạm thất bại (${cardRes.status()})`).toBe(201);
  const cardBody = (await cardRes.json()) as { data: { id: string } };
  const cardId = cardBody.data.id;

  const pubRes = await request.post(`${API_BASE}/teacher/vocab/decks/${deckId}/publish`, { headers });
  expect(pubRes.status(), `Xuất bản bộ từ tạm thất bại (${pubRes.status()})`).toBe(204);

  return { deckId, deckName, cardId, word: options.word };
}

test.describe("Xử lý báo cáo của Giáo viên và Kiểm duyệt gỡ nội dung của Quản trị viên (UC-XL-01, UC-XL-02, UC-XL-03, UC-XL-04)", () => {
  test("giáo viên xem báo cáo thật, ẩn tên người báo, kiểm tra ràng buộc ghi chú, áp dụng bản sửa đề xuất và đánh dấu đã xử lý (AC-XL-01, AC-XL-08, AC-XL-17, AC-XL-19, AC-XL-25, AC-XL-35, dương, âm)", async ({
    page,
    request,
  }) => {
    const teacherToken = await loginApi(request, TEACHER_CREDS.email, TEACHER_CREDS.password);
    const student = await provisionVerifiedStudent(request, { displayName: "Học viên báo lỗi E2E" });
    const temp = await createPublishedTempDeck(request, teacherToken, {
      prefix: "E2E Báo cáo GV",
      word: "market",
      meaningVi: "công viên",
    });

    try {
      // Học viên gửi báo cáo lỗi nghĩa thẻ thật qua API (UC-BC-01 -> UC-XL-01)
      const submitRes = await request.post(`${API_BASE}/reports`, {
        headers: { Authorization: `Bearer ${student.accessToken}` },
        data: {
          targetType: "card",
          targetId: temp.cardId,
          reason: "meaning",
          fixField: "meaning_vi",
          suggestedFix: "chợ",
          description: "Nghĩa tiếng Việt bị nhầm công viên thay vì chợ.",
        },
      });
      expect(submitRes.status(), "Gửi báo cáo lỗi nghĩa thất bại").toBe(201);

      await loginViaUi(page, TEACHER_CREDS.email, TEACHER_CREDS.password, /\/teacher/);
      await page.goto(`/teacher/reports?q=${encodeURIComponent(temp.deckName)}`);
      await expect(page.getByRole("heading", { name: /Báo cáo nội dung/i })).toBeVisible();

      // Mở dòng báo cáo thật từ danh sách (AC-XL-01)
      const reportRow = page.getByRole("button", { name: new RegExp(temp.deckName) }).first();
      await expect(reportRow).toBeVisible({ timeout: 10_000 });
      await reportRow.click();

      // Vào chi tiết báo cáo thật -> giáo viên không thấy tên người báo (AC-XL-08)
      await expect(page).toHaveURL(/\/teacher\/reports\/[0-9a-f-]+/i);
      await expect(page.getByRole("heading", { name: temp.word })).toBeVisible();
      await expect(page.getByText(/Học viên:/)).toHaveCount(0);

      // Ca âm: bấm Từ chối báo cáo mà bỏ trống lý do -> hiện lỗi bắt buộc (AC-XL-35)
      await page.getByRole("button", { name: "Từ chối báo cáo" }).click();
      const rejectDialog = page.getByRole("dialog");
      await rejectDialog.getByRole("button", { name: "Từ chối", exact: true }).click();
      await expect(rejectDialog.getByText(/Lý do từ chối là bắt buộc/i)).toBeVisible();
      await rejectDialog.getByRole("button", { name: "Hủy", exact: true }).click();

      // Ca dương: áp dụng bản sửa đề xuất thật xuống DB (AC-XL-19)
      await page.getByRole("button", { name: /Áp dụng bản sửa đề xuất/i }).click();
      const applyDialog = page.getByRole("dialog");
      await expect(applyDialog.getByText("chợ", { exact: true })).toBeVisible();
      await applyDialog.getByRole("button", { name: "Áp dụng", exact: true }).click();
      await expect(page.getByText(/Đã áp dụng bản sửa/i)).toBeVisible();

      // Ca âm + dương: đánh dấu đã xử lý -> kiểm tra bắt buộc ghi chú (AC-XL-25), sau đó nhập ghi chú và xác nhận thật (AC-XL-17)
      await page.getByRole("button", { name: "Đánh dấu đã xử lý" }).click();
      const resolveDialog = page.getByRole("dialog");
      await resolveDialog.getByRole("button", { name: "Đánh dấu đã xử lý" }).click();
      await expect(resolveDialog.getByText(/Ghi chú xử lý là bắt buộc/i)).toBeVisible();

      await resolveDialog.getByLabel(/Ghi chú xử lý/i).fill("Đã cập nhật lại nghĩa tiếng Việt đúng.");
      await resolveDialog.getByRole("button", { name: "Đánh dấu đã xử lý" }).click();
      await expect(page).toHaveURL(/\/teacher\/reports(\?|$)/);
    } finally {
      await request.delete(`${API_BASE}/teacher/vocab/decks/${temp.deckId}`, {
        headers: { Authorization: `Bearer ${teacherToken}` },
      });
    }
  });

  test("quản trị viên xem danh sách báo cáo thật, thấy tên người báo, kiểm tra bắt buộc lý do gỡ, hủy gỡ và gỡ bộ từ đóng báo cáo Phản cảm (AC-XL-02, AC-XL-08, AC-XL-38, AC-XL-45, AC-XL-46, dương, âm)", async ({
    page,
    request,
  }) => {
    const teacherToken = await loginApi(request, TEACHER_CREDS.email, TEACHER_CREDS.password);
    const reporterName = `Nguyễn Văn E2E ${Date.now().toString(36)}`;
    const student = await provisionVerifiedStudent(request, { displayName: reporterName });
    const temp = await createPublishedTempDeck(request, teacherToken, {
      prefix: "E2E Phản cảm QTV",
      word: "offensive-sample",
      meaningVi: "ví dụ kiểm duyệt",
    });

    try {
      // Học viên gửi báo cáo Phản cảm thật -> chuyển thẳng hàng chờ Quản trị viên
      const submitRes = await request.post(`${API_BASE}/reports`, {
        headers: { Authorization: `Bearer ${student.accessToken}` },
        data: {
          targetType: "card",
          targetId: temp.cardId,
          reason: "offensive",
          suggestedFix: null,
          fixField: null,
          description: "Nội dung mang tính xúc phạm trong ca kiểm thử E2E.",
        },
      });
      expect(submitRes.status(), "Gửi báo cáo Phản cảm thất bại").toBe(201);

      await loginViaUi(page, ADMIN_CREDS.email, ADMIN_CREDS.password, /\/admin/);
      await page.goto(`/admin/reports?q=${encodeURIComponent(temp.deckName)}`);
      await expect(page.getByRole("heading", { name: /Báo cáo nội dung/i })).toBeVisible();

      // Mở dòng báo cáo Phản cảm thật từ danh sách quản trị viên (AC-XL-02)
      const reportRow = page.getByRole("button", { name: new RegExp(temp.deckName) }).first();
      await expect(reportRow).toBeVisible({ timeout: 10_000 });
      await reportRow.click();

      // Quản trị viên thấy tên và thống kê thật của người báo (AC-XL-08)
      await expect(page).toHaveURL(/\/admin\/reports\/[0-9a-f-]+/i);
      await expect(page.getByText(new RegExp(`Học viên: ${reporterName}`, "i"))).toBeVisible();
      await expect(page.getByText(/1 báo cáo, 0 bị từ chối/i)).toBeVisible();

      // Ca âm & hủy: mở hộp gỡ nội dung, bỏ trống lý do -> lỗi bắt buộc (AC-XL-46), bấm Hủy -> đóng hộp (AC-XL-45)
      await page.getByRole("button", { name: /Gỡ nội dung và đóng báo cáo/i }).click();
      const dialog = page.getByRole("dialog");
      await dialog.getByRole("button", { name: /Gỡ và đóng báo cáo/i }).click();
      await expect(dialog.getByText(/Lý do gỡ là bắt buộc/i)).toBeVisible();
      await dialog.getByRole("button", { name: "Hủy", exact: true }).click();
      await expect(dialog).toBeHidden();

      // Ca dương: nhập lý do gỡ hợp lệ và xác nhận gỡ bộ từ + đóng báo cáo Phản cảm thật trên backend (AC-XL-38)
      await page.getByRole("button", { name: /Gỡ nội dung và đóng báo cáo/i }).click();
      const confirmDialog = page.getByRole("dialog");
      await confirmDialog.getByLabel(/Lý do gỡ/i).fill("Nội dung vi phạm quy chuẩn cộng đồng.");
      await confirmDialog.getByRole("button", { name: /Gỡ và đóng báo cáo/i }).click();
      await expect(page).toHaveURL(/\/admin\/reports(\?|$)/);
    } finally {
      await request.delete(`${API_BASE}/teacher/vocab/decks/${temp.deckId}`, {
        headers: { Authorization: `Bearer ${teacherToken}` },
      });
    }
  });
});
