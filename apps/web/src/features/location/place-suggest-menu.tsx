"use client";

import {
  Bookmark,
  Briefcase,
  GraduationCap,
  House,
  Loader2,
  MapPin,
  Star,
  Users,
} from "lucide-react";
import { useEffect, useLayoutEffect, useState, type RefObject } from "react";
import { createPortal } from "react-dom";

import {
  PLACE_CATEGORY_OPTIONS,
  type PlaceCategory,
  type SuggestGroup,
  type SuggestRow,
} from "./place-library";

const CATEGORY_ICONS = {
  home: House,
  office: Briefcase,
  school: GraduationCap,
  family: Users,
  other: Star,
} as const;

type PlaceSuggestMenuProps = {
  listId: string;
  anchorRef?: RefObject<HTMLElement | null>;
  query?: string;
  groups: SuggestGroup[];
  flat: SuggestRow[];
  activeIdx: number;
  busy?: boolean;
  busyLabel?: string;
  emptyLabel?: string;
  onActive: (index: number) => void;
  onSelect: (row: SuggestRow) => void;
  onSave: (row: SuggestRow, category: PlaceCategory) => void;
  onSaveCategory?: (category: PlaceCategory) => void;
  onForget: (savedId: string) => void;
};

export function PlaceSuggestMenu({
  listId,
  anchorRef,
  query = "",
  groups,
  flat,
  activeIdx,
  busy = false,
  busyLabel = "Searching Pakistan addresses…",
  emptyLabel = "Search an area or a full address. Save it as Home, Office, or another place.",
  onActive,
  onSelect,
  onSave,
  onSaveCategory,
  onForget,
}: PlaceSuggestMenuProps) {
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [savedLabel, setSavedLabel] = useState<string | null>(null);
  const [box, setBox] = useState<{
    top: number;
    left: number;
    width: number;
    maxHeight: number;
  } | null>(null);
  let cursor = -1;

  useLayoutEffect(() => {
    const anchor = anchorRef?.current;
    if (!anchor) return;
    const place = () => {
      const rect = anchor.getBoundingClientRect();
      const top = rect.bottom + 6;
      setBox({
        top,
        left: rect.left,
        width: rect.width,
        maxHeight: Math.max(160, Math.min(320, window.innerHeight - top - 12)),
      });
    };
    place();
    window.addEventListener("resize", place);
    window.addEventListener("scroll", place, true);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("scroll", place, true);
    };
  }, [anchorRef, groups, savingKey]);

  useEffect(() => {
    setSavedLabel(null);
  }, [query]);

  const showAdd = query.trim().length >= 2 && Boolean(onSaveCategory);

  const menu = (
    <ul
      id={listId}
      data-place-suggest=""
      role="listbox"
      className={[
        "z-[80] overflow-y-auto rounded-[14px] border border-[color-mix(in_srgb,var(--color-fg)_10%,transparent)] bg-[var(--color-bg-elevated)] py-1 shadow-xl",
        box ? "" : "absolute mt-1.5 max-h-80 w-full",
      ].join(" ")}
      style={
        box
          ? {
              position: "fixed",
              top: box.top,
              left: box.left,
              width: box.width,
              maxHeight: box.maxHeight,
              zIndex: 1000,
            }
          : undefined
      }
    >
      {showAdd ? (
        <li className="border-b border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] px-2 pt-1.5 pb-2">
          <p className="px-1 pb-1.5 text-[10px] font-semibold tracking-[0.14em] text-[var(--color-fg-muted)] uppercase">
            Add as
          </p>
          <div className="flex gap-1">
            {PLACE_CATEGORY_OPTIONS.map((option) => {
              const Icon = CATEGORY_ICONS[option.id];
              const marked = savedLabel === option.label;
              return (
                <button
                  key={option.id}
                  type="button"
                  aria-label={`Save as ${option.label}`}
                  aria-pressed={marked}
                  className="flex min-w-0 flex-1 flex-col items-center gap-1 rounded-[12px] px-0.5 py-1 text-[10px] font-semibold text-[var(--color-fg)] hover:bg-[color-mix(in_srgb,var(--color-brand)_8%,transparent)]"
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    onSaveCategory?.(option.id);
                    setSavedLabel(option.label);
                  }}
                >
                  <span
                    className={[
                      "flex size-8 items-center justify-center rounded-full",
                      marked
                        ? "bg-[var(--color-brand)] text-white"
                        : "bg-[color-mix(in_srgb,var(--color-brand)_14%,transparent)] text-[var(--color-brand)]",
                    ].join(" ")}
                  >
                    <Icon className="size-4" aria-hidden />
                  </span>
                  {option.label}
                </button>
              );
            })}
          </div>
          {savedLabel ? (
            <p className="px-1 pt-1.5 text-[11px] font-medium text-[var(--color-brand)]">
              Saved as {savedLabel}. It comes back the next time you type it.
            </p>
          ) : null}
        </li>
      ) : null}
      {groups.map((group) => (
        <li key={group.title} role="presentation">
          <p className="px-3 pt-2 pb-1 text-[10px] font-semibold tracking-[0.14em] text-[var(--color-fg-muted)] uppercase">
            {group.title}
          </p>
          <ul role="presentation">
            {group.rows.map((row) => {
              cursor += 1;
              const index = cursor;
              const selected = index === activeIdx;
              const saving = savingKey === row.key;
              return (
                <li key={row.key} role="presentation">
                  <div
                    className={[
                      "flex items-start gap-1 pr-1",
                      selected
                        ? "bg-[color-mix(in_srgb,var(--color-brand)_10%,transparent)]"
                        : "hover:bg-[color-mix(in_srgb,var(--color-fg)_5%,transparent)]",
                    ].join(" ")}
                    onMouseEnter={() => onActive(index)}
                  >
                    <button
                      type="button"
                      role="option"
                      aria-selected={selected}
                      className="flex min-w-0 flex-1 items-start gap-2.5 px-3 py-2.5 text-left"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => onSelect(row)}
                    >
                      <MapPin
                        className={[
                          "mt-0.5 size-3.5 shrink-0",
                          selected
                            ? "text-[var(--color-brand)]"
                            : "text-[var(--color-fg-muted)]",
                        ].join(" ")}
                        aria-hidden
                      />
                      <span className="min-w-0 flex-1">
                        <span className="flex items-center gap-1.5">
                          <span className="truncate text-[13px] leading-snug font-medium text-[var(--color-fg)]">
                            {row.title}
                          </span>
                          {row.category ? (
                            <span className="shrink-0 rounded-full bg-[color-mix(in_srgb,var(--color-brand)_16%,transparent)] px-1.5 py-0.5 text-[10px] font-semibold text-[var(--color-brand)]">
                              {
                                PLACE_CATEGORY_OPTIONS.find(
                                  (option) => option.id === row.category,
                                )?.label
                              }
                            </span>
                          ) : null}
                        </span>
                        {row.detail ? (
                          <span className="mt-0.5 block truncate text-[11px] text-[var(--color-fg-muted)]">
                            {row.detail}
                          </span>
                        ) : null}
                      </span>
                    </button>
                    <button
                      type="button"
                      aria-label={
                        row.savedId ? "Change saved category" : "Save place"
                      }
                      aria-expanded={saving}
                      className="mt-2 flex size-7 shrink-0 items-center justify-center rounded-full text-[var(--color-fg-muted)] hover:bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)] hover:text-[var(--color-brand)]"
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => setSavingKey(saving ? null : row.key)}
                    >
                      <Bookmark
                        className="size-3.5"
                        fill={row.savedId ? "currentColor" : "none"}
                      />
                    </button>
                  </div>
                  {saving ? (
                    <div className="flex flex-wrap gap-1.5 px-3 pb-2.5">
                      {PLACE_CATEGORY_OPTIONS.map((option) => {
                        const active = row.category === option.id;
                        return (
                          <button
                            key={option.id}
                            type="button"
                            aria-pressed={active}
                            className={[
                              "rounded-full px-2.5 py-1 text-[11px] font-semibold",
                              active
                                ? "bg-[var(--color-brand)] text-white"
                                : "bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] text-[var(--color-fg)]",
                            ].join(" ")}
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => {
                              if (active && row.savedId) onForget(row.savedId);
                              else onSave(row, option.id);
                              setSavingKey(null);
                            }}
                          >
                            {option.label}
                          </button>
                        );
                      })}
                    </div>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </li>
      ))}
      {busy ? (
        <li className="flex items-center gap-2 px-3 py-2 text-[11px] text-[var(--color-fg-muted)]">
          <Loader2 className="size-3.5 animate-spin" />
          {busyLabel}
        </li>
      ) : null}
      {!busy && flat.length === 0 ? (
        <li className="px-3 py-2.5 text-[12px] text-[var(--color-fg-muted)]">
          {showAdd
            ? "No map pin for that yet. Open the map and tap the spot, or save the name with an icon."
            : emptyLabel}
        </li>
      ) : null}
    </ul>
  );

  if (box && typeof document !== "undefined") {
    return createPortal(menu, document.body);
  }
  return menu;
}
