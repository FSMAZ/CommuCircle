/**
 * Post-ride feedback / report categories a rider can flag about a captain or
 * the ride. Kept as stable ids + labels so we can aggregate later without a
 * schema change (submitted through the existing /v1/me/reports endpoint).
 */
export type FeedbackCategory = {
  id: string;
  label: string;
};

export const FEEDBACK_CATEGORIES: FeedbackCategory[] = [
  { id: "dirty_car", label: "Dirty car" },
  { id: "picked_someone_else", label: "Picked someone else" },
  { id: "over_speeding", label: "Over speeding" },
  { id: "uncomfortable_ride", label: "Uncomfortable ride" },
  { id: "poor_behaviour", label: "Poor behaviour" },
  { id: "phone_while_driving", label: "Using phone while driving" },
  { id: "ac_problem", label: "AC problem" },
  { id: "mechanical_issue", label: "Mechanical issue" },
  { id: "late_arrival", label: "Late arrival" },
];

export function feedbackLabel(id: string): string {
  return FEEDBACK_CATEGORIES.find((c) => c.id === id)?.label ?? id;
}
