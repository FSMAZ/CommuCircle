import { BadRequestException } from "@nestjs/common";
import { CommuteTripStatus, type CommuteTrip } from "@prisma/client";

export type TripTransitionTarget = CommuteTripStatus;

const ALLOWED: Record<CommuteTripStatus, CommuteTripStatus[]> = {
  [CommuteTripStatus.active]: [
    CommuteTripStatus.paused,
    CommuteTripStatus.finished,
  ],
  [CommuteTripStatus.paused]: [
    CommuteTripStatus.active,
    CommuteTripStatus.finished,
  ],
  [CommuteTripStatus.finished]: [],
};

export function assertTripTransition(
  current: CommuteTripStatus,
  next: CommuteTripStatus,
) {
  if (current === next) return;
  if (!ALLOWED[current]?.includes(next)) {
    throw new BadRequestException({
      code: "INVALID_TRIP_TRANSITION",
      message: `Cannot move trip from ${current} to ${next}.`,
    });
  }
}

export type StartTripDecision =
  | { action: "create" }
  | { action: "return_existing"; trip: CommuteTrip }
  | { action: "reject"; code: string; message: string };

/**
 * Idempotent start rules for one driver trip per route per service day.
 */
export function evaluateStartTrip(input: {
  existingOpen: CommuteTrip | null;
  existingSame: CommuteTrip | null;
}): StartTripDecision {
  if (input.existingSame?.status === CommuteTripStatus.finished) {
    return {
      action: "reject",
      code: "TRIP_ALREADY_FINISHED",
      message: "This route was already finished today.",
    };
  }
  if (
    input.existingSame &&
    (input.existingSame.status === CommuteTripStatus.active ||
      input.existingSame.status === CommuteTripStatus.paused)
  ) {
    return { action: "return_existing", trip: input.existingSame };
  }
  if (
    input.existingOpen &&
    input.existingOpen.dailyRouteId !== input.existingSame?.dailyRouteId
  ) {
    return {
      action: "reject",
      code: "TRIP_ALREADY_OPEN",
      message: "You already have an open trip today. Finish it first.",
    };
  }
  if (
    input.existingOpen &&
    !input.existingSame &&
    input.existingOpen.status !== CommuteTripStatus.finished
  ) {
    return {
      action: "reject",
      code: "TRIP_ALREADY_OPEN",
      message: "You already have an open trip today. Finish it first.",
    };
  }
  return { action: "create" };
}

export function assertPauseTrip(trip: Pick<CommuteTrip, "status">) {
  if (trip.status !== CommuteTripStatus.active) {
    throw new BadRequestException({
      code: "TRIP_NOT_ACTIVE",
      message: "Only an active trip can be paused.",
    });
  }
}

export function assertResumeTrip(trip: Pick<CommuteTrip, "status">) {
  if (trip.status !== CommuteTripStatus.paused) {
    throw new BadRequestException({
      code: "TRIP_NOT_PAUSED",
      message: "Only a paused trip can be resumed.",
    });
  }
}

export function assertFinishTrip(trip: Pick<CommuteTrip, "status">) {
  if (
    trip.status !== CommuteTripStatus.active &&
    trip.status !== CommuteTripStatus.paused
  ) {
    throw new BadRequestException({
      code: "TRIP_NOT_OPENABLE",
      message: "This trip is already finished.",
    });
  }
}
