"use client";

import { useMapsLibrary } from "@vis.gl/react-google-maps";
import { useEffect, useRef } from "react";

import type { PlacePoint } from "@/features/routes/types";

type PlaceSearchProps = {
  id: string;
  label: string;
  placeholder?: string;
  defaultValue?: string;
  onPlace: (place: PlacePoint) => void;
};

export function PlaceSearch({
  id,
  label,
  placeholder,
  defaultValue,
  onPlace,
}: PlaceSearchProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const places = useMapsLibrary("places");
  const onPlaceRef = useRef(onPlace);
  onPlaceRef.current = onPlace;

  useEffect(() => {
    if (!places || !inputRef.current) return;

    const autocomplete = new places.Autocomplete(inputRef.current, {
      fields: ["formatted_address", "geometry", "place_id", "name"],
      componentRestrictions: { country: "pk" },
    });

    const listener = autocomplete.addListener("place_changed", () => {
      const place = autocomplete.getPlace();
      const loc = place.geometry?.location;
      if (!loc) return;
      onPlaceRef.current({
        address: place.formatted_address || place.name || "Selected place",
        lat: loc.lat(),
        lng: loc.lng(),
        placeId: place.place_id ?? null,
        radiusMeters: 200,
        arrivalTime: null,
      });
    });

    return () => {
      listener.remove();
    };
  }, [places]);

  return (
    <div>
      <label
        htmlFor={id}
        className="mb-1.5 block text-[13px] font-medium text-[var(--color-fg-muted)]"
      >
        {label}
      </label>
      <input
        ref={inputRef}
        id={id}
        type="text"
        defaultValue={defaultValue}
        placeholder={placeholder}
        autoComplete="off"
        className="h-12 w-full rounded-[16px] bg-[var(--color-bg-elevated)] px-4 text-[15px] text-[var(--color-fg)] ring-0 ring-1 ring-[var(--color-border)] outline-none placeholder:text-[var(--color-fg-muted)] focus:ring-2 focus:ring-[var(--cc-color-3)]"
      />
    </div>
  );
}
