import { describe, expect, it } from "vitest";
import { contentApiBase, myDeckPath, MY_DECKS_PATH } from "./deckManagePaths";

describe("contentApiBase (UC-BT-04, UC-HT-09)", () => {
  it("giáo viên và quản trị viên dùng API bộ thẻ thư viện", () => {
    expect(contentApiBase("teacher")).toBe("/teacher/vocab/decks");
    expect(contentApiBase("admin")).toBe("/admin/vocab/decks");
  });

  it("học viên dùng bộ thẻ cá nhân của chính mình", () => {
    expect(contentApiBase("learner")).toBe("/vocab/my-decks");
  });
});

describe("My decks paths", () => {
  it("mở một bộ thẻ cá nhân trong khu từ vựng của học viên, tách khỏi đường dẫn bộ thẻ thư viện", () => {
    expect(myDeckPath("abc")).toBe("/student/vocab/mine/abc");
  });

  it("quay về tab Bộ của tôi của trang từ vựng", () => {
    expect(MY_DECKS_PATH).toBe("/student/vocab?tab=mine");
  });
});
