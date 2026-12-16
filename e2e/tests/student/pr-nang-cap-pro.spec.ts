import { expect, test } from "@playwright/test";
import { loginViaUi, provisionVerifiedStudent } from "../../fixtures/auth";

test.describe("Gói Pro và thanh toán qua VNPAY (UC-PR-01, UC-PR-02, UC-PR-03)", () => {
  test("học viên gói Free xem quyền lợi, chọn kỳ hạn gói Pro, hủy đóng chọn gói và kiểm tra tạo đơn thanh toán (AC-PR-01, AC-PR-06, AC-PR-08, AC-PR-11, dương, âm)", async ({
    page,
    request,
  }) => {
    const student = await provisionVerifiedStudent(request);
    await loginViaUi(page, student.email, student.password, /\/student/);

    await page.goto("/student/subscription");
    await expect(page.getByRole("heading", { name: /Gói đăng ký/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /Gói Miễn phí/i })).toBeVisible();
    await expect(page.getByRole("heading", { name: /So sánh quyền lợi/i })).toBeVisible();

    // Mở khung chọn gói Pro (AC-PR-06)
    await page.getByRole("main").getByRole("button", { name: /Đăng ký Pro/i }).click();
    await expect(page.getByRole("heading", { name: /Chọn gói Pro/i })).toBeVisible();

    // Hủy chọn gói trước khi thanh toán -> không tạo đơn, giữ nguyên gói Free (AC-PR-08)
    await page.getByRole("button", { name: "Đóng", exact: true }).click();
    await expect(page.getByRole("heading", { name: /Chọn gói Pro/i })).toBeHidden();
    await expect(page.getByRole("heading", { name: /Gói Miễn phí/i })).toBeVisible();

    // Mở lại và giả lập lỗi cổng thanh toán khi tạo đơn (AC-PR-11)
    await page.getByRole("main").getByRole("button", { name: /Đăng ký Pro/i }).click();
    const radios = page.getByRole("radio");
    await expect(radios.first()).toBeVisible();
    if ((await radios.count()) > 1) {
      await radios.nth(1).click();
    }

    await page.route("**/api/v1/subscriptions/orders", async (route) => {
      if (route.request().method() === "POST") {
        await route.fulfill({
          status: 503,
          contentType: "application/json",
          body: JSON.stringify({ code: "PAYMENT_UNAVAILABLE", message: "VNPAY unavailable" }),
        });
        return;
      }
      await route.continue();
    });

    await page.getByRole("button", { name: /Tiếp tục thanh toán/i }).click();
    await expect(page.getByRole("alert")).toContainText(/Thanh toán tạm thời không dùng được/i);
  });

  test("xử lý trang kết quả trả về từ VNPAY cho ca thành công, hủy thanh toán và chữ ký giả mạo (AC-PR-12, AC-PR-14, AC-PR-17, dương, âm)", async ({
    page,
    request,
  }) => {
    const student = await provisionVerifiedStudent(request);
    await loginViaUi(page, student.email, student.password, /\/student/);

    // 1. Ca dương: VNPAY trả về và backend xác nhận đã thanh toán (AC-PR-12)
    await page.route("**/api/v1/subscriptions/orders/vnpay-return*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          code: "SUCCESS",
          data: {
            id: "11111111-1111-1111-1111-111111111111",
            planId: "22222222-2222-2222-2222-222222222222",
            planName: "Pro 3 tháng",
            months: 3,
            creditsPerMonth: 500,
            amountVnd: 199000,
            kind: "upgrade",
            status: "paid",
            createdAt: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 900_000).toISOString(),
            paidAt: new Date().toISOString(),
            startsAt: new Date().toISOString(),
            endsAt: new Date(Date.now() + 90 * 86_400_000).toISOString(),
            transactionNo: "14556677",
            bankCode: "NCB",
            payDate: new Date().toISOString(),
            responseCode: "00",
          },
        }),
      });
    });

    await page.goto("/payment/vnpay-return?vnp_TxnRef=LL_TEST_OK&vnp_ResponseCode=00&vnp_SecureHash=mock");
    await expect(page.getByRole("heading", { name: /Nâng cấp Pro thành công/i })).toBeVisible();
    await expect(page.getByText(/Pro 3 tháng/).first()).toBeVisible();

    // 2. Ca âm: người dùng hủy thanh toán trên cổng VNPAY (AC-PR-14)
    await page.unroute("**/api/v1/subscriptions/orders/vnpay-return*");
    await page.route("**/api/v1/subscriptions/orders/vnpay-return*", async (route) => {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          code: "SUCCESS",
          data: {
            id: "11111111-1111-1111-1111-111111111112",
            planId: "22222222-2222-2222-2222-222222222222",
            planName: "Pro 3 tháng",
            months: 3,
            creditsPerMonth: 500,
            amountVnd: 199000,
            kind: "upgrade",
            status: "canceled",
            createdAt: new Date().toISOString(),
            expiresAt: new Date(Date.now() + 900_000).toISOString(),
            paidAt: null,
            startsAt: null,
            endsAt: null,
            transactionNo: null,
            bankCode: null,
            payDate: null,
            responseCode: "24",
          },
        }),
      });
    });
    await page.goto("/payment/vnpay-return?vnp_TxnRef=LL_TEST_CANCEL&vnp_ResponseCode=24&vnp_SecureHash=mock");
    await expect(page.getByRole("heading", { name: /Bạn đã hủy thanh toán/i })).toBeVisible();
    await expect(page.getByText(/Gói hiện tại của bạn không thay đổi/i)).toBeVisible();

    // 3. Ca âm: tự giả mạo tham số trình duyệt (sai chữ ký -> server từ chối PAYMENT_INVALID_RESULT, AC-PR-17)
    await page.unroute("**/api/v1/subscriptions/orders/vnpay-return*");
    await page.goto("/payment/vnpay-return?vnp_TxnRef=FORGED&vnp_ResponseCode=00&vnp_SecureHash=invalid_hash");
    await expect(page.getByRole("heading", { name: /Kết quả thanh toán không hợp lệ/i })).toBeVisible();
  });
});
