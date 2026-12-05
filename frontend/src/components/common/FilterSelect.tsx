import type { ReactNode } from "react";
import SelectMenu from "./SelectMenu";

export interface FilterSelectProps {
  icon: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}

/** Ô chọn lọc có icon đầu; viền tô màu khi đang lọc. Dùng chung cho các danh sách quản trị. */
export default function FilterSelect({ icon, label, value, onChange, children }: Readonly<FilterSelectProps>) {
  return (
    <div className="w-full sm:w-52">
      <SelectMenu icon={icon} ariaLabel={label} value={value} active={value !== ""} onChange={onChange}>
        {children}
      </SelectMenu>
    </div>
  );
}
