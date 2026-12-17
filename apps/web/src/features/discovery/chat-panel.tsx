"use client";

import { Button } from "@commucircle/ui";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { getMe } from "@/features/auth/api";
import {
  emitTyping,
  markConversationRead,
  useRealtimeSubscription,
} from "@/features/realtime/use-realtime-subscription";
import { apiRequest, ApiError } from "@/services/api/client";
import {
  encodeAccept,
  encodeOffer,
  offerDisplayText,
  parseOffer,
} from "@/features/discovery/chat-offer";
import { formatPkr } from "@/lib/commute-pricing";
import {
  isSafeChatBody,
  sanitizeChatBody,
  sanitizeChatInput,
} from "@/lib/chat-security";

type ChatMessage = {
  id: string;
  body: string;
  createdAt: string;
  senderName: string;
  senderAccountId?: string;
  mine: boolean;
  clientMessageId?: string | null;
  replyToId?: string | null;
  replyTo?: {
    id: string;
    body: string;
    senderAccountId: string;
    deleted?: boolean;
  } | null;
  editedAt?: string | null;
  deletedAt?: string | null;
  reactions?: Record<string, { count: number; me: boolean }>;
};

type ChatPanelProps = {
  rideRequestId?: string;
  /** Already-open thread. Used for contact chats and the inbox. */
  openConversationId?: string;
  peerName?: string;
  enabled: boolean;
  /** System-suggested seat fare (from vehicle fuel + distance) for a quick offer. */
  suggestedPricePkr?: number | null;
  compact?: boolean;
  /** Full-height Connect workspace (no card chrome). */
  variant?: "default" | "workspace";
};

const CHAT_MAX_LEN = 2000;

function formatMsgTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString(undefined, {
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return "";
  }
}

function mergeIncomingMessages(
  prev: ChatMessage[],
  incoming: ChatMessage[],
): ChatMessage[] {
  if (
    prev.length === incoming.length &&
    prev.every((m, i) => m.id === incoming[i]?.id)
  ) {
    return prev;
  }
  const optimistic = prev.filter((m) => m.id.startsWith("local-"));
  const merged = new Map<string, ChatMessage>();
  for (const m of incoming) merged.set(m.id, m);
  for (const m of optimistic) {
    const confirmed = incoming.some(
      (i) =>
        i.mine &&
        ((m.clientMessageId && i.clientMessageId === m.clientMessageId) ||
          (i.body === m.body &&
            Math.abs(
              new Date(i.createdAt).getTime() - new Date(m.createdAt).getTime(),
            ) < 8000)),
    );
    if (!confirmed) merged.set(m.id, m);
  }
  return Array.from(merged.values()).sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime(),
  );
}

