// Canonical brand inputs live in brand/. Generated outputs are committed so
// ordinary builds and GitHub Pages do not need graphics tools installed.
import {
  readFileSync,
  writeFileSync,
  mkdirSync,
  copyFileSync,
  mkdtempSync,
  rmSync,
} from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { join } from "node:path";
import { tmpdir } from "node:os";

const root = fileURLToPath(new URL("../", import.meta.url));
const fromRoot = (...parts) => join(root, ...parts);
const brand = JSON.parse(readFileSync(fromRoot("brand", "brand.json"), "utf8"));
const { primary, accent, background, foreground, surface } = brand.colors;
for (const color of [primary, accent, background, foreground, surface])
  if (!/^#[0-9a-f]{6}$/i.test(color))
    throw new Error("Brand colors must be #RRGGBB.");
const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[c],
  );
const ink = background,
  blue = primary,
  amber = accent,
  canvas = foreground;
const master = readFileSync(fromRoot("brand", "logo.svg"), "utf8").match(
  /<svg\b[\s\S]*<\/svg>/,
)?.[0];
if (!master || !/viewBox=["']0 0 240 214["']/.test(master))
  throw new Error("brand/logo.svg must have viewBox 0 0 240 214.");
for (const id of ["echo1", "echo2", "main-mark", "amber"])
  if (!new RegExp("id=[\"']" + id + "[\"']").test(master))
    throw new Error("Missing required logo element ID: " + id);

const run = (binary, args) => execFileSync(binary, args, { stdio: "pipe" });
const available = (binary, args) => {
  const result = spawnSync(binary, args, { stdio: "ignore" });
  return result.status === 0;
};
if (!available("inkscape", ["--version"]))
  throw new Error(
    "Install Inkscape and add it to PATH to regenerate the brand.",
  );
const magick = available("magick", ["--version"])
  ? "magick"
  : process.platform !== "win32" && available("convert", ["--version"])
    ? "convert"
    : null;
if (!magick) throw new Error("Install ImageMagick and add it to PATH.");

// Apply the palette to the editable master without losing its transforms or groups.
function mark({ mono, compact = false } = {}) {
  const styles = `#echo1,#echo2,#main-mark{fill:${mono || blue}!important}#amber{fill:${mono || amber}!important}${compact ? "#echo1{display:none!important}" : ""}`;
  return master.replace(
    /<svg\b[^>]*>/,
    (tag) => tag + "<style>" + styles + "</style>",
  );
}
const svg = (viewBox, inner, title) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}" role="img"><title>${escape(title)}</title>${inner}</svg>\n`;
const word = (color) => {
  const dot = brand.wordmark.endsWith(".");
  return (
    escape(dot ? brand.wordmark.slice(0, -1) : brand.wordmark) +
    (dot ? `<tspan fill="${amber}">.</tspan>` : "")
  );
};
const out = fromRoot("public", "brand");
const temp = mkdtempSync(join(tmpdir(), "dot-cm-brand-"));
try {
  const save = (name, data) => writeFileSync(join(temp, name), data);
  save("mark.svg", mark() + "\n");
  save("mark-white.svg", mark({ mono: canvas }) + "\n");
  save("mark-ink.svg", mark({ mono: ink }) + "\n");
  save(
    "icon.svg",
    svg(
      "0 0 256 256",
      `<rect width="256" height="256" rx="54" fill="${ink}"/><g transform="translate(9 20)">${mark({ compact: true })}</g>`,
      brand.name + " icon",
    ),
  );
  const outlined = (name, data) => {
    const input = join(temp, "text-" + name);
    writeFileSync(input, data);
    run("inkscape", [
      input,
      "--export-text-to-path",
      "--export-plain-svg",
      "--export-type=svg",
      "--export-filename=" + join(temp, name),
    ]);
  };
  for (const [theme, color] of [
    ["dark", canvas],
    ["light", ink],
  ]) {
    outlined(
      `logo-${theme}.svg`,
      svg(
        "0 0 650 150",
        `<g transform="translate(6 6) scale(.63)">${mark()}</g><text x="174" y="99" font-family="DejaVu Sans" font-weight="700" font-size="54" letter-spacing="-2.5" fill="${color}">${word(color)}</text>`,
        brand.name,
      ),
    );
  }
  outlined(
    "social-card.svg",
    svg(
      "0 0 1200 630",
      `<rect width="1200" height="630" fill="${ink}"/><g transform="translate(82 137) scale(1.47)">${mark()}</g><text x="506" y="257" fill="${canvas}" font-family="DejaVu Sans" font-size="63" font-weight="700" letter-spacing="-3">${word(canvas)}</text><text x="509" y="317" fill="${canvas}" font-size="31" font-family="DejaVu Sans">${escape(brand.tagline)}</text><text x="511" y="376" fill="${blue}" font-size="21" font-family="DejaVu Sans">${escape(brand.supportingText)}</text><rect x="510" y="419" width="56" height="6" rx="3" fill="${amber}"/>`,
      brand.name + " social card",
    ),
  );
  const raster = (source, target, width) =>
    run("inkscape", [
      join(temp, source),
      "--export-type=png",
      "--export-area-page",
      "--export-width=" + width,
      "--export-filename=" + join(temp, target),
    ]);
  const sizes = [16, 32, 48, 192, 512];
  for (const size of sizes) raster("icon.svg", `icon-${size}.png`, size);
  raster("social-card.svg", "social-card.png", 1200);
  run(magick, [
    ...[16, 32, 48].map((size) => join(temp, `icon-${size}.png`)),
    join(temp, "favicon.ico"),
  ]);

  mkdirSync(out, { recursive: true });
  for (const name of [
    "mark.svg",
    "mark-white.svg",
    "mark-ink.svg",
    "icon.svg",
    "logo-dark.svg",
    "logo-light.svg",
    "social-card.svg",
    "social-card.png",
    ...sizes.map((size) => `icon-${size}.png`),
  ])
    copyFileSync(join(temp, name), join(out, name));
  for (const [source, target] of [
    ["icon.svg", "favicon.svg"],
    ["icon-32.png", "favicon.png"],
    ["favicon.ico", "favicon.ico"],
  ])
    copyFileSync(join(temp, source), fromRoot("public", target));
  writeFileSync(
    fromRoot("src", "brand", "tokens.css"),
    "/* Generated from brand/brand.json by npm run brand:generate. */\n:root {\n" +
      Object.entries(brand.colors)
        .map(([key, val]) => `  --brand-${key}: ${val};`)
        .join("\n") +
      "\n}\n",
  );
  console.log("Generated SVGs, PNGs, favicon and brand CSS tokens.");
} finally {
  rmSync(temp, { recursive: true, force: true });
}
