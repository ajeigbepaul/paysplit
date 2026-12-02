"use client";

import { ArrowDown2, SearchNormal1, TickCircle } from "iconsax-reactjs";
import { Popover as PopoverPrimitive } from "radix-ui";
import { useId, useMemo, useRef, useState } from "react";

import { cn } from "@/lib/utils/cn";

import { fieldGroupClasses } from "./input";

export interface ComboboxOption {
  value: string;
  label: string;
  /** Extra text matched by the filter (e.g. a bank code). */
  keywords?: string;
  disabled?: boolean;
}

export interface ComboboxProps {
  options: ComboboxOption[];
  value?: string | null;
  onValueChange?: (value: string) => void;
  placeholder?: string;
  /** Shown when the filter matches nothing. */
  emptyMessage?: string;
  id?: string;
  name?: string;
  disabled?: boolean;
  className?: string;
  /** Maximum options rendered at once (long lists stay fast). */
  maxResults?: number;
  "aria-label"?: string;
  "aria-labelledby"?: string;
  "aria-describedby"?: string;
  "aria-invalid"?: boolean | "true" | "false";
  "aria-required"?: boolean | "true" | "false";
}

const normalise = (s: string) => s.toLocaleLowerCase().normalize("NFKD");

/**
 * Searchable single-select for long lists (the bank list). WAI-ARIA APG
 * "editable combobox with list autocomplete": focus stays in the input,
 * the highlighted option is announced via `aria-activedescendant`.
 *
 * Keys: type to filter · ↓/↑ move · Enter selects · Esc closes (and restores
 * the selection) · Alt+↓ opens · Home/End move to first/last option.
 */
