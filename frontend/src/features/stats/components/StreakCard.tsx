import { useTranslation } from "react-i18next";
import Icon from "@/components/common/Icon";
import { dayMark, MAX_SHIELDS, streakMessage } from "../streak";
import type { DayMark, Streak } from "../types";

const WEEKDAYS = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;

const CELL: Record<DayMark, { shell: string; icon: string | null }> = {
  studied: { shell: "border-success/40 bg-success/15 text-success", icon: "check" },
  protected: { shell: "border-primary/40 bg-primary/15 text-primary-text", icon: "shield" },
  recovered: { shell: "border-primary/40 bg-primary/15 text-primary-text", icon: "history" },
  incident: { shell: "border-warning/40 bg-warning/15 text-warning", icon: "wrench" },
  none: { shell: "border-border bg-bg-elevated text-text-subtle", icon: null },
};

/**
 * Chuỗi ngày học: số ngày hiện tại, kỷ lục, ngày bảo vệ, 7 ngày của tuần (kể cả ngày được giữ chuỗi), lời nhắc giữ
 * chuỗi và, khi chuỗi đã mất, chuỗi vừa mất cùng mốc kế tiếp (BR-TH-02, BR-TH-20 đến BR-TH-25).
 */
export default function StreakCard({ streak }: { streak: Streak }) {
  const { t } = useTranslation("stats");
  const message = streakMessage(streak);
  const lost = streak.current === 0 && streak.lostStreak !== null;

  return (
    <section className="rounded-lg border border-border bg-surface p-5 shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-[14px] font-semibold uppercase tracking-[0.12em] text-primary-text">
          <Icon name="flame" className="size-4" />
          {t("streak.title")}
        </h2>
        <span
          className="inline-flex items-center gap-1.5 rounded-full border border-border bg-bg-elevated px-2.5 py-1 text-xs font-medium text-text-muted"
          title={t("streak.shieldsHint", { max: MAX_SHIELDS })}
        >
          <Icon name="shield" className="size-3.5" fill={streak.shields > 0} />
          {t("streak.shields", { count: streak.shields, max: MAX_SHIELDS })}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap items-baseline gap-x-4 gap-y-1">
        <span className="font-display text-4xl font-bold leading-none tabular-nums">
          {t("streak.days", { count: streak.current })}
        </span>
        <span className="text-sm text-text-muted">
          {streak.longest > 0 ? t("streak.longest", { count: streak.longest }) : t("streak.noRecord")}
        </span>
      </div>

      <ul className="mt-4 grid grid-cols-7 gap-1.5" aria-label={t("streak.weekAria")}>
        {WEEKDAYS.map((day, index) => {
          const mark = dayMark(streak, index);
          const today = index === streak.todayIndex;
          const cell = CELL[mark];
          return (
            <li key={day} className="flex flex-col items-center gap-1.5">
              <span className="text-xs text-text-muted">{t(`streak.weekdays.${day}`)}</span>
              <span
                className={`grid size-9 place-items-center rounded-full border text-sm ${cell.shell} ${
                  today ? "ring-2 ring-primary ring-offset-2 ring-offset-surface" : ""
                }`}
              >
                {cell.icon ? <Icon name={cell.icon} className="size-4" /> : null}
                <span className="sr-only">{t(`streak.marks.${mark}`)}</span>
              </span>
            </li>
          );
        })}
      </ul>

      <p className="mt-4 rounded-md border border-border bg-bg-elevated px-3 py-2 text-[13px] text-text-muted">
        {t(message.key, message.values)}
      </p>

      {(lost || streak.nextMilestone) && (
        <dl className="mt-3 flex flex-col gap-1 text-[13px] text-text-muted">
          {lost && (
            <div className="flex flex-wrap justify-between gap-x-3">
              <dt>{t("streak.lastLost")}</dt>
              <dd className="whitespace-nowrap font-medium text-text">{t("streak.days", { count: streak.lostStreak ?? 0 })}</dd>
            </div>
          )}
          <div className="flex flex-wrap justify-between gap-x-3">
            <dt>{t("streak.totalDays")}</dt>
            <dd className="whitespace-nowrap font-medium text-text">{t("streak.days", { count: streak.totalDays })}</dd>
          </div>
          {streak.nextMilestone && (
            <div className="flex flex-wrap justify-between gap-x-3">
              <dt>{t("streak.nextMilestone")}</dt>
              <dd className="whitespace-nowrap font-medium text-text">
                {t("streak.milestone", { remaining: streak.nextMilestone.remaining, target: streak.nextMilestone.target })}
              </dd>
            </div>
          )}
        </dl>
      )}
    </section>
  );
}
