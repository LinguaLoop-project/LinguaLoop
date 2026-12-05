import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router-dom";
import Button from "@/components/common/Button";
import Icon from "@/components/common/Icon";
import { buttonClasses } from "@/components/common/buttonStyles";
import { errorMessage, toApiError, useAuthStore } from "@/features/auth";
import { toast } from "@/stores/toastStore";
import { userApi } from "../api";
import { profilePayload } from "../profilePayload";

/** Lời nhắc chọn trình độ cho học viên có tài khoản từ trước (BR-TK-26): bấm để chọn hoặc đóng, không chặn việc học. */
export default function LevelReminder() {
  const { t } = useTranslation("auth");
  const user = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);
  const [closing, setClosing] = useState(false);

  if (!user || user.role !== "student" || user.levelAsked) return null;

  // Đóng cũng là một câu trả lời ("chưa chắc") nên lưu lên máy chủ, đổi thiết bị không bị nhắc lại
  const dismiss = async () => {
    setClosing(true);
    try {
      const response = await userApi.saveLearningProfile(profilePayload(user, { cefrLevel: "unsure" }));
      setUser(response.data.data);
    } catch (err) {
      toast(errorMessage(toApiError(err)), { icon: "circle-alert" });
      setClosing(false);
    }
  };

  return (
    <aside className="flex flex-wrap items-center gap-3 rounded-lg border border-primary/40 bg-primary-soft/50 p-4">
      <Icon name="target" className="size-5 flex-none text-primary-text" />
      <div className="min-w-[220px] flex-1">
        <b className="block font-display text-base">{t("learningProfile.level.reminderTitle")}</b>
        <span className="text-[13px] text-text-muted">{t("learningProfile.level.reminderDesc")}</span>
      </div>
      <Link to="/student/settings?tab=learning" className={buttonClasses({ variant: "primary", size: "sm" })}>
        {t("learningProfile.level.reminderAction")}
      </Link>
      <Button variant="ghost" size="sm" isLoading={closing} onClick={() => void dismiss()}>
        {t("learningProfile.level.reminderDismiss")}
      </Button>
    </aside>
  );
}
