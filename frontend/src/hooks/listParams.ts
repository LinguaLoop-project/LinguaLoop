/**
 * Đọc và ghi bộ lọc, số trang của các danh sách quản trị lên địa chỉ trang (`?q=&status=&page=`), để mở chi tiết rồi
 * quay về vẫn đúng trang và bộ lọc cũ. Bộ lọc là một object phẳng: chuỗi, chuỗi hoặc null, và cờ bật/tắt.
 */
export type ListParamValue = string | boolean | null;
/** Bộ lọc phẳng; viết dạng mapped type để nhận cả `interface` (interface không có chữ ký chỉ mục ngầm). */
export type ListFilterShape<F> = { [K in keyof F]: ListParamValue };
type AnyFilter = Record<string, ListParamValue>;

const PAGE_KEY = "page";
const STORAGE_PREFIX = "list-params:";

/** Lấy bộ lọc từ địa chỉ; khóa vắng mặt giữ giá trị mặc định. Cờ ghi "1"/"0", chuỗi rỗng trên khóa null coi như null. */
export function parseListFilter<F extends ListFilterShape<F>>(params: URLSearchParams, defaults: F): F {
  const out: AnyFilter = { ...(defaults as AnyFilter) };
  for (const [key, fallback] of Object.entries(defaults as AnyFilter)) {
    const raw = params.get(key);
    if (raw === null) continue;
    if (typeof fallback === "boolean") out[key] = raw === "1";
    else if (fallback === null) out[key] = raw === "" ? null : raw;
    else out[key] = raw;
  }
  return out as F;
}

/** Số trang trên địa chỉ đếm từ 1 cho dễ đọc; trong code đếm từ 0. Giá trị hỏng hoặc nhỏ hơn 2 là trang đầu. */
export function parseListPage(params: URLSearchParams): number {
  const value = Number.parseInt(params.get(PAGE_KEY) ?? "1", 10);
  return Number.isFinite(value) && value > 1 ? value - 1 : 0;
}

/**
 * Ghi bộ lọc và trang lên địa chỉ, chỉ ghi giá trị khác mặc định để đường dẫn gọn. Tham số không thuộc bộ lọc (ví dụ
 * `reporterName`) được giữ nguyên.
 */
export function buildListParams<F extends ListFilterShape<F>>(
  current: URLSearchParams,
  filter: F,
  page: number,
  defaults: F,
): URLSearchParams {
  const next = new URLSearchParams(current);
  const values = filter as AnyFilter;
  const fallbacks = defaults as AnyFilter;
  for (const key of Object.keys(fallbacks)) {
    next.delete(key);
    const value = values[key];
    if (value === fallbacks[key]) continue;
    if (typeof value === "boolean") next.set(key, value ? "1" : "0");
    else next.set(key, value ?? "");
  }
  next.delete(PAGE_KEY);
  if (page > 0) next.set(PAGE_KEY, String(page + 1));
  return next;
}

/** Nhớ chuỗi tham số gần nhất của một danh sách trong phiên, để nút "Về danh sách" ở trang chi tiết quay đúng chỗ. */
export function rememberListSearch(pathname: string, search: string): void {
  try {
    sessionStorage.setItem(STORAGE_PREFIX + pathname, search);
  } catch {
    // Trình duyệt chặn sessionStorage: quay về danh sách mặc định, không ảnh hưởng chức năng.
  }
}

/** Đường dẫn quay về danh sách kèm bộ lọc và trang đã nhớ; chưa có thì là danh sách mặc định. */
export function listReturnPath(pathname: string): string {
  let search: string | null;
  try {
    search = sessionStorage.getItem(STORAGE_PREFIX + pathname);
  } catch {
    search = null;
  }
  return search ? `${pathname}?${search}` : pathname;
}
