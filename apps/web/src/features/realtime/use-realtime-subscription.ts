"use client";

import { useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";

import { getPublicEnv } from "@/lib/env";
import { getAccessToken } from "@/services/api/auth-tokens";

type RealtimeHandlers = {
  onMessageCreated?: (payload: {
    id: string;
    body: string;
    createdAt: string;
    senderAccountId: string;
    senderName: string;
    conversationId: string;
  }) => void;
  onChatRead?: (payload: {
    conversationId: string;
    accountId: string;
    readAt: string;
  }) => void;
  onFareOffer?: (payload: { id: string; status: string; farePkr: number }) => void;
};

function realtimeUrl() {
  const base = getPublicEnv().NEXT_PUBLIC_API_BASE_URL.replace(/\/$/, "");
  return base;
}

export function useRealtimeSubscription(
  channels: Array<{ channel: string; id: string }>,
  handlers: RealtimeHandlers,
  enabled: boolean,
): boolean {
  const socketRef = useRef<Socket | null>(null);
  const handlersRef = useRef(handlers);
  handlersRef.current = handlers;
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    if (!enabled || channels.length === 0) {
      setConnected(false);
      return;
    }

    const token = getAccessToken();
    if (!token) {
      setConnected(false);
      return;
    }

    const socket = io(`${realtimeUrl()}/realtime`, {
      auth: { token },
      transports: ["websocket", "polling"],
      autoConnect: true,
    });
    socketRef.current = socket;

    socket.on("message.created", (payload) => {
      handlersRef.current.onMessageCreated?.(payload);
    });
    socket.on("chat.read", (payload) => {
      handlersRef.current.onChatRead?.(payload);
    });
    socket.on("fare.offer", (payload) => {
      handlersRef.current.onFareOffer?.(payload);
    });

    socket.on("connect", () => {
      setConnected(true);
      for (const ch of channels) {
        socket.emit("subscribe", ch, (reply: { ok?: boolean }) => {
          if (!reply?.ok) {
            // Pre-launch or forbidden — REST polling remains fallback.
          }
        });
      }
    });

    socket.on("disconnect", () => {
      setConnected(false);
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
    };
  }, [enabled, channels.map((c) => `${c.channel}:${c.id}`).join("|")]);

  return connected;
}

export async function markConversationRead(conversationId: string) {
  const { apiRequest } = await import("@/services/api/client");
  await apiRequest(`/v1/me/chat/conversations/${conversationId}/read`, {
    method: "POST",
  });
}
