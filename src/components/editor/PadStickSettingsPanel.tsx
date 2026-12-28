import {
  NumberInput,
  Paper,
  SimpleGrid,
  Stack,
  Switch,
  Text,
  Title,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { EditorLayoutUpdater } from "../../editor-helpers";
import { createPadSticks } from "../../pad-sticks";
import type { TranslationKey } from "../../translations/keys";
import type { Layout, PadStickLayout, PadStickSide } from "../../types";
import { DpadSettings } from "./DpadSettings";
import { ColorInput } from "./EditorInputs";

interface PadStickSettingsPanelProps {
  layout: Layout;
  updateLayout: EditorLayoutUpdater;
}

function PadStickSettings({
  side,
  stick,
  onChange,
}: {
  side: PadStickSide;
  stick: PadStickLayout;
  onChange: (change: Partial<PadStickLayout>) => void;
}) {
  const { t } = useTranslation();
  const numbers: {
    key: "x" | "y" | "size" | "axisX" | "axisY" | "button" | "deadzone";
    label: TranslationKey;
    min?: number;
    max?: number;
    step?: number;
  }[] = [
    { key: "x", label: "padStickX" },
    { key: "y", label: "padStickY" },
    { key: "size", label: "padStickSize", min: 16, max: 1000 },
    { key: "deadzone", label: "padDeadzone", min: 0, max: 0.95, step: 0.01 },
    { key: "axisX", label: "padAxisX", min: 0, max: 51 },
    { key: "axisY", label: "padAxisY", min: 0, max: 51 },
    { key: "button", label: "padStickButton", min: -1, max: 51 },
  ];
  return (
    <fieldset className="pad-stick-settings">
      <legend>{t(side === "left" ? "leftPadStick" : "rightPadStick")}</legend>
      <Stack gap="xs">
        <Switch
          label={t("showPadStick")}
          checked={stick.visible}
          onChange={(event) => onChange({ visible: event.target.checked })}
        />
        <SimpleGrid cols={2} spacing="xs">
          {numbers.map(({ key, label, min, max, step = 1 }) => (
            <NumberInput
              key={key}
              label={t(label)}
              size="xs"
              value={stick[key]}
              min={min}
              max={max}
              step={step}
              allowDecimal={key === "deadzone" || key === "x" || key === "y"}
              onChange={(value) => {
                if (typeof value === "number") onChange({ [key]: value });
              }}
            />
          ))}
        </SimpleGrid>
        <SimpleGrid cols={2} spacing="xs">
          <Switch
            label={t("padInvertX")}
            checked={stick.invertX}
            onChange={(event) => onChange({ invertX: event.target.checked })}
          />
          <Switch
            label={t("padInvertY")}
            checked={stick.invertY}
            onChange={(event) => onChange({ invertY: event.target.checked })}
          />
        </SimpleGrid>
        {(
          [
            ["baseColor", "padBaseColor"],
            ["capColor", "padCapColor"],
            ["pressedColor", "padPressedColor"],
          ] as const
        ).map(([key, label]) => (
          <ColorInput
            key={key}
            id={`pad-${side}-${key}`}
            label={t(label)}
            value={stick[key]}
            onChange={(event) => onChange({ [key]: event.target.value })}
          />
        ))}
      </Stack>
    </fieldset>
  );
}

export function PadStickSettingsPanel({
  layout,
  updateLayout,
}: PadStickSettingsPanelProps) {
  const { t } = useTranslation();
  const sticks = layout.padSticks ?? createPadSticks();
  return (
    <Paper className="panel" withBorder>
      <Stack gap="xs">
        <Title order={2}>{t("padSticks")}</Title>
        <DpadSettings layout={layout} updateLayout={updateLayout} />
        <Text size="xs" c="dimmed">
          {t("padStickInputHint")}
        </Text>
        {(["left", "right"] as const).map((side) => (
          <PadStickSettings
            key={side}
            side={side}
            stick={sticks[side]}
            onChange={(change) =>
              updateLayout((next) => {
                next.padSticks ??= createPadSticks();
                Object.assign(next.padSticks[side], change);
              })
            }
          />
        ))}
      </Stack>
    </Paper>
  );
}
