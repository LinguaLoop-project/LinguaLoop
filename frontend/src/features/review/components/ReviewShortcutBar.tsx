import { useTranslation } from "react-i18next";
import Icon from "@/components/common/Icon";

export interface ShortcutItem {
  keys: string[];
  label: string;
}

/** Thanh gợi ý phím tắt gọn nhẹ dưới bước ôn câu (ẩn trên màn hình di động nhỏ). */
export default function ReviewShortcutBar({ items }: { items: ShortcutItem[] }) {
  const { t } = useTranslation("review");
  return (
    <div
      aria-label={t("shortcuts.label")}
      className="hidden flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border/60 pt-3 text-xs text-text-subtle sm:flex"
    >
      <span className="inline-flex items-center gap-1 font-medium text-text-muted">
        <Icon name="keyboard" className="text-sm" />
        {t("shortcuts.label")}
      </span>
      {items.map((item) => (
        <span key={item.label} className="inline-flex items-center gap-1.5">
          <span className="inline-flex items-center gap-0.5">
            {item.keys.map((key, index) => (
              <span key={`${key}-${index}`} className="inline-flex items-center gap-0.5">
                {index > 0 && <span className="text-[10px]">+</span>}
                <kbd className="rounded-[5px] border border-border-strong bg-bg-elevated px-1.5 py-0.5 font-sans text-[11px] font-semibold leading-none text-text-muted">
                  {key}
                </kbd>
              </span>
            ))}
          </span>
          <span>{item.label}</span>
        </span>
      ))}
    </div>
  );
}
