import type { ReactNode } from "react";
import Icon from "@/components/common/Icon";
import SelectMenu from "@/components/common/SelectMenu";
import type { ReportStatus } from "../types";

/** Thành phần nhỏ dùng chung giữa danh sách và chi tiết báo cáo. */

const STATUS_STYLE: Record<ReportStatus, { icon: string; className: string }> = {
  waiting_teacher: { icon: "hourglass", className: "text-warning bg-[color-mix(in_srgb,var(--warning)_14%,transparent)]" },
  waiting_admin: { icon: "shield", className: "text-danger bg-[color-mix(in_srgb,var(--danger)_14%,transparent)]" },
  resolved: { icon: "circle-check", className: "text-success bg-[color-mix(in_srgb,var(--success)_14%,transparent)]" },
  rejected: { icon: "circle-x", className: "text-text-muted bg-bg-elevated" },
};

/** Nhãn trạng thái kèm icon để phân biệt nhanh, không chỉ dựa vào màu. */
export function StatusPill({ status, label }: Readonly<{ status: ReportStatus; label: string }>) {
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

export interface FilterSelectProps {
  icon: string;
  label: string;
  value: string;
  /** Đang khác mặc định: tô viền để người dùng thấy bộ lọc nào đang bật. */
  active?: boolean;
  onChange: (value: string) => void;
  children: ReactNode;
}

/** Ô chọn có icon đầu và mũi tên riêng. */
export function FilterSelect({ icon, label, value, active = false, onChange, children }: Readonly<FilterSelectProps>) {
  return (
    <div className="w-full sm:w-44">
      <SelectMenu icon={icon} ariaLabel={label} value={value} active={active} onChange={onChange}>
        {children}
      </SelectMenu>
    </div>
  );
}

/** Checkbox dạng nút bật/tắt có icon; checkbox thật được ẩn nên bàn phím và trình đọc màn hình vẫn dùng như cũ. */
export function ToggleChip({
  icon,
  label,
  checked,
  onChange,
}: Readonly<{ icon: string; label: string; checked: boolean; onChange: (checked: boolean) => void }>) {
  return (
    <label className="flex h-10 cursor-pointer items-center gap-2 whitespace-nowrap rounded-md border border-border bg-surface px-3 text-sm font-medium text-text-muted transition-colors hover:border-border-strong has-[:checked]:border-warning has-[:checked]:bg-[color-mix(in_srgb,var(--warning)_12%,transparent)] has-[:checked]:text-warning has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary">
      <input type="checkbox" className="sr-only" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <Icon name={icon} />
      {label}
    </label>
  );
}
