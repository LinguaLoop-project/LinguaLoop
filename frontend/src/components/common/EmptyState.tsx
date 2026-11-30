import React from "react";
import Icon from "@/components/common/Icon";
import Mascot, { type MascotMood } from "@/components/common/Mascot";
import { useMascotEnabled } from "@/components/common/mascotContext";
import Button from "./Button";

export interface EmptyStateProps {
  /**
   * Cảm xúc của Loopi theo trạng thái: "searching" (mặc định) khi lọc/tìm không ra, "relaxed" khi đã xử lý hết,
   * "hello" khi mời tạo/bắt đầu. `null` = luôn dùng icon (khoá Pro, không có quyền).
   */
  mood?: MascotMood | null;
  /** Icon thay mascot (khi `mood` null hoặc ở khu giáo viên/quản trị); bỏ trống thì suy ra từ `mood`. */
  icon?: string;
  title: string;
  description?: string;
  actionText?: string;
  onAction?: () => void;
  children?: React.ReactNode;
  className?: string;
}

const MOOD_ICON: Partial<Record<MascotMood, string>> = {
  searching: "search",
  relaxed: "circle-check",
  celebrate: "circle-check",
  hello: "plus",
  encourage: "triangle-alert",
};

/** `.empty` của mockup: không khung, căn giữa, mascot 120 (hoặc icon), h3 + mô tả nhỏ + nút ghost. */
export const EmptyState: React.FC<EmptyStateProps> = ({
  mood = "searching",
  icon,
  title,
  description,
  actionText,
  onAction,
  children,
  className = "",
}) => {
  const mascotEnabled = useMascotEnabled();
  const iconName = icon ?? (mood ? MOOD_ICON[mood] : undefined) ?? "search";
  return (
    <div className={`flex flex-col items-center px-4 py-12 text-center ${className}`}>
      {mascotEnabled && mood ? (
        <Mascot mood={mood} size={120} alt="" className="mb-3" />
      ) : (
        <div className="mb-3 grid h-16 w-16 place-items-center rounded-lg border border-border bg-primary-soft text-3xl text-primary-text">
          <Icon name={iconName} />
        </div>
      )}
      <h3 className="text-lg font-bold">{title}</h3>
      {description && <p className="mt-1 max-w-sm text-[13px] leading-normal text-text-muted">{description}</p>}
      {actionText && onAction && (
        <Button variant="ghost" className="mt-4" onClick={onAction}>
          {actionText}
        </Button>
      )}
      {children && <div className="mt-4">{children}</div>}
    </div>
  );
};

export default EmptyState;
