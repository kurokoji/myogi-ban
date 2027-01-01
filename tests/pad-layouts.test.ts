import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { snapshotFromInputFrame } from "../src/gamepad-state";
import { validateImageBytes } from "../src/image-asset";
import { deserializeLayoutDocument } from "../src/layout-document";
import { createLayoutPackage, readLayoutPackage } from "../src/layout-package";

const playStationPads = ["playstation-pad", "dualshock-4"];
function readPad(id: string) {
  return deserializeLayoutDocument(
    JSON.parse(
      readFileSync(
        join(process.cwd(), "public/layout", id, "layout.json"),
        "utf8",
      ),
    ),
  );
}

test("pad templates use packaged vector controller backgrounds", async () => {
  for (const id of [
    "xbox-pad",
    ...playStationPads,
    "hori-octa",
    "arkodd-padbox-diy",
  ]) {
    const layout = readPad(id);
    assert.equal(layout.background.useCss, false, `${id} uses its shell image`);
    assert.equal(layout.background.cssBorderRadius, 0);
    assert.equal(layout.background.image, "background.svg");
    const background = readFileSync(
      join(process.cwd(), "public/layout", id, layout.background.image),
    );
    assert.equal(
      validateImageBytes({
        bytes: background,
        fileName: layout.background.image,
      }),
      "image/svg+xml",
    );
    assert.equal(
      background
        .toString()
        .includes(
          `viewBox="0 0 ${layout.background.w} ${layout.background.h}"`,
        ),
      true,
    );
    assert.equal(background.toString().includes("<path"), true);
    const archive = await createLayoutPackage(layout, async (name) =>
      readFileSync(join(process.cwd(), "public/layout", id, name)),
    );
    const restored = await readLayoutPackage(archive);
    assert.deepEqual(
      restored.assets.get(layout.background.image),
      new Uint8Array(background),
    );
    if (playStationPads.includes(id)) {
      for (const name of ["touchpad.svg", "touchpad-pressed.svg"]) {
        assert.deepEqual(
          restored.assets.get(name),
          new Uint8Array(
            readFileSync(join(process.cwd(), "public/layout", id, name)),
          ),
        );
      }
    }
  }
});

function assertPad(id: string, labels: string[]) {
  const layout = readPad(id);
  assert.equal(layout.id, id);
  assert.equal(layout.totalbuttonshow, labels.length);
  assert.deepEqual(
    layout.buttons.slice(0, labels.length).map((button) => button.text ?? ""),
    labels,
  );
  assert.equal(layout.showstick, false);
  assert.equal(layout.padSticks?.left.visible, true);
  assert.equal(layout.padSticks?.right.visible, id !== "hori-octa");
  assert.ok(layout.dpad?.visible);
  assert.ok(layout.padSticks);
  const { left, right } = layout.padSticks;
  const pad = layout.dpad;
  assert.ok(Number(layout.background.h) >= (id === "dualshock-4" ? 380 : 400));
  assert.ok(
    Math.hypot(pad.x - left.x, pad.y - left.y) >= (pad.size + left.size) / 2,
  );
  if (id === "xbox-pad") {
    assert.ok(left.y < pad.y && left.x < pad.x);
    assert.ok(Math.abs(right.y - pad.y) < 12);
  } else {
    assert.ok(pad.y < left.y && pad.x < left.x);
  }
  const mappings = layout.buttonMappings ?? [];
  const stickMappings = layout.stickMappings ?? [];
  assert.deepEqual(
    mappings.slice(0, labels.length),
    playStationPads.includes(id)
      ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 17]
      : Array.from({ length: labels.length }, (_, i) => i),
  );
  const snapshot = (pressed: number[], axes = [0, 0, 0, 0]) =>
    snapshotFromInputFrame(
      {
        buttons: Array.from({ length: 18 }, (_, i) => pressed.includes(i)),
        axes,
      },
      layout,
      mappings,
      stickMappings,
    );

  assert.deepEqual(
    snapshot([]).pressedButtons,
    Array(labels.length).fill(false),
  );
  for (let input = 0; input < 18; input++) {
    assert.deepEqual(
      snapshot([input]).pressedButtons,
      Array.from(
        { length: labels.length },
        (_, index) => mappings[index] === input,
      ),
      `${id}: standard input ${input} must not light unrelated buttons`,
    );
  }
  assert.deepEqual(snapshot([0, 7, 12, 15]).inputs, [0, 7]);
  assert.deepEqual(snapshot([12, 15]).dpad, [true, false, false, true]);
  assert.deepEqual(snapshot([13, 14]).dpad, [false, true, true, false]);
  assert.deepEqual(snapshot([], [1, -1, 0, 0]).dpad, [
    false,
    false,
    false,
    false,
  ]);
  assert.equal(snapshot([12, 15]).stickClass, "stick");
  assert.equal(
    snapshot([], [1, -1, 0, 0]).stickClass,
    "stick stick-up stick-right",
  );
  assert.equal(
    snapshot([], [-1, 1, 0, 0]).stickClass,
    "stick stick-down stick-left",
  );

  const width = Number(layout.background.w);
  const height = Number(layout.background.h);
  for (const button of layout.buttons.slice(0, labels.length)) {
    const halfWidth = Number(button.w || layout.defaultbuttons.w) / 2;
    const halfHeight = Number(button.h || layout.defaultbuttons.h) / 2;
    assert.equal(Number(button.x) - halfWidth >= 0, true);
    assert.equal(Number(button.x) + halfWidth <= width, true);
    assert.equal(Number(button.y) - halfHeight >= 0, true);
    assert.equal(Number(button.y) + halfHeight + 2 <= height, true);
  }
  return layout;
}

