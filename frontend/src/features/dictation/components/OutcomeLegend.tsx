import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { HelpButton, HelpPanel, HelpRow, HelpSection } from "@/components/common/HelpDisclosure";
import type { WordClass, WordOutcome } from "../types";

export interface OutcomeLegendProps {
  items: { outcome: WordOutcome; swatch: string }[];
  /** Các loại từ đang có trên chip lỗi của câu; chỉ giải thích những loại này. */
  wordClasses: WordClass[];
}

/** Chú thích màu của kết quả, kèm nút "Giải thích" mở ý nghĩa từng loại kết quả và loại từ (AC-DI-46). */
export default function OutcomeLegend({ items, wordClasses }: OutcomeLegendProps) {
  const { t } = useTranslation(["dictation", "stats"]);
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-text-muted">
      <ul className="flex flex-wrap gap-x-3 gap-y-1">
        {items.map(({ outcome, swatch }) => (
          <li key={outcome} className="flex items-center gap-1.5">
            <i aria-hidden="true" className={`inline-block h-3 w-3 rounded-[4px] ${swatch}`} />
            {t(`legend.${outcome}`)}
          </li>
        ))}
      </ul>
      <HelpButton open={open} panelId={panelId} label={t("legendHelp.toggle")} onToggle={() => setOpen((v) => !v)} />
      {open && (
        <HelpPanel id={panelId}>
          <HelpSection title={t("dictation:legendHelp.outcomes")}>
            {items.map(({ outcome, swatch }) => {
              const list = t(`dictation:legendHelp.examples.${outcome}`, { defaultValue: "" });
              return (
                <HelpRow
                  key={outcome}
                  term={t(`dictation:legend.${outcome}`)}
                  swatch={swatch}
                  example={list ? t("stats:weakness.dictation.help.examples", { list }) : undefined}
                >
                  {t(`dictation:legendHelp.${outcome}`)}
                </HelpRow>
              );
            })}
          </HelpSection>
          {wordClasses.length > 0 && (
            <HelpSection title={t("dictation:legendHelp.wordClasses")}>
              {wordClasses.map((key) => (
                <HelpRow
                  key={key}
                  term={t(`stats:weakness.dictation.class.${key}`)}
                  example={t("stats:weakness.dictation.help.examples", { list: t(`stats:weakness.dictation.help.${key}.examples`) })}
                >
                  {t(`stats:weakness.dictation.help.${key}.desc`)}
                </HelpRow>
              ))}
            </HelpSection>
          )}
        </HelpPanel>
      )}
    </div>
  );
}
