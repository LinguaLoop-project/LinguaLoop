# Bảng truy vết: tiêu chí chấp nhận (AC) → test case

> Mỗi module có một file riêng trong thư mục `traceability/`. Nguồn AC: `docs/srs/*/usecase.md`.
> Bảng tổng hợp bên dưới do `python tools/test-report/generate.py sync` tự tính lại; không sửa tay.

> Cột **Test** ghi `LớpTest.phươngThức` (backend) hoặc file Vitest/Playwright. **Loại**: D (dương), A (âm), B (biên). **Trạng thái**: xem định nghĩa bên dưới.

## Định nghĩa trạng thái

| Trạng thái | Ý nghĩa |
|---|---|
| **Đã có** | AC đã có test tự động (JUnit, Vitest hoặc Playwright) kiểm tra đầy đủ. Nếu kết quả của AC do máy chủ quyết định (dữ liệu, phân quyền, credit, nội dung thông báo lỗi) thì test backend là đủ. |
| **Một phần** | Đã có test nhưng chưa phủ hết AC. Ví dụ thiếu trường hợp lỗi hoặc biên, hoặc AC đòi một thành phần giao diện (nút, liên kết, lỗi dưới ô, giữ dữ liệu đã nhập, màn hình riêng) mà chưa có test giao diện. Cần bổ sung test. |
| **Thiếu** | Chưa có test nào cho AC này và cần viết. |
| **Thủ công** | AC chỉ kiểm tra bằng tay, vì khó hoặc không đáng tự động hoá. Ví dụ phát âm với Azure Speech thật, nghe chất lượng audio, cảm nhận giao diện, thanh toán thật. Kết quả ghi trong biên bản test tay hoặc nghiệm thu. |
| **Không áp dụng** | AC không cần test case. Ví dụ ràng buộc phi chức năng hoặc yêu cầu chỉ mang tính tài liệu, hoặc AC thuộc phạm vi đã bỏ hay do dịch vụ bên thứ ba đảm nhiệm. |

## Tổng hợp theo module

Hai tỉ lệ ở cột cuối đo hai việc khác nhau:

- **% phủ đủ AC** = Đã có / Số AC: bao nhiêu AC đã được test kiểm tra đầy đủ.
- **% tự động** = (Đã có + Một phần) / (Đã có + Một phần + Thủ công): trong các AC đã được kiểm tra, bao nhiêu phần trăm kiểm bằng test tự động (chỉ tiêu rubric ≥ 70%). AC `Thiếu` và `Không áp dụng` không tính.

| Module | Số AC | Đã có test | Một phần | Thiếu | Thủ công | Không áp dụng | % phủ đủ AC | % tự động |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| [AI-thuc-hanh-voi-ai](traceability/AI-thuc-hanh-voi-ai.md) | 37 | 14 | 22 | 1 | 0 | 0 | 38% | 100% |
| [BC-bao-cao-noi-dung](traceability/BC-bao-cao-noi-dung.md) | 9 | 4 | 3 | 2 | 0 | 0 | 44% | 100% |
| [BH-quan-ly-bai-hoc](traceability/BH-quan-ly-bai-hoc.md) | 108 | 56 | 20 | 28 | 0 | 4 | 52% | 100% |
| [BT-quan-ly-bo-the](traceability/BT-quan-ly-bo-the.md) | 81 | 54 | 20 | 7 | 0 | 0 | 67% | 100% |
| [CD-quan-ly-chu-de-danh-muc](traceability/CD-quan-ly-chu-de-danh-muc.md) | 28 | 16 | 8 | 0 | 4 | 0 | 57% | 85.7% |
| [DI-dictation-cau-da-luu](traceability/DI-dictation-cau-da-luu.md) | 45 | 10 | 13 | 22 | 0 | 0 | 22% | 100% |
| [GA-quan-ly-goi-han-muc-ai](traceability/GA-quan-ly-goi-han-muc-ai.md) | 44 | 24 | 7 | 0 | 13 | 0 | 55% | 70.5% |
| [HT-hoc-the-on-tap](traceability/HT-hoc-the-on-tap.md) | 85 | 26 | 45 | 14 | 0 | 0 | 31% | 100% |
| [NK-nhat-ky-thong-ke-he-thong](traceability/NK-nhat-ky-thong-ke-he-thong.md) | 30 | 0 | 22 | 8 | 0 | 0 | 0% | 100% |
| [NT-quan-ly-nhom-the-the](traceability/NT-quan-ly-nhom-the-the.md) | 76 | 52 | 8 | 16 | 0 | 0 | 68% | 100% |
| [PR-goi-pro](traceability/PR-goi-pro.md) | 24 | 16 | 5 | 3 | 0 | 0 | 67% | 100% |
| [QT-quan-tri-tai-khoan](traceability/QT-quan-tri-tai-khoan.md) | 55 | 32 | 9 | 14 | 0 | 0 | 58% | 100% |
| [SH-shadowing](traceability/SH-shadowing.md) | 32 | 11 | 14 | 7 | 0 | 0 | 34% | 100% |
| [TC-tra-cuu-hoc-thu-dong](traceability/TC-tra-cuu-hoc-thu-dong.md) | 45 | 9 | 23 | 8 | 5 | 0 | 20% | 86.5% |
| [TH-xem-thong-ke-hoc-tap](traceability/TH-xem-thong-ke-hoc-tap.md) | 45 | 23 | 18 | 0 | 4 | 0 | 51% | 91.1% |
| [TK-tai-khoan-xac-thuc](traceability/TK-tai-khoan-xac-thuc.md) | 85 | 41 | 30 | 12 | 2 | 0 | 48% | 97.3% |
| [TN-xem-thong-ke-noi-dung](traceability/TN-xem-thong-ke-noi-dung.md) | 24 | 0 | 19 | 5 | 0 | 0 | 0% | 100% |
| [XL-xu-ly-bao-cao](traceability/XL-xu-ly-bao-cao.md) | 62 | 22 | 22 | 18 | 0 | 0 | 35% | 100% |
| **Tổng** | **915** | **410** | **308** | **165** | **28** | **4** | **45%** | **96.2%** |
