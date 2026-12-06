import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { preloadImage, resetPreloadedImages } from "./components/learn/imagePreload";

const created: { src: string }[] = [];

class FakeImage {
  src = "";
  decoding = "";
  constructor() {
    created.push(this);
  }
}

describe("preloadImage", () => {
  beforeEach(() => {
    created.length = 0;
    resetPreloadedImages();
    vi.stubGlobal("Image", FakeImage);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("chỉ bắt đầu tải một ảnh một lần, dù được yêu cầu nhiều lần", () => {
    preloadImage("https://cdn.example.com/a.png");
    preloadImage("https://cdn.example.com/a.png");
    preloadImage("https://cdn.example.com/b.png");

    expect(created.map((image) => image.src)).toEqual(["https://cdn.example.com/a.png", "https://cdn.example.com/b.png"]);
  });

  it("bỏ qua thẻ không có ảnh", () => {
    preloadImage(null);
    preloadImage(undefined);
    preloadImage("");

    expect(created).toHaveLength(0);
  });

  it("không làm gì khi môi trường không có Image (server, test)", () => {
    vi.unstubAllGlobals();
    expect(() => preloadImage("https://cdn.example.com/a.png")).not.toThrow();
  });
});
