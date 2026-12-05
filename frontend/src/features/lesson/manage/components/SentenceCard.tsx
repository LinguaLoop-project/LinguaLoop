import { memo, useState } from "react";
import { useTranslation } from "react-i18next";
import Button from "@/components/common/Button";
import Icon from "@/components/common/Icon";
import { shiftTime, type DraftField, type DraftRow } from "../sentenceDraft";

const NUDGE_MS = 100;

export interface SentenceCardProps {
  row: DraftRow;
  index: number;
  /** Giáo viên chủ bài: sửa, xóa, chọn câu để gợi ý. Quản trị viên chỉ xem. */
  editable: boolean;
  editing: boolean;
  active: boolean;
  playing: boolean;
  changed: boolean;
  selected: boolean;
  canPlay: boolean;
  errors: Partial<Record<DraftField, string>>;
  errorText: (code: string | undefined) => string | undefined;
  onUpdate: (id: string, patch: Partial<DraftRow>) => void;
  onToggleEdit: (id: string) => void;
  onToggleSelect: (id: string) => void;
  /** Hoàn tác xóa; câu bị xóa do gộp thì tách ra lại và câu đã gộp trở về như trước. */
  onUndoDelete: (id: string) => void;
  /** Phát câu; `playing` = câu này đang phát thì dừng. */
  onPlay: (row: DraftRow, playing: boolean) => void;
  /** Tách, gộp được (bài chưa từng xuất bản, BR-BH-13). `canMerge`: còn câu ngay sau để gộp. */
  canSplit: boolean;
  canMerge: boolean;
  onSplit: (id: string, cursor: number) => void;
  onMerge: (id: string) => void;
}

/**
 * Một câu trên trang bài học: mặc định chỉ đọc (câu tiếng Anh, bản dịch, mốc; IPA do server tạo nên không hiện), bấm "Sửa" thì mở ô nhập ngay trong
 * thẻ (UC-BH-05). Xóa chỉ đánh dấu, áp dụng khi Lưu, nên hoàn tác được.
 */
