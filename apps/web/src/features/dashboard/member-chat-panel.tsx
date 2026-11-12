"use client";

import { MessageCircle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

import { getMe } from "@/features/auth/api";
import { ChatPanel } from "@/features/discovery/chat-panel";
import { useRealtimeSubscription } from "@/features/realtime/use-realtime-subscription";
import { apiRequest, ApiError } from "@/services/api/client";

type ChatConversation = {
  id: string;
  rideRequestId: string | null;
  peerName: string;
  lastBody: string | null;
  lastAt: string;
  unread: number;
};

function formatWhen(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

export function MemberChatPanel() {
  const [items, setItems] = useState<ChatConversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<ChatConversation | null>(null);
  const [meId, setMeId] = useState<string | null>(null);

  const reload = useCallback(async () => {
    setError(null);
    try {
      const res = await apiRequest<{ items: ChatConversation[] }>(
        "/v1/me/chat/conversations",
      );
      setItems(res.items);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn’t load chats.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void reload();
    void getMe()
      .then((me) => setMeId(me.id))
      .catch(() => undefined);
  }, [reload]);

  useRealtimeSubscription(
    meId ? [{ channel: "user", id: meId }] : [],
    {
      onMessageCreated: () => {
        void reload();
      },
    },
    Boolean(meId),
  );

  if (active) {
    return (
      <div className="flex w-full min-h-0 flex-1 flex-col gap-3">
        <button
          type="button"
          onClick={() => setActive(null)}
          className="self-start text-[13px] font-medium text-[var(--color-brand)]"
        >
          ← All chats
        </button>
        <p className="text-[14px] font-semibold">{active.peerName}</p>
        <p className="text-[12px] text-[var(--color-fg-muted)]">
          Agree pickup, timing, and price here — not set by the app.
        </p>
        <ChatPanel
          openConversationId={active.id}
          peerName={active.peerName}
          enabled
        />
      </div>
    );
  }

  if (loading) {
    return (
      <p className="py-10 text-center text-[14px] text-[var(--color-fg-muted)]">
        Opening chats…
      </p>
    );
  }

  if (!items.length) {
    return (
      <div className="flex flex-col items-center gap-3 py-10 text-center">
        <span className="flex size-14 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)]">
          <MessageCircle className="size-6 text-[var(--color-brand)]" />
        </span>
        <h2 className="font-[family-name:var(--font-display)] text-[1.35rem] font-semibold">
          Chat
        </h2>
        <p className="max-w-sm text-[14px] leading-relaxed text-[var(--color-fg-muted)]">
          Tap a car or rider on your route to contact them. The thread opens
          here and new messages arrive live.
        </p>
        {error ? (
          <p className="text-[13px] text-[var(--color-danger)]">{error}</p>
        ) : null}
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-[1.25rem] font-semibold">
          Chat
        </h2>
        <p className="mt-1 text-[13px] text-[var(--color-fg-muted)]">
          Discuss pickup, luggage, and fare with your circle.
        </p>
      </div>
      {error ? (
        <p className="text-[13px] text-[var(--color-danger)]">{error}</p>
      ) : null}
      <div className="flex flex-col gap-2">
        {items.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setActive(c)}
            className="rounded-[16px] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] px-4 py-3 text-left"
          >
            <div className="flex items-center justify-between gap-2">
              <p className="font-semibold">{c.peerName}</p>
              {c.unread ? (
                <span className="size-2 rounded-full bg-[var(--color-brand)]" />
              ) : null}
            </div>
            <p className="mt-1 line-clamp-1 text-[13px] text-[var(--color-fg-muted)]">
              {c.lastBody ?? "Start the conversation"}
            </p>
            <p className="mt-1 text-[11px] text-[var(--color-fg-muted)]">
              {formatWhen(c.lastAt)}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}
