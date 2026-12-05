import type { ReactNode } from "react";
import Icon from "@/components/common/Icon";
import SelectMenu from "@/components/common/SelectMenu";

/** Thành phần nhỏ của màn quản lý bài học: nhãn trạng thái, chip thông tin, ô chọn có icon, nút bật/tắt. */

export type LessonStatusKey = "published" | "draft" | "deleted";

const STATUS_STYLE: Record<LessonStatusKey, { icon: string; className: string }> = {
  published: { icon: "circle-check", className: "text-success bg-[color-mix(in_srgb,var(--success)_14%,transparent)]" },
  draft: { icon: "pencil-line", className: "text-warning bg-[color-mix(in_srgb,var(--warning)_14%,transparent)]" },
  deleted: { icon: "trash-2", className: "text-danger bg-[color-mix(in_srgb,var(--danger)_14%,transparent)]" },
};

/** Nhãn trạng thái kèm icon để phân biệt nhanh, không chỉ dựa vào màu. */
export function StatusBadge({ status, label }: Readonly<{ status: LessonStatusKey; label: string }>) {
  const style = STATUS_STYLE[status];
  return (
    <span
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${style.className}`}
    >
      <Icon name={style.icon} className="size-3.5" />
      {label}
    </span>
  );
}

export function MetaChip({ icon, children }: Readonly<{ icon: string; children: ReactNode }>) {
  return (
    <span className="inline-flex max-w-full items-center gap-1 rounded-md bg-bg-elevated px-2 py-0.5">
      <Icon name={icon} className="size-3.5 shrink-0" />
      <span className="truncate">{children}</span>
    </span>
  );
}

export interface FilterSelectProps {
  icon: string;
  label: string;
  value: string;
  active?: boolean;
  onChange: (value: string) => void;
  children: ReactNode;
}

export function FilterSelect({ icon, label, value, active = false, onChange, children }: Readonly<FilterSelectProps>) {
  return (
    <div className="w-full sm:w-40">
      <SelectMenu icon={icon} ariaLabel={label} value={value} active={active} onChange={onChange}>
        {children}
      </SelectMenu>
    </div>
  );
}

export function ToggleChip({
  icon,
  label,
  checked,
  onChange,
}: Readonly<{ icon: string; label: string; checked: boolean; onChange: (checked: boolean) => void }>) {
  return (
    <label
      className={`inline-flex h-10 cursor-pointer select-none items-center gap-2 rounded-md border px-3 text-sm transition-colors has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-primary ${
        checked ? "border-primary bg-primary-soft text-primary-text" : "border-border bg-surface text-text"
      }`}
    >
      <input type="checkbox" className="sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <Icon name={icon} />
      {label}
    </label>
  );
}

/** Ô chọn có nhãn trong biểu mẫu. */
export function SelectField({
  id,
  label,
  value,
  onChange,
  error,
  disabled,
  children,
}: Readonly<{
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  error?: string;
  disabled?: boolean;
  children: ReactNode;
}>) {
  const labelId = `${id}-label`;
  return (
    <div className="flex flex-col gap-1.5 text-sm font-medium text-text">
      <span id={labelId}>{label}</span>
      <SelectMenu
        id={id}
        size="md"
        ariaLabelledBy={labelId}
        value={value}
        disabled={disabled}
        invalid={Boolean(error)}
        onChange={onChange}
      >
        {children}
      </SelectMenu>
      {error && <span className="text-xs font-normal text-danger">{error}</span>}
    </div>
  );
}
