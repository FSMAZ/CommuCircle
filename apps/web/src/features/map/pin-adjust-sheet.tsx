"use client";

type PinAdjustSheetProps = {
  title: string;
  note: string;
  onNote: (value: string) => void;
  onConfirm: () => void;
  onCancel: () => void;
  busy?: boolean;
};

/**
 * Mobile pin adjust. The map draws a fixed centre mark; dragging the map
 * moves the place underneath it. Confirm is the only moment a new coordinate
 * is kept, so the road route is not recalculated while the map is moving.
 */
export function PinAdjustSheet({
  title,
  note,
  onNote,
  onConfirm,
  onCancel,
  busy = false,
}: PinAdjustSheetProps) {
  return (
    <div className="flex flex-col gap-3 px-4 pb-2 pt-3">
      <div>
        <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-[var(--color-brand)]">
          Move {title}
        </p>
        <p className="mt-1 text-[14px] leading-relaxed text-[var(--color-fg)]">
          Drag the map until the centre pin sits on the gate. The words below stay a note.
        </p>
      </div>
      <label className="text-[12px] text-[var(--color-fg-muted)]" htmlFor="pin-adjust-note">
        Note
        <input
          id="pin-adjust-note"
          type="text"
          maxLength={160}
          value={note}
          onChange={(event) => onNote(event.target.value)}
          placeholder="Gate 6, opposite Chase Up"
          className="mt-1 h-12 w-full rounded-[14px] bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-3 text-[14px] text-[var(--color-fg)] outline-none focus:shadow-[0_0_0_1.5px_var(--color-brand)]"
        />
      </label>
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onCancel}
          className="min-h-12 rounded-full bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[14px] font-semibold text-[var(--color-fg)]"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          disabled={busy}
          className="min-h-12 rounded-full bg-[var(--color-brand)] text-[14px] font-semibold text-[var(--color-on-brand)] disabled:opacity-60"
        >
          {busy ? "Saving pin…" : "Use this pin"}
        </button>
      </div>
    </div>
  );
}