export function ChatPanel({
  rideRequestId,
  openConversationId,
  peerName: peerNameProp,
  enabled,
  suggestedPricePkr = null,
  compact = false,
  variant = "default",
}: ChatPanelProps) {
  const workspace = variant === "workspace";
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [peerName, setPeerName] = useState("Member");
  const [items, setItems] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [priceInput, setPriceInput] = useState("");
  const [showPrice, setShowPrice] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [peerTyping, setPeerTyping] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);
  const stickToBottom = useRef(true);
  const prevLen = useRef(0);
  const myAccountIdRef = useRef<string | null>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Offline draft preservation (local; not E2EE vault — Phase 10 starter)
  useEffect(() => {
    if (!conversationId || typeof window === "undefined") return;
    const key = `cc:draft:${conversationId}`;
    try {
      const saved = window.localStorage.getItem(key);
      if (saved && !text) setText(saved);
    } catch {
      /* ignore */
    }
  }, [conversationId]);

  useEffect(() => {
    if (!conversationId || typeof window === "undefined") return;
    const key = `cc:draft:${conversationId}`;
    try {
      if (text.trim()) window.localStorage.setItem(key, text);
      else window.localStorage.removeItem(key);
    } catch {
      /* ignore */
    }
  }, [conversationId, text]);

  useEffect(() => {
    if (!enabled) return;
    void getMe()
      .then((me) => {
        myAccountIdRef.current = me.id;
      })
      .catch(() => undefined);
  }, [enabled]);

  const channels = useMemo(
    () =>
      conversationId ? [{ channel: "conversation", id: conversationId }] : [],
    [conversationId],
  );

  const reloadMessages = useCallback(async (convId: string) => {
    const msgs = await apiRequest<{ items: ChatMessage[] }>(
      `/v1/me/chat/conversations/${convId}/messages`,
    );
    setItems((prev) => mergeIncomingMessages(prev, msgs.items));
    await markConversationRead(convId).catch(() => undefined);
  }, []);

  const socketConnected = useRealtimeSubscription(
    channels,
    {
      onMessageCreated: (payload) => {
        if (payload.conversationId !== conversationId) return;
        const mine = myAccountIdRef.current
          ? payload.senderAccountId === myAccountIdRef.current
          : false;
        setItems((list) => {
          if (list.some((m) => m.id === payload.id)) return list;
          const withoutOptimistic = mine
            ? list.filter(
                (m) =>
                  !(
                    m.id.startsWith("local-") &&
                    m.mine &&
                    (m.clientMessageId
                      ? m.clientMessageId === payload.clientMessageId
                      : m.body === payload.body)
                  ),
              )
            : list;
          stickToBottom.current = true;
          return [
            ...withoutOptimistic,
            {
              id: payload.id,
              body: payload.body,
              createdAt: payload.createdAt,
              senderName: payload.senderName,
              senderAccountId: payload.senderAccountId,
              clientMessageId: payload.clientMessageId,
              replyToId: payload.replyToId,
              mine,
            },
          ];
        });
        if (conversationId) {
          void markConversationRead(conversationId).catch(() => undefined);
        }
      },
      onMessageUpdated: (payload) => {
        if (payload.conversationId !== conversationId) return;
        setItems((list) =>
          list.map((m) =>
            m.id === payload.id
              ? { ...m, body: payload.body, editedAt: payload.editedAt }
              : m,
          ),
        );
      },
      onMessageDeleted: (payload) => {
        if (payload.conversationId !== conversationId) return;
        setItems((list) =>
          list.map((m) =>
            m.id === payload.id
              ? {
                  ...m,
                  body: "",
                  deletedAt: payload.deletedAt ?? new Date().toISOString(),
                }
              : m,
          ),
        );
      },
      onMessageReaction: (payload) => {
        if (payload.conversationId !== conversationId) return;
        setItems((list) =>
          list.map((m) => {
            if (m.id !== payload.messageId) return m;
            const reactions = { ...(m.reactions ?? {}) };
            const cur = reactions[payload.emoji] ?? { count: 0, me: false };
            const me =
              myAccountIdRef.current === payload.accountId ? true : cur.me;
            if (payload.action === "add") {
              reactions[payload.emoji] = {
                count: cur.count + 1,
                me: me || cur.me,
              };
            } else {
              const next = Math.max(0, cur.count - 1);
              if (next === 0) delete reactions[payload.emoji];
              else
                reactions[payload.emoji] = {
                  count: next,
                  me:
                    payload.accountId === myAccountIdRef.current
                      ? false
                      : cur.me,
                };
            }
            return { ...m, reactions };
          }),
        );
      },
      onTyping: (payload) => {
        if (payload.conversationId !== conversationId) return;
        if (payload.accountId === myAccountIdRef.current) return;
        setPeerTyping(payload.isTyping);
      },
    },
    enabled && Boolean(conversationId),
  );

  function isNearBottom(el: HTMLDivElement) {
    return el.scrollHeight - el.scrollTop - el.clientHeight < 80;
  }

  function scrollListToBottom(smooth = false) {
    const el = listRef.current;
    if (!el) return;
    if (smooth) {
      el.scrollTo({ top: el.scrollHeight, behavior: "smooth" });
    } else {
      el.scrollTop = el.scrollHeight;
    }
  }

  useEffect(() => {
    if (!enabled) return;
    let cancelled = false;
    void (async () => {
      try {
        if (openConversationId) {
          if (cancelled) return;
          setConversationId(openConversationId);
          if (peerNameProp) setPeerName(peerNameProp);
          await reloadMessages(openConversationId);
          return;
        }
        if (!rideRequestId) return;
        const conv = await apiRequest<{
          id: string;
          peerName: string;
        }>(`/v1/me/chat/requests/${rideRequestId}/conversation`, {
          method: "POST",
        });
        if (cancelled) return;
        setConversationId(conv.id);
        setPeerName(conv.peerName);
        await reloadMessages(conv.id);
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Chat unavailable.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [
    enabled,
    rideRequestId,
    openConversationId,
    peerNameProp,
    reloadMessages,
  ]);

  useEffect(() => {
    if (!conversationId || !enabled || socketConnected) return;
    const t = window.setInterval(() => {
      void reloadMessages(conversationId).catch(() => undefined);
    }, 3_000);
    return () => window.clearInterval(t);
  }, [conversationId, enabled, reloadMessages, socketConnected]);

  useEffect(() => {
    if (!listRef.current) return;
    const grew = items.length > prevLen.current;
    prevLen.current = items.length;
    if (stickToBottom.current || grew) {
      scrollListToBottom(grew && items.length > 1);
    }
  }, [items]);

  const { agreedPricePkr, pendingPeerOffer } = useMemo(() => {
    let agreed: number | null = null;
    let lastAcceptIndex = -1;
    items.forEach((m, i) => {
      const offer = parseOffer(m.body);
      if (offer?.type === "accept") {
        agreed = offer.pricePkr;
        lastAcceptIndex = i;
      }
    });
    let pending: { price: number } | null = null;
    if (agreed === null) {
      for (let i = items.length - 1; i > lastAcceptIndex; i -= 1) {
        const m = items[i]!;
        const offer = parseOffer(m.body);
        if (offer?.type === "offer" && !m.mine) {
          pending = { price: offer.pricePkr };
          break;
        }
      }
    }
    return { agreedPricePkr: agreed, pendingPeerOffer: pending };
  }, [items]);

  const sendBody = useCallback(
    async (rawBody: string) => {
      const body = sanitizeChatBody(rawBody, CHAT_MAX_LEN);
      if (!conversationId || !body) return;
      if (!isSafeChatBody(body)) {
        setError("Message contains disallowed content.");
        return;
      }
      setBusy(true);
      setError(null);
      stickToBottom.current = true;
      const clientMessageId =
        typeof crypto !== "undefined" && "randomUUID" in crypto
          ? crypto.randomUUID()
          : `c-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const replyToId = replyTo?.id;
      const optimistic: ChatMessage = {
        id: `local-${Date.now()}`,
        body,
        createdAt: new Date().toISOString(),
        senderName: "You",
        mine: true,
        clientMessageId,
        replyToId: replyToId ?? null,
        replyTo: replyTo
          ? {
              id: replyTo.id,
              body: replyTo.body,
              senderAccountId: replyTo.senderAccountId ?? "",
            }
          : null,
      };
      setItems((list) => [...list, optimistic]);
      setReplyTo(null);
      try {
        if (editingId) {
          const msg = await apiRequest<ChatMessage>(
            `/v1/me/chat/conversations/${conversationId}/messages/${editingId}`,
            { method: "PATCH", body: { body } },
          );
          setItems((list) =>
            list
              .filter((m) => m.id !== optimistic.id)
              .map((m) => (m.id === editingId ? msg : m)),
          );
          setEditingId(null);
        } else {
          const msg = await apiRequest<ChatMessage>(
            `/v1/me/chat/conversations/${conversationId}/messages`,
            {
              method: "POST",
              body: { body, clientMessageId, replyToId },
            },
          );
          setItems((list) =>
            list.map((m) => (m.id === optimistic.id ? msg : m)),
          );
        }
        if (conversationId) emitTyping(conversationId, false);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : "Send failed.");
        setItems((list) => list.filter((m) => m.id !== optimistic.id));
        throw err;
      } finally {
        setBusy(false);
      }
    },
    [conversationId, replyTo, editingId],
  );

  async function toggleReaction(messageId: string, emoji: string, me: boolean) {
    if (!conversationId) return;
    try {
      if (me) {
        await apiRequest(
          `/v1/me/chat/conversations/${conversationId}/messages/${messageId}/reactions`,
          { method: "DELETE", body: { emoji } },
        );
      } else {
        await apiRequest(
          `/v1/me/chat/conversations/${conversationId}/messages/${messageId}/reactions`,
          { method: "POST", body: { emoji } },
        );
      }
      await reloadMessages(conversationId);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Reaction failed.");
    }
  }

  async function deleteMessage(messageId: string) {
    if (!conversationId) return;
    try {
      await apiRequest(
        `/v1/me/chat/conversations/${conversationId}/messages/${messageId}`,
        { method: "DELETE", body: { scope: "everyone" } },
      );
      setItems((list) =>
        list.map((m) =>
          m.id === messageId
            ? { ...m, body: "", deletedAt: new Date().toISOString() }
            : m,
        ),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Delete failed.");
    }
  }

  async function send() {
    const body = sanitizeChatBody(text, CHAT_MAX_LEN);
    if (!body) return;
    setText("");
    try {
      await sendBody(body);
    } catch {
      setText(body);
    }
  }

  async function sendOffer(price: number) {
    if (!Number.isFinite(price) || price <= 0 || price > 999_999) return;
    setShowPrice(false);
    setPriceInput("");
    await sendBody(encodeOffer(price)).catch(() => undefined);
  }

  async function acceptOffer(price: number) {
    await sendBody(encodeAccept(price)).catch(() => undefined);
  }

  if (!enabled || (!rideRequestId && !openConversationId)) {
    return (
      <p className="mt-4 text-[13px] text-[var(--color-fg-muted)]">
        Tap a person on your route to contact them.
      </p>
    );
  }

  return (
    <div
      className={
        workspace
          ? "flex h-full min-h-0 flex-col"
          : compact
            ? "flex min-h-0 flex-col bg-white p-3"
            : "mt-6 flex flex-col rounded-[20px] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] p-4"
      }
    >
      {!workspace ? (
        <div className="flex items-center justify-between gap-2">
          <p className="text-[13px] font-semibold text-[var(--color-fg)]">
            Chat with {peerName}
          </p>
          <p className="text-[11px] text-[var(--color-fg-muted)]">
            {socketConnected ? "Live" : "Syncing…"} · {items.length} message
            {items.length === 1 ? "" : "s"}
          </p>
        </div>
      ) : (
        <div className="mb-1 flex items-center justify-end">
          <p className="text-[11px] text-[var(--color-fg-muted)]">
            {socketConnected ? "Live" : "Syncing…"} · {items.length} message
            {items.length === 1 ? "" : "s"}
          </p>
        </div>
      )}

      {agreedPricePkr !== null ? (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-[14px] bg-[color-mix(in_srgb,var(--color-success,#16a34a)_16%,transparent)] px-3.5 py-2.5">
          <span className="text-[12px] font-semibold text-[var(--color-fg)]">
            🤝 Seat price agreed
          </span>
          <span className="text-[15px] font-bold text-[var(--color-fg)]">
            {formatPkr(agreedPricePkr)}
          </span>
        </div>
      ) : pendingPeerOffer ? (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-[14px] bg-[color-mix(in_srgb,var(--color-accent,#c45c26)_14%,transparent)] px-3.5 py-2.5">
          <span className="text-[12px] text-[var(--color-fg)]">
            {peerName} offered{" "}
            <b className="font-bold">{formatPkr(pendingPeerOffer.price)}</b>
          </span>
          <Button
            type="button"
            size="sm"
            disabled={busy}
            onClick={() => void acceptOffer(pendingPeerOffer.price)}
          >
            Accept
          </Button>
        </div>
      ) : suggestedPricePkr && suggestedPricePkr > 0 ? (
        <div className="mt-3 flex items-center justify-between gap-2 rounded-[14px] bg-[color-mix(in_srgb,var(--color-brand)_10%,transparent)] px-3.5 py-2.5">
          <span className="text-[12px] text-[var(--color-fg)]">
            System suggests{" "}
            <b className="font-bold">{formatPkr(suggestedPricePkr)}</b>
            <span className="text-[var(--color-fg-muted)]"> / seat</span>
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={() => void sendOffer(suggestedPricePkr)}
            className="rounded-full bg-[var(--color-brand)] px-3 py-1 text-[11px] font-semibold text-[var(--color-on-brand)] disabled:opacity-50"
          >
            Offer this
          </button>
        </div>
      ) : null}

      <div
        ref={listRef}
        onScroll={(e) => {
          stickToBottom.current = isNearBottom(e.currentTarget);
        }}
        className={[
          "[scrollbar-gutter:stable] overflow-y-auto overscroll-contain rounded-[16px] bg-[color-mix(in_srgb,var(--color-bg)_70%,transparent)] px-3 py-3 [-webkit-overflow-scrolling:touch]",
          workspace
            ? "mt-1 min-h-0 flex-1"
            : compact
              ? "mt-3 h-[240px] min-h-[180px]"
              : "mt-3 h-[min(50vh,360px)] min-h-[200px]",
        ].join(" ")}
      >
        {!items.length ? (
          <p className="py-8 text-center text-[13px] text-[var(--color-fg-muted)]">
            {compact
              ? "No messages yet. Send the first one."
              : "No messages yet. Propose a seat price to get started."}
          </p>
        ) : null}
        <div className="flex flex-col gap-2.5">
          {items.map((m) => {
            const displayBody = sanitizeChatBody(m.body, CHAT_MAX_LEN);
            const offer = parseOffer(displayBody);
            if (offer) {
              const isAccept = offer.type === "accept";
              return (
                <div
                  key={m.id}
                  className={[
                    "flex max-w-[92%] flex-col gap-0.5",
                    m.mine ? "ml-auto items-end" : "mr-auto items-start",
                  ].join(" ")}
                >
                  <span className="px-1 text-[10px] font-medium text-[var(--color-fg-muted)]">
                    {m.mine ? "You" : m.senderName}
                    {m.createdAt ? ` · ${formatMsgTime(m.createdAt)}` : ""}
                  </span>
                  <div
                    className={[
                      "flex items-center gap-2 rounded-[14px] border px-3 py-2 text-[13px] font-semibold",
                      isAccept
                        ? "border-[color-mix(in_srgb,var(--color-success,#16a34a)_45%,transparent)] bg-[color-mix(in_srgb,var(--color-success,#16a34a)_14%,transparent)] text-[var(--color-fg)]"
                        : "border-[color-mix(in_srgb,var(--color-accent,#c45c26)_45%,transparent)] bg-[color-mix(in_srgb,var(--color-accent,#c45c26)_10%,transparent)] text-[var(--color-fg)]",
                    ].join(" ")}
                  >
                    <span>{offerDisplayText(displayBody)}</span>
                    {!isAccept && !m.mine && agreedPricePkr === null ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void acceptOffer(offer.pricePkr)}
                        className="rounded-full bg-[var(--color-brand)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--color-on-brand)] disabled:opacity-50"
                      >
                        Accept
                      </button>
                    ) : null}
                  </div>
                </div>
              );
            }
            if (m.deletedAt) {
              return (
                <div
                  key={m.id}
                  className={[
                    "flex max-w-[88%] flex-col gap-0.5",
                    m.mine ? "ml-auto items-end" : "mr-auto items-start",
                  ].join(" ")}
                >
                  <span className="px-1 text-[11px] text-[var(--color-fg-muted)] italic">
                    Message deleted
                  </span>
                </div>
              );
            }
            return (
              <div
                key={m.id}
                className={[
                  "group flex max-w-[88%] flex-col gap-0.5",
                  m.mine ? "ml-auto items-end" : "mr-auto items-start",
                ].join(" ")}
              >
                <span className="px-1 text-[10px] font-medium text-[var(--color-fg-muted)]">
                  {m.mine ? "You" : m.senderName}
                  {m.createdAt ? ` · ${formatMsgTime(m.createdAt)}` : ""}
                  {m.editedAt ? " · edited" : ""}
                </span>
                {m.replyTo ? (
                  <div className="mb-0.5 max-w-full truncate rounded-[10px] border-l-2 border-[var(--color-brand)] bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-2 py-1 text-[11px] text-[var(--color-fg-muted)]">
                    {m.replyTo.deleted
                      ? "Original message deleted"
                      : m.replyTo.body}
                  </div>
                ) : null}
                <div
                  className={[
                    "rounded-[14px] px-3 py-2 text-[13px] leading-relaxed break-words",
                    m.mine
                      ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                      : "bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] text-[var(--color-fg)]",
                  ].join(" ")}
                >
                  {displayBody}
                </div>
                <div className="flex flex-wrap items-center gap-1 px-0.5">
                  {Object.entries(m.reactions ?? {}).map(([emoji, meta]) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => void toggleReaction(m.id, emoji, meta.me)}
                      className={[
                        "rounded-full px-1.5 py-0.5 text-[11px]",
                        meta.me
                          ? "bg-[color-mix(in_srgb,var(--color-brand)_18%,transparent)]"
                          : "bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)]",
                      ].join(" ")}
                    >
                      {emoji} {meta.count}
                    </button>
                  ))}
                  <button
                    type="button"
                    title="React"
                    onClick={() =>
                      void toggleReaction(
                        m.id,
                        "👍",
                        Boolean(m.reactions?.["👍"]?.me),
                      )
                    }
                    className="rounded-full px-1.5 py-0.5 text-[11px] text-[var(--color-fg-muted)] opacity-0 group-hover:opacity-100"
                  >
                    👍
                  </button>
                  <button
                    type="button"
                    title="Reply"
                    onClick={() => {
                      setEditingId(null);
                      setReplyTo(m);
                    }}
                    className="rounded-full px-1.5 py-0.5 text-[11px] text-[var(--color-fg-muted)] opacity-0 group-hover:opacity-100"
                  >
                    Reply
                  </button>
                  {m.mine ? (
                    <>
                      <button
                        type="button"
                        title="Edit"
                        onClick={() => {
                          setReplyTo(null);
                          setEditingId(m.id);
                          setText(m.body);
                        }}
                        className="rounded-full px-1.5 py-0.5 text-[11px] text-[var(--color-fg-muted)] opacity-0 group-hover:opacity-100"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        title="Delete"
                        onClick={() => void deleteMessage(m.id)}
                        className="rounded-full px-1.5 py-0.5 text-[11px] text-[var(--color-danger)] opacity-0 group-hover:opacity-100"
                      >
                        Delete
                      </button>
                    </>
                  ) : null}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {!stickToBottom.current && items.length > 0 ? (
        <button
          type="button"
          onClick={() => {
            stickToBottom.current = true;
            scrollListToBottom(true);
          }}
          className="mt-2 self-center rounded-full bg-[color-mix(in_srgb,var(--color-brand)_14%,transparent)] px-3 py-1 text-[11px] font-semibold text-[var(--color-brand)]"
        >
          Jump to latest
        </button>
      ) : null}

      {error ? (
        <p className="mt-2 text-[12px] text-[var(--color-danger)]">{error}</p>
      ) : null}

      {showPrice ? (
        <div className="mt-3 flex items-center gap-2">
          <span className="text-[13px] font-semibold text-[var(--color-fg-muted)]">
            Rs
          </span>
          <input
            value={priceInput}
            onChange={(e) =>
              setPriceInput(e.target.value.replace(/[^\d]/g, "").slice(0, 6))
            }
            onKeyDown={(e) => {
              if (e.key === "Enter") void sendOffer(Number(priceInput));
            }}
            inputMode="numeric"
            placeholder="Your price / seat"
            className="h-11 min-w-0 flex-1 rounded-[14px] bg-[var(--color-bg-elevated)] px-3 text-[14px] ring-1 ring-[var(--color-border)] outline-none focus:ring-2 focus:ring-[var(--cc-color-3)]"
          />
          <Button
            type="button"
            size="sm"
            disabled={busy || !priceInput}
            onClick={() => void sendOffer(Number(priceInput))}
          >
            Send offer
          </Button>
        </div>
      ) : null}

      {peerTyping ? (
        <p className="mt-2 text-[12px] text-[var(--color-fg-muted)]">Typing…</p>
      ) : null}

      {conversationId ? (
        <div className="mt-2 flex gap-2">
          <button
            type="button"
            disabled={busy}
            className="rounded-[12px] bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] px-3 py-1.5 text-[12px] font-semibold"
            onClick={() => {
              void apiRequest(
                `/v1/me/connect/calls/conversations/${conversationId}`,
                { method: "POST", body: { kind: "voice" } },
              )
                .then(() => setError(null))
                .catch((err) =>
                  setError(
                    err instanceof ApiError ? err.message : "Call failed.",
                  ),
                );
            }}
          >
            Voice call
          </button>
          <button
            type="button"
            disabled={busy}
            className="rounded-[12px] bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] px-3 py-1.5 text-[12px] font-semibold"
            onClick={() => {
              void apiRequest(
                `/v1/me/connect/calls/conversations/${conversationId}`,
                { method: "POST", body: { kind: "video" } },
              )
                .then(() => setError(null))
                .catch((err) =>
                  setError(
                    err instanceof ApiError ? err.message : "Call failed.",
                  ),
                );
            }}
          >
            Video call
          </button>
          <label className="cursor-pointer rounded-[12px] bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] px-3 py-1.5 text-[12px] font-semibold">
            Attach
            <input
              type="file"
              className="hidden"
              accept="image/*,video/mp4,audio/*,application/pdf"
              onChange={(e) => {
                const file = e.target.files?.[0];
                e.target.value = "";
                if (!file || !conversationId) return;
                const fd = new FormData();
                fd.append("file", file);
                void apiRequest(
                  `/v1/me/chat/conversations/${conversationId}/attachments`,
                  { method: "POST", body: fd },
                )
                  .then(() => reloadMessages(conversationId))
                  .catch((err) =>
                    setError(
                      err instanceof ApiError ? err.message : "Upload failed.",
                    ),
                  );
              }}
            />
          </label>
        </div>
      ) : null}

      {replyTo || editingId ? (
        <div className="mt-2 flex items-center justify-between gap-2 rounded-[12px] bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-3 py-2 text-[12px]">
          <span className="truncate text-[var(--color-fg-muted)]">
            {editingId
              ? "Editing message"
              : `Replying to: ${replyTo?.body?.slice(0, 80) ?? ""}`}
          </span>
          <button
            type="button"
            className="shrink-0 font-medium text-[var(--color-brand)]"
            onClick={() => {
              setReplyTo(null);
              setEditingId(null);
            }}
          >
            Cancel
          </button>
        </div>
      ) : null}

      <div className="mt-3 flex gap-2">
        <button
          type="button"
          onClick={() => setShowPrice((v) => !v)}
          title="Propose a seat price"
          className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[14px] bg-[color-mix(in_srgb,var(--color-brand)_12%,transparent)] text-[15px] font-bold text-[var(--color-brand)]"
        >
          Rs
        </button>
        <input
          value={text}
          onChange={(e) => {
            setText(sanitizeChatInput(e.target.value, CHAT_MAX_LEN));
            if (conversationId) {
              emitTyping(conversationId, true);
              if (typingTimer.current) clearTimeout(typingTimer.current);
              typingTimer.current = setTimeout(() => {
                emitTyping(conversationId, false);
              }, 1200);
            }
          }}
          maxLength={CHAT_MAX_LEN}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void send();
            }
          }}
          placeholder={editingId ? "Edit message…" : "Message…"}
          className="h-11 min-w-0 flex-1 rounded-[14px] bg-[var(--color-bg-elevated)] px-3 text-[14px] ring-1 ring-[var(--color-border)] outline-none focus:ring-2 focus:ring-[var(--cc-color-3)]"
        />
        <Button
          type="button"
          size="sm"
          disabled={busy || !text.trim()}
          onClick={() => void send()}
        >
          {editingId ? "Save" : "Send"}
        </Button>
      </div>
    </div>
  );
}
