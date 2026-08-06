"use client";

import { useQuery } from "@tanstack/react-query";

import { fetchHealth } from "@/services/api/health";

export function useHealth(enabled = false) {
  return useQuery({
    queryKey: ["platform", "health"],
    queryFn: fetchHealth,
    enabled,
    retry: false,
  });
}
