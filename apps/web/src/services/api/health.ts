import { apiRequest } from "@/services/api/client";
import type { HealthResponse } from "@/types/api";

/** Platform health probe, Epic 00 contract. */
export function fetchHealth() {
  return apiRequest<HealthResponse>("/v1/health");
}
