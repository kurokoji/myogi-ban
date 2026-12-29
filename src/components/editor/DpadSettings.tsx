import {
  NativeSelect,
  NumberInput,
  SimpleGrid,
  Stack,
  Switch,
} from "@mantine/core";
import { useTranslation } from "react-i18next";
import { dpadColors, isDpadShape } from "../../dpad";
import type { EditorLayoutUpdater } from "../../editor-helpers";
import type { DpadLayout, Layout } from "../../types";
import { ColorInput } from "./EditorInputs";

export function DpadSettings({
  layout,
  updateLayout,
}: {
  layout: Layout;
  updateLayout: EditorLayoutUpdater;
}) {
  const { t } = useTranslation();
  const pad = layout.dpad ?? {
    visible: false,
    x: Math.round(Number(layout.background.w) / 2),
    y: Math.round(Number(layout.background.h) / 2),
    size: 80,
  };
  function change(patch: Partial<DpadLayout>) {
    updateLayout((next) => {
      next.dpad = { ...(next.dpad ?? pad), ...patch };
    });
  }
  return (
    <fieldset className="pad-stick-settings">
      <legend>{t("dpad")}</legend>
      <Stack gap="xs">
        <Switch
          label={t("showPadStick")}
          checked={pad.visible}
          onChange={(e) => change({ visible: e.currentTarget.checked })}
        />
        <NativeSelect
          label={t("dpadShape")}
          value={pad.shape ?? "split"}
          data={[
            { value: "split", label: t("dpadSplit") },
            { value: "cross", label: t("dpadCross") },
            { value: "disc", label: t("dpadDisc") },
          ]}
          onChange={(event) => {
            const shape = event.currentTarget.value;
            if (isDpadShape(shape)) change({ shape });
          }}
        />
        <SimpleGrid cols={3}>
          {(["x", "y", "size"] as const).map((key) => (
            <NumberInput
              key={key}
              label={t(
                (
                  {
                    x: "padStickX",
                    y: "padStickY",
                    size: "padStickSize",
                  } as const
                )[key],
              )}
              value={pad[key]}
              min={key === "size" ? 16 : undefined}
              max={key === "size" ? 1000 : undefined}
              allowDecimal={false}
              onChange={(v) => {
                if (
                  typeof v === "number" &&
                  (key !== "size" || (v >= 16 && v <= 1000))
                )
                  change({ [key]: v });
              }}
            />
          ))}
        </SimpleGrid>
        <SimpleGrid cols={3}>
          {(
            [
              ["baseColor", "padBaseColor"],
              ["color", "dpadColor"],
              ["pressedColor", "dpadPressedColor"],
            ] as const
          ).map(([key, label]) => (
            <ColorInput
              key={key}
              id={`dpad-${key}`}
              label={t(label)}
              value={pad[key] ?? dpadColors[key]}
              onChange={(event) => change({ [key]: event.target.value })}
            />
          ))}
        </SimpleGrid>
        <SimpleGrid cols={2}>
          <Switch
            label={t("dpadShowBase")}
            checked={pad.showBase ?? true}
            onChange={(e) => change({ showBase: e.currentTarget.checked })}
          />
          <Switch
            label={t("dpadShowArrows")}
            checked={pad.showArrows ?? true}
            onChange={(e) => change({ showArrows: e.currentTarget.checked })}
          />
        </SimpleGrid>
      </Stack>
    </fieldset>
  );
}