test("Xbox pad template maps its labeled controls and separates d-pad from analog stick", () => {
  const layout = assertPad("xbox-pad", [
    "A",
    "B",
    "X",
    "Y",
    "LB",
    "RB",
    "LT",
    "RT",
    "⧉",
    "☰",
  ]);
  assert.equal(Number(layout.buttons[0].y) > Number(layout.buttons[3].y), true);
  assert.equal(Number(layout.buttons[2].x) < Number(layout.buttons[1].x), true);
});

for (const id of playStationPads)
  test(`${id} uses PlayStation labels and symmetric stick positions`, () => {
    const layout = assertPad(id, [
      "×",
      "○",
      "□",
      "△",
      "L1",
      "R1",
      "L2",
      "R2",
      "⋮",
      "≡",
      "",
    ]);
    assert.equal(
      layout.name,
      id === "dualshock-4" ? "PS4 Pad (DUALSHOCK 4)" : "PS5 Pad (DualSense)",
    );
    if (id === "dualshock-4") {
      assert.equal(
        new Set(layout.buttons.slice(0, 4).map((b) => b.cssTextColor)).size,
        4,
      );
      assert.ok(
        Number(layout.buttons[10].h) <
          Number(readPad("playstation-pad").buttons[10].h),
      );
    }
    const touch = layout.buttons[10];
    assert.equal(touch.useCss, false);
    assert.equal(touch.img, "touchpad.svg");
    assert.equal(touch.imgp, "touchpad-pressed.svg");
    assert.equal(layout.padSticks?.left.y, layout.padSticks?.right.y);
    assert.equal(
      Number(layout.buttons[2].x) < Number(layout.buttons[1].x),
      true,
    );
  });

test("HORI OCTA pad template places six face buttons in two rows with shoulders above", () => {
  const layout = assertPad("hori-octa", [
    "×",
    "○",
    "□",
    "△",
    "L1",
    "R1",
    "L2",
    "R2",
    "⋮",
    "≡",
    "L3",
    "R3",
  ]);
  const top = [2, 3, 5].map((i) => layout.buttons[i]);
  const bottom = [0, 1, 7].map((i) => layout.buttons[i]);
  for (let column = 0; column < 3; column++) {
    assert.ok(Number(top[column].x) < Number(bottom[column].x));
    if (column > 0)
      for (const row of [top, bottom]) {
        assert.ok(Number(row[column].y) < Number(row[column - 1].y));
        assert.ok(Number(row[column].x) > Number(row[column - 1].x));
      }
    assert.equal(Number(top[column].y) < Number(bottom[column].y), true);
  }
  for (const index of [4, 6, 10, 11]) {
    assert.equal(Number(layout.buttons[index].y) < Number(top[0].y), true);
  }
});

