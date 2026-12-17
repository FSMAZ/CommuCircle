"use client";

import { Button } from "@commucircle/ui";
import Script from "next/script";
import { useEffect, useRef, useState } from "react";

import { getPublicEnv } from "@/lib/env";

type GoogleButtonProps = {
  onCredential: (idToken: string) => void | Promise<void>;
  label?: string;
  disabled?: boolean;
  /** Change this after the rider fixes the problem so the old message goes away. */
  resetSignal?: string | number | boolean;
};

type GoogleIdentity = {
  accounts: {
    id: {
      initialize: (config: {
        client_id: string;
        callback: (response: { credential: string }) => void;
        auto_select?: boolean;
        cancel_on_tap_outside?: boolean;
        use_fedcm_for_prompt?: boolean;
        ux_mode?: "popup" | "redirect";
      }) => void;
      renderButton: (
        parent: HTMLElement,
        options: Record<string, unknown>,
      ) => void;
    };
  };
};

function getGoogleIdentity(): GoogleIdentity | undefined {
  return (window as unknown as { google?: GoogleIdentity }).google;
}

function buttonWidthFor(host: HTMLElement) {
  return Math.min(400, Math.max(240, Math.floor(host.clientWidth || 320)));
}

export function GoogleAuthButton({
  onCredential,
  label = "Continue with Google",
  disabled,
  resetSignal,
}: GoogleButtonProps) {
  const clientId = getPublicEnv().NEXT_PUBLIC_GOOGLE_CLIENT_ID?.trim();
  const hostRef = useRef<HTMLDivElement>(null);
  const paintedWidthRef = useRef(0);
  const onCredentialRef = useRef(onCredential);
  onCredentialRef.current = onCredential;
  const [busy, setBusy] = useState(false);
  const [scriptReady, setScriptReady] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setInitError(null);
  }, [resetSignal]);

  useEffect(() => {
    const gsi = getGoogleIdentity();
    const host = hostRef.current;
    if (!clientId || !scriptReady || !gsi || !host) return;

    let cancelled = false;
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;

    try {
      gsi.accounts.id.initialize({
        client_id: clientId,
        ux_mode: "popup",
        auto_select: false,
        cancel_on_tap_outside: true,
        // FedCM One Tap is flaky locally; button click path doesn't need it
        use_fedcm_for_prompt: false,
        callback: (response) => {
          const credential = response.credential;
          if (!credential) {
            setInitError("Google didn’t return a sign-in token. Try again.");
            return;
          }
          setBusy(true);
          setInitError(null);
          void Promise.resolve(onCredentialRef.current(credential))
            .catch((err: unknown) => {
              setInitError(
                err instanceof Error
                  ? err.message
                  : "Google sign-in didn’t work.",
              );
            })
            .finally(() => setBusy(false));
        },
      });

      const paint = (force = false) => {
        const el = hostRef.current;
        if (!el || cancelled) return;
        const width = buttonWidthFor(el);
        // Hover on Google's iframe often nudges layout by 1–2px. Re-painting
        // on that flicker destroys the button and looks like a glitch.
        if (
          !force &&
          paintedWidthRef.current > 0 &&
          Math.abs(width - paintedWidthRef.current) < 8
        ) {
          return;
        }
        paintedWidthRef.current = width;
        el.innerHTML = "";
        gsi.accounts.id.renderButton(el, {
          type: "standard",
          theme: "outline",
          size: "large",
          text: "continue_with",
          shape: "rectangular",
          logo_alignment: "left",
          width,
        });
      };

      paint(true);
      const ro = new ResizeObserver(() => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => paint(false), 120);
      });
      ro.observe(host);
      return () => {
        cancelled = true;
        clearTimeout(resizeTimer);
        ro.disconnect();
      };
    } catch {
      setInitError("Couldn’t start Google sign-in. Refresh and try again.");
    }
  }, [clientId, scriptReady]);

  if (!clientId) {
    return (
      <Button
        type="button"
        variant="secondary"
        size="lg"
        className="w-full"
        disabled
      >
        Google coming soon
      </Button>
    );
  }

  return (
    <div className="flex w-full flex-col gap-2">
      <Script
        src="https://accounts.google.com/gsi/client"
        strategy="afterInteractive"
        onLoad={() => setScriptReady(true)}
        onError={() =>
          setInitError(
            "Google script blocked. Check ad-blockers and try again.",
          )
        }
      />

      {/* Clickable Google Identity button (not One Tap prompt) */}
      <div
        className={[
          "relative flex min-h-12 w-full items-center justify-center rounded-[14px]",
          disabled || busy ? "pointer-events-none opacity-60" : "",
        ].join(" ")}
      >
        {!scriptReady || !mounted ? (
          <Button
            type="button"
            variant="secondary"
            size="lg"
            className="w-full"
            disabled
          >
            Loading Google…
          </Button>
        ) : null}
        <div
          ref={hostRef}
          className="flex w-full justify-center [&_iframe]:!max-w-full"
          aria-label={label}
        />
      </div>

      {busy ? (
        <p className="text-center text-[12px] text-[var(--color-fg-muted)]">
          Connecting to CommuCircle…
        </p>
      ) : null}

      {initError ? (
        <p
          className="text-center text-[13px] text-[var(--color-danger)]"
          role="alert"
        >
          {initError}
        </p>
      ) : null}
    </div>
  );
}
