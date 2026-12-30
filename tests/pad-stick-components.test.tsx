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
  fireEvent.click(pad.getByRole("switch", { name: "showPadStick" }));
  fireEvent.change(pad.getByLabelText("padStickSize"), {
    target: { value: "108" },
  });
  assert.equal(layout.dpad?.visible, true);
  assert.equal(layout.dpad?.size, 108);
});

test("D-pad shape selection survives saving and renders distinct directional keys", async () => {
  const { deserializeLayoutDocument, serializeLayoutDocument } = await import(
    "../src/layout-document"
  );
  const layout = createDefaultLayout();
  layout.dpad = { visible: true, x: 100, y: 100, size: 90 };
  const panel = renderComponent(
    <PadStickSettingsPanel
      layout={layout}
      updateLayout={(update) => update(layout)}
    />,
  );
  const select = panel.getByLabelText("dpadShape") as HTMLSelectElement;
  assert.equal(select.value, "split");
  const shapes = new Set<string | null>();
  for (const shape of ["split", "cross", "disc"]) {
    fireEvent.change(select, { target: { value: shape } });
    const saved = deserializeLayoutDocument(serializeLayoutDocument(layout));
    assert.equal(saved.dpad?.shape, shape);
    const view = renderComponent(
      <GamepadView
        layout={saved}
        stickClass="stick"
        pressedButtons={[]}
        dpad={[true, false, false, true]}
      />,
    );
    const pad = view.getByRole("img", { name: "dpad" });
    assert.equal(pad.querySelectorAll("[data-pressed=true]").length, 2);
    const key = pad.querySelector("[data-direction=up] path");
    assert.ok(key);
    shapes.add(key.getAttribute("d"));
    view.unmount();
  }
  assert.equal(shapes.size, 3);
});

test("D-pad colors apply to the base, idle and diagonal directions after saving", async () => {
  const { deserializeLayoutDocument, serializeLayoutDocument } = await import(
    "../src/layout-document"
  );
  const layout = createDefaultLayout();
  layout.dpad = { visible: true, x: 100, y: 100, size: 90 };
  const panel = renderComponent(
    <PadStickSettingsPanel
      layout={layout}
      updateLayout={(update) => update(layout)}
    />,
  );
  const settings = within(panel.getByRole("group", { name: "dpad" }));
  for (const [label, value] of [
    ["padBaseColor", "#ffcc00"],
    ["dpadColor", "#ffffff"],
    ["dpadPressedColor", "#bc0123"],
  ]) {
    fireEvent.change(settings.getByLabelText(label), { target: { value } });
  }
  panel.unmount();
  const saved = deserializeLayoutDocument(serializeLayoutDocument(layout));
  const view = renderComponent(
    <GamepadView
      layout={saved}
      stickClass="stick"
      pressedButtons={[]}
      dpad={[true, false, false, true]}
    />,
  );
  const pad = view.getByRole("img", { name: "dpad" });
  assert.equal(pad.querySelector("circle")?.getAttribute("fill"), "#ffcc00");
  assert.deepEqual(
    Array.from(
      pad.querySelectorAll("[data-direction] path:first-child"),
      (el) => el.getAttribute("fill"),
    ),
    ["#bc0123", "#ffffff", "#ffffff", "#bc0123"],
  );
});

test("D-pad base and arrows can be hidden independently without hiding the keys", () => {
  const layout = createDefaultLayout();
  layout.dpad = { visible: true, x: 100, y: 100, size: 90 };
  const panel = renderComponent(
    <PadStickSettingsPanel
      layout={layout}
      updateLayout={(update) => update(layout)}
    />,
  );
  const settings = within(panel.getByRole("group", { name: "dpad" }));
  for (const option of ["dpadShowBase", "dpadShowArrows"]) {
    fireEvent.click(settings.getByRole("switch", { name: option }));
    const view = renderComponent(
      <GamepadView layout={layout} stickClass="stick" pressedButtons={[]} />,
    );
    const pad = view.getByRole("img", { name: "dpad" });
    assert.equal(pad.querySelectorAll("circle").length, 0);
    assert.equal(pad.querySelectorAll("[data-direction]").length, 4);
    assert.equal(
      pad.querySelectorAll("polygon").length,
      option === "dpadShowBase" ? 4 : 0,
    );
    view.unmount();
  }
});

test("light D-pad keys use a shaded rim and a brighter highlight", () => {
  const layout = createDefaultLayout();
  layout.dpad = {
    visible: true,
    x: 100,
    y: 100,
    size: 90,
    showBase: false,
    color: "#e9ebf4",
  };
  const view = renderComponent(
    <GamepadView layout={layout} stickClass="stick" pressedButtons={[]} />,
  );
  const paths = view
    .getByRole("img", { name: "dpad" })
    .querySelectorAll("[data-direction=up] path");
  assert.equal(
    paths[0].getAttribute("stroke"),
    "color-mix(in srgb, #e9ebf4 65%, black)",
  );
  assert.equal(
    paths[1].getAttribute("stroke"),
    "color-mix(in srgb, #e9ebf4 40%, white)",
  );
});

