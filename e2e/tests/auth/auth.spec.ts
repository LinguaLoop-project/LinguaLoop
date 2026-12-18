import { expect, test } from "@playwright/test";
import {
  DEFAULT_TEST_PASSWORD,
  TEACHER_CREDS,
  extractTokenFromEmail,
  loginViaUi,
  provisionVerifiedStudent,
  uniqueEmail,
  waitForMailpitMessage,
} from "../../fixtures/auth";

test.describe("Tài khoản và xác thực (UC-TK-01, UC-TK-02, UC-TK-05, UC-TK-06, UC-TK-08)", () => {
  test("đăng ký đọc được điều khoản/chính sách không mất dữ liệu và báo lỗi khi thiếu điều khoản hoặc mật khẩu dưới 8 ký tự (AC-TK-02, AC-TK-03, âm, biên)", async ({ page }) => {
    await page.goto("/auth/register");

    // BUG-004 #93: không hứa bài kiểm tra 10 phút đã bỏ
    await expect(page.getByText(/10 phút/i)).toHaveCount(0);

    await page.getByLabel("Tên hiển thị").fill("Minh Anh");
    await page.getByLabel("Email", { exact: true }).fill("khong-hop-le");
    await page.getByLabel("Mật khẩu", { exact: true }).fill("        "); // BUG-015 #152: 8 dấu cách không hợp lệ
    await page.getByLabel("Nhập lại mật khẩu", { exact: true }).fill("        ");
    await page.getByRole("button", { name: "Tạo tài khoản" }).click();
    await expect(page.getByText(/Mật khẩu không được chỉ gồm dấu cách/i)).toBeVisible();

    // BR-TK-02: chỉ gồm chữ cái (thiếu chữ số) và nhập lại không khớp đều bị từ chối
    await page.getByLabel("Mật khẩu", { exact: true }).fill("abcdefgh");
    await page.getByLabel("Nhập lại mật khẩu", { exact: true }).fill("khacnhau1");
    await page.getByRole("button", { name: "Tạo tài khoản" }).click();
    await expect(page.getByText(/Mật khẩu cần gồm cả chữ và số/i)).toBeVisible();
    await expect(page.getByText(/Hai mật khẩu chưa khớp/i)).toBeVisible();

    await page.getByLabel("Mật khẩu", { exact: true }).fill("abc1234"); // biên 7 ký tự (< 8)
    await page.getByLabel("Nhập lại mật khẩu", { exact: true }).fill("abc1234");

    // BUG-005 #94: bấm Đọc điều khoản & Đọc chính sách mở hộp thoại mà không mất dữ liệu đang nhập (AC-TK-03)
    await page.getByRole("button", { name: "Đọc điều khoản" }).click();
    const termsDialog = page.getByRole("dialog");
    await expect(termsDialog.getByRole("heading", { name: "Điều khoản sử dụng" })).toBeVisible();
    await termsDialog.getByRole("button", { name: "Đóng", exact: true }).last().click();
    await expect(termsDialog).toBeHidden();

    await page.getByRole("button", { name: "Đọc chính sách" }).click();
    const policyDialog = page.getByRole("dialog");
    await expect(policyDialog.getByRole("heading", { name: "Chính sách quyền riêng tư" })).toBeVisible();
    await policyDialog.getByRole("button", { name: "Đóng", exact: true }).last().click();
    await expect(policyDialog).toBeHidden();
    await expect(page.getByLabel("Tên hiển thị")).toHaveValue("Minh Anh");

    await page.getByRole("button", { name: "Tạo tài khoản" }).click();

    await expect(page.getByText(/Email chưa đúng định dạng/i)).toBeVisible();
    await expect(page.getByText(/Mật khẩu cần ít nhất 8 ký tự/i)).toBeVisible();
    await expect(page.getByText(/Bạn cần đồng ý với điều khoản để tạo tài khoản/i)).toBeVisible();
  });

  test("đăng ký trùng email bị từ chối và hiện liên kết đăng nhập (AC-TK-04, âm)", async ({ page }) => {
    await page.goto("/auth/register");

    await page.getByLabel("Tên hiển thị").fill("Người dùng trùng email");
    await page.getByLabel("Email", { exact: true }).fill(TEACHER_CREDS.email);
    await page.getByLabel("Mật khẩu", { exact: true }).fill(DEFAULT_TEST_PASSWORD);
    await page.getByLabel("Nhập lại mật khẩu", { exact: true }).fill(DEFAULT_TEST_PASSWORD);
    await page.getByLabel(/Tôi đồng ý với Điều khoản sử dụng/i).check();
    await page.getByRole("button", { name: "Tạo tài khoản" }).click();

    await expect(page.getByText(/Email này đã được sử dụng/i)).toBeVisible();
    await expect(page.getByRole("link", { name: "Quên mật khẩu" })).toBeVisible();
  });

  test("đăng ký mới, xác thực email qua thư, đăng nhập và thiết lập hồ sơ học tập (AC-TK-01, AC-TK-07, AC-TK-10, AC-TK-28, AC-TK-46, AC-TK-47, dương)", async ({
    page,
    request,
  }) => {
    const email = uniqueEmail("e2e-reg");
    const password = DEFAULT_TEST_PASSWORD;

    await page.goto("/auth/register");
    await page.getByLabel("Tên hiển thị").fill("Học Viên Mới");
    await page.getByLabel("Email", { exact: true }).fill(email);
    await page.getByLabel("Mật khẩu", { exact: true }).fill(password);
    await page.getByLabel("Nhập lại mật khẩu", { exact: true }).fill(password);
    await page.getByLabel(/Tôi đồng ý với Điều khoản sử dụng/i).check();
    await page.getByRole("button", { name: "Tạo tài khoản" }).click();

    // Sau đăng ký chuyển sang trang Kiểm tra hộp thư
    await expect(page).toHaveURL(/\/auth\/check-email/);
    await expect(page.getByRole("heading", { name: /Kiểm tra hộp thư/i })).toBeVisible();

    // Đọc thư xác thực từ Mailpit và mở liên kết xác thực thật trên trình duyệt
    const mail = await waitForMailpitMessage(request, email);
    const token = extractTokenFromEmail(`${mail.text}\n${mail.html}`, "verify-email");
    await page.goto(`/verify-email?token=${encodeURIComponent(token)}`);
    await expect(page.getByRole("heading", { name: /Email đã được xác thực/i })).toBeVisible();

    // Đăng nhập lần đầu -> chuyển vào màn thiết lập hồ sơ (/onboarding)
    await loginViaUi(page, email, password, /\/onboarding/);
    await expect(page.getByRole("heading", { name: /Thiết lập hồ sơ học tập/i })).toBeVisible();

    // Hoàn tất thiết lập hồ sơ -> chuyển sang trang Hôm nay (/student)
    await page.getByRole("button", { name: /Tiếp tục/i }).click();
    await expect(page).toHaveURL(/\/student$/);
  });

  test("đăng nhập sai 5 lần liên tiếp bị tạm khóa 15 phút (AC-TK-11, AC-TK-13, AC-TK-14, âm, biên)", async ({
    page,
    request,
  }) => {
    const student = await provisionVerifiedStudent(request);
    await page.goto("/auth/login");

    for (let attempt = 1; attempt <= 4; attempt++) {
      await page.getByLabel("Email", { exact: true }).fill(student.email);
      await page.getByLabel("Mật khẩu", { exact: true }).fill(`SaiMatKhau${attempt}!`);
      await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
      await expect(page.getByRole("alert")).toContainText(`còn ${5 - attempt} lần thử`);
    }

    // Lần sai thứ 5 -> tạm khóa tài khoản 15 phút
    await page.getByLabel("Mật khẩu", { exact: true }).fill("SaiMatKhau5!");
    await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
    await expect(page.getByRole("alert")).toContainText(/tạm bị khoá/i);

    // Đang bị khóa thì nhập đúng mật khẩu cũng bị từ chối (AC-TK-14)
    await page.getByLabel("Mật khẩu", { exact: true }).fill(student.password);
    await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
    await expect(page.getByRole("alert")).toContainText(/tạm bị khoá/i);
  });

  test("quên mật khẩu kiểm tra định dạng email và đặt lại mật khẩu mới thành công (AC-TK-33, AC-TK-35, AC-TK-37, dương, âm)", async ({
    page,
    request,
  }) => {
    const student = await provisionVerifiedStudent(request);
    const newPassword = "NewPassword99!";

    await page.goto("/auth/forgot-password");
    // Ca âm: email sai định dạng (AC-TK-37)
    await page.getByLabel("Email", { exact: true }).fill("sai-dinh-dang");
    await page.getByRole("button", { name: /Gửi link đặt lại/i }).click();
    await expect(page.getByText(/Email chưa đúng định dạng/i)).toBeVisible();

    // Ca dương: gửi yêu cầu đặt lại cho tài khoản thật (AC-TK-33)
    await page.getByLabel("Email", { exact: true }).fill(student.email);
    await page.getByRole("button", { name: /Gửi link đặt lại/i }).click();
    await expect(page.getByText(/link đặt lại mật khẩu sẽ tới/i)).toBeVisible();

    // Lấy liên kết đặt lại từ Mailpit (thư thứ 2 sau thư xác thực ban đầu)
    const mail = await waitForMailpitMessage(request, student.email, { minCount: 2 });
    const resetToken = extractTokenFromEmail(`${mail.text}\n${mail.html}`, "reset-password");

    await page.goto(`/reset-password?token=${encodeURIComponent(resetToken)}`);
    await expect(page.getByRole("heading", { name: /Đặt mật khẩu mới/i })).toBeVisible();
    await page.getByLabel("Mật khẩu mới", { exact: true }).fill(newPassword);
    await page.getByLabel("Nhập lại mật khẩu mới", { exact: true }).fill(newPassword);
    await page.getByRole("button", { name: /Đặt mật khẩu mới/i }).click();

    // Đặt lại thành công -> đăng nhập được bằng mật khẩu mới (AC-TK-35)
    await expect(page.getByRole("heading", { name: /Đã đặt lại mật khẩu/i })).toBeVisible();
    await loginViaUi(page, student.email, newPassword, /\/student/);
  });
});
