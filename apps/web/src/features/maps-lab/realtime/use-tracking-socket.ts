"use client";

import { useEffect, useRef } from "react";

import { mapsWsUrl, WS_PATH } from "./constants";
import { useRealtimeStore } from "./realtime-store";

export function useTrackingSocket(enabled: boolean) {
  const handleWsEvent = useRealtimeStore((s) => s.handleWsEvent);
  const setConnected = useRealtimeStore((s) => s.setConnected);
  const wsRef = useRef<WebSocket | null>(null);
  const retryRef = useRef(0);

  useEffect(() => {
    if (!enabled) {
      wsRef.current?.close();
      wsRef.current = null;
      setConnected(false);
      return;
    }

    let closed = false;
    let timer: number | undefined;

    const connect = () => {
      if (closed) return;
      const url = `${mapsWsUrl()}${WS_PATH}`;
      const ws = new WebSocket(url);
      wsRef.current = ws;

      ws.onopen = () => {
        retryRef.current = 0;
        setConnected(true);
        ws.send(
          JSON.stringify({
            event: "subscribe",
            payload: { channel: "tracking" },
          }),
        );
      };

      ws.onmessage = (ev) => {
        try {
          const msg = JSON.parse(String(ev.data)) as {
            event: string;
            payload: unknown;
          };
          handleWsEvent(msg.event, msg.payload);
        } catch {
          /* ignore malformed */
        }
      };

      ws.onclose = () => {
        setConnected(false);
        if (closed) return;
        const delay = Math.min(8000, 600 * 2 ** retryRef.current);
        retryRef.current += 1;
        timer = window.setTimeout(connect, delay);
      };

      ws.onerror = () => {
        ws.close();
      };
    };

    connect();

    const ping = window.setInterval(() => {
      if (wsRef.current?.readyState === WebSocket.OPEN) {
        wsRef.current.send(JSON.stringify({ event: "ping", payload: {} }));
      }
    }, 15000);

    return () => {
      closed = true;
      window.clearInterval(ping);
      if (timer) window.clearTimeout(timer);
      wsRef.current?.close();
      wsRef.current = null;
      setConnected(false);
    };
  }, [enabled, handleWsEvent, setConnected]);
}
