"use client";

import { MemberProfilePanel } from "@/features/profile/member-profile-panel";
import {
  ProfileDetailCard,
  type PersonCard,
} from "@/features/profile/profile-detail-card";
import { ProfileCompletionBanner } from "@/features/profile/profile-completion-banner";
import type { UnifiedProfile } from "@/features/profile/profile-api";
type MemberProfileTabProps = {
  profile: UnifiedProfile;
  onSaved?: () => void;
};

/** Dashboard profile tab — preview card + full editable profile. */
export function MemberProfileTab({ profile, onSaved }: MemberProfileTabProps) {
  const person: PersonCard = {
    accountId: profile.accountId,
    displayName: profile.displayName,
    avatarUrl: profile.avatarUrl,
    role: profile.hasVehicle ? "captain" : "circler",
    persona: profile.persona,
    nicOnFile: Boolean(profile.nic),
    phoneVerified: profile.phoneVerified,
    homeArea: profile.homeArea,
    workArea: profile.workArea,
    memberSince: profile.setupCompletedAt,
    photos: profile.avatarUrl ? [profile.avatarUrl] : [],
  };

  return (
    <div className="flex w-full flex-col gap-5 pb-6">
      <header className="text-center lg:text-left">
        <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--color-brand)]">
          Profile
        </p>
        <h2 className="mt-1 font-[family-name:var(--font-display)] text-[1.45rem] font-semibold tracking-[-0.03em]">
          Your CommuCircle identity
        </h2>
        <p className="mt-1.5 text-[13px] text-[var(--color-fg-muted)]">
          What Captains and Circlers see when you match on a corridor.
        </p>
      </header>

      <ProfileDetailCard person={person} />

      <ProfileCompletionBanner completion={profile.completion} />

      {profile.avatarUrl ? (
        <p className="text-center text-[11px] text-[var(--color-fg-muted)] lg:text-left">
          Photo stored securely · {profile.emailVerified ? "Email verified" : "Verify email in settings"}
        </p>
      ) : null}

      <div className="rounded-[20px] border border-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] p-1">
        <MemberProfilePanel
          role="circler"
          onSaved={onSaved}
        />
      </div>
    </div>
  );
}
