import { useState } from "react";
import { useTranslation } from "react-i18next";
import { cssVariables } from "../../style-types";

export const steps = [
  "guideChoose",
  "guideMove",
  "guideMap",
  "guideSave",
  "guidePlugin",
  "guideObs",
] as const;
type Step = (typeof steps)[number];
const paths = {
  guideChoose: [170, 89, 126, 152],
  guideMove: [231, 111, 248, 133],
  guideMap: [231, 111, 438, 148],
  guideSave: [120, 78, 170, 159],
  guidePlugin: [178, 118, 433, 118],
  guideObs: [49, 158, 383, 108],
};

export function GuideScene({ step, paused }: { step: Step; paused: boolean }) {
  const { t } = useTranslation();
  const [x, y, endX, endY] = paths[step];
  const [startAtResult] = useState(paused);
  return (
    <svg
      role="img"
      aria-label={t(step)}
      viewBox="0 0 520 218"
      className="guide-demo"
      data-static-start={startAtResult}
      style={{
        animationPlayState: paused ? "paused" : "running",
        ...cssVariables({ "--dx": `${endX - x}px`, "--dy": `${endY - y}px` }),
      }}
    >
      <defs>
        <pattern
          id="guide-grid"
          width="16"
          height="16"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="8" cy="8" r="1" fill="#383a55" />
        </pattern>
      </defs>
      <rect width="520" height="218" fill="url(#guide-grid)" />
      {step === "guidePlugin" ? (
        <PluginSetup />
      ) : (
        <>
          <DemoPanel step={step} />
          <DemoPreview step={step} />
        </>
      )}
      <g transform={`translate(${x} ${y})`}>
        <g className="guide-travel">
          <circle r="14" fill="#b9acff" opacity=".35" />
          <path
            d="M0 0L5 24L10 18L16 28L21 25L15 15L24 14Z"
            stroke="#1b182e"
            strokeWidth="1.8"
            fill="white"
          />
        </g>
      </g>
    </svg>
  );
}
function DemoPanel({ step }: { step: Step }) {
  const { t } = useTranslation();
  const move = step === "guideMove";
  const map = step === "guideMap";
  const choose = step === "guideChoose";
  const save = step === "guideSave";
  const obs = step === "guideObs";
  return (
    <g transform={move || map ? "translate(298 0)" : undefined}>
      <rect
        x="15"
        y="16"
        width="193"
        height="186"
        rx="10"
        fill="#25283b"
        stroke="#474b64"
      />
      <text x="30" y="44" fontWeight="700">
        {t(
          obs
            ? "guideSources"
            : map
              ? "buttonMapping"
              : move
                ? "buttonLayoutAndSize"
                : "layout",
        )}
      </text>
      {choose && (
        <>
          <text x="30" y="70">
            {t("openLayout")}
          </text>
          <rect
            x="28"
            y="78"
            width="164"
            height="28"
            rx="5"
            fill="#151725"
            stroke="#9484ff"
          />
          <text x="38" y="97">
            PS5 Pad
          </text>
          <path d="M169 89l5 5 5-5" stroke="white" fill="none" />
          <g className="guide-reveal">
            <rect
              x="28"
              y="110"
              width="164"
              height="77"
              rx="5"
              fill="#373b53"
            />
            <rect
              x="31"
              y="136"
              width="158"
              height="24"
              rx="4"
              fill="#6754ca"
            />
            <text x="38" y="128">
              PS4 Pad
            </text>
            <text x="38" y="153">
              PS5 Pad
            </text>
            <text x="38" y="178">
              Xbox Pad
            </text>
          </g>
        </>
      )}
      {save && (
        <>
          <rect x="28" y="59" width="164" height="32" rx="6" fill="#51468b" />
          <text x="110" y="80" textAnchor="middle">
            {t("saveAs")}
          </text>
          <g className="guide-reveal">
            <rect
              x="28"
              y="104"
              width="164"
              height="30"
              rx="5"
              fill="#141727"
            />
            <text x="38" y="124">
              PS5 Pad-copy
            </text>
            <rect
              x="112"
              y="144"
              width="80"
              height="30"
              rx="5"
              fill="#6754ca"
            />
            <text x="152" y="164" textAnchor="middle">
              {t("save")}
            </text>
          </g>
        </>
      )}
      {obs && (
        <>
          <rect x="29" y="62" width="165" height="69" rx="5" fill="#161727" />
          <g className="guide-result">
            <rect x="34" y="68" width="155" height="30" rx="4" fill="#494074" />
            <text x="44" y="88">
              {t("appTitle")}
            </text>
          </g>
          <rect x="32" y="141" width="34" height="34" rx="6" fill="#6754ca" />
          <path d="M40 158h18M49 149v18" stroke="white" strokeWidth="2.5" />
        </>
      )}
      {move &&
        ["X", "Y"].map((a, i) => (
          <g key={a} transform={`translate(29 ${70 + i * 54})`}>
            <text>{a} (px)</text>
            <rect y="7" width="162" height="30" rx="5" fill="#141727" />
            <text x="10" y="27">
              {paths.guideMove[i]}
            </text>
            <g className="guide-result">
              <rect y="7" width="162" height="30" rx="5" fill="#40396d" />
              <text x="10" y="27">
                {paths.guideMove[i + 2]}
              </text>
            </g>
          </g>
        ))}
      {map && (
        <>
          <text x="30" y="78" className="guide-reveal">
            {t("assigning")}
          </text>
          <path
            d="M54 155Q64 98 86 111H142Q169 103 174 161Q171 187 145 158H82Q50 184 54 155"
            fill="#dddff3"
          />
          <path stroke="#282942" strokeWidth="6" d="M74 135h22m-11-11v22" />
          <circle
            cx="140"
            cy="148"
            r="9"
            fill="#7766d4"
            className="guide-flash"
          />
        </>
      )}
    </g>
  );
}
function DemoPreview({ step }: { step: Step }) {
  const { t } = useTranslation();
  const move = step === "guideMove";
  const map = step === "guideMap";
  const choose = step === "guideChoose";
  const save = step === "guideSave";
  const obs = step === "guideObs";
  return obs ? (
    <g className="guide-reveal">
      <rect x="231" y="43" width="270" height="134" rx="8" fill="#303347" />
      <text x="249" y="72">
        {t("guideAddSource")}
      </text>
      <rect x="246" y="87" width="240" height="36" rx="5" fill="#6754ca" />
      <text x="260" y="110">
        Myogi Ban
      </text>
      <path
        className="guide-result"
        d="M449 104l6 6 11-12"
        fill="none"
        stroke="#82ffcf"
        strokeWidth="3"
      />
    </g>
  ) : (
    <g transform={move || map ? "translate(-217 0)" : undefined}>
      <g className={choose ? "guide-result" : undefined}>
        <path
          d="M241 157Q244 60 288 51Q365 39 442 51Q486 60 489 157Q487 201 446 150H284Q243 201 241 157"
          fill="#ebeafa"
        />
        <path
          d="M309 54H421L408 102H322Z"
          fill="#bdbbd6"
          stroke="#8871ff"
          strokeWidth="3"
        />
        <path d="M266 93h32m-16-16v32" stroke="#353649" strokeWidth="10" />
        {[325, 405].map((cx) => (
          <circle
            key={cx}
            cx={cx}
            cy="130"
            r="16"
            fill="#292a40"
            stroke="#565870"
            strokeWidth="4"
          />
        ))}
        {[
          [448, 75],
          [430, 93],
          [466, 93],
          [448, 111],
        ].map(([cx, cy], i) => (
          <g
            key={`${cx}:${cy}`}
            className={i === 3 && move ? "guide-travel" : undefined}
          >
            <circle
              cx={cx}
              cy={cy}
              r="10"
              fill={i === 3 ? "#7955ea" : "#535571"}
              className={i === 3 && map ? "guide-flash" : undefined}
            />
          </g>
        ))}
      </g>
      {save && (
        <text className="guide-result" x="365" y="193" textAnchor="middle">
          {t("saved")}
        </text>
      )}
    </g>
  );
}

