import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildListParams, listReturnPath, parseListFilter, parseListPage, rememberListSearch } from "./listParams";

interface Filter {
  q: string;
  status: string;
  topicId: string | null;
  pro: boolean;
}

const DEFAULTS: Filter = { q: "", status: "all", topicId: null, pro: false };

describe("parseListFilter", () => {
  it("giữ mặc định khi địa chỉ không có tham số", () => {
    expect(parseListFilter(new URLSearchParams(), DEFAULTS)).toEqual(DEFAULTS);
  });

  it("đọc chuỗi, khóa null và cờ", () => {
    const params = new URLSearchParams("q=kiki&status=draft&topicId=t1&pro=1");
    expect(parseListFilter(params, DEFAULTS)).toEqual({ q: "kiki", status: "draft", topicId: "t1", pro: true });
  });

  it("chuỗi rỗng trên khóa null là null, cờ khác 1 là tắt", () => {
    expect(parseListFilter(new URLSearchParams("topicId=&pro=yes"), DEFAULTS)).toEqual(DEFAULTS);
  });
});

describe("parseListPage", () => {
  it("trang trên địa chỉ đếm từ 1", () => {
    expect(parseListPage(new URLSearchParams("page=104"))).toBe(103);
  });

  it("trang hỏng hoặc nhỏ hơn 2 là trang đầu", () => {
    expect(parseListPage(new URLSearchParams())).toBe(0);
    expect(parseListPage(new URLSearchParams("page=abc"))).toBe(0);
    expect(parseListPage(new URLSearchParams("page=-3"))).toBe(0);
  });
});

describe("buildListParams", () => {
  it("chỉ ghi giá trị khác mặc định và trang từ 2 trở đi", () => {
    const next = buildListParams(new URLSearchParams(), { ...DEFAULTS, status: "draft", pro: true }, 103, DEFAULTS);
    expect(next.toString()).toBe("status=draft&pro=1&page=104");
  });

  it("về mặc định thì xóa tham số, giữ tham số không thuộc bộ lọc", () => {
    const current = new URLSearchParams("status=draft&page=5&reporterName=Lan");
    expect(buildListParams(current, DEFAULTS, 0, DEFAULTS).toString()).toBe("reporterName=Lan");
  });

  it("đọc lại đúng bộ lọc vừa ghi", () => {
    const filter: Filter = { q: "come home", status: "published", topicId: "t9", pro: true };
    const params = buildListParams(new URLSearchParams(), filter, 2, DEFAULTS);
    expect(parseListFilter(params, DEFAULTS)).toEqual(filter);
    expect(parseListPage(params)).toBe(2);
  });
});

describe("listReturnPath", () => {
  // Vitest chạy môi trường node, không có sessionStorage: giả lập bằng Map.
  beforeEach(() => {
    const store = new Map<string, string>();
    vi.stubGlobal("sessionStorage", {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    });
  });

  afterEach(() => vi.unstubAllGlobals());

  it("chưa nhớ gì thì về danh sách mặc định", () => {
    expect(listReturnPath("/admin/lessons")).toBe("/admin/lessons");
  });

  it("quay về đúng trang và bộ lọc đã nhớ", () => {
    rememberListSearch("/admin/lessons", "status=published&page=104");
    expect(listReturnPath("/admin/lessons")).toBe("/admin/lessons?status=published&page=104");
  });

  it("danh sách đang ở mặc định thì đường dẫn không kèm dấu ?", () => {
    rememberListSearch("/admin/lessons", "");
    expect(listReturnPath("/admin/lessons")).toBe("/admin/lessons");
  });
});
