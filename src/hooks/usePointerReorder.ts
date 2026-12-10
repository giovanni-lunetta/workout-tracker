import { useCallback, useEffect, useRef, useState } from 'react';
import type React from 'react';

interface UsePointerReorderOptions {
  itemIds: string[];
  onReorder: (fromIndex: number, toIndex: number) => void;
  scrollContainerRef?: React.RefObject<HTMLElement | null>;
}

interface DragSession {
  fromIndex: number;
  draggingId: string;
  startClientY: number;
  startScrollTop: number;
  lastClientY: number;
  targetIndex: number;
  pointerId: number;
}

/**
 * Touch- and mouse-friendly vertical drag-and-drop reorder hook built on Pointer Events.
 * Works reliably on iOS Safari (unlike HTML5 draggable), supports edge auto-scroll,
 * and avoids height-jump oscillation when dragging between expanded and collapsed cards.
 */
export function usePointerReorder({
  itemIds,
  onReorder,
  scrollContainerRef,
}: UsePointerReorderOptions) {
  const itemRefs = useRef<Map<string, HTMLElement>>(new Map());
  const sessionRef = useRef<DragSession | null>(null);
  const rafRef = useRef<number | null>(null);
  const itemIdsRef = useRef(itemIds);
  itemIdsRef.current = itemIds;
  const onReorderRef = useRef(onReorder);
  onReorderRef.current = onReorder;

  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const [indicatorGap, setIndicatorGap] = useState<number | null>(null);

  const registerItemRef = useCallback(
    (id: string) => (el: HTMLElement | null) => {
      if (el) {
        itemRefs.current.set(id, el);
      } else {
        itemRefs.current.delete(id);
      }
    },
    []
  );

  const computeTarget = useCallback((clientY: number, fromIndex: number, activeId: string) => {
    const ids = itemIdsRef.current;
    let passedCount = 0;

    for (let i = 0; i < ids.length; i++) {
      const id = ids[i];
      if (id === activeId) continue;
      const el = itemRefs.current.get(id);
      if (!el) continue;
      const rect = el.getBoundingClientRect();
      const midY = rect.top + rect.height / 2;
      if (clientY > midY) {
        passedCount += 1;
      }
    }

    const targetIndex = Math.max(0, Math.min(ids.length - 1, passedCount));
    let gap: number | null = null;
    if (targetIndex < fromIndex) {
      gap = targetIndex;
    } else if (targetIndex > fromIndex) {
      gap = targetIndex + 1;
    }
    return { targetIndex, gap };
  }, []);

  const stopAutoScroll = useCallback(() => {
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }
  }, []);

  const endDrag = useCallback(
    (commit: boolean) => {
      stopAutoScroll();
      const session = sessionRef.current;
      sessionRef.current = null;

      window.removeEventListener('pointermove', handleWindowMove);
      window.removeEventListener('pointerup', handleWindowUp);
      window.removeEventListener('pointercancel', handleWindowCancel);

      setDraggingId(null);
      setDraggingIndex(null);
      setDragOffsetY(0);
      setIndicatorGap(null);

      if (commit && session && session.targetIndex !== session.fromIndex) {
        onReorderRef.current(session.fromIndex, session.targetIndex);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [stopAutoScroll]
  );

  const updatePosition = useCallback(
    (clientY: number) => {
      const session = sessionRef.current;
      if (!session) return;
      session.lastClientY = clientY;
      const container = scrollContainerRef?.current;
      const scrollDelta = container ? container.scrollTop - session.startScrollTop : 0;
      const offsetY = clientY - session.startClientY + scrollDelta;

      const { targetIndex, gap } = computeTarget(clientY, session.fromIndex, session.draggingId);
      if (targetIndex !== session.targetIndex) {
        session.targetIndex = targetIndex;
        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate(6);
          } catch {
            // ignore unsupported haptic
          }
        }
      }

      setDragOffsetY(offsetY);
      setIndicatorGap(gap);
    },
    [computeTarget, scrollContainerRef]
  );

  const tickAutoScroll = useCallback(() => {
    const session = sessionRef.current;
    const container = scrollContainerRef?.current;
    if (!session || !container) {
      rafRef.current = null;
      return;
    }
    const rect = container.getBoundingClientRect();
    const edgeZone = 68;
    let delta = 0;

    if (session.lastClientY < rect.top + edgeZone) {
      const ratio = Math.max(0, (rect.top + edgeZone - session.lastClientY) / edgeZone);
      delta = -Math.ceil(3 + ratio * 9);
    } else if (session.lastClientY > rect.bottom - edgeZone) {
      const ratio = Math.max(0, (session.lastClientY - (rect.bottom - edgeZone)) / edgeZone);
      delta = Math.ceil(3 + ratio * 9);
    }

    if (delta !== 0) {
      const prev = container.scrollTop;
      container.scrollTop += delta;
      if (container.scrollTop !== prev) {
        updatePosition(session.lastClientY);
      }
    }

    rafRef.current = window.requestAnimationFrame(tickAutoScroll);
  }, [scrollContainerRef, updatePosition]);

  const handleWindowMove = useCallback(
    (e: PointerEvent) => {
      const session = sessionRef.current;
      if (!session || e.pointerId !== session.pointerId) return;
      e.preventDefault();
      updatePosition(e.clientY);
    },
    [updatePosition]
  );

  const handleWindowUp = useCallback(
    (e: PointerEvent) => {
      const session = sessionRef.current;
      if (!session || e.pointerId !== session.pointerId) return;
      endDrag(true);
    },
    [endDrag]
  );

  const handleWindowCancel = useCallback(
    (e: PointerEvent) => {
      const session = sessionRef.current;
      if (!session || e.pointerId !== session.pointerId) return;
      endDrag(false);
    },
    [endDrag]
  );

  useEffect(() => {
    return () => {
      stopAutoScroll();
      window.removeEventListener('pointermove', handleWindowMove);
      window.removeEventListener('pointerup', handleWindowUp);
      window.removeEventListener('pointercancel', handleWindowCancel);
    };
  }, [handleWindowCancel, handleWindowMove, handleWindowUp, stopAutoScroll]);

  const getHandleProps = useCallback(
    (index: number, id: string) => ({
      onPointerDown: (e: React.PointerEvent) => {
        if (e.button !== 0 && e.pointerType === 'mouse') return;
        e.preventDefault();
        e.stopPropagation();

        const container = scrollContainerRef?.current;
        sessionRef.current = {
          fromIndex: index,
          draggingId: id,
          startClientY: e.clientY,
          startScrollTop: container ? container.scrollTop : 0,
          lastClientY: e.clientY,
          targetIndex: index,
          pointerId: e.pointerId,
        };

        setDraggingId(id);
        setDraggingIndex(index);
        setDragOffsetY(0);
        setIndicatorGap(null);

        if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
          try {
            navigator.vibrate(10);
          } catch {
            // ignore
          }
        }

        window.addEventListener('pointermove', handleWindowMove, { passive: false });
        window.addEventListener('pointerup', handleWindowUp);
        window.addEventListener('pointercancel', handleWindowCancel);

        stopAutoScroll();
        rafRef.current = window.requestAnimationFrame(tickAutoScroll);
      },
      style: {
        touchAction: 'none' as const,
        cursor: draggingId === id ? ('grabbing' as const) : ('grab' as const),
      },
    }),
    [
      draggingId,
      handleWindowCancel,
      handleWindowMove,
      handleWindowUp,
      scrollContainerRef,
      stopAutoScroll,
      tickAutoScroll,
    ]
  );

  return {
    draggingId,
    draggingIndex,
    dragOffsetY,
    indicatorGap,
    isDragging: draggingId !== null,
    registerItemRef,
    getHandleProps,
  };
}
