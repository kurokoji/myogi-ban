import assert from "node:assert/strict";
import test from "node:test";
import { cloneLayout } from "../src/editor-helpers";
import type { GamepadManager } from "../src/gamepad";
import {
  createEmptySnapshot,
  gamepadStateForBroadcast,
  readGamepadSnapshot,
  snapshotFromInputFrame,
} from "../src/gamepad-state";
import { createDefaultLayout } from "../src/layout";
import {
  deserializeLayoutDocument,
  serializeLayoutDocument,
} from "../src/layout-document";
import { parseImportedLayoutJson } from "../src/layout-validation";
import { createPadSticks } from "../src/pad-sticks";
import type { GamepadState } from "../src/types";

test("independent left and right pad stick settings survive layout serialization", () => {
  const layout = createDefaultLayout();
  layout.padSticks = createPadSticks();
  layout.padSticks.left.visible = true;
  layout.padSticks.right.x = 420;
  layout.padSticks.right.axisX = 4;
  layout.padSticks.right.invertY = true;
  const restored = deserializeLayoutDocument(serializeLayoutDocument(layout));
  assert.deepEqual(restored.padSticks, layout.padSticks);
  assert.equal(
    deserializeLayoutDocument(serializeLayoutDocument(createDefaultLayout()))
      .padSticks,
    undefined,
  );
});

test("invalid pad stick settings are rejected in current documents and runtime imports", () => {
  for (const invalid of [
    null,
    [],
    {},
    { ...createPadSticks(), left: { ...createPadSticks().left, axisX: -1 } },
    { ...createPadSticks(), right: { ...createPadSticks().right, size: 0 } },
    { ...createPadSticks(), left: { ...createPadSticks().left, deadzone: 1 } },
  ]) {
    const layout = createDefaultLayout();
    const doc = { ...serializeLayoutDocument(layout), padSticks: invalid };
    assert.throws(() => deserializeLayoutDocument(doc));
    assert.throws(() =>
      parseImportedLayoutJson(
        JSON.stringify({ ...layout, padSticks: invalid }),
      ),
    );
  }
});

test("editing a cloned pad stick does not change the original or the other stick", () => {
  const original = createDefaultLayout();
  original.padSticks = createPadSticks();
  const copy = cloneLayout(original);
  if (!copy.padSticks) throw new Error("Missing cloned pad sticks");
  copy.padSticks.left.x = 42;
  assert.equal(original.padSticks.left.x, 190);
  assert.equal(copy.padSticks.right.x, 345);
});

test("both input paths retain independent analog travel, inversion, deadzone and clicks", () => {
  const layout = createDefaultLayout();
  layout.padSticks = createPadSticks();
  layout.padSticks.right.invertY = true;
  const frame = {
    axes: [0.5, -0.25, -0.75, 0.4],
    buttons: Array.from({ length: 17 }, (_, i) => i === 11),
  };
  const native = snapshotFromInputFrame(frame, layout, [], []);
  assert.deepEqual(native.padSticks, {
    left: { x: 0.5, y: -0.25, pressed: false },
    right: { x: -0.75, y: -0.4, pressed: true },
  });
  const browser = readGamepadSnapshot(
    { isButtonPressed: () => false } as unknown as GamepadManager,
    {
      axes: frame.axes,
      buttons: frame.buttons.map((pressed) => ({ pressed })),
    } as Gamepad,
    layout,
    [],
    [],
  );
  assert.deepEqual(browser.padSticks, native.padSticks);
  assert.deepEqual(
    snapshotFromInputFrame(
      { axes: [0.04, -0.02, 0, 0], buttons: [] },
      layout,
      [],
      [],
    ).padSticks,
    createEmptySnapshot(layout).padSticks,
  );
  layout.padSticks.left.axisX = 4;
  layout.padSticks.left.invertX = true;
  layout.padSticks.left.button = -1;
  const state = snapshotFromInputFrame(
    { axes: [0, 0, Number.NaN, 0, 5], buttons: [] },
    layout,
    [],
    [],
  ).padSticks;
  assert.deepEqual(state?.left, { x: -1, y: 0, pressed: false });
  assert.deepEqual(state?.right, { x: 0, y: 0, pressed: false });
});

test("OBS receives stick-only changes without broadcasting identical analog states again", () => {
  const layout = createDefaultLayout();
  layout.padSticks = createPadSticks();
  const previous: GamepadState = {
    stick: "stick",
    buttons: [],
    connected: true,
    layout,
    padSticks: createEmptySnapshot(layout).padSticks,
  };
  const next: GamepadState = {
    ...previous,
    padSticks: {
      left: { x: 0.4, y: 0, pressed: false },
      right: { x: 0, y: 0, pressed: false },
    },
  };
  assert.equal(gamepadStateForBroadcast(previous, next), next);
  assert.equal(
    gamepadStateForBroadcast(next, {
      ...next,
      padSticks: structuredClone(next.padSticks),
    }),
    null,
  );
  assert.equal(gamepadStateForBroadcast(next, previous), previous);
});
