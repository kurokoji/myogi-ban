// biome-ignore-all assist/source/organizeImports: component DOM must load before Testing Library.
import { componentDocument, renderComponent } from "./component-render";
import assert from "node:assert/strict";
import test from "node:test";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { fireEvent, within } from "@testing-library/react";
import { PadStickSettingsPanel } from "../src/components/editor/PadStickSettingsPanel";
import { GamepadView } from "../src/components/GamepadView";
import { createDefaultLayout } from "../src/layout";
import { createPadSticks } from "../src/pad-sticks";

test("Pad stick visuals sit above the controller background", (t) => {
  const style = componentDocument.createElement("style");
  style.textContent = readFileSync(
    join(process.cwd(), "public/css/style.css"),
    "utf8",
  );
  componentDocument.head.append(style);
  t.after(() => style.remove());
  const layout = createDefaultLayout();
  layout.padSticks = createPadSticks();
  layout.padSticks.left.visible = true;
  const view = renderComponent(
    <GamepadView layout={layout} stickClass="stick" pressedButtons={[]} />,
  );
  const pad = view.getByRole("img", { name: "leftPadStick" });
  const background = view.container.querySelector<HTMLElement>(
    "#gamepad-area-background",
  );
  const targetWindow = componentDocument.defaultView;
  if (!background || !targetWindow)
    throw new Error("Missing rendering surface");
  assert.equal(
    Number(targetWindow.getComputedStyle(pad).zIndex) >
      Number(targetWindow.getComputedStyle(background).zIndex),
    true,
  );
});

test("each pad stick drags in layout coordinates and ends one history gesture", () => {
  const layout = createDefaultLayout();
  layout.padSticks = createPadSticks();
  layout.padSticks.left.visible = true;
  const moves: unknown[] = [];
  let starts = 0;
  let ends = 0;
  const view = renderComponent(
    <GamepadView
      layout={layout}
      stickClass="stick"
      pressedButtons={[]}
      editorMode
      onPadStickPositionChange={(side, position) =>
        moves.push({ side, ...position })
      }
      onLayoutDragStart={() => starts++}
      onLayoutDragEnd={() => ends++}
    />,
  );
  const area = view.container.querySelector<HTMLElement>("#gamepad-area");
  if (!area) throw new Error("Missing gamepad area");
  const targetWindow = componentDocument.defaultView;
  if (!targetWindow) throw new Error("Missing test window");
  Object.defineProperty(area, "offsetWidth", { value: 500 });
  Object.defineProperty(area, "offsetHeight", { value: 250 });
  area.getBoundingClientRect = () =>
    ({ width: 250, height: 125, left: 0, top: 0 }) as DOMRect;
  const left = view.getByRole("img", { name: "leftPadStick" });
  fireEvent.mouseDown(left, { button: 0, clientX: 100, clientY: 100 });
  fireEvent.mouseMove(targetWindow, {
    clientX: 115,
    clientY: 90,
  });
  fireEvent.mouseUp(targetWindow);
  assert.deepEqual(moves, [{ side: "left", x: 220, y: 215 }]);
  assert.equal(starts, 1);
  assert.equal(ends, 1);
  fireEvent.mouseMove(targetWindow, {
    clientX: 200,
    clientY: 200,
  });
  assert.equal(moves.length, 1);
});

test("left and right pad sticks have independent visibility, geometry and input settings", () => {
  const layout = createDefaultLayout();
  const view = renderComponent(
    <PadStickSettingsPanel
      layout={layout}
      updateLayout={(update) => update(layout)}
    />,
  );
  const left = within(view.getByRole("group", { name: "leftPadStick" }));
  const right = within(view.getByRole("group", { name: "rightPadStick" }));
  fireEvent.click(left.getByRole("switch", { name: "showPadStick" }));
  assert.equal(layout.padSticks?.left.visible, true);
  assert.equal(layout.padSticks?.right.visible, false);
  fireEvent.change(right.getByLabelText("padAxisX"), {
    target: { value: "4" },
  });
  fireEvent.change(right.getByLabelText("padStickSize"), {
    target: { value: "88" },
  });
  fireEvent.change(right.getByLabelText("padStickX"), {
    target: { value: "402" },
  });
  fireEvent.click(right.getByRole("switch", { name: "padInvertY" }));
  assert.equal(layout.padSticks?.right.axisX, 4);
  assert.equal(layout.padSticks?.right.size, 88);
  assert.equal(layout.padSticks?.right.x, 402);
  assert.equal(layout.padSticks?.right.invertY, true);
  assert.equal(layout.padSticks?.left.axisX, 0);
});

