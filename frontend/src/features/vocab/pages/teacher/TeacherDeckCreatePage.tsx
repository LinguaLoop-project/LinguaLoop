import { useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import SelectMenu from "@/components/common/SelectMenu";
import { ToggleChip } from "../../components/manage/DeckBits";
import { useNavigate } from "react-router-dom";
import Button from "@/components/common/Button";
import Icon from "@/components/common/Icon";
import { FormAlert } from "@/components/common/FormAlert";
import TextField from "@/components/common/TextField";
import {
  EMPTY_CREATE_DECK,
  cancelCreateDeck,
  submitCreateDeck,
  type CreateDeckErrors,
  type CreateDeckValues,
} from "../../createDeckForm";
import { useCreateTeacherDeck, useDeckCategories } from "../../deckManageHooks";
import { CEFR_LEVELS, type CefrLevel } from "../../deckManageTypes";
import { TEACHER_DECKS_PATH } from "../../deckManagePaths";

/**
 * Biểu mẫu tạo bộ thẻ (UC-BT-02): tên (bắt buộc), ảnh JPG/PNG tối đa 2 MB, danh mục, yêu cầu gói Pro. Lỗi giữ nguyên
 * dữ liệu đã nhập; tạo xong chuyển tới màn quản lý bộ.
 */
export default function TeacherDeckCreatePage() {
  const { t } = useTranslation("vocab");
  const navigate = useNavigate();
  const [values, setValues] = useState<CreateDeckValues>(EMPTY_CREATE_DECK);
  const [errors, setErrors] = useState<CreateDeckErrors>({});
  const mutation = useCreateTeacherDeck();
  const categories = useDeckCategories("teacher").data ?? [];
  const set = (patch: Partial<CreateDeckValues>) => setValues((v) => ({ ...v, ...patch }));
  const fileInput = useRef<HTMLInputElement>(null);
  const preview = useMemo(() => (values.image ? URL.createObjectURL(values.image) : null), [values.image]);
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);
  const clearImage = () => {
    set({ image: null });
    if (fileInput.current) fileInput.current.value = "";
  };

  const nameError: Record<string, string> = {
    NotBlank: t("manage.form.nameRequired"),
    Size: t("manage.form.nameTooLong"),
    Duplicate: t("manage.form.nameDuplicate"),
  };
  const imageError = t("manage.form.imageInvalid");

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const result = await submitCreateDeck(values, (input, image) => mutation.mutateAsync({ input, image }));
    if (result.ok) {
      navigate(`${TEACHER_DECKS_PATH}/${result.deck.id}`, { state: { created: true } });
      return;
    }
    setValues(result.values);
    setErrors(result.errors);
  };

  const onCancel = () => {
    setValues(cancelCreateDeck());
    navigate(TEACHER_DECKS_PATH);
  };

  return (
    <main className="mx-auto flex w-full max-w-xl flex-col gap-5 p-6">
      <h1 className="text-2xl font-bold text-text">{t("manage.create")}</h1>
      <form className="flex flex-col gap-4" onSubmit={(e) => void onSubmit(e)} noValidate>
        {errors.form && <FormAlert variant="danger">{t("manage.form.failed")}</FormAlert>}
        <TextField
          id="deck-name"
          label={t("manage.form.name")}
          value={values.name}
          maxLength={120}
          onChange={(e) => set({ name: e.target.value })}
          error={errors.name ? nameError[errors.name] : undefined}
        />
        <div className="flex flex-col gap-1.5 text-sm text-text">
          <span id="deck-image-label">{t("manage.form.image")}</span>
          <div className="flex items-center gap-4">
            <button
              type="button"
              onClick={() => fileInput.current?.click()}
              aria-labelledby="deck-image-label"
              className={`grid h-24 w-32 shrink-0 place-items-center overflow-hidden rounded-xl border bg-[linear-gradient(135deg,var(--fn-vocab-soft),var(--primary-soft))] transition-colors hover:border-border-strong focus-visible:outline-2 focus-visible:outline-primary ${
                errors.image ? "border-danger" : "border-border"
              }`}
            >
              {preview ? (
                <img src={preview} alt="" className="h-full w-full object-cover" />
              ) : (
                <Icon name="image-plus" className="text-3xl text-fn-vocab" />
              )}
            </button>
            <div className="flex flex-col items-start gap-2">
              <Button
                type="button"
                size="sm"
                variant="secondary"
                leftIcon={<Icon name="image-plus" />}
                onClick={() => fileInput.current?.click()}
              >
                {values.image ? t("manage.form.changeImage") : t("manage.form.chooseImage")}
              </Button>
              {values.image && (
                <Button type="button" size="sm" variant="ghost" leftIcon={<Icon name="x" />} onClick={clearImage}>
                  {t("manage.form.removeImage")}
                </Button>
              )}
            </div>
          </div>
          <input
            ref={fileInput}
            type="file"
            accept="image/jpeg,image/png"
            className="hidden"
            onChange={(e) => set({ image: e.target.files?.[0] ?? null })}
          />
          {errors.image && <span className="text-danger">{imageError}</span>}
        </div>
        <div className="flex flex-col gap-1 text-sm text-text">
          <span id="deck-category-label">{t("manage.category")}</span>
          <SelectMenu
            size="md"
            ariaLabelledBy="deck-category-label"
            value={values.categoryId ?? ""}
            onChange={(categoryId) => set({ categoryId: categoryId || null })}
            invalid={Boolean(errors.categoryId)}
          >
            <option value="">{t("manage.noCategory")}</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </SelectMenu>
          {errors.categoryId && (
            <span className="text-danger">{t("manage.form.categoryInvalid")}</span>
          )}
        </div>
        <div className="flex flex-col gap-1 text-sm text-text">
          <span id="deck-level-label">{t("manage.level")}</span>
          <SelectMenu
            size="md"
            ariaLabelledBy="deck-level-label"
            value={values.cefrLevel ?? ""}
            onChange={(level) => set({ cefrLevel: (level || null) as CefrLevel | null })}
            invalid={Boolean(errors.cefrLevel)}
          >
            <option value="">{t("manage.noLevel")}</option>
            {CEFR_LEVELS.map((level) => (
              <option key={level} value={level}>
                {level}
              </option>
            ))}
          </SelectMenu>
          {errors.cefrLevel && <span className="text-danger">{t("manage.form.levelInvalid")}</span>}
        </div>
        <div>
          <ToggleChip icon="crown" label={t("manage.form.pro")} checked={values.pro} onChange={(pro) => set({ pro })} />
        </div>
        <div className="flex justify-end gap-3">
          <Button type="button" variant="ghost" onClick={onCancel} leftIcon={<Icon name="x" />}>
            {t("manage.form.cancel")}
          </Button>
          <Button type="submit" isLoading={mutation.isPending} leftIcon={<Icon name="plus" />}>
            {t("manage.form.submit")}
          </Button>
        </div>
      </form>
    </main>
  );
}
