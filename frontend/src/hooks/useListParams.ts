import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useLocation, useSearchParams } from "react-router-dom";
import { useDebounce } from "./useDebounce";
import {
  buildListParams,
  listReturnPath,
  parseListFilter,
  parseListPage,
  rememberListSearch,
  type ListFilterShape,
} from "./listParams";

const SEARCH_DEBOUNCE_MS = 300;

/**
 * Bộ lọc và phân trang của một danh sách quản trị, lưu trên địa chỉ trang:
 * - mở chi tiết rồi bấm "Về danh sách" hoặc nút Lùi vẫn đúng trang và bộ lọc cũ;
 * - ô tìm kiếm có bản nháp riêng, chỉ ghi lên địa chỉ (và gọi API) khi ngừng gõ 300ms;
 * - đổi bộ lọc thì về trang đầu, đổi trang thì cuộn lên đầu danh sách.
 *
 * `defaults` phải là hằng (cùng tham chiếu mỗi lần render). `filter` dùng cho thanh lọc (kèm chữ đang gõ),
 * `appliedFilter` dùng để gọi API.
 */
export function useListParams<F extends ListFilterShape<F>>(defaults: F, searchKey?: keyof F & string) {
  const { pathname } = useLocation();
  const [params, setParams] = useSearchParams();
  const appliedFilter = useMemo(() => parseListFilter(params, defaults), [params, defaults]);
  const page = useMemo(() => parseListPage(params), [params]);
  const topRef = useRef<HTMLDivElement>(null);

  const urlSearch = searchKey ? String(appliedFilter[searchKey] ?? "") : "";
  const [draft, setDraft] = useState(urlSearch);
  const [synced, setSynced] = useState(urlSearch);
  // Địa chỉ đổi từ ngoài (nút Lùi, Xóa bộ lọc): ô gõ đi theo địa chỉ. Đặt state ngay khi render, không qua effect.
  if (urlSearch !== synced) {
    setSynced(urlSearch);
    setDraft(urlSearch);
  }
  const debouncedSearch = useDebounce(draft, SEARCH_DEBOUNCE_MS);

  const write = useCallback(
    (nextFilter: F, nextPage: number) => {
      setParams((current) => buildListParams(current, nextFilter, nextPage, defaults), { replace: true });
    },
    [setParams, defaults],
  );

  useEffect(() => {
    rememberListSearch(pathname, params.toString());
  }, [pathname, params]);

  useEffect(() => {
    // Chỉ ghi khi ô gõ đã ổn định: ngay sau "Xóa bộ lọc" bản debounce còn là chữ cũ, không được ghi đè lại địa chỉ.
    if (!searchKey || debouncedSearch !== draft) return;
    if (debouncedSearch.trim() !== urlSearch.trim()) write({ ...appliedFilter, [searchKey]: debouncedSearch }, 0);
  }, [searchKey, debouncedSearch, draft, urlSearch, appliedFilter, write]);

  const setFilter = (next: F) => {
    if (searchKey) {
      const nextSearch = String(next[searchKey] ?? "");
      const keys = Object.keys(defaults) as (keyof F & string)[];
      const onlySearchChanged = keys.every((k) => k === searchKey || next[k] === appliedFilter[k]);
      setDraft(nextSearch);
      // Đang gõ: chờ debounce. Đổi bộ lọc khác cùng lúc (Xóa bộ lọc, chọn ô lọc): ghi ngay cả chữ đang gõ.
      if (onlySearchChanged) return;
    }
    write(next, 0);
  };

  const setPage = useCallback(
    (nextPage: number) => {
      write(appliedFilter, nextPage);
      const top = topRef.current;
      if (top) top.scrollIntoView({ block: "start" });
      else window.scrollTo({ top: 0 });
    },
    [write, appliedFilter],
  );

  /** Kéo trang về trong khoảng có dữ liệu (mục cuối của trang cuối vừa bị gỡ, link cũ có `?page=` quá lớn). */
  const clampPage = useCallback(
    (totalPages: number) => {
      if (totalPages > 0 && page >= totalPages) write(appliedFilter, totalPages - 1);
    },
    [page, write, appliedFilter],
  );

  const filter = useMemo(
    () => (searchKey ? { ...appliedFilter, [searchKey]: draft } : appliedFilter),
    [appliedFilter, searchKey, draft],
  );

  return { filter, appliedFilter, page, setFilter, setPage, clampPage, topRef };
}

/**
 * Kẹp trang khi dữ liệu thật đã về (bỏ qua dữ liệu giữ chỗ của trang trước).
 * `data` là kết quả trang của TanStack Query.
 */
export function usePageClamp(
  clampPage: (totalPages: number) => void,
  data: { totalPages: number } | undefined,
  isPlaceholderData: boolean,
) {
  const totalPages = data?.totalPages;
  useEffect(() => {
    if (totalPages !== undefined && !isPlaceholderData) clampPage(totalPages);
  }, [clampPage, totalPages, isPlaceholderData]);
}

/** Đường dẫn "Về danh sách" từ trang chi tiết: kèm bộ lọc và trang người dùng vừa xem. */
export function useListReturnPath(listPath: string): string {
  return listReturnPath(listPath);
}