test("Arkodd PadBox DIY preserves the saved 14-button layout on a purple shell", () => {
  const pad = readPad("arkodd-padbox-diy");
  assert.equal(pad.name, "Arkodd PadBox DIY");
  assert.equal(pad.showstick, false);
  assert.equal(pad.padSticks?.left.visible ?? false, false);
  assert.equal(pad.padSticks?.right.visible ?? false, false);
  assert.deepEqual(pad.dpad, { visible: true, x: 75, y: 132, size: 76 });
  assert.equal(pad.totalbuttonshow, 14);
  assert.deepEqual(
    pad.buttonMappings?.slice(0, 14),
    [2, 3, 4, 5, -1, 16, 10, 9, 8, 0, 1, 6, 7, 11],
  );
  assert.deepEqual(
    pad.buttons.slice(0, 14).map((b) => [Number(b.x), Number(b.y)]),
    [
      [228, 135],
      [301, 116],
      [447, 116],
      [374, 116],
      [323, 30],
      [375, 30],
      [78, 66],
      [271, 30],
      [428, 30],
      [223, 208],
      [296, 189],
      [442, 189],
      [369, 189],
      [209, 285],
    ],
  );
  const svg = readFileSync(
    "public/layout/arkodd-padbox-diy/background.svg",
    "utf8",
  );
  assert.match(svg, /stop-color="#8054c7"/);
  assert.doesNotMatch(svg, /<circle\b/);
  for (const button of pad.buttons.slice(0, 14))
    assert.equal(button.text ?? "", "");
});

test("controller D-pads match the shell and use the face button press color", () => {
  for (const [id, shape, base, arrows, color] of [
    ["playstation-pad", "split", false, true, "#e9ebf4"],
    ["dualshock-4", "split", false, true, "#292a2d"],
    ["xbox-pad", "cross", true, false, "#39393c"],
    ["hori-octa", "disc", true, true, "#37373a"],
  ] as const) {
    const layout = readPad(id);
    const pad = layout.dpad;
    assert.ok(pad);
    assert.equal(pad.shape, shape, id);
    assert.equal(pad.showBase, base, id);
    assert.equal(pad.showArrows, arrows, id);
    assert.equal(pad.color, color, id);
    assert.equal(pad.pressedColor, layout.defaultbuttons.cssPressedColor, id);
  }
});

test("only PS and Xbox triggers retain analog travel through layout copies and both input paths", async () => {
  const { serializeLayoutDocument } = await import("../src/layout-document");
  const { readGamepadSnapshot, gamepadStateForBroadcast } = await import(
    "../src/gamepad-state"
  );
  const manager = {
    isButtonPressed: () => false,
  } as unknown as import("../src/gamepad").GamepadManager;
  for (const id of [
    "xbox-pad",
    ...playStationPads,
    "hori-octa",
    "arkodd-padbox-diy",
  ]) {
    const layout = deserializeLayoutDocument(
      serializeLayoutDocument(readPad(id)),
    );
    const buttons = Array<boolean>(17).fill(false);
    const mappings = layout.buttonMappings ?? [];
    const gamepad = {
      axes: [],
      buttons: buttons.map((pressed, i) => ({
        pressed,
        value: i === 6 ? 0.25 : i === 7 ? 0.6 : 0,
      })),
    } as Gamepad;
    const browser = readGamepadSnapshot(manager, gamepad, layout, mappings, []);
    const native = snapshotFromInputFrame(
      { buttons, axes: [], triggers: [0.25, 0.6] },
      layout,
      mappings,
      [],
    );
    const expected =
      id === "xbox-pad" || playStationPads.includes(id)
        ? { 6: 0.25, 7: 0.6 }
        : undefined;
    assert.deepEqual(native.triggerLevels, expected, id);
    assert.deepEqual(browser.triggerLevels, expected, id);
    assert.deepEqual(native.inputs, []);
    if (expected) {
      const state = {
        layout,
        buttons,
        stick: "stick",
        connected: true,
        triggerLevels: browser.triggerLevels,
      };
      assert.ok(
        gamepadStateForBroadcast(state, {
          ...state,
          triggerLevels: { 6: 0.3, 7: 0.6 },
        }),
      );
      assert.equal(
        gamepadStateForBroadcast(state, {
          ...state,
          triggerLevels: { ...expected },
        }),
        null,
      );
      const swapped = [...mappings];
      swapped[6] = 7;
      swapped[7] = 5;
      assert.deepEqual(
        snapshotFromInputFrame(
          { buttons, axes: [], triggers: [0, 1] },
          layout,
          swapped,
          [],
        ).triggerLevels,
        { 6: 1 },
      );
    }
  }
});

