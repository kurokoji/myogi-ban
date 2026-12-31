import assert from "node:assert/strict";
import test from "node:test";
import { fireEvent } from "@testing-library/react";
import { UsageGuide as Guide } from "../src/components/editor/UsageGuide";
import { renderComponent } from "./component-render";

test("guide opens on first launch and can be reopened after a restart", () => {
  window.localStorage.clear();
  const first = renderComponent(<Guide />);
  assert.ok(first.getByRole("dialog"));
  fireEvent.click(first.getByRole("button", { name: "close" }));
  first.unmount();
  const next = renderComponent(<Guide />);
  assert.equal(next.queryByRole("dialog") === null, true);
  fireEvent.click(next.getByRole("button", { name: "usageGuide" }));
  assert.ok(next.getByRole("dialog"));
});

test("walk through animated editor tasks, pause, go back and finish", () => {
  window.localStorage.clear();
  const view = renderComponent(
    <Guide>
      <span>notification</span>
    </Guide>,
  );
  const click = (name: string) =>
    fireEvent.click(view.getByRole("button", { name }));
  assert.equal(view.queryByText("notification") === null, true);
  click("guidePause");
  assert.equal(view.getByRole("img").style.animationPlayState, "paused");
  click("guidePlay");
  assert.equal(view.getByRole("img").style.animationPlayState, "running");
  click("guideNext");
  click("guideBack");
  for (const title of [
    "guideChoose",
    "guideMove",
    "guideMap",
    "guideSave",
    "guidePlugin",
    "guideObs",
  ]) {
    assert.ok(view.getByRole("heading", { name: title }));
    assert.ok(view.getByRole("img", { name: title }));
    assert.equal(view.queryByRole("link") === null, true);
    if (title === "guidePlugin") {
      assert.ok(view.getByText("downloadObsPluginUpdate"));
      assert.ok(view.getByText("installObsPluginUpdate"));
    }
    if (title === "guideObs") {
      assert.ok(view.getByText("Myogi Ban"));
      assert.ok(view.getByText("guideAddSource"));

      assert.ok(view.getByText("guideBrowser"));
    }
    click(title === "guideObs" ? "guideDone" : "guideNext");
  }
  assert.ok(view.getByText("notification"));
  click("usageGuide");
  assert.ok(view.getByRole("heading", { name: "guideChoose" }));
});
