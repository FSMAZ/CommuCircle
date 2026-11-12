"use client";

import { useCallback, useEffect, useState } from "react";

import { getMe } from "@/features/auth/api";
import {
  acceptFareOffer,
  listFareOffers,
  rejectFareOffer,
  type FareOffer,
} from "@/features/pricing/pricing-api";
import { useRealtimeSubscription } from "@/features/realtime/use-realtime-subscription";
import { formatPkr } from "@/lib/commute-pricing";
import { ApiError } from "@/services/api/client";

export function FareOffersPanel() {
  const [items, setItems] = useState<FareOffer[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [meId, setMeId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    try {
      const res = await listFareOffers();
      setItems(res.items);
      setError(null);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn’t load offers.");
    }
  }, []);

  useEffect(() => {
    void reload();
    void getMe()
      .then((me) => setMeId(me.id))
      .catch(() => undefined);
  }, [reload]);

  useRealtimeSubscription(
    meId ? [{ channel: "user", id: meId }] : [],
    { onFareOffer: () => void reload() },
    Boolean(meId),
  );

  if (!items.length && !error) return null;

  return (
    <section className="flex flex-col gap-2">
      <h3 className="text-[15px] font-semibold">Fare offers</h3>
      {error ? <p className="text-[13px] text-[var(--color-danger)]">{error}</p> : null}
      {items.map((offer) => (
        <article
          key={offer.id}
          className="rounded-[16px] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] px-4 py-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[var(--color-brand)]">
                {offer.locked ? "Agreed fare" : "Offer"} · {offer.status}
              </p>
              <p className="mt-1 text-[1.15rem] font-semibold">{formatPkr(offer.farePkr)}</p>
              <p className="mt-1 text-[12px] text-[var(--color-fg-muted)]">
                {offer.tripKm != null ? `${offer.tripKm.toFixed(1)} km trip` : "Trip"}
                {offer.tripMinutes != null
                  ? ` · ${Math.round(offer.tripMinutes)} min`
                  : ""}
                {offer.pickupKm
                  ? ` · pickup ${offer.pickupKm.toFixed(1)} km`
                  : " · pickup not included"}
                {offer.distanceQuality === "approximate" ? " · approximate distance" : ""}
              </p>
              {offer.tollsPkr ? (
                <p className="text-[12px] text-[var(--color-fg-muted)]">
                  Includes tolls {formatPkr(offer.tollsPkr)}
                </p>
              ) : null}
              {offer.driver ? (
                <p className="text-[12px] text-[var(--color-fg-muted)]">
                  You net {formatPkr(offer.driver.netPkr)} after a{" "}
                  {formatPkr(offer.driver.platformFeePkr)} platform fee
                </p>
              ) : null}
            </div>
          </div>
          {offer.role === "rider" && offer.status === "pending" ? (
            <div className="mt-3 flex gap-2">
              <button
                type="button"
                className="rounded-full bg-[var(--color-brand)] px-4 py-2 text-[13px] font-semibold text-[var(--color-on-brand)]"
                onClick={() => void acceptFareOffer(offer.id).then(() => reload())}
              >
                Accept
              </button>
              <button
                type="button"
                className="rounded-full px-4 py-2 text-[13px] font-semibold text-[var(--color-fg-muted)]"
                onClick={() => void rejectFareOffer(offer.id).then(() => reload())}
              >
                Reject
              </button>
            </div>
          ) : null}
        </article>
      ))}
    </section>
  );
}
