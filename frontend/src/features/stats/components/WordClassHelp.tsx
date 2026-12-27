import { useId, useState } from "react";
import { useTranslation } from "react-i18next";
import { HelpButton, HelpPanel, HelpRow, HelpSection } from "@/components/common/HelpDisclosure";

const CLASSES = ["function", "content", "inflected", "number", "proper", "other"] as const;

const OUTCOMES = [
  { outcome: "omitted", swatch: "bg-danger" },
  { outcome: "substituted", swatch: "bg-warning" },
  { outcome: "misspelled", swatch: "bg-info" },
] as const;

/** Nút "Giải thích" mở ý nghĩa của ba loại lỗi và sáu nhóm từ (BR-TH-12, BR-TH-17). */
export default function WordClassHelp() {
  const { t } = useTranslation(["stats", "dictation"]);
  const [open, setOpen] = useState(false);
  const panelId = useId();

  return (
    <>
      <HelpButton open={open} panelId={panelId} label={t("weakness.dictation.help.toggle")} onToggle={() => setOpen((v) => !v)} />
      {open && (
        <HelpPanel id={panelId}>
          <HelpSection title={t("dictation:legendHelp.outcomes")}>
            {OUTCOMES.map(({ outcome, swatch }) => {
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
          <HelpSection title={t("dictation:legendHelp.wordClasses")} intro={t("weakness.dictation.help.intro")}>
            {CLASSES.map((key) => (
              <HelpRow
                key={key}
                term={t(`stats:weakness.dictation.class.${key}`)}
                example={t("stats:weakness.dictation.help.examples", { list: t(`stats:weakness.dictation.help.${key}.examples`) })}
              >
                {t(`stats:weakness.dictation.help.${key}.desc`)}
              </HelpRow>
            ))}
          </HelpSection>
        </HelpPanel>
      )}
    </>
  );
}
