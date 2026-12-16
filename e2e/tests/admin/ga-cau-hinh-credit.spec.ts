import { expect, test } from "@playwright/test";
import { ADMIN_CREDS, loginViaUi, provisionVerifiedStudent } from "../../fixtures/auth";

test.describe("Quản lý cấu hình credit AI (UC-GA-01, UC-GA-02)", () => {
  test("quản trị viên xem cấu hình credit, kiểm tra lỗi chưa đổi, giá trị ngoài biên, tổng phí + biên >= 100%, hủy sửa và xác nhận lưu (AC-GA-01, AC-GA-04, AC-GA-06, AC-GA-07, AC-GA-08, AC-GA-09, AC-GA-10, dương, âm, biên)", async ({
    page,
  }) => {
    let savedPayload: Record<string, unknown> | null = null;

    await loginViaUi(page, ADMIN_CREDS.email, ADMIN_CREDS.password, /\/admin/);
    await page.goto("/admin/credit");

    // Xem cấu hình credit (AC-GA-01)
    await expect(page.getByRole("heading", { name: "Cấu hình credit" })).toBeVisible();
    await expect(page.getByText("Thông số quy đổi")).toBeVisible();
    await expect(page.getByText("Bảng dịch vụ tính credit")).toBeVisible();

    // Bắt đầu sửa
    await page.getByRole("button", { name: "Sửa cấu hình" }).click();

    // 1. Ca âm: chưa đổi gì mà bấm Lưu thay đổi (AC-GA-06)
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();
    await expect(page.getByRole("alert")).toContainText(/Chưa có thay đổi nào/i);

    // 2. Ca biên/âm: giá trị 1 credit = 0 (nhỏ hơn biên 1, AC-GA-08) và phí cổng + biên lợi nhuận >= 100% (AC-GA-09)
    await page.getByLabel("Giá trị 1 credit (đồng)").fill("0");
    await page.getByLabel("Phí cổng thanh toán (%)").fill("50");
    await page.getByLabel("Biên lợi nhuận tối thiểu (%)").fill("50");
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();

    await expect(page.getByText(/Nhập số nguyên từ 1 đến 1\.000/i)).toBeVisible();
    await expect(page.getByText(/Tổng phí cổng thanh toán và biên lợi nhuận tối thiểu phải nhỏ hơn 100%/i)).toBeVisible();

    // 3. Ca hủy sửa: bấm Hủy quay về chế độ chỉ xem (AC-GA-07)
    await page.getByRole("button", { name: "Hủy", exact: true }).click();
    await expect(page.getByRole("button", { name: "Sửa cấu hình" })).toBeVisible();

    // 4. Ca sửa hợp lệ -> mở hộp tóm tắt xác nhận -> Quay lại không lưu (AC-GA-10) -> Xác nhận lưu (AC-GA-04)
    await page.getByRole("button", { name: "Sửa cấu hình" }).click();
    const trialInput = page.getByLabel("Credit dùng thử cho học viên mới");
    const currentTrial = Number(await trialInput.inputValue());
    const nextTrial = currentTrial === 100 ? 120 : 100;
    await trialInput.fill(String(nextTrial));

    await page.getByRole("button", { name: "Lưu thay đổi" }).click();
    const confirmDialog = page.getByRole("dialog");
    await expect(confirmDialog.getByRole("heading", { name: /Xác nhận thay đổi cấu hình/i })).toBeVisible();

    // Bấm Quay lại để kiểm tra chưa gửi lưu (AC-GA-10)
    await confirmDialog.getByRole("button", { name: "Quay lại", exact: true }).click();
    await expect(confirmDialog).toBeHidden();

    // Chặn PUT trả về thành công để kiểm tra trọn luồng UI xác nhận mà không làm lệch cấu hình hệ thống thật
    await page.route("**/api/v1/admin/credit-config", async (route) => {
      if (route.request().method() === "PUT") {
        savedPayload = route.request().postDataJSON() as Record<string, unknown>;
        await route.fulfill({
          status: 200,
          contentType: "application/json",
          body: JSON.stringify({
            code: "SUCCESS",
            data: {
              ...savedPayload,
              version: Number(savedPayload.version ?? 0) + 1,
              updatedAt: new Date().toISOString(),
              updatedBy: { id: "00000000-0000-0000-0000-000000000001", displayName: "Admin" },
            },
          }),
        });
        return;
      }
      await route.continue();
    });

    await page.getByRole("button", { name: "Lưu thay đổi" }).click();
    await page.getByRole("dialog").getByRole("button", { name: "Xác nhận", exact: true }).click();

    await expect(page.getByText(/Đã lưu cấu hình credit/i)).toBeVisible();
    expect(savedPayload).not.toBeNull();
    expect(savedPayload?.trialCredits).toBe(nextTrial);
  });

  test("chặn học viên truy cập trực tiếp trang cấu hình credit của quản trị viên (phân quyền UI, âm)", async ({
    page,
    request,
  }) => {
    const student = await provisionVerifiedStudent(request);
    await loginViaUi(page, student.email, student.password, /\/student/);

    await page.goto("/admin/credit");
    await expect(page).not.toHaveURL(/\/admin\/credit/);
  });
});
