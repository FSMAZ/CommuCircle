"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  Activity,
  AlertTriangle,
  Brain,
  Gauge,
  RefreshCw,
  Sparkles,
  Users,
  X,
  Zap,
} from "lucide-react";
import { useEffect } from "react";

import { useRealtimeStore } from "../realtime/realtime-store";
import { Badge, Button, Loader, Skeleton } from "../ui";
import { useAiStore } from "./ai-store";

function fmtMin(s: number) {
  if (!s) return "—";
  return `${Math.round(s / 60)} min`;
}

export function AiDashboard() {
  const open = useAiStore((s) => s.open);
  const setOpen = useAiStore((s) => s.setOpen);
  const loading = useAiStore((s) => s.loading);
  const error = useAiStore((s) => s.error);
  const insights = useAiStore((s) => s.insights);
  const analysis = useAiStore((s) => s.analysis);
  const recommendations = useAiStore((s) => s.recommendations);
  const narrative = useAiStore((s) => s.narrative);
  const provider = useAiStore((s) => s.provider);
  const refreshAsync = useAiStore((s) => s.refreshAsync);
  const analyze = useAiStore((s) => s.analyze);
  const recalc = useAiStore((s) => s.recalc);
  const loadRecommendations = useAiStore((s) => s.loadRecommendations);
  const setProvider = useAiStore((s) => s.setProvider);

  const activeRideId = useRealtimeStore((s) => s.activeRideId);

  useEffect(() => {
    if (!open) return;
    void refreshAsync();
    void loadRecommendations("user-lab", activeRideId ?? undefined);
  }, [open, refreshAsync, loadRecommendations, activeRideId]);

  return (
    <AnimatePresence>
      {open ? (
        <motion.aside
          initial={{ x: 420, opacity: 0 }}
          animate={{ x: 0, opacity: 1 }}
          exit={{ x: 420, opacity: 0 }}
          transition={{ type: "spring", stiffness: 280, damping: 30 }}
          className="pointer-events-auto absolute bottom-2 right-2 top-[5.5rem] z-40 flex w-[min(100%-1rem,400px)] flex-col overflow-hidden rounded-[28px] border border-white/10 bg-[var(--ml-glass)] shadow-[0_24px_70px_rgba(0,0,0,0.55)] backdrop-blur-2xl"
        >
          <div className="flex items-center justify-between border-b border-white/8 px-4 py-3">
            <div className="flex items-center gap-2">
              <Brain className="size-4 text-[var(--ml-glow)]" />
              <div>
                <div className="text-sm font-semibold text-white">
                  AI Insights
                </div>
                <div className="text-[10px] uppercase tracking-[0.14em] text-white/40">
                  {provider} engine
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                size="icon"
                variant="glass"
                className="size-8"
                onClick={() => void refreshAsync()}
                aria-label="Refresh AI"
              >
                {loading ? <Loader /> : <RefreshCw className="size-3.5" />}
              </Button>
              <button
                type="button"
                aria-label="Close AI panel"
                onClick={() => setOpen(false)}
                className="rounded-lg p-2 text-white/40 hover:text-white"
              >
                <X className="size-4" />
              </button>
            </div>
          </div>

          <div className="flex-1 space-y-3 overflow-y-auto p-4">
            <div className="flex flex-wrap gap-1.5">
              {(["heuristic", "openai", "ollama", "gemini", "claude"] as const).map(
                (p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => void setProvider(p)}
                    className={`rounded-full px-2.5 py-1 text-[11px] capitalize transition ${
                      provider === p
                        ? "bg-[var(--ml-accent)] text-black"
                        : "bg-white/6 text-white/55 hover:text-white"
                    }`}
                  >
                    {p}
                  </button>
                ),
              )}
            </div>

            {error ? (
              <div className="rounded-2xl border border-[var(--ml-danger)]/25 bg-[var(--ml-danger)]/10 px-3 py-2 text-xs text-[var(--ml-danger)]">
                {error}
              </div>
            ) : null}

            {loading && !insights ? (
              <div className="space-y-2">
                <Skeleton className="h-16" />
                <Skeleton className="h-24" />
                <Skeleton className="h-20" />
              </div>
            ) : null}

            {insights ? (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <Metric
                    icon={<Users className="size-3.5" />}
                    label="Live drivers"
                    value={String(insights.liveDrivers)}
                  />
                  <Metric
                    icon={<Activity className="size-3.5" />}
                    label="Active rides"
                    value={String(insights.activeRides)}
                  />
                  <Metric
                    icon={<Gauge className="size-3.5" />}
                    label="Avg ETA"
                    value={fmtMin(insights.avgEtaSeconds)}
                  />
                  <Metric
                    icon={<Zap className="size-3.5" />}
                    label="Occupancy"
                    value={`${Math.round(insights.avgOccupancy * 100)}%`}
                  />
                </div>

                <div className="rounded-2xl border border-white/8 bg-black/30 p-3">
                  <div className="mb-1 flex items-center justify-between">
                    <span className="text-[10px] uppercase tracking-[0.14em] text-white/40">
                      Surge · incentive first
                    </span>
                    <Badge tone="accent">{insights.surge.multiplier}x</Badge>
                  </div>
                  <p className="text-xs text-white/65">{insights.surge.message}</p>
                  <div className="mt-2 text-[11px] text-white/45">
                    Fare uplift {insights.surge.fareIncreasePercent}% · efficiency{" "}
                    {insights.routeEfficiency}
                  </div>
                  {insights.surge.incentives.length ? (
                    <ul className="mt-2 space-y-1">
                      {insights.surge.incentives.map((inc) => (
                        <li
                          key={inc.type}
                          className="rounded-xl bg-white/[0.04] px-2 py-1.5 text-[11px] text-white/70"
                        >
                          {inc.label}
                          {inc.amountPkr != null ? ` · Rs ${inc.amountPkr}` : ""}
                        </li>
                      ))}
                    </ul>
                  ) : null}
                </div>

                <div className="rounded-2xl border border-white/8 bg-black/30 p-3">
                  <div className="mb-1 text-[10px] uppercase tracking-[0.14em] text-white/40">
                    Demand forecast
                  </div>
                  <div className="flex flex-wrap gap-2 text-xs text-white/70">
                    <Badge tone={insights.demand.peakHour ? "accent" : "muted"}>
                      {insights.demand.peakHour ? "Peak hour" : "Off-peak"}
                    </Badge>
                    {insights.demand.driverShortageRisk ? (
                      <Badge tone="danger">Driver shortage risk</Badge>
                    ) : null}
                    <span>
                      Next hour idx{" "}
                      {insights.demand.forecast.nextHourDemand} · conf{" "}
                      {Math.round(insights.demand.forecast.confidence * 100)}%
                    </span>
                  </div>
                  <div className="mt-2 text-[11px] text-white/45">
                    Heatmap cells: {insights.heatmap.length} · Revenue Rs{" "}
                    {insights.revenuePkr.toLocaleString()}
                  </div>
                </div>

                {narrative ? (
                  <div className="rounded-2xl border border-[var(--ml-glow)]/20 bg-[var(--ml-glow)]/5 p-3 text-xs text-white/75">
                    <div className="mb-1 flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-[var(--ml-glow)]">
                      <Sparkles className="size-3" />
                      AI narrative
                    </div>
                    {narrative}
                  </div>
                ) : null}

                <div>
                  <div className="mb-1.5 text-[10px] uppercase tracking-[0.14em] text-white/40">
                    Smart recommendations
                  </div>
                  <div className="space-y-1.5">
                    {recommendations.map((r) => (
                      <div
                        key={r.id}
                        className="rounded-xl border border-white/6 bg-white/[0.03] px-2.5 py-2"
                      >
                        <div className="text-xs font-medium text-white">
                          {r.title}
                        </div>
                        <div className="text-[11px] text-white/45">{r.detail}</div>
                      </div>
                    ))}
                    {!recommendations.length ? (
                      <div className="text-xs text-white/40">
                        No recommendations yet.
                      </div>
                    ) : null}
                  </div>
                </div>

                {insights.fraudAlerts.length ? (
                  <div>
                    <div className="mb-1.5 flex items-center gap-1 text-[10px] uppercase tracking-[0.14em] text-[var(--ml-danger)]">
                      <AlertTriangle className="size-3" />
                      Fraud / safety alerts
                    </div>
                    <div className="space-y-1.5">
                      {insights.fraudAlerts.slice(0, 5).map((a, i) => (
                        <div
                          key={`${a.type}-${i}`}
                          className="rounded-xl border border-[var(--ml-danger)]/20 bg-[var(--ml-danger)]/8 px-2.5 py-2 text-[11px] text-white/70"
                        >
                          <span className="capitalize text-white/90">
                            {a.severity}
                          </span>{" "}
                          · {a.message}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : null}

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant="glass"
                    className="flex-1"
                    disabled={!activeRideId || loading}
                    onClick={() =>
                      activeRideId ? void analyze(activeRideId) : undefined
                    }
                  >
                    Analyze ride
                  </Button>
                  <Button
                    size="sm"
                    variant="primary"
                    className="flex-1"
                    disabled={!activeRideId || loading}
                    onClick={() =>
                      activeRideId ? void recalc(activeRideId) : undefined
                    }
                  >
                    Recalculate
                  </Button>
                </div>

                {analysis ? (
                  <div className="rounded-2xl border border-white/8 bg-black/30 p-3 text-xs text-white/70">
                    <div className="mb-1 font-medium text-white">
                      Ride analysis · {analysis.route.chosen.label}
                    </div>
                    <div>
                      Efficiency {analysis.route.efficiency.efficiencyScore} ·
                      Multi-pax score {analysis.multiPassenger.score}
                    </div>
                    <div className="mt-1">
                      ETA {fmtMin(analysis.eta.etaSeconds)} · confidence{" "}
                      {Math.round(analysis.eta.confidence * 100)}% · delay{" "}
                      {Math.round(analysis.eta.delaySeconds)}s
                    </div>
                    <div className="mt-1 text-white/45">
                      Detour {Math.round(analysis.multiPassenger.totalDetourMeters)}
                      m · fuel ~{analysis.multiPassenger.estimatedFuelLiters}L
                    </div>
                    {!analysis.safety.safe ? (
                      <div className="mt-1 text-[var(--ml-danger)]">
                        Safety flags: {analysis.safety.alerts.length}
                      </div>
                    ) : (
                      <div className="mt-1 text-[var(--ml-success)]">
                        Safety clear
                      </div>
                    )}
                    <p className="mt-2 text-white/55">{analysis.narrative}</p>
                  </div>
                ) : null}
              </>
            ) : null}
          </div>
        </motion.aside>
      ) : null}
    </AnimatePresence>
  );
}

function Metric({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="rounded-2xl border border-white/8 bg-black/30 px-3 py-2.5">
      <div className="mb-1 flex items-center gap-1 text-[10px] uppercase tracking-[0.12em] text-white/35">
        {icon}
        {label}
      </div>
      <div className="text-lg font-semibold text-white">{value}</div>
    </div>
  );
}
