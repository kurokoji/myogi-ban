import { Button, Group, Modal, Text, Title } from "@mantine/core";
import { useReducedMotion } from "@mantine/hooks";
import { IconBook } from "@tabler/icons-react";
import { type ReactNode, useState } from "react";
import { useTranslation } from "react-i18next";
import { GuideScene, steps } from "./GuideScene";

const seenKey = "myogi-ban:guide-seen";
function firstLaunch() {
  try {
    return window.localStorage.getItem(seenKey) !== "1";
  } catch {
    return true;
  }
}

export function UsageGuide({ children }: { children?: ReactNode }) {
  const { t } = useTranslation();
  const [opened, setOpened] = useState(firstLaunch);
  function close() {
    setOpened(false);
    try {
      window.localStorage.setItem(seenKey, "1");
    } catch {
      /* Storage may be disabled. Keep the editor usable. */
    }
  }
  return (
    <>
      <Button
        ml="sm"
        size="compact-xs"
        variant="light"
        leftSection={<IconBook size={14} />}
        onClick={() => setOpened(true)}
      >
        {t("usageGuide")}
      </Button>
      {opened ? (
        <Modal
          opened
          centered
          size={560}
          onClose={close}
          title={t("usageGuide")}
          closeButtonProps={{ "aria-label": t("close") }}
          onKeyDown={(event) => {
            if (event.key !== "Escape") event.stopPropagation();
          }}
          closeOnClickOutside={false}
          transitionProps={{ duration: 0 }}
        >
          <Tour finish={close} />
        </Modal>
      ) : (
        children
      )}
    </>
  );
}

function Tour({ finish }: { finish: () => void }) {
  const { t } = useTranslation();
  const [index, setIndex] = useState(0);
  const reduce = useReducedMotion(false, { getInitialValueInEffect: false });
  const [choice, setChoice] = useState<boolean>();
  const paused = choice ?? reduce;
  const step = steps[index];
  const last = index === steps.length - 1;
  return (
    <>
      <Group justify="space-between" mb="sm">
        <Text size="sm" fw={600} c="dimmed">
          {index + 1} / {steps.length}
        </Text>
        <Button
          size="compact-xs"
          variant="subtle"
          onClick={() => setChoice(!paused)}
        >
          {t(paused ? "guidePlay" : "guidePause")}
        </Button>
      </Group>
      <GuideScene key={step} step={step} paused={paused} />
      <div aria-live="polite">
        <Title order={3} mt="md" size="lg">
          {t(step)}
        </Title>
        <Text size="sm" mt={6} mih="5em">
          {t(`${step}Hint` as const)}
        </Text>
        {step === "guideObs" && (
          <Text size="xs" c="dimmed" mt="xs">
            {t("guideBrowser")}
          </Text>
        )}
      </div>
      <Group justify="space-between" mt="sm">
        <Button
          variant="default"
          disabled={!index}
          onClick={() => setIndex(index - 1)}
        >
          {t("guideBack")}
        </Button>
        <Button onClick={last ? finish : () => setIndex(index + 1)}>
          {t(last ? "guideDone" : "guideNext")}
        </Button>
      </Group>
    </>
  );
}
