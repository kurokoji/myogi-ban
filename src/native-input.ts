/**
 * Controller state in the W3C "standard" Gamepad layout, so assignments made
 * with the browser Gamepad API keep working when input comes from the server.
 */
export interface InputFrame {
  triggers?: [number, number];
  buttons: boolean[];
  axes: number[];
}

/** Emits the active controller's state; null means no controller. */
export interface NativeInputSource {
  subscribe(listener: (frame: InputFrame | null) => void): () => void;
}

export interface NativeGamepadState {
  buttons: Record<string, boolean | undefined>;
  axes: Record<string, number | undefined>;
}

const STANDARD_BUTTON_NAMES = [
  "a",
  "b",
  "x",
  "y",
  "leftShoulder",
  "rightShoulder",
  "leftTrigger",
  "rightTrigger",
  "back",
  "start",
  "leftStick",
  "rightStick",
  "dpadUp",
  "dpadDown",
  "dpadLeft",
  "dpadRight",
  "guide",
] as const;

const STANDARD_AXIS_NAMES = [
  "leftStickX",
  "leftStickY",
  "rightStickX",
  "rightStickY",
] as const;

/**
 * Triggers are analog in SDL but buttons in the standard layout. Some
 * controllers report 0.5 for a released trigger, so the threshold sits well
 * above that.
 */
const TRIGGER_PRESSED_THRESHOLD = 0.75;
const TRIGGER_NAMES = new Set(["leftTrigger", "rightTrigger"]);

function isButtonPressed(state: NativeGamepadState, name: string): boolean {
  if (TRIGGER_NAMES.has(name)) {
    return (state.axes[name] ?? 0) > TRIGGER_PRESSED_THRESHOLD;
  }
  return state.buttons[name] === true;
}

// SDL may map the released position to 32768 / 65535 instead of zero.
export function triggerRest(state: NativeGamepadState): [number, number] {
  const baseline = (v = 0) => (Math.abs(v - 0.5) < 0.00001 ? 0.5 : 0);
  return [baseline(state.axes.leftTrigger), baseline(state.axes.rightTrigger)];
}

export function inputFrameFromNativeGamepad(
  state: NativeGamepadState,
  rest = triggerRest(state),
): InputFrame {
  const travel = (name: string, baseline: number) => {
    const raw = state.axes[name] ?? 0;
    if (!Number.isFinite(raw) || raw <= baseline + 0.00001) return 0;
    return Math.min(1, (raw - baseline) / (1 - baseline));
  };
  return {
    triggers: [travel("leftTrigger", rest[0]), travel("rightTrigger", rest[1])],
    buttons: STANDARD_BUTTON_NAMES.map((name) => isButtonPressed(state, name)),
    axes: STANDARD_AXIS_NAMES.map((name) => state.axes[name] ?? 0),
  };
}
