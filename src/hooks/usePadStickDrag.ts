import { type MouseEvent, useEffect, useState } from "react";
import type { PadStickSide } from "../types";
import { useLatestRef } from "./useLatestRef";

export interface PadStickDragCallbacks<T extends string = PadStickSide> {
  onPositionChange?: (side: T, position: { x: number; y: number }) => void;
  onDragStart?: () => void;
  onDragEnd?: () => void;
}

export function usePadStickDrag<T extends string = PadStickSide>(
  callbacks: PadStickDragCallbacks<T>,
) {
  const latest = useLatestRef(callbacks);
  const [drag, setDrag] = useState<{
    side: T;
    x: number;
    y: number;
    clientX: number;
    clientY: number;
    scaleX: number;
    scaleY: number;
  } | null>(null);
  useEffect(() => {
    if (!drag) return;
    const move = (event: globalThis.MouseEvent) =>
      latest.current.onPositionChange?.(drag.side, {
        x: Math.round(drag.x + (event.clientX - drag.clientX) / drag.scaleX),
        y: Math.round(drag.y + (event.clientY - drag.clientY) / drag.scaleY),
      });
    const end = () => setDrag(null);
    window.addEventListener("mousemove", move);
    window.addEventListener("mouseup", end);
    window.addEventListener("blur", end);
    return () => {
      window.removeEventListener("mousemove", move);
      window.removeEventListener("mouseup", end);
      window.removeEventListener("blur", end);
      latest.current.onDragEnd?.();
    };
  }, [drag, latest]);
  return (event: MouseEvent<HTMLDivElement>, side: T, x: number, y: number) => {
    if (event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const area = event.currentTarget.parentElement;
    const rect = area?.getBoundingClientRect();
    const scaleX =
      area?.offsetWidth && rect?.width ? rect.width / area.offsetWidth : 1;
    const scaleY =
      area?.offsetHeight && rect?.height ? rect.height / area.offsetHeight : 1;
    latest.current.onDragStart?.();
    setDrag({
      side,
      x,
      y,
      clientX: event.clientX,
      clientY: event.clientY,
      scaleX,
      scaleY,
    });
  };
}
