"use client";

import { X } from "lucide-react";
import { useEffect, useId, useState } from "react";

import { getMe } from "@/features/auth/api";
import { ChatPanel } from "@/features/discovery/chat-panel";
import {
  estimateFare,
  submitFareOffer,
  type FareEstimate,
  type FareOptionView,
} from "@/features/pricing/pricing-api";
import { formatPkr } from "@/lib/commute-pricing";
import { apiRequest, ApiError } from "@/services/api/client";

type OpenedChat = {
  id: string;
  peerName: string;
};

export function RouteContactChat({
  routeId,
  name,
  origin = null,
  destination = null,
  onClose,
}: {
  routeId: string;
  name: string;
  origin?: { lat: number; lng: number } | null;
  destination?: { lat: number; lng: number } | null;
  onClose: () => void;
}) {
  const [chat, setChat] = useState<OpenedChat | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [estimate, setEstimate] = useState<FareEstimate | null>(null);
  const [strategy, setStrategy] = useState<FareOptionView["code"] | "custom">(
    "balanced",
  );
  const [customPkr, setCustomPkr] = useState("");
  const [sending, setSending] = useState(false);
  const [sentNote, setSentNote] = useState<string | null>(null);
  const [canOffer, setCanOffer] = useState(false);
  const idem = useId().replace(/:/g, "");

  useEffect(() => {
    let cancelled = false;
    setChat(null);
    setError(null);
    setSentNote(null);
    void getMe()
      .then((me) => {
        if (!cancelled) setCanOffer(me.hasVehicle === true);
      })
      .catch(() => undefined);
    void apiRequest<OpenedChat>(`/v1/me/chat/routes/${routeId}/conversation`, {
      method: "POST",
    })
      .then((opened) => {
        if (!cancelled) setChat(opened);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Couldn’t open chat.");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [routeId]);

  useEffect(() => {
    if (!origin || !destination) {
      setEstimate(null);
      return;
    }
    let cancelled = false;
    void estimateFare({
      vehicleCode: "standard_car",
      origin,
      destination,
    })
      .then((result) => {
        if (!cancelled) {
          setEstimate(result);
          const balanced = result.driver?.options.find((o) => o.code === "balanced");
          if (balanced) setStrategy(balanced.code);
        }
      })
      .catch(() => {
        if (!cancelled) setEstimate(null);
      });
    return () => {
      cancelled = true;
    };
  }, [origin, destination]);

  async function sendOffer() {
    if (!estimate?.id) return;
    setSending(true);
    setSentNote(null);
    try {
      const body =
        strategy === "custom"
          ? {
              calculationId: estimate.id,
              routeId,
              idempotencyKey: `offer-${idem}-${Date.now()}`,
              customPkr: Number(customPkr),
              acknowledged: true,
            }
          : {
              calculationId: estimate.id,
              routeId,
              idempotencyKey: `offer-${idem}-${strategy}`,
              strategy: strategy as
                | "competitive"
                | "balanced"
                | "fair"
                | "priority"
                | "premium",
            };
      const offer = await submitFareOffer(body);
      setSentNote(`Offer sent · ${formatPkr(offer.farePkr)}`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn’t send offer.");
    } finally {
      setSending(false);
    }
  }

  const options = estimate?.driver?.options ?? estimate?.passenger.options ?? [];

  return (
    <div className="absolute bottom-3 right-3 z-[600] flex w-[min(400px,calc(100%-1.5rem))] max-h-[min(70vh,560px)] flex-col overflow-hidden rounded-[18px] border border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] bg-white shadow-[0_12px_40px_rgba(15,23,42,0.18)]">
      <div className="flex items-center justify-between gap-2 border-b border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] px-3 py-2">
        <div className="min-w-0">
          <p className="truncate text-[14px] font-semibold text-[var(--color-fg)]">
            {chat?.peerName || name}
          </p>
          <p className="text-[11px] text-[var(--color-fg-muted)]">
            Contact · fare offer · live messages
          </p>
        </div>
        <button
          type="button"
          aria-label="Close chat"
          onClick={onClose}
          className="flex size-8 items-center justify-center rounded-full text-[var(--color-fg-muted)] hover:bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)]"
        >
          <X className="size-4" />
        </button>
      </div>

      {estimate && options.length && canOffer ? (
        <div className="border-b border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] px-3 py-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-[var(--color-fg-muted)]">
            Suggested fares
          </p>
          <div className="mt-1.5 flex max-h-[120px] flex-col gap-1 overflow-y-auto">
            {options.map((option) => (
              <button
                key={option.code}
                type="button"
                onClick={() => setStrategy(option.code)}
                className={[
                  "flex items-center justify-between rounded-[10px] px-2 py-1.5 text-left text-[12px]",
                  strategy === option.code
                    ? "bg-[color-mix(in_srgb,var(--color-brand)_14%,transparent)] font-semibold"
                    : "hover:bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)]",
                ].join(" ")}
              >
                <span>{option.label}</span>
                <span>
                  {formatPkr(option.farePkr)}
                  {option.driverNetPkr != null ? (
                    <span className="ml-1 font-normal text-[var(--color-fg-muted)]">
                      net {formatPkr(option.driverNetPkr)}
                    </span>
                  ) : null}
                </span>
              </button>
            ))}
            <button
              type="button"
              onClick={() => setStrategy("custom")}
              className={[
                "rounded-[10px] px-2 py-1.5 text-left text-[12px]",
                strategy === "custom"
                  ? "bg-[color-mix(in_srgb,var(--color-brand)_14%,transparent)] font-semibold"
                  : "hover:bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)]",
              ].join(" ")}
            >
              Custom amount
            </button>
          </div>
          {strategy === "custom" ? (
            <input
              value={customPkr}
              onChange={(e) => setCustomPkr(e.target.value)}
              inputMode="decimal"
              placeholder="PKR"
              className="mt-1.5 w-full rounded-[10px] border border-[color-mix(in_srgb,var(--color-fg)_12%,transparent)] px-2 py-1.5 text-[13px]"
            />
          ) : null}
          <button
            type="button"
            disabled={sending}
            onClick={() => void sendOffer()}
            className="mt-2 w-full rounded-full bg-[var(--color-brand)] py-2 text-[12px] font-semibold text-[var(--color-on-brand)] disabled:opacity-50"
          >
            {sending ? "Sending…" : "Send fare offer"}
          </button>
          {sentNote ? (
            <p className="mt-1 text-[11px] text-[var(--color-brand)]">{sentNote}</p>
          ) : null}
          {estimate.fuel.stale ? (
            <p className="mt-1 text-[10px] text-[var(--color-fg-muted)]">
              Fuel price is stale · {estimate.fuel.source}
            </p>
          ) : null}
        </div>
      ) : estimate && !canOffer ? (
        <p className="border-b border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] px-3 py-2 text-[11px] text-[var(--color-fg-muted)]">
          Estimate {formatPkr(options[0]?.farePkr ?? 0)} · Captain sends the
          formal offer; you accept it in Fare offers.
        </p>
      ) : null}

      {error ? (
        <p className="px-3 py-2 text-[13px] text-[var(--color-danger)]">{error}</p>
      ) : null}
      {chat ? (
        <div className="min-h-0 flex-1 overflow-y-auto">
          <ChatPanel
            openConversationId={chat.id}
            peerName={chat.peerName}
            enabled
            compact
          />
        </div>
      ) : !error ? (
        <p className="px-3 py-6 text-center text-[13px] text-[var(--color-fg-muted)]">
          Opening chat…
        </p>
      ) : null}
    </div>
  );
}
