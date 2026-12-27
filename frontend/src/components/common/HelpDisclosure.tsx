import type { ReactNode } from "react";
import Icon from "./Icon";
import { buttonClasses } from "./buttonStyles";

/** Nút có chữ để mở hoặc đóng khung giải thích; viền tím khi rê chuột và khi đang mở. */
export function HelpButton({ open, panelId, label, onToggle }: { open: boolean; panelId: string; label: string; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-controls={open ? panelId : undefined}
      onClick={onToggle}
      className={buttonClasses({
        variant: "ghost",
        size: "sm",
        className: `hover:!border-primary hover:!bg-primary-soft hover:!text-primary-text ${
          open ? "!border-primary !bg-primary-soft !text-primary-text" : ""
        }`,
      })}
    >
      <Icon name="info" />
      {label}
      <Icon name={open ? "chevron-up" : "chevron-down"} />
    </button>
  );
}

/** Khung giải thích, chiếm trọn một dòng của khối flex chứa nó. */
export function HelpPanel({ id, children }: { id: string; children: ReactNode }) {
  return (
    <div id={id} className="@container basis-full rounded-md border border-border bg-bg-elevated px-4 py-3.5 text-sm font-normal">
      <div className="flex flex-col gap-4">{children}</div>
    </div>
  );
}

export function HelpSection({ title, intro, children }: { title: string; intro?: string; children: ReactNode }) {
  return (
    <section>
      <h4 className="text-xs font-bold uppercase tracking-wider text-text-muted">{title}</h4>
      {intro && <p className="mt-1.5 text-text-muted">{intro}</p>}
      <dl className="divide-y divide-border">{children}</dl>
    </section>
  );
}

/** Một dòng giải thích: tên bên trái, ý nghĩa và ví dụ bên phải; khung hẹp thì xếp dọc. */
export function HelpRow({ term, swatch, example, children }: { term: string; swatch?: string; example?: string; children: ReactNode }) {
  return (
    <div className="grid gap-x-4 gap-y-0.5 py-2.5 @[440px]:grid-cols-[9rem_1fr]">
      <dt className="flex items-center gap-2 self-start font-semibold text-text">
        {swatch && <i aria-hidden="true" className={`inline-block h-3 w-3 flex-none rounded-[4px] ${swatch}`} />}
        {term}
      </dt>
      <dd className="text-text">
        {children}
        {example && <span className="mt-0.5 block text-[13px] text-text-muted">{example}</span>}
      </dd>
    </div>
  );
}
