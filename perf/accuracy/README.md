# Đo độ chính xác AI trên bộ mẫu cố định

Bốn metric độ chính xác trong Bản cam kết (Mục 3, nhóm AI). Mỗi metric có một bộ 30 mục trong `datasets/`, một kịch bản `collect` (gọi AI thật) và `score` (tính tỉ lệ, ghi báo cáo vào `docs/test/reports/perf/ai/perf-ai-accuracy-<tên>.md/.json`).

| Metric | Ngưỡng | Bộ mẫu | Kịch bản | Ai điền gì |
|---|---|---|---|---|
| Chấm phát âm Shadowing | ≥ 80% | `shadowing.json` + `audio/sh-NN.wav` | `shadowing-accuracy.js` | Ghi âm 30 câu có từ cố ý đọc sai; gán nhãn `correct`/`incorrect` từng từ **trước** khi xem điểm |
| Thực hành AI theo bài | ≥ 80% | `lesson-chat.json` | `lesson-chat-accuracy.js` | Chạy `live`: gõ trực tiếp câu trả lời cho câu hỏi AI vừa hỏi và gán nhãn `c`/`i` theo lời thoại trước khi thấy nhận xét; sau đó đọc `ai.feedback` và điền `aiVerdict` (`correct`/`incorrect`/`unclear`) |
| Nhận xét AI cho lượt đọc | ≥ 80% | `shadowing-feedback.json` + `audio/fb-NN.wav` | `feedback-accuracy.js` | Ghi âm 30 lượt có một lỗi chính, mô tả lỗi trong `mainError`; sau `collect` điền `ratings` |
| Gợi ý bản dịch | ≥ 90% | `translation.json` | `translation-accuracy.js` | 30 câu tiếng Anh; sau `collect`, **người ngoài nhóm** điền `rating` (`good`/`minor`/`wrong`) |

Các trường `TODO` và `null` trong `datasets/*.json` là chỗ cần điền. Mục chưa đủ dữ liệu bị bỏ qua; chưa đủ 30 mục thì kịch bản thoát với mã 3 và không ghi báo cáo (đặt `ACC_ALLOW_PARTIAL=1` để chạy thử, báo cáo sẽ ghi "chạy thử").

## Quy trình

1. Điền bộ mẫu (cột "Ai điền gì"). Nhãn phải có trước khi chạy `collect`. Khi xong, đặt `"frozen": true` và không sửa nữa: Bản cam kết yêu cầu bộ mẫu giữ cố định cho các lần đo sau.
2. Chạy `collect` (mỗi mục gọi AI thật, tốn credit và quota Azure/Gemini; các lệnh cách nhau 3,5 giây để dưới giới hạn):
   ```powershell
   $env:SITE_URL="https://www.lingualoop.tech"; $env:PERF_EMAIL="<email>"; $env:PERF_PASSWORD="<mật khẩu>"
   node perf/accuracy/shadowing-accuracy.js collect
   node perf/accuracy/lesson-chat-accuracy.js collect
   node perf/accuracy/feedback-accuracy.js collect
   $env:PERF_TEACHER_EMAIL="<email GV>"; $env:PERF_TEACHER_PASSWORD="<mật khẩu>"; $env:PERF_TEACHER_LESSON_ID="<bài 30 câu>"
   node perf/accuracy/translation-accuracy.js collect
   ```
   Tài khoản học viên cần bật đồng ý gửi giọng cho AI và đủ credit.
   Chạy thử trước: đặt `$env:ACC_LIMIT="3"` để `collect` chỉ chạy 3 mục đầu (áp dụng cho cả 4 kịch bản; mục đã chạy giữ nguyên kết quả `ai`). Bỏ biến này để chạy đủ 30.
3. Điền các trường đánh giá của người (xem bảng), rồi chạy `node perf/accuracy/<tên>-accuracy.js score`.
4. Ghi người đánh giá (`ratedBy`, `labelledBy`) vào đầu mỗi tệp JSON; báo cáo lấy tên từ đó.

## Lưu ý theo từng metric

- **Gợi ý bản dịch:** `sentenceId` phải là id câu của một bài học giáo viên có thật (ít nhất 30 câu; nội dung câu lấy từ `textEn` trong bộ mẫu). Lấy id bằng `node perf/accuracy/fill-translation-ids.js` (thêm `--dry` để chỉ xem); chưa kiểm chứng với production. Backend chỉ dùng `sentenceId` để kiểm tra id thuộc bài của giáo viên và để ghép kết quả về đúng mục; bản dịch chỉ sinh từ `textEn`, nên câu đang có của id đó trong bài không ảnh hưởng kết quả. Giữ nguyên thứ tự TR-01 đến TR-30 giữa các lần đo vì prompt dịch dùng các bản dịch trước làm ngữ cảnh.
- **Shadowing:** `words[].position` phải khớp `position` trong kết quả API (kiểm tra ở lần `collect` đầu).

## Cách đo "Thực hành AI theo bài"

AI tự sinh câu hỏi của phiên (câu hỏi đầu và các câu sau đều phụ thuộc vào AI), nên bộ mẫu không soạn sẵn câu hỏi. Mỗi bộ gồm câu hỏi AI đã hỏi, câu trả lời của người đo và nhãn đúng/sai theo lời thoại. Bộ mẫu gồm 3 bài (Bird Migration, A1 Homes, Talking About Your Job), mỗi bài 10 bộ, tổng 15 bộ đúng và 15 bộ sai.