function SentenceCard(props: Readonly<SentenceCardProps>) {
  const { row, index, editable, editing, active, playing, changed, selected, canPlay, errors, errorText } = props;
  const { t } = useTranslation("lessonManage");
  const [splitting, setSplitting] = useState(false);
  const hasError = Object.keys(errors).length > 0;

  if (row.deleted) {
    return (
      <li className="flex flex-wrap items-center gap-2 rounded-xl border border-dashed border-danger bg-surface px-3 py-2 text-sm">
        <span className="font-semibold text-text-muted line-through">#{index + 1}</span>
        <span className="min-w-0 flex-1 truncate text-text-muted line-through">{row.textEn}</span>
        <span className="text-xs text-danger">
          {t(row.mergedInto ? "workspace.mergedAway" : "workspace.willDelete")}
        </span>
        <Button
          size="sm"
          variant="ghost"
          leftIcon={<Icon name="rotate-ccw" />}
          onClick={() => props.onUndoDelete(row.id)}
        >
          {t("workspace.undo")}
        </Button>
      </li>
    );
  }

  const set = (patch: Partial<DraftRow>) => props.onUpdate(row.id, patch);
  const timeError = errorText(errors.startMs ?? errors.endMs);

  return (
    <li
      id={`sentence-${row.id}`}
      className={`@container relative flex scroll-mt-24 flex-col gap-2.5 overflow-hidden rounded-xl border p-3 transition-[border-color,box-shadow,background-color] ${cardTone(
        { hasError, focused: active || editing, selected },
      )}`}
    >
      {/* Vạch sáng bên trái: câu đang phát hoặc đang được chọn để nghe. */}
      {(playing || active) && <span aria-hidden="true" className="absolute inset-y-0 left-0 w-1 bg-primary" />}
      <div className="flex items-start gap-2">
        <div className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          <Button
            size="sm"
            variant={playing ? "primary" : "secondary"}
            iconOnly
            disabled={!canPlay}
            aria-label={playing ? t("detail.stop") : t("detail.listen")}
            title={playing ? t("detail.stop") : t("detail.listen")}
            onClick={() => props.onPlay(row, playing)}
          >
            <Icon name={playing ? "pause" : "play"} />
          </Button>
          {editable && (
            <SelectBox
              checked={selected}
              label={t("workspace.select", { n: index + 1 })}
              onToggle={() => props.onToggleSelect(row.id)}
            />
          )}
          <span className="min-w-7 text-sm font-bold tabular-nums text-text">#{index + 1}</span>
          <span
            className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-mono text-xs font-medium tabular-nums ${
              playing || active ? "bg-primary-soft text-primary-text" : "bg-bg-elevated text-text-muted"
            }`}
          >
            {row.start || "--:--.-"} – {row.end || "--:--.-"}
          </span>
          {changed && (
            <span className="inline-flex items-center gap-1 rounded-full bg-[color-mix(in_srgb,var(--warning)_16%,transparent)] px-2 py-0.5 text-[11px] font-semibold text-warning">
              <Icon name={row.isNew ? "plus" : "pencil-line"} className="size-3" />
              {row.isNew ? t("workspace.new") : t("workspace.edited")}
            </span>
          )}
        </div>
        {editable && (
          <div className="flex shrink-0 items-center gap-1.5 pt-0.5">
            {props.canMerge && (
              <CardAction
                icon="merge"
                label={t("workspace.mergeShort")}
                title={t("workspace.merge")}
                onClick={() => props.onMerge(row.id)}
              />
            )}
            <CardAction
              icon={editing ? "check" : "pencil-line"}
              label={editing ? t("workspace.done") : t("workspace.edit")}
              title={editing ? t("workspace.done") : t("workspace.editTitle")}
              tone={editing ? "primary" : "neutral"}
              onClick={() => props.onToggleEdit(row.id)}
            />
            <CardAction
              icon="trash-2"
              label={t("workspace.deleteShort")}
              title={t("sentences.delete")}
              tone="danger"
              onClick={() => set({ deleted: true })}
            />
          </div>
        )}
      </div>

      {editing ? (
        <div className="flex flex-col gap-2.5">
          <Field label={t("sentences.textEn")} error={errorText(errors.textEn)}>
            <textarea
              rows={3}
              value={row.textEn}
              maxLength={600}
              onChange={(e) => set({ textEn: e.target.value })}
              className={inputClass(errors.textEn)}
            />
          </Field>
          {props.canSplit && (
            <SplitPicker
              text={row.textEn}
              open={splitting}
              onToggle={() => setSplitting((v) => !v)}
              onSplit={(offset) => {
                setSplitting(false);
                props.onSplit(row.id, offset);
              }}
            />
          )}
          <Field label={t("sentences.textVi")} error={errorText(errors.textVi)}>
            <textarea
              rows={3}
              value={row.textVi}
              maxLength={600}
              onChange={(e) => set({ textVi: e.target.value })}
              className={inputClass(errors.textVi)}
            />
          </Field>
          <div className="flex flex-col gap-1">
            <span className="text-xs font-semibold text-text-muted">{t("workspace.timing")}</span>
            <div className="flex flex-wrap items-center gap-2">
              <TimeControl
                label={t("sentences.start")}
                value={row.start}
                error={errors.startMs}
                onChange={(start) => set({ start })}
              />
              <span className="text-text-muted">–</span>
              <TimeControl
                label={t("sentences.end")}
                value={row.end}
                error={errors.endMs}
                onChange={(end) => set({ end })}
              />
            </div>
            {timeError ? (
              <span className="text-xs text-danger">{timeError}</span>
            ) : (
              <span className="text-xs text-text-subtle">{t("workspace.timingHint")}</span>
            )}
          </div>
        </div>
      ) : (
        // Bấm vào nội dung để phát câu này.
        <button
          type="button"
          disabled={!canPlay}
          onClick={() => props.onPlay(row, false)}
          className="flex cursor-pointer flex-col gap-1 rounded-md text-left focus-visible:outline-2 focus-visible:outline-primary disabled:cursor-default"
        >
          <span className="text-[15px] font-semibold leading-snug text-text">{row.textEn}</span>
          {row.textVi ? (
            <span className="text-sm leading-relaxed text-text-muted">{row.textVi}</span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-sm font-medium text-warning">
              <Icon name="languages" className="size-4" />
              {t("detail.noTranslation")}
            </span>
          )}
          {hasError && <span className="text-xs text-danger">{t("workspace.hasErrors")}</span>}
        </button>
      )}
    </li>
  );
}

export default memo(SentenceCard);

/** Nền và viền thẻ theo trạng thái: lỗi > đang sửa hoặc đang nghe > đã chọn để gợi ý > bình thường. */
function cardTone({ hasError, focused, selected }: { hasError: boolean; focused: boolean; selected: boolean }) {
  if (hasError) return "border-danger bg-surface";
  if (focused) return "border-primary bg-surface shadow-[0_0_0_3px_var(--primary-soft)]";
  if (selected)
    return "border-[color-mix(in_srgb,var(--primary)_45%,transparent)] bg-[color-mix(in_srgb,var(--primary)_7%,var(--surface))]";
  return "border-border bg-surface hover:border-border-strong";
}

/** Ô chọn câu để gợi ý bản dịch: ô vuông bo góc có dấu tích, đủ lớn để bấm, có tên đọc và chú thích khi rê chuột. */
function SelectBox({ checked, label, onToggle }: Readonly<{ checked: boolean; label: string; onToggle: () => void }>) {
  return (
    <button
      type="button"
      role="checkbox"
      aria-checked={checked}
      aria-label={label}
      title={label}
      onClick={onToggle}
      className="group flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-md focus-visible:outline-2 focus-visible:outline-primary"
    >
      <span
        className={`flex size-5 items-center justify-center rounded-[6px] border-2 transition-colors ${
          checked ? "border-primary bg-primary text-white" : "border-border-strong bg-bg group-hover:border-primary"
        }`}
      >
        {checked && <Icon name="check" className="size-3.5" />}
      </span>
    </button>
  );
}

/** Nút thao tác trên thẻ câu: icon kèm chữ (chữ ẩn trên màn hình hẹp, vẫn còn tên đọc và chú thích). */
function CardAction({
  icon,
  label,
  title,
  tone = "neutral",
  onClick,
}: Readonly<{
  icon: string;
  label: string;
  title: string;
  tone?: "neutral" | "primary" | "danger";
  onClick: () => void;
}>) {
  const tones = {
    neutral: "border-border-strong text-text hover:bg-surface-hover",
    primary: "border-transparent bg-[var(--btn-primary)] text-white hover:bg-[var(--btn-primary-hover)]",
    danger:
      "border-[color-mix(in_srgb,var(--danger)_35%,transparent)] text-danger hover:bg-[color-mix(in_srgb,var(--danger)_12%,transparent)]",
  };
  return (
    <button
      type="button"
      aria-label={title}
      title={title}
      onClick={onClick}
      className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md border px-2.5 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-primary ${tones[tone]}`}
    >
      <Icon name={icon} className="size-3.5" />
      <span className="hidden @[29rem]:inline">{label}</span>
    </button>
  );
}

