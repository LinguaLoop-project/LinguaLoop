import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link, useNavigate } from "react-router-dom";
import Button from "@/components/common/Button";
import EmptyState from "@/components/common/EmptyState";
import Icon from "@/components/common/Icon";
import Skeleton from "@/components/common/Skeleton";
import LineChart from "../../components/LineChart";
import { Delta, Panel, StatsHeader, StatTile } from "../../components/StatsBits";
import { RankList, StatsLoadError } from "../../components/TeacherStatsBits";
import { useTeacherOverviewStats } from "../../hooks";
import { DEFAULT_STATS_PERIOD, formatDecimal, formatInt, formatPct, isEmptySeries } from "../../statsFormat";
import type { StatsPeriod } from "../../types";

const SERIES = [
  { key: "dictation", color: "--chart-1" },
  { key: "shadowing", color: "--chart-2" },
  { key: "review", color: "--chart-3" },
] as const;

/**
 * Tổng quan thống kê nội dung của giáo viên (UC-TN-01): số lượng nội dung, lượt luyện so với kỳ trước, học viên đã học,
 * báo cáo đang mở, lượt theo ngày và hai danh sách xếp hạng tối đa 5 mục (BR-TN-04), theo khoảng 7, 30 hoặc 90 ngày.
 */
export default function TeacherOverviewPage() {
  const { t, i18n } = useTranslation("statsTeacher");
  const language = i18n.language;
  const navigate = useNavigate();
  const [period, setPeriod] = useState<StatsPeriod>(DEFAULT_STATS_PERIOD);
  const query = useTeacherOverviewStats(period);
  const data = query.data;
  const int = (value: number) => formatInt(value, language);
  const score = (value: number | null) => (value === null ? t("noScore") : formatDecimal(value, language));

  if (data && Object.values(data.content).every((count) => count === 0)) {
    // Chưa tạo nội dung nào: không hiện số liệu (UC-TN-01 nhánh 2a).
    return (
      <main className="mx-auto flex w-full max-w-6xl flex-col gap-5 p-6">
        <h1 className="text-2xl font-bold text-text">{t("overview.title")}</h1>
        <EmptyState mood="hello" title={t("overview.noContent")} description={t("overview.noContentDesc")}>
          <div className="flex flex-wrap justify-center gap-2">
            <Button leftIcon={<Icon name="plus" />} onClick={() => navigate("/teacher/lessons")}>
              {t("overview.createLesson")}
            </Button>
            <Button variant="secondary" leftIcon={<Icon name="plus" />} onClick={() => navigate("/teacher/decks/new")}>
              {t("overview.createDeck")}
            </Button>
          </div>
        </EmptyState>
      </main>
    );
  }

  const noActivity = data !== undefined && isEmptySeries(data.daily);

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-col gap-5 p-6">
      <StatsHeader title={t("overview.title")} computedAt={data?.computedAt} period={period} onPeriod={setPeriod} />

      {query.isLoading && <Skeleton className="h-96 w-full" />}
      {query.isError && !data && (
        <StatsLoadError error={query.error} onRetry={() => void query.refetch()} retrying={query.isFetching} />
      )}

      {data && (
        <div className={`flex flex-col gap-5 transition-opacity ${query.isPlaceholderData ? "opacity-60" : ""}`}>
          <TodoBar
            draftLessons={data.content.draftLessons}
            draftDecks={data.content.draftDecks}
            openReports={data.openReports}
          />
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <StatTile
              icon="library"
              label={t("overview.content")}
              value={t("overview.contentValue", {
                lessons: int(data.content.publishedLessons + data.content.draftLessons),
                decks: int(data.content.publishedDecks + data.content.draftDecks),
              })}
              sub={
                <span className="text-xs text-text-muted">
                  {t("overview.contentDraft", { lessons: int(data.content.draftLessons), decks: int(data.content.draftDecks) })}
                </span>
              }
            />
            <StatTile
              icon="headphones"
              tone="dictation"
              label={t("overview.attempts")}
              value={int(data.practiceAttempts.current ?? 0)}
              sub={<Delta metric={data.practiceAttempts} />}
            />
            <StatTile icon="users" tone="vocab" label={t("overview.learners")} value={int(data.learners)} />
            <StatTile
              icon={data.openReports > 0 ? "flag" : "circle-check"}
              tone={data.openReports > 0 ? "warning" : "primary"}
              label={t("overview.openReports")}
              value={int(data.openReports)}
              sub={
                data.openReports > 0 ? (
                  <Link to="/teacher/reports" className="text-xs font-semibold text-primary-text hover:underline">
                    {t("overview.viewReports")}
                  </Link>
                ) : undefined
              }
            />
          </div>

          <Panel title={t("overview.dailyChart")}>
            <LineChart
              days={data.daily.days}
              series={SERIES.map((s) => ({
                key: s.key,
                label: t(`overview.series.${s.key}`),
                values: data.daily.series[s.key] ?? [],
                color: s.color,
              }))}
              format={int}
              ariaLabel={t("overview.dailyChart")}
              emptyText={noActivity ? t("empty") : undefined}
              variant="stacked"
            />
          </Panel>

          <div className="grid gap-5 lg:grid-cols-2">
            <Panel title={t("overview.topLessons")}>
              <RankList
                emptyText={t("empty")}
                items={data.topLessons.map((l) => ({
                  id: l.id,
                  to: `/teacher/lessons/${l.id}/stats`,
                  name: l.title,
                  meta: t("overview.lessonMeta", {
                    attempts: int(l.attempts),
                    dictation: score(l.dictationAvgScore),
                    shadowing: score(l.shadowingAvgScore),
                  }),
                  value: t("overview.learnersUnit", { value: int(l.learners) }),
                }))}
              />
            </Panel>
            <Panel title={t("overview.topDecks")}>
              <RankList
                emptyText={t("empty")}
                items={data.topDecks.map((d) => ({
                  id: d.id,
                  to: `/teacher/decks/${d.id}/stats`,
                  name: d.name,
                  meta: t("overview.deckMeta", { reviews: int(d.reviews), pct: formatPct(d.correctRatePct, language) }),
                  value: t("overview.learnersUnit", { value: int(d.learners) }),
                }))}
              />
            </Panel>
          </div>
        </div>
      )}
    </main>
  );
}

