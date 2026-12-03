/**
 * Chữ của một lượt người học nói, gộp từ hai nguồn: phần chép lời của Gemini Live (nghe thẳng âm thanh và có ngữ cảnh
 * cuộc trò chuyện nên thường đúng hơn) và Web Speech API của trình duyệt (chạy theo lời nói, khóa tiếng Anh). Gemini
 * đôi khi chép giọng Việt thành chữ Hàn, Nhật...: lượt đó lấy chữ của trình duyệt.
 */

const NON_LATIN_LETTER = /(?!\p{Script=Latin})\p{L}/u;

const wordCount = (text: string): number => text.split(/\s+/).filter(Boolean).length;

function pick(gemini: string, browser: string): string {
  if (!browser) return gemini;
  if (!gemini || NON_LATIN_LETTER.test(gemini)) return browser;
  // Gemini mới chép được chưa tới một nửa thì giữ chữ trình duyệt, tránh phụ đề ngắn lại hay lưu câu cụt
  return wordCount(gemini) * 2 >= wordCount(browser) ? gemini : browser;
}

export class LearnerSpeech {
  #gemini = "";
  #browser = "";
  #ended = false;
  #interrupted = false;
  #turn = 0;

  /** Số thứ tự của lượt đang giữ chữ; đổi khi người học bắt đầu lượt mới. */
  get turn(): number {
    return this.#turn;
  }

  get text(): string {
    return pick(this.#gemini.trim(), this.#browser.trim());
  }

  /** Gemini gửi từng đoạn nối tiếp nhau. */
  addGemini(chunk: string): string {
    this.#openTurn();
    this.#gemini += chunk;
    return this.text;
  }

  /** Trình duyệt gửi cả lượt nói đến lúc này. */
  setBrowser(text: string): string {
    this.#openTurn();
    this.#browser = text;
    return this.text;
  }

  /** Người học cắt lời gia sư: lượt của gia sư kết thúc sau đó không đóng lượt người học đang nói. */
  interrupt() {
    this.#interrupted = true;
  }

  /** Gia sư xong lượt. Chữ vẫn giữ để dùng tiếp, lời nói đến sau mới mở lượt mới. */
  tutorTurnComplete() {
    if (!this.#interrupted) this.#ended = true;
    this.#interrupted = false;
  }

  #openTurn() {
    if (!this.#ended) return;
    this.#gemini = "";
    this.#browser = "";
    this.#ended = false;
    this.#turn++;
  }
}