export function Combobox({
  options,
  value = null,
  onValueChange,
  placeholder = "Search…",
  emptyMessage = "No results found",
  id: idProp,
  name,
  disabled,
  className,
  maxResults = 50,
  "aria-label": ariaLabel,
  "aria-labelledby": ariaLabelledBy,
  "aria-describedby": ariaDescribedBy,
  "aria-invalid": ariaInvalid,
  "aria-required": ariaRequired,
}: ComboboxProps) {
  const autoId = useId();
  const id = idProp ?? `combobox-${autoId}`;
  const listId = `${id}-listbox`;
  const inputRef = useRef<HTMLInputElement>(null);
  const anchorRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.value === value) ?? null;
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);

  const filtered = useMemo(() => {
    const q = normalise(query.trim());
    const matches = q
      ? options.filter((o) => normalise(`${o.label} ${o.keywords ?? ""}`).includes(q))
      : options;
    return matches.slice(0, maxResults);
  }, [options, query, maxResults]);

  const activeOption = open ? filtered[activeIndex] : undefined;
  const optionId = (index: number) => `${id}-option-${index}`;

  const openList = () => {
    if (disabled) return;
    if (!open) {
      const selectedIndex = selected ? filtered.findIndex((o) => o.value === selected.value) : -1;
      setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
    }
    setOpen(true);
  };

  const close = () => {
    setOpen(false);
    setQuery("");
  };

  const choose = (option: ComboboxOption | undefined) => {
    if (!option || option.disabled) return;
    onValueChange?.(option.value);
    close();
    inputRef.current?.focus();
  };

  const move = (delta: number) => {
    if (filtered.length === 0) return;
    setActiveIndex((i) => (i + delta + filtered.length) % filtered.length);
  };

  const scrollActiveIntoView = (index: number) => {
    // jsdom has no scrollIntoView; real browsers keep the option visible.
    document.getElementById(optionId(index))?.scrollIntoView?.({ block: "nearest" });
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    switch (e.key) {
      case "ArrowDown": {
        e.preventDefault();
        if (!open) return openList();
        if (e.altKey) return;
        const next = filtered.length ? (activeIndex + 1) % filtered.length : 0;
        move(1);
        scrollActiveIntoView(next);
        break;
      }
      case "ArrowUp": {
        e.preventDefault();
        if (!open) return openList();
        const next = filtered.length ? (activeIndex - 1 + filtered.length) % filtered.length : 0;
        move(-1);
        scrollActiveIntoView(next);
        break;
      }
      case "Home":
        if (open) {
          e.preventDefault();
          setActiveIndex(0);
        }
        break;
      case "End":
        if (open) {
          e.preventDefault();
          setActiveIndex(Math.max(0, filtered.length - 1));
        }
        break;
      case "Enter":
        if (open) {
          e.preventDefault();
          choose(activeOption);
        }
        break;
      case "Escape":
        if (open) {
          e.preventDefault();
          e.stopPropagation();
          close();
        }
        break;
      case "Tab":
        if (open) close();
        break;
      default:
        break;
    }
  };

  return (
    <PopoverPrimitive.Root open={open} onOpenChange={(next) => (next ? openList() : close())}>
      <PopoverPrimitive.Anchor asChild>
        <div ref={anchorRef} className={cn(fieldGroupClasses, "h-input", className)}>
          <SearchNormal1 size={18} aria-hidden="true" className="ml-3.5 shrink-0 text-text-muted" />
          <input
            ref={inputRef}
            id={id}
            name={name}
            type="text"
            role="combobox"
            aria-expanded={open}
            aria-controls={listId}
            aria-autocomplete="list"
            aria-activedescendant={activeOption ? optionId(activeIndex) : undefined}
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            aria-describedby={ariaDescribedBy}
            aria-invalid={ariaInvalid}
            aria-required={ariaRequired}
            autoComplete="off"
            disabled={disabled}
            placeholder={selected ? selected.label : placeholder}
            value={open ? query : (selected?.label ?? "")}
            onChange={(e) => {
              setQuery(e.target.value);
              setActiveIndex(0);
              if (!open) setOpen(true);
            }}
            onClick={openList}
            onKeyDown={handleKeyDown}
            className="h-full min-w-0 flex-1 bg-transparent px-2.5 outline-none placeholder:text-text-subtle focus-visible:outline-none disabled:cursor-not-allowed"
          />
          <button
            type="button"
            tabIndex={-1}
            aria-hidden="true"
            disabled={disabled}
            onClick={() => (open ? close() : (openList(), inputRef.current?.focus()))}
            className="mr-1.5 inline-flex size-9 cursor-pointer items-center justify-center rounded-md text-text-muted hover:bg-ink-100"
          >
            <ArrowDown2 size={18} />
          </button>
        </div>
      </PopoverPrimitive.Anchor>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Content
          align="start"
          sideOffset={4}
          // Focus stays in the input (APG combobox pattern).
          onOpenAutoFocus={(e) => e.preventDefault()}
          onCloseAutoFocus={(e) => e.preventDefault()}
          onInteractOutside={(e) => {
            if (anchorRef.current?.contains(e.target as Node)) e.preventDefault();
          }}
          className="z-50 w-(--radix-popover-trigger-width) overflow-hidden rounded-lg border border-border bg-surface-raised shadow-popover data-[state=open]:animate-in data-[state=open]:fade-in-0"
        >
          <div
            id={listId}
            role="listbox"
            aria-label={ariaLabel ?? "Options"}
            className="max-h-72 overflow-y-auto p-1.5"
          >
            {filtered.length === 0 && (
              <div className="px-2.5 py-2 text-sm text-text-muted">{emptyMessage}</div>
            )}
            {filtered.map((option, index) => {
              const isActive = index === activeIndex;
              const isSelected = option.value === selected?.value;
              return (
                // Options are not focusable: the keyboard path is the input (aria-activedescendant).
                // eslint-disable-next-line jsx-a11y/click-events-have-key-events
                <div
                  key={option.value}
                  id={optionId(index)}
                  role="option"
                  tabIndex={-1}
                  aria-selected={isSelected}
                  aria-disabled={option.disabled || undefined}
                  data-active={isActive || undefined}
                  onPointerDown={(e) => e.preventDefault()}
                  onClick={() => choose(option)}
                  onMouseMove={() => setActiveIndex(index)}
                  className={cn(
                    "flex min-h-10 cursor-pointer items-center justify-between gap-2 rounded-md px-2.5 py-2 text-md",
                    isActive && "bg-primary-50",
                    isSelected && "font-medium",
                    option.disabled && "cursor-not-allowed text-text-subtle",
                  )}
                >
                  <span className="truncate">{option.label}</span>
                  {isSelected && (
                    <TickCircle
                      size={18}
                      variant="Bold"
                      aria-hidden="true"
                      className="shrink-0 text-brand-strong"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </PopoverPrimitive.Content>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
