import { useTranslation } from "react-i18next";
import { dpadColors } from "../../dpad";
import {
  type PadStickDragCallbacks,
  usePadStickDrag,
} from "../../hooks/usePadStickDrag";
import type { DpadLayout } from "../../types";

const keyPaths = {
  split: "M34 13Q34 8 39 8H61Q66 8 66 13V31L53 45Q50 48 47 45L34 31Z",
  cross: "M34 34V13Q34 8 39 8H61Q66 8 66 13V34L50 50Z",
  disc: "M19 19A44 44 0 0 1 81 19L50 50Z",
};
interface Props extends PadStickDragCallbacks<"dpad"> {
  pad: DpadLayout;
  pressed?: boolean[];
  editorMode?: boolean;
}

export function DpadLayer({ pad, pressed, editorMode, ...callbacks }: Props) {
  const { t } = useTranslation();
  const color = pad.color ?? dpadColors.color;
  const rim = pad.color ? `color-mix(in srgb, ${color} 65%, black)` : "#060708";
  const highlight = pad.color
    ? `color-mix(in srgb, ${color} 40%, white)`
    : "#777a80";
  const drag = usePadStickDrag(callbacks);
  return (
    <div
      role="img"
      aria-label={t("dpad")}
      style={{
        position: "absolute",
        left: pad.x,
        top: pad.y,
        width: pad.size,
        height: pad.size,
        transform: "translate(-50%, -50%)",
        zIndex: 5,
        cursor: editorMode ? "move" : undefined,
      }}
      onMouseDown={
        editorMode ? (e) => drag(e, "dpad", pad.x, pad.y) : undefined
      }
      onClick={editorMode ? (e) => e.stopPropagation() : undefined}
    >
      <svg viewBox="0 0 100 100" aria-hidden="true">
        {pad.showBase !== false && (
          <circle
            cx="50"
            cy="50"
            r="48"
            fill={pad.baseColor ?? dpadColors.baseColor}
            stroke="#45474a"
          />
        )}
        {(["up", "down", "left", "right"] as const).map((direction, i) => (
          <g
            key={direction}
            data-direction={direction}
            data-pressed={!!pressed?.[i]}
            transform={`rotate(${[0, 180, 270, 90][i]} 50 50)`}
          >
            <path
              d={keyPaths[pad.shape ?? "split"]}
              fill={
                pressed?.[i]
                  ? (pad.pressedColor ?? dpadColors.pressedColor)
                  : color
              }
              stroke={rim}
              strokeWidth={!pad.shape || pad.shape === "split" ? 3 : 1}
            />
            <path
              d={
                pad.shape === "disc"
                  ? "M24 19A41 41 0 0 1 76 19"
                  : "M37 29V14Q37 11 41 11H60"
              }
              stroke={highlight}
              strokeWidth="2"
              fill="none"
            />
            {pad.showArrows !== false && (
              <polygon
                points="44,24 50,17 56,24"
                fill={pressed?.[i] ? "white" : "#93969b"}
              />
            )}
          </g>
        ))}
        {pad.shape === "cross" && (
          <rect x="35" y="35" width="30" height="30" fill={color} />
        )}
        {pad.shape === "disc" && (
          <circle cx="50" cy="50" r="15" fill={color} stroke={rim} />
        )}
      </svg>
    </div>
  );
}