test("only PS and Xbox analog triggers use the arched trigger shape by default", () => {
  for (const id of [
    ...playStationPads,
    "xbox-pad",
    "hori-octa",
    "arkodd-padbox-diy",
  ]) {
    const pad = readPad(id);
    assert.deepEqual(
      pad.buttons.flatMap((button, i) =>
        button.cssShape === "trigger" ? [i] : [],
      ),
      playStationPads.includes(id) || id === "xbox-pad" ? [6, 7] : [],
      id,
    );
  }
});

test("taller triggers stay in bounds and clear the shoulder buttons at full travel", () => {
  for (const id of [...playStationPads, "xbox-pad"]) {
    const { buttons } = readPad(id);
    for (const index of [6, 7]) {
      const trigger = buttons[index];
      const shoulder = buttons[index - 2];
      const height = Number(trigger.h);
      assert.equal(height, playStationPads.includes(id) ? 29 : 30);
      assert.ok(Number(trigger.y) - height / 2 >= 0);
      assert.ok(
        Number(trigger.y) + height / 2 + 2 <
          Number(shoulder.y) - Number(shoulder.h) / 2,
      );
    }
  }
});

test("standard pads use vector face and system icons while shoulder labels stay editable text", () => {
  for (const id of [...playStationPads, "xbox-pad", "hori-octa"]) {
    const layout = readPad(id);
    const icons = layout.buttons
      .slice(0, layout.totalbuttonshow)
      .flatMap((b, i) => (b.icon ? [[i, b.icon]] : []));
    assert.deepEqual(
      icons,
      id === "xbox-pad"
        ? [
            [0, "a"],
            [1, "b"],
            [2, "x"],
            [3, "y"],
            [8, "view"],
            [9, "menu"],
          ]
        : [
            [0, "cross"],
            [1, "circle"],
            [2, "square"],
            [3, "triangle"],
            [8, "create"],
            [9, "options"],
          ],
      id,
    );
  }
});
test("only PlayStation presets use unlettered rubber stick caps", () => {
  for (const id of [...playStationPads, "xbox-pad", "hori-octa"]) {
    const sticks = readPad(id).padSticks;
    for (const side of ["left", "right"] as const) {
      assert.equal(
        sticks?.[side]?.capStyle,
        playStationPads.includes(id) ? "rubber" : undefined,
        id,
      );
    }
  }
});
test("DualShock controls follow the front photo proportions at 560px", () => {
  const pad = readPad("dualshock-4");
  assert.deepEqual([pad.dpad?.x, pad.dpad?.y], [107, 135]);
  assert.deepEqual(
    pad.buttons.slice(0, 4).map((b) => [Number(b.x), Number(b.y)]),
    [
      [453, 176],
      [494, 135],
      [412, 135],
      [453, 94],
    ],
  );
  assert.deepEqual(
    [pad.padSticks?.left.x, pad.padSticks?.right.x, pad.padSticks?.left.y],
    [192, 368, 211],
  );
  assert.equal(Number(pad.buttons[10].w), 184);
});
test("menu keys match each PlayStation shell finish", () => {
  for (const [id, color] of [
    ["dualshock-4", "#37383e"],
    ["playstation-pad", "#d3d8e4"],
  ]) {
    assert.deepEqual(
      readPad(id)
        .buttons.slice(8, 10)
        .map((b) => b.cssColor),
      [color, color],
    );
  }
});

test("console pads share a generic home symbol instead of brand marks", () => {
  const home = 'd="M-10-1L0-10L10-1H8V9H3V2H-3V9H-8V-1Z"';
  for (const id of [...playStationPads, "xbox-pad"]) {
    const svg = readFileSync(
      join("public/layout", id, "background.svg"),
      "utf8",
    );
    assert.ok(svg.includes(home), id);
    assert.doesNotMatch(svg, /M276 218v-16|M273 227v-24|M263 93Q265 82/);
  }
});
