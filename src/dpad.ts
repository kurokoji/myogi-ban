import type { DpadLayout } from "./types";
export const dpadColors = {
  baseColor: "#141517",
  color: "#292b30",
  pressedColor: "#00b9ef",
};
function validColor(value: unknown) {
  return (
    value === undefined ||
    (typeof value === "string" && /^#[0-9a-f]{6}$/i.test(value))
  );
}
export function isDpadShape(
  value: unknown,
): value is NonNullable<DpadLayout["shape"]> {
  return value === "split" || value === "cross" || value === "disc";
}
export function isDpad(value: unknown): value is DpadLayout {
  if (!value || typeof value !== "object") return false;
  const d = value as Partial<DpadLayout>;
  return (
    (d.shape === undefined || isDpadShape(d.shape)) &&
    validColor(d.baseColor) &&
    validColor(d.color) &&
    validColor(d.pressedColor) &&
    (d.showBase === undefined || typeof d.showBase === "boolean") &&
    (d.showArrows === undefined || typeof d.showArrows === "boolean") &&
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
