"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type KeyboardEvent as ReactKeyboardEvent,
  type PointerEvent as ReactPointerEvent,
} from "react";

/** How far (px) a swipe must travel before the sheet snaps the other way. */
const SNAP_DISTANCE = 48;

const PHONE_QUERY = "(max-width: 1023px)";

function subscribePhone(onChange: () => void) {
  const mq = window.matchMedia(PHONE_QUERY);
  mq.addEventListener("change", onChange);
  return () => mq.removeEventListener("change", onChange);
}

/**
 * Bottom-sheet behaviour for phones: drag the grab bar down to tuck the sheet
 * away and see the map, drag it up (or tap it) to bring it back.
 *
 * `peek` is how much of the sheet stays on screen when it is tucked away.
 */
export function useSheetDrag({ peek = 76 }: { peek?: number } = {}) {
  const [node, setNode] = useState<HTMLDivElement | null>(null);
  const [height, setHeight] = useState(0);
  const sheetRef = useCallback((el: HTMLDivElement | null) => setNode(el), []);
  // Only phones and small tablets get the swipe; on desktop it is a side panel.
  const phone = useSyncExternalStore(
    subscribePhone,
    () => window.matchMedia(PHONE_QUERY).matches,
    () => false,
  );
  const [collapsed, setCollapsed] = useState(false);
  const [dragY, setDragY] = useState<number | null>(null);
  const start = useRef<{ y: number; moved: boolean } | null>(null);

  useEffect(() => {
    if (!node) return;
    const ro = new ResizeObserver(() => setHeight(node.offsetHeight));
    ro.observe(node);
    return () => ro.disconnect();
  }, [node]);

  const hidden = Math.max(0, height - peek);
  const hiddenOffset = useCallback(() => hidden, [hidden]);

  const onPointerDown = useCallback((event: ReactPointerEvent) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    start.current = { y: event.clientY, moved: false };
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
  }, []);

  const onPointerMove = useCallback(
    (event: ReactPointerEvent) => {
      if (!start.current) return;
      const dy = event.clientY - start.current.y;
      if (Math.abs(dy) > 4) start.current.moved = true;
      if (!start.current.moved) return;
      const base = collapsed ? hiddenOffset() : 0;
      setDragY(Math.min(hiddenOffset(), Math.max(0, base + dy)));
    },
    [collapsed, hiddenOffset],
  );

  const finish = useCallback((event: ReactPointerEvent) => {
    const s = start.current;
    start.current = null;
    setDragY(null);
    if (!s) return;
    const dy = event.clientY - s.y;
    if (!s.moved) {
      // A plain tap on the bar flips it.
      setCollapsed((c) => !c);
      return;
    }
    if (dy > SNAP_DISTANCE) setCollapsed(true);
    else if (dy < -SNAP_DISTANCE) setCollapsed(false);
  }, []);

  const translate = dragY !== null ? dragY : collapsed ? hidden : 0;

  const sheetStyle: CSSProperties = !phone
    ? {}
    : {
        transform: translate ? `translate3d(0, ${translate}px, 0)` : undefined,
        transition:
          dragY !== null
            ? "none"
            : "transform 320ms cubic-bezier(0.22, 1, 0.36, 1)",
      };

  const handleProps = {
    onPointerDown,
    onPointerMove,
    onPointerUp: finish,
    onPointerCancel: finish,
    role: "button" as const,
    tabIndex: 0,
    "aria-expanded": !collapsed,
    "aria-label": collapsed ? "Show route details" : "Hide route details",
    onKeyDown: (event: ReactKeyboardEvent) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        setCollapsed((c) => !c);
      }
    },
    style: { touchAction: "none" } as CSSProperties,
  };

  return {
    sheetRef,
    sheetStyle,
    handleProps,
    collapsed: phone && collapsed,
    setCollapsed,
  };
}
