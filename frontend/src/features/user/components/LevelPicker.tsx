import { useId } from "react";
import { useTranslation } from "react-i18next";
import { CEFR_LEVELS, type LevelChoice } from "@/features/auth";

const CHOICES: readonly LevelChoice[] = [...CEFR_LEVELS, "unsure"];

export interface LevelPickerProps {
  value: LevelChoice;
  onChange: (value: LevelChoice) => void;
  error?: string;
}

/** Chọn trình độ CEFR (BR-TK-26): mỗi mức kèm một câu mô tả vì nhiều người học không quen ký hiệu A1 đến C2. */
export default function LevelPicker({ value, onChange, error }: LevelPickerProps) {
  const { t } = useTranslation("auth");
  const labelId = useId();

  return (
    <div className="flex flex-col gap-2">
      <span id={labelId} className="text-sm font-semibold text-text">
        {t("learningProfile.level.label")}
      </span>
      <div role="group" aria-labelledby={labelId} className="grid gap-2 sm:grid-cols-2">
        {CHOICES.map((choice) => {
          const active = value === choice;
          return (
            <button
              key={choice}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(choice)}
              className={`flex cursor-pointer flex-col gap-0.5 rounded-md border px-3.5 py-2.5 text-left transition-colors ${
                choice === "unsure" ? "sm:col-span-2" : ""
              } ${
                active
                  ? "border-primary bg-primary-soft/65 shadow-[inset_0_0_0_1px_var(--primary)]"
                  : "border-border bg-bg-elevated hover:border-border-strong hover:bg-surface-hover"
              }`}
            >
              <b className="font-display text-base leading-snug text-text">
                {choice === "unsure" ? t("learningProfile.level.unsure") : choice}
              </b>
              <span className="text-xs leading-relaxed text-text-muted">{t(`learningProfile.level.desc.${choice}`)}</span>
            </button>
          );
        })}
      </div>
      <p className={`text-[13px] leading-normal ${error ? "text-danger" : "text-text-subtle"}`}>
        {error ?? t("learningProfile.level.hint")}
      </p>
    </div>
  );
}
