import { useTranslation } from "react-i18next";
import {
  type PadStickDragCallbacks,
  usePadStickDrag,
} from "../../hooks/usePadStickDrag";
import { cssVariables } from "../../style-types";
import type { PadStickStates, PadSticks } from "../../types";

interface PadStickLayerProps extends PadStickDragCallbacks {
  sticks?: PadSticks;
  states?: PadStickStates;
  editorMode?: boolean;
}

export function PadStickLayer({
  sticks,
  states,
  editorMode,
  ...callbacks
}: PadStickLayerProps) {
  const startDrag = usePadStickDrag(callbacks);
  const { t } = useTranslation();
  return (
    <>
      {(["left", "right"] as const).map((side) => {
        const stick = sticks?.[side];
        if (!stick?.visible) return null;
        const state = states?.[side] ?? { x: 0, y: 0, pressed: false };
        return (
          <div
            key={side}
            data-pad-stick={side}
            data-cap-style={stick.capStyle}
            role="img"
            aria-label={t(side === "left" ? "leftPadStick" : "rightPadStick")}
            onMouseDown={
              editorMode
                ? (event) => startDrag(event, side, stick.x, stick.y)
                : undefined
            }
            onClick={
              editorMode ? (event) => event.stopPropagation() : undefined
            }
            className={`pad-stick${state.pressed ? " pad-stick-pressed" : ""}`}
            style={{
              left: stick.x,
              top: stick.y,
              width: stick.size,
              height: stick.size,
              cursor: editorMode ? "move" : undefined,
              ...cssVariables({
                "--pad-stick-base": stick.baseColor,
                "--pad-stick-cap": state.pressed
                  ? stick.pressedColor
                  : stick.capColor,
              }),
            }}
          >
            <div
              className="pad-stick-cap"
              style={{
                transform: `translate(-50%, -50%) translate(${state.x * stick.size * 0.18}px, ${state.y * stick.size * 0.18}px)`,
              }}
            >
              {stick.capStyle !== "rubber" && (
                <span>{side === "left" ? "L" : "R"}</span>
              )}
            </div>
          </div>
        );
      })}
    </>
  );
}
