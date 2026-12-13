import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Icon from "@/components/common/Icon";
import { buttonClasses } from "@/components/common/buttonStyles";
import ProgressBar from "@/components/common/ProgressBar";
import { hoursLeft, recoveryPercent } from "../streak";
import type { StreakRecovery } from "../types";

/** Thẻ "Lấy lại chuỗi N ngày" trên trang Hôm nay: tiến độ x/10 câu và thời gian còn lại trong 48 giờ (BR-TH-22). */
export default function StreakRecoveryCard({ recovery }: { recovery: StreakRecovery }) {
  const { t } = useTranslation("stats");
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  const hours = hoursLeft(recovery.deadline, now);
  if (hours <= 0) return null;

  return (
    <section
      className="flex flex-col gap-3 rounded-lg border border-primary/40 bg-primary-soft/60 p-4 sm:flex-row sm:items-center"
      aria-label={t("recovery.aria")}
    >
      <span className="grid size-11 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary-text">
        <Icon name="history" className="size-5" />
      </span>
      <div className="min-w-0 flex-1">
        <h2 className="font-display text-base font-bold">{t("recovery.title", { count: recovery.lostStreak })}</h2>
        <p className="mt-0.5 text-[13px] text-text-muted">
          {t("recovery.hint", { required: recovery.required })} · {t("recovery.timeLeft", { hours })}
        </p>
        <div className="mt-2 flex items-center gap-3">
          <ProgressBar
            className="flex-1"
            value={recoveryPercent(recovery.done, recovery.required)}
            tone="primary"
            thin
            label={t("recovery.progressAria", { done: recovery.done, required: recovery.required })}
          />
          <span className="text-[13px] font-medium tabular-nums">
            {t("recovery.progress", { done: Math.min(recovery.done, recovery.required), required: recovery.required })}
          </span>
        </div>
      </div>
      <Link
        to="/student/lessons"
        className={`${buttonClasses({ variant: "primary" })} shrink-0`}
      >
        {t("recovery.cta")}
      </Link>
    </section>
  );
}
