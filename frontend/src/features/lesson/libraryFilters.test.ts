import { describe, expect, it } from "vitest";
import { buildLibraryParams, DEFAULT_PAGE_SIZE, parseLibraryFilters, parsePaging } from "./libraryFilters";
import { DEFAULT_FILTERS } from "./utils";

const params = (query: string) => new URLSearchParams(query);

describe("parseLibraryFilters", () => {
  it("đọc đủ các bộ lọc từ địa chỉ (AC-TC-03)", () => {
    const f = parseLibraryFilters(params("q=cat&level=mid&state=doing&topic=travel&sort=new&free=1&short=1"), true);
    expect(f).toEqual({
      search: "cat",
      level: "mid",
      state: "doing",
      topic: "travel",
      sort: "new",
      freeOnly: true,
      shortOnly: true,
    });
  });

  it("giá trị lạ về mặc định (AC-TC-03)", () => {
    expect(parseLibraryFilters(params("level=zzz&state=zzz&sort=zzz&free=0"), true)).toEqual(DEFAULT_FILTERS);
  });

  it("trang chủ đề bỏ qua tham số topic (AC-TC-03)", () => {
    expect(parseLibraryFilters(params("topic=travel"), false).topic).toBe("all");
  });
});

describe("parsePaging", () => {
  it("trang đánh số từ 1 trên địa chỉ, từ 0 trong code (AC-TC-05)", () => {
    expect(parsePaging(params("page=3&size=24"))).toEqual({ page: 2, pageSize: 24 });
  });

  it("trang hoặc cỡ trang sai về trang đầu và 12 bài (AC-TC-05)", () => {
    expect(parsePaging(params("page=abc&size=7"))).toEqual({ page: 0, pageSize: DEFAULT_PAGE_SIZE });
    expect(parsePaging(params("page=-2"))).toEqual({ page: 0, pageSize: DEFAULT_PAGE_SIZE });
    expect(parsePaging(params(""))).toEqual({ page: 0, pageSize: DEFAULT_PAGE_SIZE });
  });
});

describe("buildLibraryParams", () => {
  it("bộ lọc mặc định cho địa chỉ trống", () => {
    expect(buildLibraryParams(DEFAULT_FILTERS, 0, DEFAULT_PAGE_SIZE, true).toString()).toBe("");
  });

  it("chỉ ghi giá trị khác mặc định và cắt khoảng trắng ô tìm (AC-TC-03)", () => {
    const p = buildLibraryParams(
      { ...DEFAULT_FILTERS, search: "  cat ", level: "adv", topic: "travel", freeOnly: true },
      1,
      24,
      true,
    );
    expect(p.get("q")).toBe("cat");
    expect(p.get("level")).toBe("adv");
    expect(p.get("topic")).toBe("travel");
    expect(p.get("free")).toBe("1");
    expect(p.get("page")).toBe("2");
    expect(p.get("size")).toBe("24");
    expect(p.has("state")).toBe(false);
  });

  it("trang chủ đề không ghi topic", () => {
    expect(buildLibraryParams({ ...DEFAULT_FILTERS, topic: "travel" }, 0, DEFAULT_PAGE_SIZE, false).has("topic")).toBe(false);
  });

  it("ghi rồi đọc lại ra đúng bộ lọc (AC-TC-03)", () => {
    const filters = { ...DEFAULT_FILTERS, search: "dog", state: "done", sort: "short", shortOnly: true };
    const back = parseLibraryFilters(buildLibraryParams(filters, 4, 36, true), true);
    expect(back).toEqual(filters);
    expect(parsePaging(buildLibraryParams(filters, 4, 36, true))).toEqual({ page: 4, pageSize: 36 });
  });
});
