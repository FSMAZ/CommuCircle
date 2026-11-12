"use client";

import { Brain } from "lucide-react";

import { useMapInstance } from "../map-context";
import { AiDashboard } from "./ai-dashboard";
import { useAiStore } from "./ai-store";
import { useDemandHeatmap } from "./heatmap-layer";
import type { HeatCell } from "./types";

const EMPTY_HEATMAP: HeatCell[] = [];

export function AiOverlay() {
  const map = useMapInstance();
  const open = useAiStore((s) => s.open);
  const setOpen = useAiStore((s) => s.setOpen);
  const heatmap = useAiStore((s) => s.insights?.heatmap ?? EMPTY_HEATMAP);

  useDemandHeatmap({ map, cells: heatmap, visible: open });

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className={`pointer-events-auto absolute left-3 top-[5.35rem] z-[36] flex items-center gap-2 rounded-full border px-3.5 py-2 text-xs font-medium shadow-xl backdrop-blur-2xl transition sm:left-4 ${
          open
            ? "border-[var(--ml-accent)]/40 bg-[var(--ml-accent)] text-black"
            : "border-white/10 bg-[var(--ml-glass)] text-white/80 hover:text-white"
        }`}
      >
        <Brain className="size-3.5" />
        AI
      </button>
      <AiDashboard />
    </>
  );
}