function PluginSetup() {
  const { t } = useTranslation();
  return (
    <>
      <path
        d="M244 111h32m-9-9 9 9-9 9"
        stroke="#a99bff"
        strokeWidth="3"
        fill="none"
      />
      {(["downloadObsPluginUpdate", "installObsPluginUpdate"] as const).map(
        (key, index) => (
          <g
            key={key}
            transform={index ? "translate(266 0)" : undefined}
            className={index ? "guide-reveal" : undefined}
          >
            <rect
              x="12"
              y="38"
              width="230"
              height="142"
              rx="10"
              fill="#25283b"
              stroke="#474b64"
            />
            <text x="28" y="71" fontWeight="700">
              Myogi Ban · OBS
            </text>
            <rect
              x="24"
              y="92"
              width="206"
              height="40"
              rx="6"
              fill={index ? "#6754ca" : "#51468b"}
            />
            <text x="127" y="117" textAnchor="middle" fontSize="13">
              {t(key)}
            </text>
            {index === 0 && (
              <>
                <rect
                  x="25"
                  y="150"
                  width="202"
                  height="5"
                  rx="2"
                  fill="#151725"
                />
                <rect
                  className="guide-download"
                  x="25"
                  y="150"
                  width="202"
                  height="5"
                  rx="2"
                  fill="#ad99ff"
                />
              </>
            )}
          </g>
        ),
      )}
    </>
  );
}
