"use client";

import { useCallback, useEffect, useState } from "react";

import {
  PLACE_LIBRARY_EVENT,
  readPlaceLibrary,
  readRecentPlaces,
  rememberRecent,
  removeFromLibrary,
  saveInLibrary,
  saveLabelInLibrary,
  writePlaceLibrary,
  writeRecentPlaces,
  type PlaceCategory,
  type PlaceLibrary,
  type RecentPlace,
} from "./place-library";

export function usePlaceLibrary() {
  const [library, setLibrary] = useState<PlaceLibrary>({
    home: null,
    office: null,
    more: [],
  });
  const [recent, setRecent] = useState<RecentPlace[]>([]);

  const reload = useCallback(() => {
    setLibrary(readPlaceLibrary());
    setRecent(readRecentPlaces());
  }, []);

  useEffect(() => {
    reload();
    window.addEventListener(PLACE_LIBRARY_EVENT, reload);
    window.addEventListener("storage", reload);
    return () => {
      window.removeEventListener(PLACE_LIBRARY_EVENT, reload);
      window.removeEventListener("storage", reload);
    };
  }, [reload]);

  const savePlace = useCallback(
    (
      place: { label: string; lat: number; lng: number },
      category: PlaceCategory,
    ) => {
      const next = saveInLibrary(readPlaceLibrary(), place, category);
      writePlaceLibrary(next);
      setLibrary(next);
    },
    [],
  );

  const saveLabel = useCallback((label: string, category: PlaceCategory) => {
    const next = saveLabelInLibrary(readPlaceLibrary(), label, category);
    writePlaceLibrary(next);
    setLibrary(next);
  }, []);

  const forgetPlace = useCallback((id: string) => {
    const next = removeFromLibrary(readPlaceLibrary(), id);
    writePlaceLibrary(next);
    setLibrary(next);
  }, []);

  const rememberPlace = useCallback(
    (place: { label: string; lat: number; lng: number }) => {
      const next = rememberRecent(readRecentPlaces(), place);
      writeRecentPlaces(next);
      setRecent(next);
    },
    [],
  );

  return { library, recent, savePlace, saveLabel, forgetPlace, rememberPlace };
}
