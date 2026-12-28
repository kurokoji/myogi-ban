import { NumberInput, SimpleGrid, Stack, Switch } from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { EditorLayoutUpdater } from "../../editor-helpers";
import type { DpadLayout, Layout } from "../../types";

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
      </Stack>
    </fieldset>
  );
}
