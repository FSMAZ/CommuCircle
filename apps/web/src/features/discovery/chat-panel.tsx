"use client";

import { Button } from "@commucircle/ui";
import { useEffect, useRef, useState } from "react";

import { apiRequest, ApiError } from "@/services/api/client";

type ChatMessage = {
  id: string;
  body: string;
  createdAt: string;
  senderName: string;
  mine: boolean;
};

type ChatPanelProps = {
  rideRequestId: string;
  enabled: boolean;
};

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

export function ChatPanel({ rideRequestId, enabled }: ChatPanelProps) {
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [peerName, setPeerName] = useState("Member");
  const [items, setItems] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const listRef = useRef<HTMLDivElement | null>(null);
  const stickToBottom = useRef(true);
  const prevLen = useRef(0);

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
        const conv = await apiRequest<{
          id: string;
          peerName: string;
        }>(`/v1/me/chat/requests/${rideRequestId}/conversation`, {
          method: "POST",
        });
        if (cancelled) return;
        setConversationId(conv.id);
        setPeerName(conv.peerName);
        const msgs = await apiRequest<{ items: ChatMessage[] }>(
          `/v1/me/chat/conversations/${conv.id}/messages`,
        );
        if (!cancelled) {
          stickToBottom.current = true;
          setItems(msgs.items);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof ApiError ? err.message : "Chat unavailable.");
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [enabled, rideRequestId]);

  useEffect(() => {
    if (!conversationId || !enabled) return;
    const t = window.setInterval(() => {
      void apiRequest<{ items: ChatMessage[] }>(
        `/v1/me/chat/conversations/${conversationId}/messages`,
      )
        .then((msgs) => setItems(msgs.items))
        .catch(() => undefined);
    }, 2500);
    return () => window.clearInterval(t);
  }, [conversationId, enabled]);

  useEffect(() => {
    if (!listRef.current) return;
    const grew = items.length > prevLen.current;
    prevLen.current = items.length;
    if (stickToBottom.current || grew) {
      scrollListToBottom(grew && items.length > 1);
    }
  }, [items]);

  async function send() {
    if (!conversationId || !text.trim()) return;
    const body = text.trim();
    setText("");
    setBusy(true);
    setError(null);
    stickToBottom.current = true;
    const optimistic: ChatMessage = {
      id: `local-${Date.now()}`,
      body,
      createdAt: new Date().toISOString(),
      senderName: "You",
      mine: true,
    };
    setItems((list) => [...list, optimistic]);
    try {
      const msg = await apiRequest<ChatMessage>(
        `/v1/me/chat/conversations/${conversationId}/messages`,
        { method: "POST", body: { body } },
      );
      setItems((list) =>
        list.map((m) => (m.id === optimistic.id ? msg : m)),
      );
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Send failed.");
      setItems((list) => list.filter((m) => m.id !== optimistic.id));
      setText(body);
    } finally {
      setBusy(false);
    }
  }

  if (!enabled) {
    return (
      <p className="mt-4 text-[13px] text-[var(--color-fg-muted)]">
        Chat unlocks after the seat is accepted.
      </p>
    );
  }

  return (
    <div className="mt-6 flex flex-col rounded-[20px] bg-[color-mix(in_srgb,var(--color-fg)_4%,transparent)] p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-semibold text-[var(--color-fg)]">
          Chat with {peerName}
        </p>
        <p className="text-[11px] text-[var(--color-fg-muted)]">
          {items.length} message{items.length === 1 ? "" : "s"} · scroll for older
        </p>
      </div>

      <div
        ref={listRef}
        onScroll={(e) => {
          stickToBottom.current = isNearBottom(e.currentTarget);
        }}
        className="mt-3 h-[min(52vh,360px)] min-h-[220px] overflow-y-auto overscroll-contain rounded-[16px] bg-[color-mix(in_srgb,var(--color-bg)_70%,transparent)] px-3 py-3 [scrollbar-gutter:stable]"
      >
        {!items.length ? (
          <p className="py-8 text-center text-[13px] text-[var(--color-fg-muted)]">
            No messages yet. Agree the seat price here.
          </p>
        ) : null}
        <div className="flex flex-col gap-2.5">
          {items.map((m) => (
            <div
              key={m.id}
              className={[
                "flex max-w-[88%] flex-col gap-0.5",
                m.mine ? "ml-auto items-end" : "mr-auto items-start",
              ].join(" ")}
            >
              <span className="px-1 text-[10px] font-medium text-[var(--color-fg-muted)]">
                {m.mine ? "You" : m.senderName}
                {m.createdAt ? ` · ${formatMsgTime(m.createdAt)}` : ""}
              </span>
              <div
                className={[
                  "rounded-[14px] px-3 py-2 text-[13px] leading-relaxed",
                  m.mine
                    ? "bg-[var(--color-brand)] text-[var(--color-on-brand)]"
                    : "bg-[color-mix(in_srgb,var(--color-fg)_8%,transparent)] text-[var(--color-fg)]",
                ].join(" ")}
              >
                {m.body}
              </div>
            </div>
          ))}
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

      <div className="mt-3 flex gap-2">
        <input
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") void send();
          }}
          placeholder="Message… discuss price here"
          className="h-11 min-w-0 flex-1 rounded-[14px] bg-[color-mix(in_srgb,var(--color-fg)_6%,transparent)] px-3 text-[14px] outline-none focus:shadow-[0_0_0_1.5px_var(--color-brand)]"
        />
        <Button
          type="button"
          size="sm"
          disabled={busy || !text.trim()}
          onClick={() => void send()}
        >
          Send
        </Button>
      </div>
    </div>
  );
}
