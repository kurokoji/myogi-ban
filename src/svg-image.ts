import { SaxesParser } from "saxes";

const SVG_NAMESPACE = "http://www.w3.org/2000/svg";
const ELEMENTS = new Set([
  "svg",
  "g",
  "defs",
  "path",
  "rect",
  "circle",
  "ellipse",
  "line",
  "polyline",
  "polygon",
  "linearGradient",
  "radialGradient",
  "stop",
  "clipPath",
  "mask",
  "title",
  "desc",
  "text",
  "tspan",
]);
const ATTRIBUTES = new Set([
  "id",
  "viewBox",
  "width",
  "height",
  "x",
  "y",
  "x1",
  "y1",
  "x2",
  "y2",
  "cx",
  "cy",
  "r",
  "rx",
  "ry",
  "fx",
  "fy",
  "d",
  "points",
  "transform",
  "fill",
  "fill-opacity",
  "fill-rule",
  "stroke",
  "stroke-width",
  "stroke-opacity",
  "stroke-linecap",
  "stroke-linejoin",
  "stroke-miterlimit",
  "stroke-dasharray",
  "stroke-dashoffset",
  "opacity",
  "offset",
  "stop-color",
  "stop-opacity",
  "gradientUnits",
  "gradientTransform",
  "spreadMethod",
  "clip-path",
  "clip-rule",
  "clipPathUnits",
  "mask",
  "maskUnits",
  "maskContentUnits",
  "preserveAspectRatio",
  "version",
  "font-family",
  "font-size",
  "font-weight",
  "text-anchor",
  "dominant-baseline",
  "dx",
  "dy",
]);

/** Accept self-contained vector drawings, including when opened as a document. */
export function isSvgImage(bytes: Uint8Array): boolean {
  try {
    const source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
    if (!source.trimStart().startsWith("<")) return false;
    const parser = new SaxesParser({ xmlns: true });
    let rootSeen = false;
    let svgRoot = false;
    const reject = () => {
      throw new Error("Unsupported SVG content");
    };
    parser.on("doctype", reject);
    parser.on("processinginstruction", reject);
    parser.on("opentag", (tag) => {
      if (!rootSeen) {
        rootSeen = true;
        svgRoot = tag.name === "svg" && tag.uri === SVG_NAMESPACE;
      }
      if (tag.uri !== SVG_NAMESPACE || !ELEMENTS.has(tag.name)) reject();
      for (const attribute of Object.values(tag.attributes)) {
        const { name, value } = attribute;
        if (name === "xmlns" && value === SVG_NAMESPACE) continue;
        if (!ATTRIBUTES.has(name) || value.includes("\\")) reject();
        if (/url\s*\(/i.test(value) && !/^url\(\s*#[\w.-]+\s*\)$/.test(value)) {
          reject();
        }
      }
    });
    parser.write(source).close();
    return svgRoot;
  } catch {
    return false;
  }
}