// field-sizing-content: ô cao theo nội dung để câu dài không bị cuộn trong ô hẹp; trình duyệt chưa hỗ trợ thì dùng rows.
const inputClass = (error?: string) =>
  `w-full resize-y rounded-md border bg-bg px-2.5 py-1.5 text-sm leading-relaxed text-text field-sizing-content min-h-16 max-h-80 ${
    error ? "border-danger" : "border-border"
  }`;

/**
 * Tách câu bằng cách bấm vào vạch giữa hai từ (BR-BH-13), nên không cắt được giữa một từ. Vạch thứ i nằm trước từ i,
 * vị trí cắt là chỉ số ký tự đầu của từ đó trong câu tiếng Anh.
 */
function SplitPicker({
  text,
  open,
  onToggle,
  onSplit,
}: Readonly<{ text: string; open: boolean; onToggle: () => void; onSplit: (offset: number) => void }>) {
  const { t } = useTranslation("lessonManage");
  const words = [...text.matchAll(/\S+/g)];
  return (
    <div className="-mt-1 flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-2">
        <Button
          size="sm"
          variant={open ? "primary" : "secondary"}
          leftIcon={<Icon name="scissors" />}
          disabled={words.length < 2}
          onClick={onToggle}
        >
          {open ? t("workspace.splitCancel") : t("workspace.split")}
        </Button>
        {open && <span className="text-xs text-text-subtle">{t("workspace.splitHint")}</span>}
      </div>
      {open && (
        <p className="rounded-md border border-dashed border-primary bg-bg px-2.5 py-2 text-sm leading-8 text-text">
          {words.map((w, i) => (
            <span key={w.index}>
              {i > 0 && (
                <button
                  type="button"
                  onClick={() => onSplit(w.index)}
                  aria-label={t("workspace.splitHere", { before: words[i - 1][0], after: w[0] })}
                  title={t("workspace.splitHere", { before: words[i - 1][0], after: w[0] })}
                  className="group mx-0.5 inline-flex h-6 w-3 cursor-pointer items-center justify-center align-middle focus-visible:outline-2 focus-visible:outline-primary"
                >
                  <span className="h-5 w-0.5 rounded-full bg-border transition-all group-hover:w-1 group-hover:bg-primary group-focus-visible:bg-primary" />
                </button>
              )}
              {w[0]}
            </span>
          ))}
        </p>
      )}
    </div>
  );
}

function Field({ label, error, children }: Readonly<{ label: string; error?: string; children: React.ReactNode }>) {
  return (
    <label className="flex flex-col gap-1 text-xs font-semibold text-text-muted">
      {label}
      {children}
      {error && <span className="font-normal text-danger">{error}</span>}
    </label>
  );
}

function TimeControl({
  label,
  value,
  error,
  onChange,
}: Readonly<{
  label: string;
  value: string;
  error?: string;
  onChange: (value: string) => void;
}>) {
  const { t } = useTranslation("lessonManage");
  return (
    <div className="flex items-center gap-1">
      <input
        aria-label={label}
        title={label}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={t("workspace.splitTime")}
        aria-invalid={error ? true : undefined}
        className={`h-9 w-24 rounded-md border bg-bg px-2 text-center font-mono text-sm text-text placeholder:text-[11px] placeholder:text-danger ${
          error || value.trim() === "" ? "border-danger" : "border-border"
        }`}
      />
      <Button size="sm" variant="ghost" iconOnly aria-label={t("workspace.minus", { label })} title={t("workspace.minus", { label })} onClick={() => onChange(shiftTime(value, -NUDGE_MS))}>
        <Icon name="minus" />
      </Button>
      <Button size="sm" variant="ghost" iconOnly aria-label={t("workspace.plus", { label })} title={t("workspace.plus", { label })} onClick={() => onChange(shiftTime(value, NUDGE_MS))}>
        <Icon name="plus" />
      </Button>
    </div>
  );
}
