import YouTubeLogo from "@/components/common/YouTubeLogo";
import { useTranslation } from "react-i18next";
import Badge from "@/components/common/Badge";
import Button from "@/components/common/Button";
import Icon from "@/components/common/Icon";
import { toast } from "@/stores/toastStore";

/**
 * Nút "Tạo bài từ YouTube" ở đầu trang. Tính năng chưa nằm trong phạm vi kỳ này nên bấm vào chỉ hiện thông báo,
 * không mở hộp thoại và không gọi API.
 */
export default function YouTubeImportButton() {
  const { t } = useTranslation("pages");
  const p = "student.lessons.ytCard";

  return (
    <Button
      variant="secondary"
      onClick={() =>
        toast(t(`${p}.unavailable`, "Tính năng tạo bài từ YouTube chưa được triển khai trong phiên bản này. Chúng mình sẽ bổ sung sau."), {
          icon: "info",
        })
      }
    >
      <YouTubeLogo className="h-5 w-5" />
      {t(`${p}.openBtn`, "Tạo bài từ YouTube")}
      <Badge variant="pro">
        <Icon name="crown" />
        PRO
      </Badge>
    </Button>
  );
}
