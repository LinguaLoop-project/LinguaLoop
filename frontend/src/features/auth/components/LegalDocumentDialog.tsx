import { useId } from "react";
import { useTranslation } from "react-i18next";
import Button from "@/components/common/Button";
import Dialog from "@/components/common/Dialog";
import Icon from "@/components/common/Icon";

export type LegalDoc = "terms" | "privacy";

interface LegalSection {
  heading: string;
  body: string;
}

export interface LegalDocumentDialogProps {
  doc: LegalDoc | null;
  onClose: () => void;
}

/**
 * Hộp thoại hiển thị Điều khoản sử dụng hoặc Chính sách quyền riêng tư ngay trên màn hình hiện tại
 * (BR-TK-14, AC-TK-03, AC-TK-50, BUG-005 #94), không điều hướng khỏi form nên giữ nguyên dữ liệu đã nhập.
 */
export default function LegalDocumentDialog({ doc, onClose }: Readonly<LegalDocumentDialogProps>) {
  const { t } = useTranslation("auth");
  const titleId = useId();
  const active: LegalDoc = doc ?? "terms";
  const sections = t(`legal.${active}.sections`, { returnObjects: true }) as LegalSection[];

  return (
    <Dialog open={doc !== null} onClose={onClose} labelledBy={titleId} wide>
      <div className="flex flex-col gap-4">
        <div className="flex items-start justify-between gap-3 border-b border-border pb-3">
          <div className="min-w-0">
            <h2 id={titleId} className="text-lg font-bold text-text">
              {t(`legal.${active}.title`)}
            </h2>
            <p className="mt-0.5 text-xs text-text-muted">{t("legal.updatedAt")}</p>
          </div>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            iconOnly
            aria-label={t("legal.close")}
            onClick={onClose}
          >
            <Icon name="x" />
          </Button>
        </div>

        <div className="flex max-h-[60vh] flex-col gap-4 overflow-y-auto pr-1 text-sm leading-relaxed text-text-muted">
          <p className="text-text">{t(`legal.${active}.intro`)}</p>
          {Array.isArray(sections) &&
            sections.map((section) => (
              <section key={section.heading} className="flex flex-col gap-1">
                <h3 className="text-sm font-semibold text-text">{section.heading}</h3>
                <p>{section.body}</p>
              </section>
            ))}
        </div>

        <div className="flex justify-end border-t border-border pt-3">
          <Button type="button" variant="primary" onClick={onClose}>
            {t("legal.close")}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
