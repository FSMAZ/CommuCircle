import type { DeviceHint, MeResponse, NextStep } from "@/types/api";
import { routes } from "@/constants/routes";
import { pathAfterOnboardingComplete } from "@/features/launch/launch-routing";

const DEVICE_KEY = "cc_device_fp";
const RETURN_PATH_KEY = "cc_auth_return";

/**
 * Same-origin relative return path only (blocks open redirects).
 * Used after sign-in/sign-up so careers Apply can resume the job form.
 */
export function safeReturnPath(raw: string | null | undefined): string | null {
  if (!raw) return null;
  let decoded = raw;
  try {
    decoded = decodeURIComponent(raw);
  } catch {
    return null;
  }
  if (!decoded.startsWith("/")) return null;
  if (decoded.startsWith("//")) return null;
  if (decoded.includes("://")) return null;
  if (decoded.includes("\\")) return null;
  if (decoded.length > 512) return null;
  return decoded;
}

/** Persist return path across verify-email / consents hard gates. */
export function rememberReturnPath(raw: string | null | undefined): void {
  if (typeof window === "undefined") return;
  const path = safeReturnPath(raw);
  if (!path) {
    window.sessionStorage.removeItem(RETURN_PATH_KEY);
    return;
  }
  window.sessionStorage.setItem(RETURN_PATH_KEY, path);
}

export function consumeReturnPath(): string | null {
  if (typeof window === "undefined") return null;
  const path = safeReturnPath(window.sessionStorage.getItem(RETURN_PATH_KEY));
  if (path) window.sessionStorage.removeItem(RETURN_PATH_KEY);
  return path;
}

export function peekReturnPath(): string | null {
  if (typeof window === "undefined") return null;
  return safeReturnPath(window.sessionStorage.getItem(RETURN_PATH_KEY));
}

export function pathForNextStep(nextStep: NextStep): string {
  switch (nextStep) {
    case "verify_email":
      return routes.onboardingVerifyEmail;
    case "verify_phone":
      return routes.onboardingSetup;
    case "accept_consents":
      return routes.onboardingConsents;
    case "product_onboarding":
      return routes.onboardingSetup;
    case "weekly_schedule":
      return routes.weeklySchedule;
    case "driver_setup":
      return routes.onboardingDriver;
    case "rider_setup":
      return routes.riderDashboard;
    case "none":
      return routes.onboardingReady;
    default:
      return routes.onboardingReady;
  }
}

export function pathAfterAuth(
  me: MeResponse,
  returnTo?: string | null,
): string {
  const fromArg = safeReturnPath(returnTo);
  if (fromArg) rememberReturnPath(fromArg);
  const next = fromArg ?? peekReturnPath();

  // Hard gates always win — never skip email/consents for a return URL
  // (careers apply, etc.). After these, resume the original destination.
  if (me.nextStep === "verify_email" || me.nextStep === "accept_consents") {
    return pathForNextStep(me.nextStep);
  }

  if (next) {
    consumeReturnPath();
    return next;
  }

  if (me.nextStep === "none") {
    if (me.setupCompleted) {
      return pathAfterOnboardingComplete(me);
    }
    return routes.onboardingReady;
  }
  if (me.nextStep === "rider_setup") {
    return routes.riderDashboard;
  }
  if (me.nextStep === "driver_setup") {
    return routes.driverDashboard;
  }
  return pathForNextStep(me.nextStep);
}

export function getDeviceHint(): DeviceHint {
  if (typeof window === "undefined") return {};

  let fingerprint = window.localStorage.getItem(DEVICE_KEY);
  if (!fingerprint) {
    fingerprint = crypto.randomUUID();
    window.localStorage.setItem(DEVICE_KEY, fingerprint);
  }

  return {
    fingerprint,
    label: guessDeviceLabel(),
    userAgent: navigator.userAgent,
  };
}

function guessDeviceLabel() {
  const ua = navigator.userAgent;
  if (/iPhone|iPad/i.test(ua)) return "Apple device";
  if (/Android/i.test(ua)) return "Android device";
  if (/Mac/i.test(ua)) return "Mac";
  if (/Windows/i.test(ua)) return "Windows PC";
  return "This device";
}

/**
 * Sign-in URL that brings the person back to the page they were on, so a
 * link from the website into the dashboard still lands in the right place.
 */
export function signInReturningHere(): string {
  if (typeof window === "undefined") return routes.signIn;
  const here = `${window.location.pathname}${window.location.search}`;
  const path = safeReturnPath(here);
  return path && path !== "/"
    ? `${routes.signIn}?next=${encodeURIComponent(path)}`
    : routes.signIn;
}
