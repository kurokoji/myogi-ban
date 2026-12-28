import type { DpadLayout } from "./types";
export function isDpad(value: unknown): value is DpadLayout {
  if (!value || typeof value !== "object") return false;
  const d = value as Partial<DpadLayout>;
  return (
    typeof d.visible === "boolean" &&
    Number.isFinite(d.x) &&
    Number.isFinite(d.y) &&
    typeof d.size === "number" &&
    d.size >= 16 &&
    d.size <= 1000
  );
}
export function readDpad(
  layout: { dpad?: DpadLayout },
  pressed: (index: number) => boolean,
) {
  return layout.dpad?.visible ? { dpad: [12, 13, 14, 15].map(pressed) } : {};
}
