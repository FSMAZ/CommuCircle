"use client";

import { PanelHeader } from "@/components/app/app-ui";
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
      <PanelHeader
        eyebrow="Profile"
        title="How others see you"
        description="This card is what Captains and Circlers see when you match on a route."
      />

      <ProfileDetailCard person={person} />

      <ProfileCompletionBanner completion={profile.completion} />

      {profile.avatarUrl ? (
        <p className="text-center text-[11px] text-[var(--color-fg-muted)] lg:text-left">
          Photo stored securely ·{" "}
          {profile.emailVerified
            ? "Email verified"
            : "Verify email in settings"}
        </p>
      ) : null}

      <div className="rounded-[22px] bg-[var(--color-bg-elevated)] p-1 shadow-[0_14px_34px_-26px_rgba(2,40,24,0.45)] ring-1 ring-[var(--color-border)]">
        <MemberProfilePanel role="circler" onSaved={onSaved} />
      </div>
    </div>
  );
}
