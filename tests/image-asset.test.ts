import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_IMAGE_BYTES,
  resolveAvailableAssetName,
  validateImageBytes,
  validateImageUpload,
} from "../src/image-asset";

test("SVG drawings are accepted as image bytes and data URLs", () => {
  const bytes = Buffer.from(
    '<?xml version="1.0"?><svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 330"><path d="M0 0h20v20z" fill="#123456"/></svg>',
  );
  assert.equal(
    validateImageBytes({ bytes, fileName: "background.svg" }),
    "image/svg+xml",
  );
  assert.doesNotThrow(() =>
    validateImageUpload({
      fileName: "background.svg",
      data: `data:image/svg+xml;base64,${bytes.toString("base64")}`,
    }),
  );
});

test("SVG uploads reject active content, external resources, and malformed XML", () => {
  const wrap = (body: string) =>
    `<svg xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
  for (const source of [
    wrap("<script>alert(1)</script>"),
    wrap('<path onload="alert(1)"/>'),
    wrap(
      '<foreignObject><div xmlns="http://www.w3.org/1999/xhtml"/></foreignObject>',
    ),
    wrap('<image href="https://example.com/image.png"/>'),
    wrap('<use href="https://example.com/image.svg#shape"/>'),
    wrap('<path fill="url(https://example.com/image.svg#paint)"/>'),
    wrap('<path style="fill:url(https://example.com/image.svg#paint)"/>'),
    wrap('<path fill="u\\72l(https://example.com/image.svg#paint)"/>'),
    wrap('<path o&#110;load="alert(1)"/>'),
    `<?xml-stylesheet href="https://example.com/style.css"?>${wrap("")}`,
    `<!DOCTYPE svg [<!ENTITY paint SYSTEM "file:///etc/passwd">]>${wrap("&paint;")}`,
    '<svg xmlns="http://www.w3.org/2000/svg"><path></svg>',
    '<html xmlns="http://www.w3.org/1999/xhtml"/>',
    '<svg xmlns="https://example.com/svg"/>',
  ]) {
    assert.throws(
      () =>
        validateImageBytes({ bytes: Buffer.from(source), fileName: "bad.svg" }),
      /invalid_image_content/,
      source,
    );
  }
});

test("resolveAvailableAssetName preserves unused names and suffixes collisions", () => {
  assert.equal(
    resolveAvailableAssetName("button.png", new Set()),
    "button.png",
  );
  assert.equal(
    resolveAvailableAssetName("button.png", new Set(["button.png"])),
    "button-2.png",
  );
  assert.equal(
    resolveAvailableAssetName(
      "button.png",
      new Set(["button.png", "button-2.png"]),
    ),
    "button-3.png",
  );
});

test("validateImageUpload accepts supported images and rejects unsafe input", () => {
  assert.doesNotThrow(() =>
    validateImageUpload({
      data: "data:image/png;base64,iVBORw0KGgo=",
      fileName: "button.png",
    }),
  );
  assert.throws(
    () =>
      validateImageUpload({
        data: "data:text/html;base64,AA==",
        fileName: "button.png",
      }),
    /Invalid image upload/,
  );
  assert.throws(
    () =>
      validateImageUpload({
        data: "data:image/png;base64,AA==",
        fileName: "../button.png",
      }),
    /Invalid image upload/,
  );
});

test("validateImageUpload rejects content that does not match its image type", () => {
  assert.throws(
    () =>
      validateImageUpload({
        data: "data:image/png;base64,R0lGODlh",
        fileName: "button.png",
      }),
    /invalid_image_content/,
  );
});

test("validateImageBytes accepts an image slightly larger than 10 MB", () => {
  const bytes = new Uint8Array(11 * 1024 * 1024);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  assert.doesNotThrow(() =>
    validateImageBytes({ bytes, fileName: "background.png" }),
  );
});

test("validateImageBytes rejects an image larger than 15 MB", () => {
  const bytes = new Uint8Array(MAX_IMAGE_BYTES + 1);
  bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

  assert.throws(
    () => validateImageBytes({ bytes, fileName: "background.png" }),
    /image_too_large/,
  );
});
