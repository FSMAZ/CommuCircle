"use client";

import { useEffect, useState } from "react";

import {
  getLaunchState,
  type LaunchState,
} from "@/config/launch";

/** Client hook — uses the same launch config as the API. */
export function useLaunchState(): LaunchState {
  const [state, setState] = useState<LaunchState>(() => getLaunchState());

  useEffect(() => {
    function tick() {
      setState(getLaunchState());
    }
    tick();
    const id = window.setInterval(tick, 1000);
    function onVisible() {
      if (document.visibilityState === "visible") tick();
    }
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);

  return state;
}

/** Prefer server `me.launch` when available; falls back to local config. */
export function resolveLaunchState(
  fromMe?: LaunchState | null,
): LaunchState {
  return fromMe ?? getLaunchState();
}

export function isProductLaunched(fromMe?: LaunchState | null): boolean {
  return resolveLaunchState(fromMe).launched;
}

export function isProductPreLaunch(fromMe?: LaunchState | null): boolean {
  return resolveLaunchState(fromMe).preLaunch;
}
