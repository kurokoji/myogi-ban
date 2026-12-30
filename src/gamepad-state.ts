import { readDpad } from "./dpad";
import {
  type ButtonMapping,
  type GamepadManager,
  isMappingPressed,
  type StickMapping,
} from "./gamepad";
import type { InputFrame } from "./native-input";
import { readPadStickStates } from "./pad-sticks";
import type { PadStickStates } from "./types";
import { type GamepadState, type Layout, STICK_NAMES } from "./types";

function triggerLevels(
  layout: Layout,
  mappings: ButtonMapping[],
  read: (input: number) => number | undefined,
) {
  let levels: GamepadState["triggerLevels"];
  for (let i = 0; i < layout.totalbuttonshow; i++) {
    const input = mappings[i];
    if (!layout.buttons[i]?.analogTrigger || (input !== 6 && input !== 7))
      continue;
    const value = read(input);
    if (value === undefined || !Number.isFinite(value)) continue;
    levels ??= {};
    levels[i] = Math.max(0, Math.min(1, value));
  }
  return levels ? { triggerLevels: levels } : {};
}

export interface GamepadSnapshot {
  triggerLevels?: GamepadState["triggerLevels"];
  dpad?: boolean[];
  padSticks?: PadStickStates;
  stickClass: string;
  stickStatus: boolean[];
  pressedButtons: boolean[];
  inputs: number[];
  statusChanged: boolean;
}

export function areGamepadStatesEqual(
  previous: GamepadState,
  next: GamepadState,
): boolean {
  return (
    Object.keys(previous.triggerLevels ?? {}).length ===
      Object.keys(next.triggerLevels ?? {}).length &&
    Object.entries(previous.triggerLevels ?? {}).every(
      ([index, value]) => next.triggerLevels?.[Number(index)] === value,
    ) &&
    previous.dpad?.join() === next.dpad?.join() &&
    previous.stick === next.stick &&
    previous.connected === next.connected &&
    previous.layout === next.layout &&
    (["left", "right"] as const).every((side) => {
      const a = previous.padSticks?.[side];
      const b = next.padSticks?.[side];
      return a?.x === b?.x && a?.y === b?.y && a?.pressed === b?.pressed;
    }) &&
    previous.buttons.length === next.buttons.length &&
    previous.buttons.every((pressed, index) => pressed === next.buttons[index])
  );
}

export function gamepadStateForBroadcast(
  previous: GamepadState | null,
  next: GamepadState,
): GamepadState | null {
  return previous && areGamepadStatesEqual(previous, next) ? null : next;
}

export function createEmptySnapshot(layout: Layout): GamepadSnapshot {
  return {
    ...readDpad(layout, () => false),
    ...(layout.padSticks
      ? { padSticks: readPadStickStates(layout.padSticks, [], []) }
      : {}),
    stickClass: "stick",
    stickStatus: [false, false, false, false],
    pressedButtons: Array.from({ length: layout.totalbuttonshow }, () => false),
    inputs: [],
    statusChanged: false,
  };
}

/** Applies the layout's assignments to input read outside the browser. */
export function snapshotFromInputFrame(
  frame: InputFrame,
  layout: Layout,
  buttonMappings: ButtonMapping[],
  stickMappings: StickMapping[],
): GamepadSnapshot {
  const isPressed = (mapping: ButtonMapping): boolean =>
    isMappingPressed(mapping, frame.buttons, frame.axes, []);
  const stickStatus = [0, 1, 2, 3].map((i) => isPressed(stickMappings[i]));
  const stickClass = stickStatus.reduce(
    (classes, pressed, i) =>
      pressed ? `${classes} ${STICK_NAMES[i]}` : classes,
    "stick",
  );
  const inputs: number[] = [];
  const pressedButtons = Array.from(
    { length: layout.totalbuttonshow },
    (_, i) => {
      const pressed = isPressed(buttonMappings[i]);
      if (pressed) inputs.push(i);
      return pressed;
    },
  );

  return {
    ...triggerLevels(layout, buttonMappings, (i) => frame.triggers?.[i - 6]),
    ...readDpad(layout, isPressed),
    stickClass,
    stickStatus,
    pressedButtons,
    inputs,
    statusChanged: inputs.length > 0,
    ...(layout.padSticks
      ? {
          padSticks: readPadStickStates(
            layout.padSticks,
            frame.axes,
            frame.buttons,
          ),
        }
      : {}),
  };
}

export function readGamepadSnapshot(
  gamepadManager: GamepadManager,
  gamepad: Gamepad,
  layout: Layout,
  buttonMappings: ButtonMapping[],
  stickMappings: StickMapping[],
): GamepadSnapshot {
  let stickClass = "stick";
  const stickStatus = [false, false, false, false];

  for (let i = 0; i < 4; i++) {
    if (gamepadManager.isButtonPressed(stickMappings[i], gamepad)) {
      stickClass += ` ${STICK_NAMES[i]}`;
      stickStatus[i] = true;
    }
  }

  const inputs: number[] = [];
  let statusChanged = false;
  const pressedButtons = Array.from(
    { length: layout.totalbuttonshow },
    (_, i) => {
      const pressed = gamepadManager.isButtonPressed(
        buttonMappings[i],
        gamepad,
      );
      if (pressed) {
        inputs.push(i);
        statusChanged = true;
      }
      return pressed;
    },
  );

  return {
    stickClass,
    stickStatus,
    pressedButtons,
    inputs,
    ...triggerLevels(layout, buttonMappings, (i) => gamepad.buttons[i]?.value),
    ...readDpad(layout, (i) => gamepadManager.isButtonPressed(i, gamepad)),
    statusChanged,
    ...(layout.padSticks
      ? {
          padSticks: readPadStickStates(
            layout.padSticks,
            gamepad.axes,
            gamepad.buttons.map((b) => b.pressed),
          ),
        }
      : {}),
  };
}
