import type { DeviceHint, MeResponse, NextStep } from "@/types/api";
import { routes } from "@/constants/routes";

const DEVICE_KEY = "cc_device_fp";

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

export function pathAfterAuth(me: MeResponse): string {
  if (me.nextStep === "none") {
    // After short onboarding, finish car/rider details before the dashboard.
    if (me.hasVehicle === false && me.setupCompleted) {
      return me.detailsSetupCompleted
        ? routes.riderDashboard
        : routes.detailsSetup;
    }
    if (me.hasVehicle === true && me.setupCompleted) {
      return me.detailsSetupCompleted
        ? routes.driverDashboard
        : routes.detailsSetup;
    }
    return routes.onboardingReady;
  }
  if (me.nextStep === "rider_setup") {
    return me.detailsSetupCompleted
      ? routes.riderDashboard
      : routes.detailsSetup;
  }
  if (me.nextStep === "driver_setup") {
    return me.detailsSetupCompleted
      ? routes.driverDashboard
      : routes.detailsSetup;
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