1. **Lấy lời thoại của các bài** (một lần): đặt `PERF_LESSON_IDS` là 3 id bài, rồi chạy `node perf/accuracy/export-lesson-transcript.js`. Tệp ra ở `perf/accuracy/transcripts/` và không commit (lời thoại lấy từ phụ đề video).
2. **Điền `lessonId` của 3 bài** vào các mục tương ứng trong `datasets/lesson-chat.json` (mỗi bài 10 mục).
3. **Chạy `live`** (một lần, tương tác trong terminal):
   ```powershell
   $env:SITE_URL="https://www.lingualoop.tech"; $env:PERF_EMAIL="<email học viên>"; $env:PERF_PASSWORD="<mật khẩu>"
   node perf/accuracy/lesson-chat-accuracy.js live
   ```
   Với mỗi câu hỏi AI hỏi, người đo gõ câu trả lời tiếng Anh rồi gõ nhãn `c` (đúng) hoặc `i` (sai) theo lời thoại. Nhãn được ghi nhận **trước khi** nhận xét của AI hiện ra. Người đo trả lời đúng khoảng một nửa số câu; ở nửa còn lại, đổi một chi tiết cụ thể (số, người, nơi chốn, hành động) so với lời thoại. Gõ `q` để dừng; chạy lại thì các mục đã xong được bỏ qua.
4. **Điền `aiVerdict`** cho từng mục sau khi đọc `ai.feedback`: `correct` (AI xác nhận câu trả lời đúng), `incorrect` (AI chỉ ra sai), `unclear` (AI không chấm đúng sai thông tin, ví dụ chỉ nói lạc đề; tính là không trùng nhãn). Ghi tên người đánh giá vào `ratedBy`, rồi đặt `"frozen": true`.
5. **Chạy `score`:** `node perf/accuracy/lesson-chat-accuracy.js score`. Một mục trùng khi `aiVerdict` bằng `label`; đạt khi ≥ 80%.
6. **Các lần đo sau:** dùng `collect` để phát lại các bộ đã lưu (`ACC_CHAT_PREFIX_QUESTION=1` để gửi kèm câu hỏi đã lưu trong nội dung trả lời), rồi lặp lại bước 4 và 5.

Kết quả đo ngày 17/12/2026: 30/30 nhận xét trùng nhãn (100%), 0 mục `unclear`. Hầu hết câu hỏi của AI có dạng chọn một trong hai, nên kết quả này phản ánh loại câu hỏi đó. Báo cáo: `docs/test/reports/perf/ai/perf-ai-accuracy-lesson-chat.md`.

## Cách tạo bộ ghi âm giọng máy (Shadowing và nhận xét lượt đọc)

Hai bộ này dùng giọng Windows (Microsoft David và Zira, `System.Speech`) thay cho người đọc. Từ bị đọc sai là một từ khác, khác nhiều âm, nói thay cho từ gốc (bảng `PAIRS` trong `make-tts-samples.py`, ví dụ "long" thành "lung", "stress" thành "dress"). Nhãn có ngay khi tạo: từ bị thay là `incorrect`, các từ còn lại `correct`.

Lần thử đầu dùng lỗi thay âm đầu (`th` thành `d`, `r` thành `l`), nhưng Azure nhận dạng lại đúng từ gốc và chấm 80 đến 97 điểm, nên hệ thống không có lỗi nào để nhận xét (3/3 mục thử không bị báo). Lần thứ hai dùng cặp từ gần như đồng âm (ví dụ "live" và "leave") nhưng Azure cũng bỏ sót. Vì vậy bảng `PAIRS` được siết lại thành các cặp khác nhau nhiều âm (ví dụ "hawks" và "hooks", "birds" và "beds") trước khi đóng băng; các thay đổi này ghi lại để báo cáo trung thực.

1. Xuất lời thoại kèm `sentenceId` của 3 bài: `export-lesson-transcript.js` (tạo `transcripts/<lessonId>.json`).
2. Chạy `python perf/accuracy/make-tts-samples.py` trên Windows. Script chọn câu 6 đến 12 từ, tạo 60 tệp WAV (PCM 16 kHz mono) vào `audio/` và ghi `datasets/shadowing.json` (15 câu đọc đúng, 15 câu có một từ sai; hai bộ không trùng câu) và `datasets/shadowing-feedback.json` (30 câu, mỗi câu một lỗi và mô tả trong `mainError`). Kết quả cố định theo hạt giống ngẫu nhiên, chạy lại cho cùng bộ. Các tệp `audio/*.wav` không commit (đã gitignore): tạo lại bằng lệnh này. Script từ chối chạy khi bộ mẫu đã đóng băng hoặc đã có kết quả AI, vì sẽ ghi đè chúng (đặt `ACC_FORCE=1` để ép).
3. Chạy `shadowing-accuracy.js collect` và `feedback-accuracy.js collect`, điền `ratings` cho bộ nhận xét, rồi `score` như các metric khác.

Giới hạn: giọng máy không phải giọng người học thật; lỗi thay âm đầu rõ hơn nhiều lỗi phát âm tự nhiên. Báo cáo cần ghi rõ điều này.
