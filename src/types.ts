import type { ButtonIconName } from "./button-icons";
export type ButtonShape = "circle" | "pill" | "rounded" | "square" | "trigger";

export interface ButtonLayout {
  x: string;
  y: string;
  w: string;
  h: string;
  img: string;
  xp: string;
  yp: string;
  wp: string;
  hp: string;
  imgp: string;
  rotation?: string;
  analogTrigger?: boolean;
  useCss?: boolean;
  cssColor?: string;
  cssPressedColor?: string;
  cssBorderColor?: string;
  cssPressedBorderColor?: string;
  cssBorderMatchesColor?: boolean;
  cssTransition?: string;
  cssEasing?: string;
  cssShape?: ButtonShape;
  icon?: ButtonIconName;
  text?: string;
  cssTextColor?: string;
  cssTextSize?: string;
  cssTextBold?: boolean;
  cssTextItalic?: boolean;
  cssTextOutline?: boolean;
  cssTextOutlineColor?: string;
  cssTextRotation?: string;
}

export interface StickLayout {
  x: string;
  y: string;
  w: string;
  h: string;
  cssColor?: string;
  cssPlateColor?: string;
  cssTransition?: string;
  cssEasing?: string;
}

export interface DpadLayout {
  showBase?: boolean;
  showArrows?: boolean;
  baseColor?: string;
  color?: string;
  pressedColor?: string;
  shape?: "split" | "cross" | "disc";
  visible: boolean;
  x: number;
  y: number;
  size: number;
}
export type PadStickSide = "left" | "right";

export interface PadStickLayout {
  visible: boolean;
  x: number;
  y: number;
  size: number;
  baseColor: string;
  capStyle?: "rubber";
  capColor: string;
  pressedColor: string;
  axisX: number;
  axisY: number;
  button: number;
  deadzone: number;
  invertX: boolean;
  invertY: boolean;
}

export type PadSticks = Record<PadStickSide, PadStickLayout>;

export interface PadStickState {
  x: number;
  y: number;
  pressed: boolean;
}

export type PadStickStates = Record<PadStickSide, PadStickState>;

export interface BackgroundConfig {
  show: boolean;
  opacity: number;
  image: string;
  scale: string;
  w: string;
  h: string;
  useCss?: boolean;
  cssColor?: string;
  cssBorderRadius?: number;
}

export interface LayoutGuides {
  vertical: number[];
  horizontal: number[];
}

export interface Layout {
  sourceFormatVersion: 1 | 2 | 3;
  /** Stable identity: directory name, asset path, and API key. */
  id: string;
  version: string;
  name: string;
  totalbuttonshow: number;
  showstick: boolean;
  stick: StickLayout;
  dpad?: DpadLayout;
  padSticks?: PadSticks;
  defaultbuttons: ButtonLayout;
  buttons: ButtonLayout[];
  background: BackgroundConfig;
  guides: LayoutGuides;
  buttonMappings?: number[];
  stickMappings?: number[];
}

export interface GamepadState {
  triggerLevels?: Record<number, number>;
  dpad?: boolean[];
  padSticks?: PadStickStates;
  stick: string;
  buttons: boolean[];
  connected: boolean;
  layout: Layout;
}

export interface UserSpecificConfig {
  enable: boolean;
  n: { axis: string; value: string };
  u: { axis: string; value: string };
  d: { axis: string; value: string };
  l: { axis: string; value: string };
  r: { axis: string; value: string };
  ul: { axis: string; value: string };
  dl: { axis: string; value: string };
  ur: { axis: string; value: string };
  dr: { axis: string; value: string };
  status: Array<{ axis: string; value: string }>;
}

export interface LayoutEntry {
  /** Directory name, asset path segment, and API key. */
  id: string;
  name: string;
  builtin: boolean;
}

export type OperationStatus =
  | { kind: "success"; message: string }
  | { kind: "error"; message: string }
  | null;

export const STICK_NAMES = [
  "stick-up",
  "stick-down",
  "stick-left",
  "stick-right",
] as const;
export const DPAD_NAMES = ["Up", "Down", "Left", "Right"] as const;
export const TOTAL_BUTTONS = 52;
export const PORT = 33770;
export const SERVER_URL = `http://localhost:${PORT}`;