test("Pad sticks render independent thumb caps, analog travel, pressed color and visibility", () => {
  const layout = createDefaultLayout();
  layout.padSticks = createPadSticks();
  layout.padSticks.left.visible = true;
  layout.padSticks.left.size = 100;
  layout.padSticks.right.visible = true;
  const view = renderComponent(
    <GamepadView
      layout={layout}
      stickClass="stick"
      pressedButtons={[]}
      padSticks={{
        left: { x: 0.5, y: -0.25, pressed: true },
        right: { x: 0, y: 1, pressed: false },
      }}
    />,
  );
  const left = view.container.querySelector<HTMLElement>(
    '[data-pad-stick="left"]',
  );
  assert.equal(left !== null, true);
  assert.equal(left?.style.left, "190px");
  assert.equal(left?.classList.contains("pad-stick-pressed"), true);
  assert.equal(
    left
      ?.querySelector<HTMLElement>(".pad-stick-cap")
      ?.style.transform.includes("translate(9px, -4.5px)"),
    true,
  );
  assert.equal(
    view.container.querySelector('[data-pad-stick="right"]') !== null,
    true,
  );
  assert.equal(view.container.querySelector("#stick-shaft") !== null, true);
  layout.padSticks.right.visible = false;
  view.rerender(
    <GamepadView layout={layout} stickClass="stick" pressedButtons={[]} />,
  );
  assert.equal(
    view.container.querySelector('[data-pad-stick="right"]') === null,
    true,
  );
});

test("a saved PadBox D-pad shows diagonal input and drags as one control", async () => {
  const { deserializeLayoutDocument, serializeLayoutDocument } = await import(
    "../src/layout-document"
  );
  const { snapshotFromInputFrame } = await import("../src/gamepad-state");
  const source = JSON.parse(
    readFileSync("public/layout/arkodd-padbox-diy/layout.json", "utf8"),
  );
  const layout = deserializeLayoutDocument(
    serializeLayoutDocument(deserializeLayoutDocument(source)),
  );
  assert.equal(layout.dpad?.visible, true);
  const snapshot = snapshotFromInputFrame(
    {
      buttons: Array.from({ length: 16 }, (_, i) => i === 12 || i === 15),
      axes: [],
    },
    layout,
    layout.buttonMappings ?? [],
    layout.stickMappings ?? [],
  );
  layout.background.image = ""; // JSDOM does not load the controller artwork.
  const moves: unknown[] = [];
  const view = renderComponent(
    <GamepadView
      layout={layout}
      stickClass="stick"
      pressedButtons={[]}
      dpad={snapshot.dpad}
      editorMode
      onDpadPositionChange={(p) => moves.push(p)}
    />,
  );
  const pad = view.getByRole("img", { name: "dpad" });
  assert.deepEqual(
    [...pad.querySelectorAll("[data-pressed=true]")].map((el) =>
      el.getAttribute("data-direction"),
    ),
    ["up", "right"],
  );
  fireEvent.mouseDown(pad, { clientX: 10, clientY: 10 });
  fireEvent.mouseMove(window, { clientX: 20, clientY: 30 });
  fireEvent.mouseUp(window);
  assert.deepEqual(moves, [{ x: 85, y: 152 }]);
});

test("pad settings add and resize the D-pad independently", () => {
  const layout = createDefaultLayout();
  const view = renderComponent(
    <PadStickSettingsPanel
      layout={layout}
      updateLayout={(update) => update(layout)}
    />,
  );
  const pad = within(view.getByRole("group", { name: "dpad" }));
  fireEvent.click(pad.getByRole("switch"));
  fireEvent.change(pad.getByLabelText("padStickSize"), {
    target: { value: "108" },
  });
  assert.equal(layout.dpad?.visible, true);
  assert.equal(layout.dpad?.size, 108);
});
