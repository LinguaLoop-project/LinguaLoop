import { useTranslation } from "react-i18next";
import { useNavigate, useSearchParams } from "react-router-dom";
import { useListParams, usePageClamp } from "@/hooks/useListParams";
import { useReportList, useReportOwners } from "../hooks";
import { reportDetailPath } from "../paths";
import { DEFAULT_REPORT_FILTER } from "../reportForm";
import type { ReportApiError, ReviewRole } from "../types";
import ReportListView from "./ReportListView";

/**
 * Trang "Báo cáo của học viên" (UC-XL-01). Bộ lọc và trang nằm trên địa chỉ; đổi bộ lọc thì quay về trang đầu. Quản trị
 * viên mở từ chi tiết báo cáo với `?reporterId=&status=all` để xem mọi báo cáo của một học viên (BR-XL-14).
 */
export default function ReportListScreen({ role }: Readonly<{ role: ReviewRole }>) {
  const { t } = useTranslation("report");
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { filter, appliedFilter, page, setFilter, setPage, clampPage } = useListParams(DEFAULT_REPORT_FILTER, "q");
  // Lọc theo học viên chỉ dành cho quản trị viên; tên đi kèm trên địa chỉ để hiện nhãn bộ lọc.
  const scoped = role === "admin" ? appliedFilter : { ...appliedFilter, reporterId: null };
  const reporterName = scoped.reporterId ? params.get("reporterName") : null;
  const query = useReportList(role, scoped, page);
  usePageClamp(clampPage, query.data, query.isPlaceholderData);
  const owners = useReportOwners(role === "admin").data ?? [];

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-col gap-5 p-6">
      <h1 className="text-2xl font-bold text-text">
        {role === "teacher" ? t("list.titleTeacher") : t("list.titleAdmin")}
      </h1>
      <ReportListView
        role={role}
        filter={filter}
        onFilterChange={setFilter}
        page={page}
        onPageChange={setPage}
        data={query.data}
        isLoading={query.isLoading}
        error={query.isError ? (query.error as unknown as ReportApiError) : null}
        onRetry={() => void query.refetch()}
        onOpen={(item) => navigate(reportDetailPath(role, item.id))}
        reporterName={reporterName}
        owners={owners}
      />
    </main>
  );
}
