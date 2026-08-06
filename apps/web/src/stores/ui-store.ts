"use client";

import { create } from "zustand";

type UiState = {
  isNavOpen: boolean;
  setNavOpen: (open: boolean) => void;
  toggleNav: () => void;
};

/**
 * Lightweight client UI state only.
 * Server/async data belongs in TanStack Query, not here.
 */
export const useUiStore = create<UiState>((set) => ({
  isNavOpen: false,
  setNavOpen: (open) => set({ isNavOpen: open }),
  toggleNav: () => set((state) => ({ isNavOpen: !state.isNavOpen })),
}));
