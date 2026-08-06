"use client";

type SeatsControlProps = {
  value: number;
  onChange: (value: number) => void;
};

export function SeatsControl({ value, onChange }: SeatsControlProps) {
  return (
    <div>
      <p className="mb-2 text-[13px] font-medium text-[var(--color-fg-muted)]">
        Available seats
      </p>
      <div className="grid grid-cols-4 gap-2">
        {[1, 2, 3, 4].map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onChange(n)}
            className={[
              "min-h-12 rounded-[16px] text-[1.1rem] font-semibold transition",
              value === n
                ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                : "bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] text-[var(--color-fg)]",
            ].join(" ")}
          >
            {n}
          </button>
        ))}
      </div>
    </div>
  );
}
