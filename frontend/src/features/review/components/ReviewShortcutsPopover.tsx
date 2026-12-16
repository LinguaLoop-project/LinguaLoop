import type { ReactNode } from "react";
import { useTranslation } from "react-i18next";
import Popover from "@/features/dictation/components/Popover";
import { Kbd } from "@/features/dictation/components/ShortcutsPopover";
import type { PlanSentence } from "../types";

/** Nút bàn phím mở bảng hướng dẫn phím tắt trong phần ôn câu (đồng bộ kiểu với trang Nghe chép). */
export default function ReviewShortcutsPopover({ mode }: { mode: PlanSentence["mode"] }) {
  const { t } = useTranslation("review");
  const rows: [string, ReactNode][] =
    mode === "dictation"
      ? [
          [t("shortcuts.listen"), <Kbd key="ctrl">{t("shortcuts.ctrlKey")}</Kbd>],
          [t("shortcuts.submitOrNext"), <Kbd key="enter">Enter</Kbd>],
          [
            t("shortcuts.newline"),
            <span key="nl" className="flex items-center gap-1">
              <Kbd>Shift</Kbd>+<Kbd>Enter</Kbd>
            </span>,
          ],
          [t("shortcuts.retryResult"), <Kbd key="r">R</Kbd>],
          [
            t("shortcuts.skipOrNext"),
            <span key="skip" className="flex items-center gap-1">
              <Kbd>Alt</Kbd>+<Kbd>→</Kbd>
            </span>,
          ],
        ]
      : [
          [t("shortcuts.listenModel"), <Kbd key="ctrl">{t("shortcuts.ctrlKey")}</Kbd>],
          [t("shortcuts.recordToggle"), <Kbd key="space">Space</Kbd>],
          [t("shortcuts.next"), <Kbd key="enter">Enter</Kbd>],
          [
            t("shortcuts.skipOrNext"),
            <span key="skip" className="flex items-center gap-1">
              <Kbd>Alt</Kbd>+<Kbd>→</Kbd>
            </span>,
          ],
        ];

  return (
    <Popover label={t("shortcuts.open")} icon="keyboard">
      <div className="font-bold text-text">{t("shortcuts.label")}</div>
      {rows.map(([name, keys]) => (
        <div key={name} className="flex items-center justify-between gap-3 text-sm">
          <span className="text-text-muted">{name}</span>
          {keys}
        </div>
      ))}
    </Popover>
  );
}
