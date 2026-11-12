import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { ReviewStatus } from "@prisma/client";

import {
  captainSubmissionFingerprint,
  mergeCaptainVehicleArrays,
  normalizeCaptainVehicles,
  resolveCaptainReviewUpdate,
  validateCaptainSetup,
} from "./captain-setup";
import { buildCaptainPatchPreview } from "../me/captain-setup.controller";

const completeVehicle = {
  id: "v1",
  brand: "Toyota",
  model: "Corolla",
  color: "White",
  registrationNumber: "LEA-1234",
  seatsAvailable: 3,
  photos: ["/uploads/a.jpg", "/uploads/b.jpg"],
};

describe("validateCaptainSetup", () => {
  it("rejects incomplete captain setup", () => {
    assert.equal(
      validateCaptainSetup({
        nic: "3520212345671",
        avatarUrl: "/uploads/face.jpg",
        vehicles: [{ ...completeVehicle, photos: [] }],
      }),
      "Add at least 2 photos for each vehicle.",
    );
  });

  it("accepts valid captain setup", () => {
    assert.equal(
      validateCaptainSetup({
        nic: "3520212345671",
        avatarUrl: "/uploads/face.jpg",
        vehicles: [completeVehicle],
      }),
      null,
    );
  });
});

describe("mergeCaptainVehicleArrays", () => {
  it("preserves existing vehicle photos when patch omits them", () => {
    const merged = mergeCaptainVehicleArrays(
      [{ ...completeVehicle }],
      [{ id: "v1", brand: "Honda", model: "City" }],
    );
    assert.equal(merged[0]?.brand, "Honda");
    assert.deepEqual(merged[0]?.photos, completeVehicle.photos);
  });
});

describe("resolveCaptainReviewUpdate", () => {
  const draft = {
    nic: "3520212345671",
    avatarUrl: "/uploads/face.jpg",
    vehicles: [completeVehicle],
  };
  const fingerprint = captainSubmissionFingerprint(draft);

  it("keeps approved status when submission unchanged", () => {
    assert.deepEqual(
      resolveCaptainReviewUpdate({
        currentReviewStatus: ReviewStatus.approved,
        hasVehicle: true,
        previousFingerprint: fingerprint,
        nextFingerprint: fingerprint,
      }),
      {},
    );
  });

  it("requires review for first-time captain submission", () => {
    const update = resolveCaptainReviewUpdate({
      currentReviewStatus: ReviewStatus.not_required,
      hasVehicle: null,
      previousFingerprint: null,
      nextFingerprint: fingerprint,
    });
    assert.equal(update.reviewStatus, ReviewStatus.pending);
  });

  it("requires review when approved captain changes vehicle data", () => {
    const changed = captainSubmissionFingerprint({
      ...draft,
      vehicles: [{ ...completeVehicle, registrationNumber: "NEW-999" }],
    });
    const update = resolveCaptainReviewUpdate({
      currentReviewStatus: ReviewStatus.approved,
      hasVehicle: true,
      previousFingerprint: fingerprint,
      nextFingerprint: changed,
    });
    assert.equal(update.reviewStatus, ReviewStatus.pending);
  });
});

describe("buildCaptainPatchPreview", () => {
  it("does not set hasVehicle during partial patch", () => {
    const preview = buildCaptainPatchPreview(
      { driverData: { vehicles: [completeVehicle] }, driverSetupStep: null },
      { step: "captain_photos", vehicles: [{ id: "v1", photos: ["/a", "/b"] }] },
    );
    assert.equal("hasVehicle" in preview, false);
    const vehicles = (preview.driverData as { vehicles: typeof completeVehicle[] })
      .vehicles;
    assert.equal(vehicles[0]?.brand, "Toyota");
  });
});

describe("normalizeCaptainVehicles", () => {
  it("reads legacy top-level driverData as primary vehicle", () => {
    const vehicles = normalizeCaptainVehicles({
      brand: "Toyota",
      model: "Corolla",
      registrationNumber: "ABC-1",
    });
    assert.equal(vehicles.length, 1);
    assert.equal(vehicles[0]?.brand, "Toyota");
  });
});

describe("Captain activation rules", () => {
  it("incomplete setup should fail validation before activation", () => {
    assert.notEqual(
      validateCaptainSetup({
        nic: null,
        avatarUrl: null,
        vehicles: [],
      }),
      null,
    );
  });
});
