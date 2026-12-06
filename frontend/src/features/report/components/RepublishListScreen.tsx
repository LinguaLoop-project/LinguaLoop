import { useTranslation } from "react-i18next";
import { useNavigate } from "react-router-dom";
import Badge from "@/components/common/Badge";
import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";
import Pagination from "@/components/common/Pagination";
import Skeleton from "@/components/common/Skeleton";
import { useListParams, usePageClamp } from "@/hooks/useListParams";
import { useRepublishList } from "../hooks";
import { REPUBLISH_PATH } from "../paths";
import { formatDateTime } from "../reportFormat";
import type { ReportApiError } from "../types";

/** Danh sách không có bộ lọc, chỉ lưu số trang trên địa chỉ. */
const NO_FILTER = {};

/** Danh sách yêu cầu xuất bản lại đang chờ duyệt, cũ nhất trước, 10 dòng mỗi trang (UC-XL-05 Bước 1, 2, nhánh 2a). */
export default function RepublishListScreen() {
  const { t, i18n } = useTranslation("report");
  const navigate = useNavigate();
  const { page, setPage, clampPage } = useListParams(NO_FILTER);
  const query = useRepublishList(page);
  usePageClamp(clampPage, query.data, query.isPlaceholderData);
  const items = query.data?.items ?? [];
  const totalPages = query.data?.totalPages ?? 0;

  let body;
  if (query.isLoading) {
    body = <Skeleton className="h-48 w-full" />;
  } else if (query.isError) {
    const error = query.error as unknown as ReportApiError;
    body = <ErrorState kind={error.kind === "network" ? "network" : "server"} onRetry={() => void query.refetch()} />;
  } else if (items.length === 0) {
    body = <EmptyState mood="relaxed" title={t("republish.empty")} />;
  } else {
    body = (
      <ul className="flex flex-col gap-2.5">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              onClick={() => navigate(`${REPUBLISH_PATH}/${item.id}`)}
              className="flex w-full flex-col gap-2 rounded-xl border border-border bg-surface p-4 text-left transition-[border-color,box-shadow,transform] duration-150 hover:-translate-y-px hover:border-[color-mix(in_srgb,var(--primary)_45%,var(--border))] hover:shadow-[0_6px_20px_-12px_var(--primary)] focus-visible:outline-2 focus-visible:outline-primary"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="primary">{t(`republish.type.${item.targetType}`)}</Badge>
                <Badge tone="info">{t(`republish.source.${item.source}`)}</Badge>
                <span className="font-semibold text-text">{item.targetName}</span>
              </div>
              <p className="line-clamp-2 text-sm text-text">{t("republish.takedownReason", { reason: item.takedownReason })}</p>
              <div className="flex flex-wrap gap-x-4 text-xs text-text-muted">
                <span>{item.ownerName ? t("list.owner", { name: item.ownerName }) : t("list.noOwner")}</span>
                <span>{t("republish.requestedAt", { at: formatDateTime(item.requestedAt, i18n.language) })}</span>
              </div>
            </button>
          </li>
        ))}
      </ul>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-5 p-6">
      <h1 className="text-2xl font-bold text-text">{t("republish.title")}</h1>
      {body}
      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </main>
  );
}
