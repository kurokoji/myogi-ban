import { ActionIcon, Button, SimpleGrid, Stack } from "@mantine/core";
import { useTranslation } from "react-i18next";
import type { ButtonIconName } from "../../button-icons";
import { isTranslationKey, type TranslationKey } from "../../translations/keys";
import { ButtonIcon } from "../gamepad/ButtonIcon";

const choices = [
  ["cross", "iconCross"],
  ["circle", "iconCircle"],
  ["square", "iconSquare"],
  ["triangle", "iconTriangle"],
  ["a", "A"],
  ["b", "B"],
  ["x", "X"],
  ["y", "Y"],
  ["view", "iconView"],
  ["menu", "iconMenu"],
  ["create", "iconCreate"],
  ["options", "iconOptions"],
] as const satisfies readonly (readonly [
  ButtonIconName,
  TranslationKey | "A" | "B" | "X" | "Y",
])[];

export function ButtonIconPicker({
  icon,
  onChange,
}: {
  icon?: ButtonIconName;
  onChange: (value?: ButtonIconName) => void;
}) {
  const { t } = useTranslation();
  return (
    <Stack gap="xs" className="selected-button-text-control">
      <SimpleGrid cols={2} spacing={4}>
        <Button
          size="xs"
          variant={!icon ? "filled" : "light"}
          aria-pressed={!icon}
          onClick={() => onChange()}
        >
          {t("buttonText")}
        </Button>
        <Button
          size="xs"
          variant={icon ? "filled" : "light"}
          aria-pressed={!!icon}
          onClick={() => onChange(icon ?? "cross")}
        >
          {t("buttonIcon")}
        </Button>
      </SimpleGrid>
      {icon && (
        <SimpleGrid cols={4} spacing={4}>
          {choices.map(([name, key]) => {
            const label = isTranslationKey(key) ? t(key) : key;
            return (
              <ActionIcon
                key={name}
                size="lg"
                w="100%"
                variant={icon === name ? "filled" : "default"}
                aria-label={label}
                title={label}
                aria-pressed={icon === name}
                onClick={() => onChange(name)}
              >
                <ButtonIcon name={name} />
              </ActionIcon>
            );
          })}
        </SimpleGrid>
      )}
    </Stack>
  );
}
