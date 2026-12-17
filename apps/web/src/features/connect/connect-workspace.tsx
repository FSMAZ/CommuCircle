"use client";

import { MessageCircle, Search } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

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

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return "?";
  if (parts.length === 1) return parts[0]!.slice(0, 2).toUpperCase();
  return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
}

/**
 * Full-bleed Connect messaging workspace used by the live Circler dashboard.
 * Replaces the old single-column Chat list with inbox + thread layout.
 */
export function ConnectWorkspace() {
  const [items, setItems] = useState<ChatConversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [active, setActive] = useState<ChatConversation | null>(null);
  const [meId, setMeId] = useState<string | null>(null);
  const [query, setQuery] = useState("");

  const reload = useCallback(async () => {
    setError(null);
    try {
      const res = await apiRequest<{ items: ChatConversation[] }>(
        "/v1/me/chat/conversations",
      );
      setItems(res.items);
      setActive((prev) => {
        if (!prev) return prev;
        return res.items.find((c) => c.id === prev.id) ?? prev;
      });
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : "Couldn’t load Connect.",
      );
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

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (c) =>
        c.peerName.toLowerCase().includes(q) ||
        (c.lastBody ?? "").toLowerCase().includes(q),
    );
  }, [items, query]);

  const inbox = (
    <div className="flex h-full min-h-0 flex-col">
      <div className="shrink-0 border-b border-[var(--color-border)] px-4 pt-5 pb-4">
        <p className="font-[family-name:var(--font-display)] text-[1.45rem] font-extrabold tracking-[-0.02em] text-[var(--cc-color-1)]">
          Messages
        </p>
        <p className="mt-0.5 text-[13px] text-[var(--color-fg-muted)]">
          Sort out the stop, the time and the split here.
        </p>
        <label className="relative mt-3 block">
          <Search className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-[var(--color-fg-muted)]" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search conversations"
            className="h-11 w-full rounded-full bg-[var(--color-bg-muted)] pr-4 pl-10 text-[14px] transition outline-none focus:bg-white focus:shadow-[0_0_0_1.5px_var(--cc-color-3)]"
          />
        </label>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        {loading ? (
          <p className="px-4 py-8 text-center text-[13px] text-[var(--color-fg-muted)]">
            Opening Connect…
          </p>
        ) : null}

        {!loading && !filtered.length ? (
          <div className="flex flex-col items-center gap-3 px-6 py-12 text-center">
            <span className="flex size-16 animate-[cc-float_3.2s_ease-in-out_infinite] items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--cc-color-2)_22%,transparent)]">
              <MessageCircle className="size-7 text-[var(--cc-color-3)]" />
            </span>
            <p className="font-[family-name:var(--font-display)] text-[17px] font-bold text-[var(--cc-color-1)]">
              No conversations yet
            </p>
            <p className="max-w-xs text-[13px] leading-relaxed text-[var(--color-fg-muted)]">
              Open Find, tap a captain or rider on your route, and Connect opens
              the thread here.
            </p>
            {error ? (
              <p className="text-[13px] text-[var(--color-danger)]">{error}</p>
            ) : null}
          </div>
        ) : null}

        {filtered.map((c) => {
          const on = active?.id === c.id;
          return (
            <button
              key={c.id}
              type="button"
              onClick={() => setActive(c)}
              className={[
                "relative flex w-full items-start gap-3 px-4 py-3.5 text-left transition",
                on
                  ? "bg-[color-mix(in_srgb,var(--cc-color-3)_10%,transparent)] before:absolute before:inset-y-2 before:left-0 before:w-1 before:rounded-r-full before:bg-[var(--cc-color-3)]"
                  : "hover:bg-[var(--color-bg-muted)]",
              ].join(" ")}
            >
              <span className="flex size-11 shrink-0 items-center justify-center rounded-full bg-[var(--cc-color-3)] font-[family-name:var(--font-display)] text-[13px] font-bold text-white">
                {initials(c.peerName)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center justify-between gap-2">
                  <span className="truncate text-[14px] font-semibold">
                    {c.peerName}
                  </span>
                  <span className="shrink-0 text-[10px] text-[var(--color-fg-muted)]">
                    {formatWhen(c.lastAt)}
                  </span>
                </span>
                <span className="mt-0.5 flex items-center gap-2">
                  <span className="line-clamp-1 flex-1 text-[12px] text-[var(--color-fg-muted)]">
                    {c.lastBody ?? "Start the conversation"}
                  </span>
                  {c.unread ? (
                    <span className="flex size-5 shrink-0 items-center justify-center rounded-full bg-[var(--cc-color-2)] text-[10px] font-bold text-[var(--cc-color-1)]">
                      {c.unread > 9 ? "9+" : c.unread}
                    </span>
                  ) : null}
                </span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="flex h-full min-h-0 w-full flex-1 overflow-hidden rounded-[20px] bg-[var(--color-bg-elevated)] shadow-[0_20px_50px_-34px_rgba(2,40,24,0.5)] ring-1 ring-[var(--color-border)] lg:rounded-[26px]">
      {/* Inbox — always on desktop; hidden when a thread is open on mobile */}
      <aside
        className={[
          "min-h-0 w-full shrink-0 border-[var(--color-border)] lg:w-[320px] lg:border-r xl:w-[360px]",
          active ? "hidden lg:flex lg:flex-col" : "flex flex-col",
        ].join(" ")}
      >
        {inbox}
      </aside>

      {/* Thread */}
      <section
        className={[
          "min-h-0 min-w-0 flex-1 flex-col",
          active ? "flex" : "hidden lg:flex",
        ].join(" ")}
      >
        {active ? (
          <>
            <header className="flex shrink-0 items-center gap-3 border-b border-[var(--color-border)] px-3 py-3 sm:px-4">
              <button
                type="button"
                onClick={() => setActive(null)}
                className="rounded-full bg-[var(--color-bg-muted)] px-3 py-1.5 text-[13px] font-semibold text-[var(--cc-color-1)] lg:hidden"
              >
                ← Back
              </button>
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-[var(--cc-color-3)] font-[family-name:var(--font-display)] text-[12px] font-bold text-white">
                {initials(active.peerName)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate font-[family-name:var(--font-display)] text-[16px] font-bold text-[var(--cc-color-1)]">
                  {active.peerName}
                </p>
                <p className="truncate text-[11px] text-[var(--color-fg-muted)]">
                  Agree the pickup, timing and cost here.
                </p>
              </div>
            </header>
            <div className="min-h-0 flex-1 overflow-hidden px-2 pt-1 pb-2 sm:px-3 sm:pb-3">
              <ChatPanel
                openConversationId={active.id}
                peerName={active.peerName}
                enabled
                variant="workspace"
              />
            </div>
          </>
        ) : (
          <div className="hidden h-full flex-col items-center justify-center gap-3 px-8 text-center lg:flex">
            <span className="flex size-20 animate-[cc-float_3.2s_ease-in-out_infinite] items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--cc-color-2)_22%,transparent)]">
              <MessageCircle className="size-9 text-[var(--cc-color-3)]" />
            </span>
            <p className="font-[family-name:var(--font-display)] text-[1.35rem] font-extrabold text-[var(--cc-color-1)]">
              Pick a conversation
            </p>
            <p className="max-w-sm text-[14px] text-[var(--color-fg-muted)]">
              Choose someone on the left to pick up where you left off.
            </p>
            {error ? (
              <p className="text-[13px] text-[var(--color-danger)]">{error}</p>
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}
