export const NotificationCategory = {
  AUTH: "AUTH",
  RIDES: "RIDES",
  BOOKINGS: "BOOKINGS",
  TRIPS: "TRIPS",
  MESSAGES: "MESSAGES",
  PAYMENTS: "PAYMENTS",
  REWARDS: "REWARDS",
  REFERRALS: "REFERRALS",
  SAFETY: "SAFETY",
  PREMIUM: "PREMIUM",
  ACCOUNT: "ACCOUNT",
  SUPPORT: "SUPPORT",
  SYSTEM: "SYSTEM",
} as const;

export type NotificationCategory =
  (typeof NotificationCategory)[keyof typeof NotificationCategory];

export const NotificationPriority = {
  LOW: "LOW",
  NORMAL: "NORMAL",
  HIGH: "HIGH",
  CRITICAL: "CRITICAL",
} as const;

export type NotificationPriority =
  (typeof NotificationPriority)[keyof typeof NotificationPriority];

export const NotificationEventType = {
  PHONE_VERIFICATION_REQUIRED: "PHONE_VERIFICATION_REQUIRED",
  PHONE_VERIFIED: "PHONE_VERIFIED",
  LOGIN_ALERT: "LOGIN_ALERT",
  SECURITY_ALERT: "SECURITY_ALERT",
  NEW_RIDE_MATCH: "NEW_RIDE_MATCH",
  RIDE_UPDATED: "RIDE_UPDATED",
  RIDE_UNAVAILABLE: "RIDE_UNAVAILABLE",
  BOOKING_REQUESTED: "BOOKING_REQUESTED",
  BOOKING_ACCEPTED: "BOOKING_ACCEPTED",
  BOOKING_DECLINED: "BOOKING_DECLINED",
  BOOKING_CANCELLED: "BOOKING_CANCELLED",
  BOOKING_EXPIRED: "BOOKING_EXPIRED",
  BOOKING_UPDATED: "BOOKING_UPDATED",
  TRIP_STARTING_SOON: "TRIP_STARTING_SOON",
  TRIP_STARTED: "TRIP_STARTED",
  DRIVER_APPROACHING: "DRIVER_APPROACHING",
  STOP_REACHED: "STOP_REACHED",
  TRIP_UPDATED: "TRIP_UPDATED",
  TRIP_COMPLETED: "TRIP_COMPLETED",
  TRIP_CANCELLED: "TRIP_CANCELLED",
  LIVE_LOCATION_UNAVAILABLE: "LIVE_LOCATION_UNAVAILABLE",
  NEW_MESSAGE: "NEW_MESSAGE",
  CONVERSATION_UPDATED: "CONVERSATION_UPDATED",
  PAYMENT_REQUIRED: "PAYMENT_REQUIRED",
  PAYMENT_PROCESSING: "PAYMENT_PROCESSING",
  PAYMENT_SUCCEEDED: "PAYMENT_SUCCEEDED",
  PAYMENT_FAILED: "PAYMENT_FAILED",
  PAYMENT_UPDATED: "PAYMENT_UPDATED",
  REFUND_STARTED: "REFUND_STARTED",
  REFUND_COMPLETED: "REFUND_COMPLETED",
  REFUND_FAILED: "REFUND_FAILED",
  ESCROW_HELD: "ESCROW_HELD",
  ESCROW_RELEASED: "ESCROW_RELEASED",
  DRIVER_EARNING_UPDATED: "DRIVER_EARNING_UPDATED",
  PAYOUT_UPDATED: "PAYOUT_UPDATED",
  REWARD_EARNED: "REWARD_EARNED",
  ACHIEVEMENT_UNLOCKED: "ACHIEVEMENT_UNLOCKED",
  LEADERBOARD_UPDATE: "LEADERBOARD_UPDATE",
  REFERRAL_JOINED: "REFERRAL_JOINED",
  REFERRAL_QUALIFIED: "REFERRAL_QUALIFIED",
  REFERRAL_REWARDED: "REFERRAL_REWARDED",
  SAFETY_ALERT: "SAFETY_ALERT",
  REPORT_STATUS_UPDATED: "REPORT_STATUS_UPDATED",
  BLOCK_STATUS_UPDATED: "BLOCK_STATUS_UPDATED",
  PREMIUM_ACTIVATED: "PREMIUM_ACTIVATED",
  PREMIUM_EXPIRING: "PREMIUM_EXPIRING",
  PREMIUM_EXPIRED: "PREMIUM_EXPIRED",
  PREMIUM_FEATURE_UNLOCKED: "PREMIUM_FEATURE_UNLOCKED",
  ACCOUNT_CREATED: "ACCOUNT_CREATED",
  ACCOUNT_UPDATED: "ACCOUNT_UPDATED",
  SESSION_SECURITY_ALERT: "SESSION_SECURITY_ALERT",
  SUPPORT_REQUEST_UPDATED: "SUPPORT_REQUEST_UPDATED",
} as const;

