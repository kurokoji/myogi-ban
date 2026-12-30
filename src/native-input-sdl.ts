import {
  inputFrameFromNativeGamepad,
  type NativeGamepadState,
  type NativeInputSource,
  triggerRest,
} from "./native-input";

interface SdlControllerInstance extends NativeGamepadState {
  on(event: string, listener: (...args: never[]) => void): unknown;
  close(): void;
}

interface SdlDevice {
  id: number;
  mapping?: string | null;
}

interface RawJoystick {
  readonly buttons: readonly boolean[];
  readonly closed: boolean;
  on(
    event: "buttonDown" | "buttonUp",
    listener: (event: { button: number }) => void,
  ): unknown;
  close(): void;
}

/** The slice of `@kmamal/sdl` that is used, so tests can fake it. */
export interface SdlModule {
  joystick?: {
    devices: readonly SdlDevice[];
    openDevice(device: SdlDevice): RawJoystick;
  };
  controller: {
    devices: readonly SdlDevice[];
    openDevice(device: unknown): SdlControllerInstance;
    on(event: string, listener: (...args: never[]) => void): unknown;
    off(event: string, listener: (...args: never[]) => void): unknown;
  };
}

// @kmamal/sdl omits touchpad from its named controller buttons. SDL's
// mapping identifies the raw button on the matching joystick instance.
function openTouchpad(sdl: SdlModule, device: SdlDevice) {
  const match = device.mapping?.match(/(?:^|,)touchpad:b(\d+)(?:,|$)/);
  if (!match || !sdl.joystick) return;
  const source = sdl.joystick.devices.find((item) => item.id === device.id);
  if (!source) return;
  try {
    return { raw: sdl.joystick.openDevice(source), index: Number(match[1]) };
  } catch {
    // A missing raw device must not disable the rest of the controller.
    return;
  }
}

const CHANGE_EVENTS = ["buttonDown", "buttonUp", "axisMotion"] as const;

export function createSdlInputSource(sdl: SdlModule): NativeInputSource {
  return {
    subscribe(listener) {
      let active: SdlControllerInstance | null = null;
      let subscribed = true;

      let touchpad: ReturnType<typeof openTouchpad>;
      const closeTouchpad = () => {
        const raw = touchpad?.raw;
        touchpad = undefined;
        if (raw && !raw.closed) raw.close();
      };
      const open = (device: SdlDevice): void => {
        const controller = sdl.controller.openDevice(device);
        active = controller;
        touchpad = openTouchpad(sdl, device);
        let rest = triggerRest(controller);
        let awaitingAxes =
          controller.axes.leftTrigger === undefined &&
          controller.axes.rightTrigger === undefined;
        const emit = (): void => {
          if (subscribed && active === controller) {
            if (
              awaitingAxes &&
              (controller.axes.leftTrigger !== undefined ||
                controller.axes.rightTrigger !== undefined)
            ) {
              rest = triggerRest(controller);
              awaitingAxes = false;
            }
            const frame = inputFrameFromNativeGamepad(controller, rest);
            if (touchpad)
              frame.buttons[17] =
                !touchpad.raw.closed &&
                touchpad.raw.buttons[touchpad.index] === true;
            listener(frame);
          }
        };
        for (const event of ["buttonDown", "buttonUp"] as const) {
          touchpad?.raw.on(event, ({ button }) => {
            if (button === touchpad?.index) emit();
          });
        }
        for (const event of CHANGE_EVENTS) controller.on(event, emit);
        controller.on("close", () => {
          if (active !== controller) return;
          active = null;
          closeTouchpad();
          if (subscribed) listener(null);
        });
      };
      const openIfIdle = (): void => {
        const device = sdl.controller.devices[0];
        if (subscribed && !active && device) open(device);
      };

      sdl.controller.on("deviceAdd", openIfIdle);
      openIfIdle();

      return () => {
        subscribed = false;
        sdl.controller.off("deviceAdd", openIfIdle);
        closeTouchpad();
        active?.close();
        active = null;
      };
    },
  };
}

/**
 * Loads SDL on first use. Requiring the native module initializes SDL, which
 * can interfere with the Gamepad API in the editor, so it must not happen at
 * startup. A missing or broken binary only disables native input.
 */
export function loadSdlInputSource(
  load: () => SdlModule,
  log: (message: string) => void = console.warn,
): NativeInputSource {
  let source: NativeInputSource | null | undefined;
  return {
    subscribe(listener) {
      if (source === undefined) {
        try {
          source = createSdlInputSource(load());
        } catch (error) {
          log(`Native controller input is unavailable: ${String(error)}`);
          source = null;
        }
      }
      return source ? source.subscribe(listener) : () => {};
    },
  };
}
