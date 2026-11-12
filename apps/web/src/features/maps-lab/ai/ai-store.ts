"use client";

import { create } from "zustand";

import {
  analyzeRide,
  fetchAiInsights,
  fetchRecommendations,
  pollAiJob,
  enqueueAiJob,
  recalculateRide,
  switchAiProvider,
} from "./api";
import type { AiInsight, AiRecommendation, RideAnalysis } from "./types";

type AiState = {
  open: boolean;
  loading: boolean;
  error: string | null;
  insights: AiInsight | null;
  analysis: RideAnalysis | null;
  recommendations: AiRecommendation[];
  narrative: string | null;
  provider: string;
  jobId: string | null;

  setOpen: (v: boolean) => void;
  refreshInsights: () => Promise<void>;
  refreshAsync: () => Promise<void>;
  analyze: (rideId: string) => Promise<void>;
  recalc: (rideId: string) => Promise<void>;
  loadRecommendations: (userId: string, rideId?: string) => Promise<void>;
  setProvider: (name: string) => Promise<void>;
};

export const useAiStore = create<AiState>((set, get) => ({
  open: false,
  loading: false,
  error: null,
  insights: null,
  analysis: null,
  recommendations: [],
  narrative: null,
  provider: "heuristic",
  jobId: null,

  setOpen: (open) => set({ open }),

  refreshInsights: async () => {
    set({ loading: true, error: null });
    try {
      const insights = await fetchAiInsights();
      set({
        insights,
        loading: false,
        provider: insights.provider,
        narrative: insights.narrative,
      });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : "AI insights failed",
      });
    }
  },

  refreshAsync: async () => {
    set({ loading: true, error: null });
    try {
      const { jobId } = await enqueueAiJob("insights");
      set({ jobId });
      for (let i = 0; i < 40; i++) {
        await new Promise((r) => setTimeout(r, 200));
        const job = await pollAiJob(jobId);
        if (job.status === "done" && job.result) {
          const insights = job.result as AiInsight;
          set({
            insights,
            loading: false,
            provider: insights.provider,
            narrative: insights.narrative,
          });
          return;
        }
        if (job.status === "error") {
          throw new Error(job.error || "AI job failed");
        }
      }
      // fallback sync
      await get().refreshInsights();
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : "Async AI failed",
      });
    }
  },

  analyze: async (rideId) => {
    set({ loading: true, error: null });
    try {
      const analysis = await analyzeRide(rideId);
      set({ analysis, loading: false, provider: analysis.provider });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : "Analyze failed",
      });
    }
  },

  recalc: async (rideId) => {
    set({ loading: true, error: null });
    try {
      const analysis = await recalculateRide(rideId);
      set({ analysis, loading: false });
    } catch (err) {
      set({
        loading: false,
        error: err instanceof Error ? err.message : "Recalc failed",
      });
    }
  },

  loadRecommendations: async (userId, rideId) => {
    try {
      const res = await fetchRecommendations(userId, rideId);
      set({
        recommendations: res.recommendations,
        narrative: res.narrative,
        provider: res.provider,
      });
    } catch {
      /* non-fatal */
    }
  },

  setProvider: async (name) => {
    const res = await switchAiProvider(name);
    set({ provider: String(res.provider.provider || name) });
    await get().refreshInsights();
  },
}));
