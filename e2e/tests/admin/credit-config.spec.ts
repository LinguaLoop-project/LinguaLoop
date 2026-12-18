import { expect, test } from "@playwright/test";
import { ADMIN_CREDS, API_BASE, loginApi, loginViaUi, provisionVerifiedStudent } from "../../fixtures/auth";

interface CreditConfigFeature {
  feature: string;
  creditsPerUse: number;
  inputPriceVnd: number;
  outputPriceVnd: number;
  fixedCostVnd: number;
}

interface CreditConfigView {
  creditValueVnd: number;
  gatewayFeePct: number;
  marginPct: number;
  trialCredits: number;
  features: CreditConfigFeature[];
  version: string;
}

test.describe("Quản lý cấu hình credit AI (UC-GA-01, UC-GA-02)", () => {
  test("quản trị viên xem cấu hình credit, kiểm tra lỗi chưa đổi, giá trị ngoài biên, tổng phí + biên >= 100%, hủy sửa và lưu thật xuống backend rồi khôi phục (AC-GA-01, AC-GA-04, AC-GA-06, AC-GA-07, AC-GA-08, AC-GA-09, AC-GA-10, dương, âm, biên)", async ({
    page,
    request,
  }) => {
    const adminToken = await loginApi(request, ADMIN_CREDS.email, ADMIN_CREDS.password);
    const getHeaders = { Authorization: `Bearer ${adminToken}` };

    // Lưu bản gốc để khôi phục nguyên trạng trong finally sau khi lưu thật xuống backend
    const initialRes = await request.get(`${API_BASE}/admin/credit-config`, { headers: getHeaders });
    expect(initialRes.ok(), "Không đọc được cấu hình credit gốc từ backend").toBeTruthy();
    const original = ((await initialRes.json()) as { data: CreditConfigView }).data;

    try {
      await loginViaUi(page, ADMIN_CREDS.email, ADMIN_CREDS.password, /\/admin/);
      await page.goto("/admin/credit");

      // Xem cấu hình credit thật từ backend (AC-GA-01)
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
      await expect(
        page.getByText(/Tổng phí cổng thanh toán và biên lợi nhuận tối thiểu phải nhỏ hơn 100%/i),
      ).toBeVisible();

      // 3. Ca hủy sửa: bấm Hủy quay về chế độ chỉ xem (AC-GA-07)
      await page.getByRole("button", { name: "Hủy", exact: true }).click();
      await expect(page.getByRole("button", { name: "Sửa cấu hình" })).toBeVisible();

      // 4. Ca sửa hợp lệ -> mở hộp tóm tắt xác nhận -> Quay lại không lưu (AC-GA-10) -> Xác nhận lưu thật (AC-GA-04)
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

      // Xác nhận gửi PUT /api/v1/admin/credit-config thật tới backend (AC-GA-04)
      await page.getByRole("button", { name: "Lưu thay đổi" }).click();
      const saveResponsePromise = page.waitForResponse(
        (res) => res.url().includes("/api/v1/admin/credit-config") && res.request().method() === "PUT",
      );
      await page.getByRole("dialog").getByRole("button", { name: "Xác nhận", exact: true }).click();
      const saveRes = await saveResponsePromise;
      expect(saveRes.status()).toBe(200);

      await expect(page.getByText(/Đã lưu cấu hình credit/i)).toBeVisible();

      // Đọc lại từ backend để xác nhận giá trị mới đã lưu thật vào DB
      const afterRes = await request.get(`${API_BASE}/admin/credit-config`, { headers: getHeaders });
      expect(afterRes.ok()).toBeTruthy();
      const updated = ((await afterRes.json()) as { data: CreditConfigView }).data;
      expect(updated.trialCredits).toBe(nextTrial);
    } finally {
      // Khôi phục lại cấu hình gốc bằng version mới nhất để không ảnh hưởng môi trường
      const latestRes = await request.get(`${API_BASE}/admin/credit-config`, { headers: getHeaders });
      if (latestRes.ok()) {
        const latest = ((await latestRes.json()) as { data: CreditConfigView }).data;
        if (latest.trialCredits !== original.trialCredits) {
          const restoreRes = await request.put(`${API_BASE}/admin/credit-config`, {
            headers: getHeaders,
            data: {
              version: latest.version,
              creditValueVnd: original.creditValueVnd,
              gatewayFeePct: original.gatewayFeePct,
              marginPct: original.marginPct,
              trialCredits: original.trialCredits,
              features: original.features,
            },
          });
          expect(restoreRes.ok(), `Không khôi phục được cấu hình credit gốc (${restoreRes.status()})`).toBeTruthy();
        }
      }
    }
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
