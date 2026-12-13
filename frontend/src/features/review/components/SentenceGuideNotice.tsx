import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import Icon from "@/components/common/Icon";
import { buttonClasses } from "@/components/common/buttonStyles";
import type { SentenceGuide } from "../types";

export interface SentenceGuideNoticeProps {
  guide: SentenceGuide;
  /** Có hiện nút vào hai bài gợi ý không; tắt khi trang đã hiện các thẻ gợi ý chứa chính hai bài đó. */
  showLessons: boolean;
}

/**
 * Giải thích vì sao phần câu của Luyện tập hôm nay đang trống với học viên mới và chỉ việc cần làm (BR-HT-37): chưa luyện
 * câu nào thì mời luyện một bài kèm bài cụ thể; vừa luyện lần đầu hôm nay thì báo câu vừa luyện sẽ được ôn lại sau.
 */
export default function SentenceGuideNotice({ guide, showLessons }: SentenceGuideNoticeProps) {
  const { t } = useTranslation("review");
  const start = guide.kind === "START";
  const { dictationLesson, shadowingLesson } = guide;

  return (
    <section
      aria-label={t(start ? "guide.startTitle" : "guide.firstDayTitle")}
      className="flex flex-col gap-3 rounded-lg border border-primary/25 bg-primary-soft/40 p-4"
    >
      <div className="flex items-start gap-3">
        <Icon name={start ? "sparkles" : "circle-check"} className="mt-0.5 size-5 flex-none text-primary-text" />
        <div className="min-w-0">
          <b className="block font-display text-base leading-snug">{t(start ? "guide.startTitle" : "guide.firstDayTitle")}</b>
          <p className="mt-1 text-[13px] leading-relaxed text-text-muted">{t(start ? "guide.startDesc" : "guide.firstDayDesc")}</p>
        </div>
      </div>
      {start && showLessons && (dictationLesson || shadowingLesson) && (
        <div className="flex flex-wrap gap-2.5">
          {dictationLesson && (
            <Link to={`/student/dictation/${dictationLesson.id}`} className={buttonClasses({ variant: "ghost", size: "md" })}>
              <Icon name="headphones" />
              {t("guide.dictationAction", { title: dictationLesson.title })}
            </Link>
          )}
          {shadowingLesson && (
            <Link to={`/student/shadowing/${shadowingLesson.id}`} className={buttonClasses({ variant: "ghost", size: "md" })}>
              <Icon name="mic" />
              {t("guide.shadowingAction", { title: shadowingLesson.title })}
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
