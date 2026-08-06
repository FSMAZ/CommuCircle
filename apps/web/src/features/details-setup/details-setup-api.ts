import { apiRequest } from "@/services/api/client";
import type { MeResponse } from "@/types/api";
import type { DriverVehicle } from "@/features/onboarding/types";

export type DetailsSetupDraft = {
  completed: boolean;
  hasVehicle: boolean | null;
  nic: string | null;
  avatarUrl?: string | null;
  reviewStatus?: string;
  phoneE164: string | null;
  phoneVerified: boolean;
  email: string;
  emailVerified: boolean;
  displayName: string;
  vehicles: DriverVehicle[];
};

export function fetchDetailsSetup() {
  return apiRequest<DetailsSetupDraft>("/v1/me/details-setup");
}

export function saveDetailsSetup(body: {
  nic?: string;
  avatarUrl?: string;
  vehicles?: DriverVehicle[];
}) {
  return apiRequest<DetailsSetupDraft>("/v1/me/details-setup", {
    method: "PATCH",
    body,
  });
}

export async function uploadSetupImage(file: File) {
  const { getPublicEnv } = await import("@/lib/env");
  const { getAccessToken } = await import("@/services/api/auth-tokens");
  const { NEXT_PUBLIC_API_BASE_URL } = getPublicEnv();
  const form = new FormData();
  form.append("file", file);
  const headers = new Headers();
  const access = getAccessToken();
  if (access) headers.set("Authorization", `Bearer ${access}`);
  const res = await fetch(`${NEXT_PUBLIC_API_BASE_URL}/v1/me/uploads`, {
    method: "POST",
    credentials: "include",
    headers,
    body: form,
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      (err as { message?: string; error?: { message?: string } })?.error
        ?.message ??
        (err as { message?: string })?.message ??
        "Upload failed",
    );
  }
  return res.json() as Promise<{ url: string }>;
}

export function completeDetailsSetup() {
  return apiRequest<MeResponse>("/v1/me/details-setup/complete", {
    method: "POST",
  });
}
