import type { PadStickStates, PadSticks } from "./types";

export function readPadStickStates(
  config: PadSticks,
  axes: readonly number[],
  buttons: readonly boolean[],
): PadStickStates {
  const read = (stick: PadSticks["left"]) => {
    const axis = (index: number, inverted: boolean) => {
      const value = axes[index];
      if (!Number.isFinite(value) || !value) return 0;
      return Math.max(-1, Math.min(1, value)) * (inverted ? -1 : 1);
    };
    const x = axis(stick.axisX, stick.invertX);
    const y = axis(stick.axisY, stick.invertY);
    const length = Math.hypot(x, y);
    const centered = length <= stick.deadzone;
    return {
      x: centered ? 0 : x / Math.max(1, length),
      y: centered ? 0 : y / Math.max(1, length),
      pressed: stick.button >= 0 && buttons[stick.button] === true,
    };
  };
  return { left: read(config.left), right: read(config.right) };
}

const record = (value: unknown): value is Record<string, unknown> =>
  typeof value === "object" && value !== null && !Array.isArray(value);

export function isPadSticks(value: unknown): value is PadSticks {
  if (!record(value)) return false;
  return [value.left, value.right].every((stick) => {
    if (!record(stick)) return false;
    return (
      ["visible", "invertX", "invertY"].every(
        (key) => typeof stick[key] === "boolean",
      ) &&
      (stick.capStyle === undefined || stick.capStyle === "rubber") &&
      ["baseColor", "capColor", "pressedColor"].every(
        (key) => typeof stick[key] === "string",
      ) &&
      ["x", "y", "size", "deadzone", "axisX", "axisY", "button"].every(
        (key) => typeof stick[key] === "number" && Number.isFinite(stick[key]),
      ) &&
      Number(stick.size) >= 16 &&
      Number(stick.size) <= 1000 &&
      Number(stick.deadzone) >= 0 &&
      Number(stick.deadzone) <= 0.95 &&
      ["axisX", "axisY", "button"].every(
        (key) =>
          Number.isInteger(stick[key]) &&
          Number(stick[key]) >= (key === "button" ? -1 : 0) &&
          Number(stick[key]) < 52,
      )
    );
  });
}

export function createPadSticks(): PadSticks {
  const common = {
    visible: false,
    size: 72,
    baseColor: "#151c28",
    capColor: "#526078",
    pressedColor: "#60a5fa",
    deadzone: 0.1,
    invertX: false,
    invertY: false,
  };
  return {
    left: { ...common, x: 190, y: 235, axisX: 0, axisY: 1, button: 10 },
    right: { ...common, x: 345, y: 235, axisX: 2, axisY: 3, button: 11 },
  };
}
