import { useTranslation } from "react-i18next";
import {
  type PadStickDragCallbacks,
  usePadStickDrag,
} from "../../hooks/usePadStickDrag";
import type { DpadLayout } from "../../types";

interface Props extends PadStickDragCallbacks<"dpad"> {
  pad: DpadLayout;
  pressed?: boolean[];
  editorMode?: boolean;
}

export function DpadLayer({ pad, pressed, editorMode, ...callbacks }: Props) {
  const { t } = useTranslation();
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
        <circle cx="50" cy="50" r="48" fill="#141517" stroke="#45474a" />
        {(["up", "down", "left", "right"] as const).map((direction, i) => (
          <g
            key={direction}
            data-direction={direction}
            data-pressed={!!pressed?.[i]}
            transform={`rotate(${[0, 180, 270, 90][i]} 50 50)`}
          >
            <path
              d="M34 13Q34 8 39 8H61Q66 8 66 13V31L53 45Q50 48 47 45L34 31Z"
              fill={pressed?.[i] ? "#00b9ef" : "#292b30"}
              stroke="#060708"
              strokeWidth="3"
            />
            <path
              d="M37 29V14Q37 11 41 11H60"
              stroke="#777a80"
              strokeWidth="2"
              fill="none"
            />
            <path
              d="M44 24L50 17L56 24Z"
              fill={pressed?.[i] ? "white" : "#93969b"}
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
