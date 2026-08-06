/**
 * In local/dev (console mail, no real SMS), return the OTP so the app can
 * continue. Never expose codes in production.
 */
export function shouldExposeDevOtp(): boolean {
  if (process.env.NODE_ENV === "production") return false;
  const adapter = process.env.MAIL_ADAPTER ?? "console";
  if (adapter === "console") return true;
  if (process.env.OTP_DEV_FIXED && /^\d{6}$/.test(process.env.OTP_DEV_FIXED)) {
    return true;
  }
  return false;
}

export function challengeIssuedPayload(
  destinationMasked: string,
  otp: string,
) {
  return {
    destinationMasked,
    expiresIn: 600,
    resendAvailableIn: 30,
    ...(shouldExposeDevOtp()
      ? {
          devCode: otp,
          delivery: "dev" as const,
          hint: `Local mode: use code ${otp}. SMS/email is not sent yet.`,
        }
      : { delivery: "live" as const }),
  };
}