/**
 * Việc cần làm của giáo viên (UC-TN-01 Bước 2, nhánh 4b): bài học Nháp, bộ thẻ Nháp và báo cáo đang chờ, mỗi mục mở đúng
 * danh sách đã lọc. Không còn việc nào thì chỉ hiện một dòng xác nhận.
 */
function TodoBar({ draftLessons, draftDecks, openReports }: Readonly<{ draftLessons: number; draftDecks: number; openReports: number }>) {
  const { t, i18n } = useTranslation("statsTeacher");
  const int = (value: number) => formatInt(value, i18n.language);
  const items = [
    { key: "reports", count: openReports, icon: "flag", to: "/teacher/reports", urgent: true },
    { key: "draftLessons", count: draftLessons, icon: "film", to: "/teacher/lessons?status=draft", urgent: false },
    { key: "draftDecks", count: draftDecks, icon: "layers", to: "/teacher/decks?status=draft", urgent: false },
  ].filter((item) => item.count > 0);

  if (items.length === 0) {
    return (
      <p className="flex items-center gap-2 rounded-xl border border-border bg-surface px-4 py-3 text-sm text-text-muted">
        <Icon name="circle-check" className="size-4 text-success" />
        {t("overview.todo.none")}
      </p>
    );
  }
  return (
    <section aria-labelledby="todo-heading" className="flex flex-col gap-2">
      <h2 id="todo-heading" className="text-sm font-semibold text-text-muted">
        {t("overview.todo.title")}
      </h2>
      <ul className="grid gap-2 sm:grid-cols-3">
        {items.map((item) => (
          <li key={item.key}>
            <Link
              to={item.to}
              className={`group flex h-full items-center gap-3 rounded-xl border px-4 py-3 transition-colors focus-visible:outline-2 focus-visible:outline-primary ${
                item.urgent
                  ? "border-[color-mix(in_srgb,var(--warning)_45%,transparent)] bg-[color-mix(in_srgb,var(--warning)_8%,var(--surface))] hover:bg-[color-mix(in_srgb,var(--warning)_14%,var(--surface))]"
                  : "border-border bg-surface hover:border-border-strong hover:bg-surface-hover"
              }`}
            >
              <span
                className={`grid size-9 shrink-0 place-items-center rounded-lg ${
                  item.urgent ? "bg-[color-mix(in_srgb,var(--warning)_18%,transparent)] text-warning" : "bg-primary-soft text-primary-text"
                }`}
              >
                <Icon name={item.icon} className="size-4" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-sm font-semibold text-text">{t(`overview.todo.${item.key}`, { count: item.count, value: int(item.count) })}</span>
                <span className="text-xs text-text-muted">{t(`overview.todo.${item.key}Hint`)}</span>
              </span>
              <Icon name="chevron-right" className="size-4 shrink-0 text-text-subtle transition-transform group-hover:translate-x-0.5" />
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