test("analog trigger fill follows travel independently of the digital threshold and resets on release", async () => {
  const { deserializeLayoutDocument } = await import("../src/layout-document");
  const layout = deserializeLayoutDocument(
    JSON.parse(readFileSync("public/layout/xbox-pad/layout.json", "utf8")),
  );
  layout.background.image = "";
  const render = (levels?: Record<number, number>) => (
    <GamepadView
      layout={layout}
      stickClass="stick"
      pressedButtons={
        levels ? [false, false, false, false, false, false, false, true] : []
      }
      triggerLevels={levels}
    />
  );
  const view = renderComponent(render({ 6: 0.25, 7: 0.8, 5: 1 }));
  function fill(index: number) {
    const button = view.container.querySelector<HTMLElement>(`#button${index}`);
    assert.ok(button);
    return button.style.getPropertyValue("--trigger-fill");
  }
  assert.equal(fill(6), "25%");
  assert.equal(fill(7), "80%");
  assert.equal(fill(5), "");
  view.rerender(render({ 6: 1, 7: 0 }));
  assert.equal(fill(6), "100%");
  assert.equal(fill(7), "0%");
  view.rerender(render());
  assert.equal(fill(6), "");
});

test("trigger fill includes the pressed border and matches a normal button at full travel", () => {
  const layout = createDefaultLayout();
  Object.assign(layout.buttons[0], {
    useCss: true,
    analogTrigger: true,
    cssBorderMatchesColor: false,
    cssPressedBorderColor: "#ff9933",
    cssPressedColor: "#2288ee",
  });
  const render = (level?: number) => (
    <GamepadView
      layout={layout}
      stickClass="stick"
      pressedButtons={[true]}
      triggerLevels={level === undefined ? undefined : { 0: level }}
    />
  );
  const view = renderComponent(render(0.6));
  const button = view.container.querySelector<HTMLElement>("#button0");
  assert.ok(button);
  const fill = button.querySelector<HTMLElement>(".button-css.button-pressed");
  assert.ok(fill);
  assert.equal(fill.style.getPropertyValue("--button-border-color"), "#ff9933");
  assert.equal(fill.style.getPropertyValue("--button-color"), "#2288ee");
  view.rerender(render(1));
  const fullButton = view.container.querySelector<HTMLElement>("#button0");
  assert.ok(fullButton);
  const full = fullButton.style.getPropertyValue("--button-border-color");
  assert.equal(full, "#ff9933");
  assert.ok(fullButton.classList.contains("button-pressed"));
  view.rerender(render());
  assert.equal(
    view.container
      .querySelector<HTMLElement>("#button0")
      ?.style.getPropertyValue("--button-border-color"),
    full,
  );
});

test("PS touchpad switches images on browser button 17 and restores on release", async () => {
  const { deserializeLayoutDocument } = await import("../src/layout-document");
  const { readGamepadSnapshot } = await import("../src/gamepad-state");
  const layout = deserializeLayoutDocument(
    JSON.parse(
      readFileSync("public/layout/playstation-pad/layout.json", "utf8"),
    ),
  );
  layout.background.image = "";
  const manager = {
    isButtonPressed: (index: number, gamepad: Gamepad) =>
      gamepad.buttons[index]?.pressed ?? false,
  } as unknown as import("../src/gamepad").GamepadManager;
  for (const pressed of [false, true, false]) {
    const gamepad = {
      axes: [],
      buttons: Array.from({ length: 18 }, (_, i) => ({
        pressed: i === 17 && pressed,
        value: 0,
      })),
    } as Gamepad;
    const state = readGamepadSnapshot(
      manager,
      gamepad,
      layout,
      layout.buttonMappings ?? [],
      layout.stickMappings ?? [],
    );
    assert.deepEqual(state.inputs, pressed ? [10] : []);
    const view = renderComponent(
      <GamepadView
        layout={layout}
        stickClass="stick"
        pressedButtons={state.pressedButtons}
      />,
    );
    const touch = view.container.querySelector<HTMLElement>("#button10");
    assert.ok(touch);
    assert.ok(
      touch.style.backgroundImage.includes(
        pressed ? "touchpad-pressed.svg" : "touchpad.svg",
      ),
    );
    view.unmount();
  }
});

test("saved button icons render as centered vectors while preserving the original text", async () => {
  const { deserializeLayoutDocument, serializeLayoutDocument } = await import(
    "../src/layout-document"
  );
  const layout = createDefaultLayout();
  layout.totalbuttonshow = 12;
  const icons = [
    "cross",
    "circle",
    "square",
    "triangle",
    "a",
    "b",
    "x",
    "y",
    "view",
    "menu",
    "create",
    "options",
  ] as const;
  for (const [i, icon] of icons.entries()) {
    Object.assign(layout.buttons[i], {
      icon,
      text: "custom",
      cssTextColor: "#ff8844",
      cssTextSize: "22",
      cssTextRotation: "45",
    });
  }
  const saved = deserializeLayoutDocument(serializeLayoutDocument(layout));
  const view = renderComponent(
    <GamepadView layout={saved} pressedButtons={[true]} stickClass="stick" />,
  );
  for (const [i, icon] of icons.entries()) {
    assert.equal(saved.buttons[i].text, "custom");
    const button = view.container.querySelector<HTMLElement>(`#button${i}`);
    assert.ok(button);
    const svg = button.querySelector("svg");
    assert.ok(svg, icon);
    assert.equal(svg.getAttribute("viewBox"), "0 0 24 24");
    assert.equal(svg.getAttribute("data-icon"), icon);
    assert.equal(svg.querySelectorAll("path").length, 1);
    assert.equal(button.textContent?.includes("custom"), false);
    assert.equal(
      button.style.getPropertyValue("--button-text-color"),
      "#ff8844",
    );
    assert.equal(button.style.getPropertyValue("--button-text-size"), "22px");
    assert.equal(
      button.style.getPropertyValue("--button-text-rotation"),
      "45deg",
    );
  }
});
