import type { AiInsight, AiRecommendation, RideAnalysis } from "./types";

const BASE = "/maps-api";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(text || `AI API ${res.status}`);
  }
  return res.json() as Promise<T>;
}

export async function fetchAiInsights() {
  return request<AiInsight>("/v1/ai/insights");
}

export async function analyzeRide(rideId: string) {
  return request<RideAnalysis>("/v1/ai/analyze", {
    method: "POST",
    body: JSON.stringify({ rideId }),
  });
}

export async function recalculateRide(rideId: string, reason = "ui_refresh") {
  return request<RideAnalysis>("/v1/ai/recalculate", {
    method: "POST",
    body: JSON.stringify({ rideId, reason }),
  });
}

export async function fetchRecommendations(userId: string, rideId?: string) {
  return request<{
    recommendations: AiRecommendation[];
    narrative: string;
    preferences: Record<string, unknown>;
    provider: string;
  }>("/v1/ai/recommend", {
    method: "POST",
    body: JSON.stringify({ userId, rideId }),
  });
}

export async function switchAiProvider(provider: string) {
  return request<{ ok: boolean; provider: Record<string, unknown> }>(
    "/v1/ai/provider",
    { method: "POST", body: JSON.stringify({ provider }) },
  );
}

export async function enqueueAiJob(kind: "insights" | "analyze", rideId?: string) {
  return request<{ jobId: string; status: string }>("/v1/ai/jobs", {
    method: "POST",
    body: JSON.stringify({ kind, rideId }),
  });
}

export async function pollAiJob(jobId: string) {
  return request<{
    jobId: string;
    status: string;
    result?: unknown;
    error?: string;
  }>(`/v1/ai/jobs/${jobId}`);
}

export async function smartAssign(input: {
  pickup: { lat: number; lng: number };
  destination: { lat: number; lng: number };
  corridorMeters?: number;
}) {
  return request<{
    best: { driverId?: string; rideId?: string; aiScore: number } | null;
    candidates: Array<{ aiScore: number; rideId?: string; breakdown: Record<string, number> }>;
    provider: string;
  }>("/v1/ai/assign", {
    method: "POST",
    body: JSON.stringify(input),
  });
}
