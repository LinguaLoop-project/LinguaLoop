import {
  Children,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
  type ReactElement,
  type ReactNode,
} from "react";
import { createPortal } from "react-dom";
import Icon from "./Icon";

/**
 * Ô chọn tự vẽ thay cho `<select>` gốc: danh sách bo góc, mở ngay dưới ô (không đủ chỗ thì mở lên), cuộn khi dài, theo
 * token màu của DESIGN.md ở cả hai theme. Nhận `<option>` và `<optgroup>` làm children như `<select>`, nên đổi chỗ dùng
 * chỉ cần đổi tên thẻ. Bàn phím: mũi tên, Home/End, Enter/Space chọn, Esc đóng, gõ chữ cái để nhảy tới mục.
 */

interface MenuOption {
  value: string;
  label: string;
  disabled: boolean;
  group?: string;
}

export interface SelectMenuProps {
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
  id?: string;
  /** Tên đọc cho trình đọc màn hình khi không có nhãn hiển thị. */
  ariaLabel?: string;
  /** Id của nhãn hiển thị (thay cho `ariaLabel`). */
  ariaLabelledBy?: string;
  /** Icon đầu ô. */
  icon?: string;
  /** Ô đang lọc: viền và icon tô màu chính. */
  active?: boolean;
  invalid?: boolean;
  disabled?: boolean;
  /** "sm" cao 40px cho thanh lọc, "md" cao 44px cho biểu mẫu. */
  size?: "sm" | "md";
  className?: string;
}

const MENU_GAP = 6;
const VIEWPORT_PAD = 8;
const MENU_MAX_HEIGHT = 288;

function textOf(node: ReactNode): string {
  return Children.toArray(node)
    .map((child) => (typeof child === "string" || typeof child === "number" ? String(child) : ""))
    .join("");
}

type OptionElement = ReactElement<{ value?: string | number; disabled?: boolean; children?: ReactNode; label?: string }>;

function readOptions(children: ReactNode, group?: string): MenuOption[] {
  const out: MenuOption[] = [];
  Children.forEach(children, (child) => {
    if (!isValidElement(child)) return;
    const el = child as OptionElement;
    if (el.type === "option") {
      out.push({
        value: String(el.props.value ?? ""),
        label: textOf(el.props.children),
        disabled: Boolean(el.props.disabled),
        group,
      });
    } else if (el.type === "optgroup") {
      out.push(...readOptions(el.props.children, el.props.label));
    }
  });
  return out;
}