export type NotificationEventType =
  (typeof NotificationEventType)[keyof typeof NotificationEventType];

export const PreferenceCategory = {
  Messages: "MESSAGES",
  Bookings: "BOOKINGS",
  Trips: "TRIPS",
  Payments: "PAYMENTS",
  Rewards: "REWARDS",
  Safety: "SAFETY",
  Premium: "PREMIUM",
  System: "SYSTEM",
} as const;

export type PreferenceCategory =
  (typeof PreferenceCategory)[keyof typeof PreferenceCategory];

/** Types with a real backend state transition wired in this release. */
export const CONNECTED_NOTIFICATION_TYPES = [
  NotificationEventType.PHONE_VERIFIED,
  NotificationEventType.BOOKING_REQUESTED,
  NotificationEventType.BOOKING_ACCEPTED,
  NotificationEventType.BOOKING_DECLINED,
  NotificationEventType.BOOKING_CANCELLED,
  NotificationEventType.TRIP_STARTED,
  NotificationEventType.TRIP_UPDATED,
  NotificationEventType.TRIP_COMPLETED,
  NotificationEventType.NEW_MESSAGE,
  NotificationEventType.REWARD_EARNED,
  NotificationEventType.REFERRAL_JOINED,
  NotificationEventType.REFERRAL_QUALIFIED,
  NotificationEventType.REFERRAL_REWARDED,
  NotificationEventType.REPORT_STATUS_UPDATED,
  NotificationEventType.ACCOUNT_UPDATED,
] as const;

export const MANDATORY_NOTIFICATION_TYPES = new Set<NotificationEventType>([
  NotificationEventType.SAFETY_ALERT,
  NotificationEventType.SECURITY_ALERT,
]);

export function preferenceBucket(
  category: NotificationCategory,
): PreferenceCategory {
  switch (category) {
    case NotificationCategory.MESSAGES:
      return PreferenceCategory.Messages;
    case NotificationCategory.BOOKINGS:
    case NotificationCategory.RIDES:
      return PreferenceCategory.Bookings;
    case NotificationCategory.TRIPS:
      return PreferenceCategory.Trips;
    case NotificationCategory.PAYMENTS:
      return PreferenceCategory.Payments;
    case NotificationCategory.REWARDS:
    case NotificationCategory.REFERRALS:
      return PreferenceCategory.Rewards;
    case NotificationCategory.SAFETY:
      return PreferenceCategory.Safety;
    case NotificationCategory.PREMIUM:
      return PreferenceCategory.Premium;
    default:
      return PreferenceCategory.System;
  }
}

export function androidChannelId(category: NotificationCategory): string {
  switch (category) {
    case NotificationCategory.BOOKINGS:
    case NotificationCategory.RIDES:
    case NotificationCategory.TRIPS:
      return "commucircle_rides";
    case NotificationCategory.MESSAGES:
      return "commucircle_messages";
    case NotificationCategory.PAYMENTS:
      return "commucircle_payments";
    case NotificationCategory.SAFETY:
      return "commucircle_safety";
    default:
      return "commucircle_system";
  }
}
