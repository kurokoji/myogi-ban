export const buttonIconPaths = {
  cross: "M4 4L20 20M20 4L4 20",
  circle: "M12 2.5a9.5 9.5 0 1 1 0 19a9.5 9.5 0 1 1 0-19Z",
  square: "M3.5 3.5H20.5V20.5H3.5Z",
  triangle: "M12 3L22 20H2Z",
  a: "M4 21L12 3L20 21M7 15H17",
  b: "M6 3H13.5a4.5 4.5 0 0 1 0 9H6M6 12H14a4.5 4.5 0 0 1 0 9H6V3",
  x: "M5 3L19 21M19 3L5 21",
  y: "M4 3L12 12L20 3M12 12V21",
  view: "M9 9H22V20H9ZM6 15H2V4H15V6",
  menu: "M3 5H21M3 12H21M3 19H21",
  create: "M12 4V11M3 8L7 13M21 8L17 13M5 19H19",
  options: "M5 6H19M5 12H19M5 18H19",
} as const;

export type ButtonIconName = keyof typeof buttonIconPaths;

export function isButtonIcon(value: unknown): value is ButtonIconName {
  return (
    typeof value === "string" && Object.keys(buttonIconPaths).includes(value)
  );
}
