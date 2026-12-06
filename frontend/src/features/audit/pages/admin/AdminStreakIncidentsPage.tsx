import { useState } from "react";
import { useTranslation } from "react-i18next";
import Button from "@/components/common/Button";
import EmptyState from "@/components/common/EmptyState";
import ErrorState from "@/components/common/ErrorState";
import { FormAlert } from "@/components/common/FormAlert";
import Icon from "@/components/common/Icon";
import Skeleton from "@/components/common/Skeleton";
import { TextField } from "@/components/common/TextField";
import { toast } from "@/stores/toastStore";
import type { AdminApiError } from "@/features/user";
import { INCIDENT_NOTE_MAX, incidentFormError } from "../../incidents";
import { useIncidentMutations, useStreakIncidents } from "../../hooks";

function todayIso(): string {
  const now = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`;
}

/**
 * Ngày sự cố (UC-NK-05, BR-TH-24): quản trị viên đánh dấu ngày hệ thống ngừng hoạt động hoặc bảo trì lâu; học viên không
 * học trong ngày đó vẫn giữ chuỗi mà không tốn ngày bảo vệ.
 */
export default function AdminStreakIncidentsPage() {
  const { t } = useTranslation("auditAdmin");
  const query = useStreakIncidents();
  const { add, remove } = useIncidentMutations();
  const [day, setDay] = useState("");
  const [note, setNote] = useState("");
  const [serverError, setServerError] = useState<string | null>(null);
  const today = todayIso();
  const formError = incidentFormError(day, note, today);
  const fieldError = day && formError ? t(`incidents.errors.${formError}`) : undefined;

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    if (formError) return;
    setServerError(null);
    add.mutate(
      { day, note },
      {
        onSuccess: () => {
          setDay("");
          setNote("");
          toast(t("incidents.added", { day }), { icon: "circle-check" });
        },
        onError: (error) => {
          const kind = (error as unknown as AdminApiError).kind;
          setServerError(t(kind === "conflict" ? "incidents.errors.duplicate" : "incidents.errors.generic"));
        },
      },
    );
  };

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-5 p-6">
      <div>
        <h1 className="text-2xl font-bold text-text">{t("incidents.title")}</h1>
        <p className="mt-1 text-sm text-text-muted">{t("incidents.intro")}</p>
      </div>

      <form onSubmit={submit} className="grid gap-3 rounded-lg border border-border bg-surface p-4 sm:grid-cols-[200px_1fr_auto] sm:items-start">
        <TextField
          id="incident-day"
          label={t("incidents.day")}
          type="date"
          max={today}
          value={day}
          onChange={(e) => setDay(e.target.value)}
          error={fieldError}
        />
        <TextField
          id="incident-note"
          label={t("incidents.note")}
          value={note}
          maxLength={INCIDENT_NOTE_MAX + 20}
          onChange={(e) => setNote(e.target.value)}
          hint={t("incidents.noteHint", { max: INCIDENT_NOTE_MAX })}
        />
        <Button type="submit" className="sm:mt-7" isLoading={add.isPending} disabled={formError !== null}>
          {t("incidents.add")}
        </Button>
        {serverError && (
          <div className="sm:col-span-3">
            <FormAlert>{serverError}</FormAlert>
          </div>
        )}
      </form>

      {query.isPending && <Skeleton className="h-40 rounded-lg" />}
      {query.isError && <ErrorState kind="server" onRetry={() => void query.refetch()} retrying={query.isFetching} />}
      {query.isSuccess && query.data.length === 0 && (
        <EmptyState icon="calendar" title={t("incidents.empty")} />
      )}
      {query.isSuccess && query.data.length > 0 && (
        <ul className="divide-y divide-border overflow-hidden rounded-lg border border-border bg-surface">
          {query.data.map((item) => (
            <li key={item.day} className="flex items-center gap-3 px-4 py-3">
              <Icon name="wrench" className="size-4 shrink-0 text-warning" />
              <div className="min-w-0 flex-1">
                <p className="font-medium tabular-nums">{item.day}</p>
                {item.note && <p className="truncate text-[13px] text-text-muted">{item.note}</p>}
              </div>
              <Button
                variant="ghost"
                size="sm"
                isLoading={remove.isPending && remove.variables === item.day}
                onClick={() => remove.mutate(item.day, { onSuccess: () => toast(t("incidents.removed", { day: item.day }), { icon: "circle-check" }) })}
              >
                {t("incidents.remove")}
              </Button>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