export default function SelectMenu({
  value,
  onChange,
  children,
  id,
  ariaLabel,
  ariaLabelledBy,
  icon,
  active = false,
  invalid = false,
  disabled = false,
  size = "sm",
  className = "",
}: Readonly<SelectMenuProps>) {
  const autoId = useId();
  const baseId = id ?? autoId;
  const listboxId = `${baseId}-listbox`;
  const options = useMemo(() => readOptions(children), [children]);
  const selectedIndex = options.findIndex((o) => o.value === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : undefined;

  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(-1);
  const [coords, setCoords] = useState<{ left: number; width: number; top?: number; bottom?: number; maxHeight: number } | null>(
    null,
  );
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const typed = useRef({ text: "", at: 0 });

  const place = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const width = Math.max(rect.width, 200);
    const left = Math.max(VIEWPORT_PAD, Math.min(rect.left, window.innerWidth - width - VIEWPORT_PAD));
    const below = window.innerHeight - rect.bottom - MENU_GAP - VIEWPORT_PAD;
    const above = rect.top - MENU_GAP - VIEWPORT_PAD;
    // Ưu tiên mở xuống; chỉ mở lên khi bên dưới quá chật và bên trên rộng hơn.
    if (below >= Math.min(MENU_MAX_HEIGHT, 180) || below >= above) {
      setCoords({ left, width, top: rect.bottom + MENU_GAP, maxHeight: Math.min(MENU_MAX_HEIGHT, below) });
    } else {
      setCoords({ left, width, bottom: window.innerHeight - rect.top + MENU_GAP, maxHeight: Math.min(MENU_MAX_HEIGHT, above) });
    }
  }, []);

  const close = useCallback((focusTrigger: boolean) => {
    setOpen(false);
    if (focusTrigger) triggerRef.current?.focus();
  }, []);

  const openMenu = () => {
    if (disabled) return;
    setHighlight(selectedIndex >= 0 ? selectedIndex : options.findIndex((o) => !o.disabled));
    setOpen(true);
  };

  const pick = (index: number) => {
    const option = options[index];
    if (!option || option.disabled) return;
    if (option.value !== value) onChange(option.value);
    close(true);
  };

  useLayoutEffect(() => {
    if (open) place();
  }, [open, place]);

  useEffect(() => {
    if (!open) return;
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (triggerRef.current?.contains(target) || menuRef.current?.contains(target)) return;
      close(false);
    };
    const onReflow = () => place();
    document.addEventListener("pointerdown", onPointerDown);
    window.addEventListener("resize", onReflow);
    window.addEventListener("scroll", onReflow, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("resize", onReflow);
      window.removeEventListener("scroll", onReflow, true);
    };
  }, [open, place, close]);

  // Mục đang trỏ luôn nằm trong vùng nhìn thấy của danh sách.
  useEffect(() => {
    if (!open || highlight < 0) return;
    menuRef.current?.querySelector<HTMLElement>(`[data-index="${highlight}"]`)?.scrollIntoView({ block: "nearest" });
  }, [open, highlight]);

  const move = (from: number, step: 1 | -1) => {
    for (let i = 1; i <= options.length; i++) {
      const next = (from + step * i + options.length) % options.length;
      if (!options[next].disabled) return next;
    }
    return from;
  };

  const typeahead = (key: string) => {
    const now = Date.now();
    typed.current = { text: now - typed.current.at > 700 ? key : typed.current.text + key, at: now };
    const query = typed.current.text.toLocaleLowerCase();
    const start = open ? highlight : selectedIndex;
    for (let i = 1; i <= options.length; i++) {
      const index = (start + i + options.length) % options.length;
      if (!options[index].disabled && options[index].label.toLocaleLowerCase().startsWith(query)) return index;
    }
    return -1;
  };

  const onKeyDown = (event: ReactKeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    const { key } = event;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(key)) {
        event.preventDefault();
        openMenu();
      }
      return;
    }
    if (key === "Escape") {
      event.preventDefault();
      event.stopPropagation();
      close(true);
    } else if (key === "Tab") {
      close(false);
    } else if (key === "ArrowDown" || key === "ArrowUp") {
      event.preventDefault();
      setHighlight((h) => move(h < 0 ? (key === "ArrowDown" ? -1 : 0) : h, key === "ArrowDown" ? 1 : -1));
    } else if (key === "Home" || key === "End") {
      event.preventDefault();
      setHighlight(key === "Home" ? move(-1, 1) : move(0, -1));
    } else if (key === "Enter" || key === " ") {
      event.preventDefault();
      pick(highlight);
    } else if (key.length === 1 && /\S/.test(key)) {
      const index = typeahead(key);
      if (index >= 0) setHighlight(index);
    }
  };

  const height = size === "md" ? "h-11" : "h-10";
  let border = "border-border hover:border-border-strong";
  if (invalid) border = "border-danger";
  else if (open) border = "border-primary shadow-[0_0_0_3px_var(--primary-soft)]";
  else if (active) border = "border-primary";

  return (
    <>
      <button
        ref={triggerRef}
        id={baseId}
        type="button"
        role="combobox"
        aria-label={ariaLabelledBy ? undefined : ariaLabel}
        aria-labelledby={ariaLabelledBy}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        aria-activedescendant={open && highlight >= 0 ? `${listboxId}-${highlight}` : undefined}
        aria-invalid={invalid || undefined}
        title={ariaLabel}
        disabled={disabled}
        onClick={() => (open ? close(false) : openMenu())}
        onKeyDown={onKeyDown}
        className={`flex ${height} w-full min-w-0 cursor-pointer items-center gap-2 rounded-md border bg-surface px-3 text-left text-sm text-text transition-[border-color,box-shadow] duration-150 focus:outline-none focus-visible:border-primary focus-visible:shadow-[0_0_0_3px_var(--primary-soft)] disabled:cursor-not-allowed disabled:opacity-55 ${border} ${className}`}
      >
        {icon && <Icon name={icon} className={`size-4 shrink-0 ${active || open ? "text-primary-text" : "text-text-subtle"}`} />}
        <span className={`min-w-0 flex-1 truncate ${selected ? "" : "text-text-subtle"}`}>{selected?.label ?? ""}</span>
        <Icon
          name="chevron-down"
          className={`size-4 shrink-0 text-text-subtle transition-transform duration-200 motion-reduce:transition-none ${
            open ? "rotate-180 text-primary-text" : ""
          }`}
        />
      </button>

      {open &&
        coords &&
        createPortal(
          <div
            ref={menuRef}
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            style={{ left: coords.left, width: coords.width, top: coords.top, bottom: coords.bottom, maxHeight: coords.maxHeight }}
            className="fixed z-[110] overflow-y-auto overscroll-contain [scrollbar-width:thin] [scrollbar-color:var(--border-strong)_transparent] rounded-lg border border-border-strong bg-surface p-1.5 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.55)] animate-[menu-in_140ms_var(--ease-out)] motion-reduce:animate-none"
          >
            {options.map((option, index) => {
              const isSelected = index === selectedIndex;
              const isHighlighted = index === highlight;
              const groupStart = option.group && option.group !== options[index - 1]?.group;
              return (
                <div key={`${option.group ?? ""}:${option.value}`}>
                  {groupStart && (
                    <div className="px-2.5 pb-1 pt-2 text-xs font-semibold text-text-subtle first:pt-1">{option.group}</div>
                  )}
                  <div
                    id={`${listboxId}-${index}`}
                    data-index={index}
                    role="option"
                    aria-selected={isSelected}
                    aria-disabled={option.disabled || undefined}
                    onPointerEnter={() => !option.disabled && setHighlight(index)}
                    onClick={() => pick(index)}
                    className={`flex cursor-pointer items-center gap-2 rounded-md px-2.5 py-2 text-sm transition-colors ${
                      option.disabled ? "cursor-not-allowed opacity-45" : ""
                    } ${isHighlighted ? "bg-surface-hover" : ""} ${
                      isSelected ? "font-semibold text-primary-text" : "text-text"
                    }`}
                  >
                    <span className="min-w-0 flex-1 truncate">{option.label}</span>
                    {isSelected && <Icon name="check" className="size-4 shrink-0 text-primary-text" />}
                  </div>
                </div>
              );
            })}
          </div>,
          document.body,
        )}
    </>
  );
}
