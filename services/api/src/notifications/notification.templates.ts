import {
  NotificationCategory,
  NotificationEventType,
  NotificationPriority,
  type NotificationCategory as Category,
  type NotificationEventType as EventType,
  type NotificationPriority as Priority,
} from "./notification.types";

type Template = {
  category: Category;
  priority: Priority;
  kind: string;
  href: (referenceId?: string) => string | null;
  title: (vars: Record<string, string>) => string;
  body: (vars: Record<string, string>) => string;
};

const templates: Partial<Record<EventType, Template>> = {
  [NotificationEventType.PHONE_VERIFIED]: {
    category: NotificationCategory.AUTH,
    priority: NotificationPriority.NORMAL,
    kind: "info",
    href: () => "/home",
    title: () => "Phone verified",
    body: () => "Your number is confirmed. You can continue in CommuCircle.",
  },
  [NotificationEventType.BOOKING_REQUESTED]: {
    category: NotificationCategory.BOOKINGS,
    priority: NotificationPriority.HIGH,
    kind: "seat_request",
    href: (id) => (id ? `/booking/inbox/${id}` : "/booking/inbox"),
    title: () => "New seat request",
    body: (v) =>
      `${v.actorName ?? "Someone"} wants a seat${v.place ? ` near ${v.place}` : ""}.`,
  },
  [NotificationEventType.BOOKING_ACCEPTED]: {
    category: NotificationCategory.BOOKINGS,
    priority: NotificationPriority.HIGH,
    kind: "ride_accepted",
    href: (id) => (id ? `/booking/${id}` : "/booking"),
    title: () => "Your ride request was accepted",
    body: (v) =>
      `${v.actorName ?? "The driver"} accepted${v.place ? `. Meet near ${v.place}` : ""}.`,
  },
  [NotificationEventType.BOOKING_DECLINED]: {
    category: NotificationCategory.BOOKINGS,
    priority: NotificationPriority.NORMAL,
    kind: "ride_declined",
    href: (id) => (id ? `/booking/${id}` : "/booking"),
    title: () => "Seat request declined",
    body: (v) =>
      `${v.actorName ?? "The driver"} declined this seat. Try another car nearby.`,
  },
  [NotificationEventType.BOOKING_CANCELLED]: {
    category: NotificationCategory.BOOKINGS,
    priority: NotificationPriority.HIGH,
    kind: "info",
    href: (id) => (id ? `/booking/${id}` : "/booking"),
    title: () => "Seat request cancelled",
    body: (v) =>
      `${v.actorName ?? "The other person"} cancelled this seat request.`,
  },
  [NotificationEventType.TRIP_STARTED]: {
    category: NotificationCategory.TRIPS,
    priority: NotificationPriority.HIGH,
    kind: "ride",
    href: () => "/trip",
    title: () => "Your trip has started",
    body: () => "The drive is underway. Open the trip to follow along.",
  },
  [NotificationEventType.TRIP_UPDATED]: {
    category: NotificationCategory.TRIPS,
    priority: NotificationPriority.NORMAL,
    kind: "ride",
    href: () => "/trip",
    title: () => "Trip updated",
    body: (v) => v.detail || "The trip status changed.",
  },
  [NotificationEventType.TRIP_COMPLETED]: {
    category: NotificationCategory.TRIPS,
    priority: NotificationPriority.HIGH,
    kind: "ride",
    href: () => "/trip",
    title: () => "Trip completed",
    body: () => "This commute has finished. Thank you for travelling together.",
  },
  [NotificationEventType.NEW_MESSAGE]: {
    category: NotificationCategory.MESSAGES,
    priority: NotificationPriority.HIGH,
    kind: "info",
    href: (id) => (id ? `/messages/r/${id}` : "/messages"),
    title: (v) => v.actorName || "New message",
    body: () => "You have a new message about your ride.",
  },
  [NotificationEventType.REWARD_EARNED]: {
    category: NotificationCategory.REWARDS,
    priority: NotificationPriority.LOW,
    kind: "info",
    href: () => "/rewards",
    title: () => "You earned points",
    body: (v) =>
      v.detail || "Points were added after a completed commute.",
  },
  [NotificationEventType.REFERRAL_JOINED]: {
    category: NotificationCategory.REFERRALS,
    priority: NotificationPriority.NORMAL,
    kind: "info",
    href: () => "/rewards",
    title: () => "Someone joined with your invite",
    body: () => "A new member used your referral code.",
  },
  [NotificationEventType.REFERRAL_QUALIFIED]: {
    category: NotificationCategory.REFERRALS,
    priority: NotificationPriority.NORMAL,
    kind: "info",
    href: () => "/rewards",
    title: () => "Referral qualified",
    body: () => "Someone you invited finished setup. Points are on the way.",
  },
  [NotificationEventType.REFERRAL_REWARDED]: {
    category: NotificationCategory.REFERRALS,
    priority: NotificationPriority.NORMAL,
    kind: "info",
    href: () => "/rewards",
    title: () => "Referral reward added",
    body: () => "Points from a referral were added to your balance.",
  },
  [NotificationEventType.ACCOUNT_UPDATED]: {
    category: NotificationCategory.ACCOUNT,
    priority: NotificationPriority.NORMAL,
    kind: "review",
    href: () => "/home",
    title: () => "New review",
    body: () => "Someone you travelled with left a review.",
  },
  [NotificationEventType.REPORT_STATUS_UPDATED]: {
    category: NotificationCategory.ACCOUNT,
    priority: NotificationPriority.HIGH,
    kind: "review",
    href: () => "/home",
    title: (v) => v.title || "Account update",
    body: (v) => v.detail || "There is an update on your driver profile.",
  },
};

export function renderNotification(
  type: EventType,
  vars: Record<string, string> = {},
  referenceId?: string,
) {
  const template = templates[type];
  if (!template) {
    return null;
  }
  return {
    category: template.category,
    priority: template.priority,
    kind: template.kind,
    href: template.href(referenceId),
    title: template.title(vars),
    body: template.body(vars),
  };
}
