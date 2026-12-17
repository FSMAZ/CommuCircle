"use client";

import {
  Bell,
  ChevronRight,
  HelpCircle,
  LogOut,
  Shield,
  Smartphone,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";

import { PanelHeader } from "@/components/app/app-ui";
import { routes } from "@/constants/routes";
import { PAYMENT_METHODS, type PaymentMethodId } from "@/constants/roles";
import { logoutAccount } from "@/features/auth/api";
import type { UnifiedProfile } from "@/features/profile/profile-api";

const SETTINGS_KEY = "cc_member_settings_v1";

type MemberSettings = {
  rideAlerts: boolean;
  chatAlerts: boolean;
  marketingEmail: boolean;
};

const DEFAULT_SETTINGS: MemberSettings = {
  rideAlerts: true,
  chatAlerts: true,
  marketingEmail: false,
};

function loadSettings(): MemberSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = window.localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function saveSettings(next: MemberSettings) {
  try {
    window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
  } catch {
    /* ignore */
  }
}

type MemberSettingsPanelProps = {
  profile: UnifiedProfile;
};

export function MemberSettingsPanel({ profile }: MemberSettingsPanelProps) {
  const router = useRouter();
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [loggingOut, setLoggingOut] = useState(false);

  useEffect(() => {
    setSettings(loadSettings());
  }, []);

  function patch(partial: Partial<MemberSettings>) {
    setSettings((prev) => {
      const next = { ...prev, ...partial };
      saveSettings(next);
      return next;
    });
  }

  const payMethod =
    (profile.paymentPrefs as { method?: PaymentMethodId } | null)?.method ??
    "cash";
  const payLabel =
    PAYMENT_METHODS.find((p) => p.id === payMethod)?.label ?? "Cash";

  async function onLogout() {
    setLoggingOut(true);
    try {
      await logoutAccount();
      router.replace(routes.signIn);
    } finally {
      setLoggingOut(false);
    }
  }

  return (
    <div className="flex w-full flex-col gap-5 pb-6">
      <PanelHeader
        eyebrow="Settings"
        title="Account settings"
        description="Notifications, payments and account security."
      />

      <SettingsSection title="Notifications" icon={Bell}>
        <ToggleRow
          label="Ride & seat updates"
          hint="When a Captain accepts or your pickup changes"
          checked={settings.rideAlerts}
          onChange={(v) => patch({ rideAlerts: v })}
        />
        <ToggleRow
          label="Chat messages"
          hint="New messages in active seat conversations"
          checked={settings.chatAlerts}
          onChange={(v) => patch({ chatAlerts: v })}
        />
        <ToggleRow
          label="Product updates"
          hint="Occasional tips — no spam"
          checked={settings.marketingEmail}
          onChange={(v) => patch({ marketingEmail: v })}
        />
      </SettingsSection>

      <SettingsSection title="Account" icon={Smartphone}>
        <InfoRow label="Email" value={profile.email} />
        <InfoRow
          label="Phone"
          value={
            profile.phoneE164
              ? `${profile.phoneVerified ? "✓ " : ""}${profile.phoneE164}`
              : "Not added"
          }
        />
        <InfoRow
          label="Role"
          value={profile.hasVehicle ? "Captain" : "Circler"}
        />
      </SettingsSection>

      <SettingsSection title="Payments" icon={Wallet}>
        <InfoRow label="Default method" value={payLabel} />
        <p className="px-1 text-[12px] text-[var(--color-fg-muted)]">
          Change payment details in Profile → Payment section.
        </p>
      </SettingsSection>

      <SettingsSection title="Security & legal" icon={Shield}>
        <LinkRow href={routes.privacy} label="Privacy policy" />
        <LinkRow href={routes.terms} label="Terms of service" />
        <LinkRow href={routes.safety} label="Safety & trust" />
        <LinkRow href={routes.guidelines} label="Community guidelines" />
        <div className="rounded-[14px] bg-[color-mix(in_srgb,var(--cc-color-3)_8%,transparent)] px-3.5 py-3 text-[12.5px] leading-relaxed text-[var(--color-fg-secondary)]">
          Your CNIC, phone, and chat are protected — only matched members see
          contact details after a seat is accepted. Messages are rate-limited
          and encrypted in transit (HTTPS + WSS).
        </div>
      </SettingsSection>

      <SettingsSection title="Support" icon={HelpCircle}>
        <LinkRow href={routes.contact} label="Help & contact" />
        <LinkRow href={routes.faq} label="FAQ" />
      </SettingsSection>

      <button
        type="button"
        className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-[#fbe9e9] text-[15px] font-semibold text-[#a12b2b] transition-colors hover:bg-[#f6d6d6] disabled:opacity-60"
        disabled={loggingOut}
        onClick={() => void onLogout()}
      >
        <LogOut className="size-4" />
        {loggingOut ? "Signing out…" : "Sign out"}
      </button>
    </div>
  );
}

function SettingsSection({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon: typeof Bell;
  children: ReactNode;
}) {
  return (
    <section className="rounded-[22px] bg-[var(--color-bg-elevated)] p-4 shadow-[0_14px_34px_-26px_rgba(2,40,24,0.45)] ring-1 ring-[var(--color-border)]">
      <p className="mb-3.5 flex items-center gap-2.5 font-[family-name:var(--font-display)] text-[15px] font-bold text-[var(--cc-color-1)]">
        <span className="grid size-8 place-items-center rounded-xl bg-[color-mix(in_srgb,var(--cc-color-3)_12%,transparent)] text-[var(--cc-color-3)]">
          <Icon className="size-4" />
        </span>
        {title}
      </p>
      <div className="flex flex-col gap-2.5">{children}</div>
    </section>
  );
}

function ToggleRow({
  label,
  hint,
  checked,
  onChange,
}: {
  label: string;
  hint: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return (
    <div className="flex items-center justify-between gap-3">
      <div className="min-w-0">
        <p className="text-[14px] font-medium">{label}</p>
        <p className="text-[12px] text-[var(--color-fg-muted)]">{hint}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        onClick={() => onChange(!checked)}
        className={[
          "relative h-7 w-12 shrink-0 rounded-full transition",
          checked
            ? "bg-[var(--cc-color-3)]"
            : "bg-[color-mix(in_srgb,var(--color-fg)_15%,transparent)]",
        ].join(" ")}
      >
        <span
          className={[
            "absolute top-0.5 size-6 rounded-full bg-white shadow transition",
            checked ? "left-[22px]" : "left-0.5",
          ].join(" ")}
        />
      </button>
    </div>
  );
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-[14px] bg-[var(--color-bg-muted)] px-3.5 py-3">
      <span className="text-[13px] text-[var(--color-fg-muted)]">{label}</span>
      <span className="truncate text-[14px] font-medium">{value}</span>
    </div>
  );
}

function LinkRow({ href, label }: { href: string; label: string }) {
  return (
    <Link
      href={href}
      className="group flex items-center justify-between gap-2 rounded-[14px] bg-[var(--color-bg-muted)] px-3.5 py-3 text-[14px] font-medium transition-colors hover:bg-[color-mix(in_srgb,var(--cc-color-3)_10%,transparent)]"
    >
      {label}
      <ChevronRight className="size-4 text-[var(--color-fg-muted)] transition-transform group-hover:translate-x-0.5" />
    </Link>
  );
}
