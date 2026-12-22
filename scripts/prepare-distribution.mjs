// Create public legal notices and an exact build-time source snapshot.
// Only maintained source paths are included: never include local projects, examples
// modified by users, environment files, node_modules, or previous generated archives.
import { readFileSync, readdirSync, mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { zipSync } from "fflate";

const legal = "public/legal";
mkdirSync(legal, { recursive: true });
const notices = {
  "LICENSE.txt": "LICENSE",
  "NOTICE.txt": "NOTICE",
  "BRAND-LICENSE.md": "BRAND-LICENSE.md",
};
for (const [name, source] of Object.entries(notices))
  writeFileSync(join(legal, name), readFileSync(source));

const entries = {};
const add = (path) => {
  entries["dot-cm-studio/" + path] = new Uint8Array(readFileSync(path));
};
function walk(path) {
  for (const entry of readdirSync(path, { withFileTypes: true })) {
    const child = path + "/" + entry.name;
    if (entry.isDirectory()) walk(child);
    else if (
      entry.isFile() &&
      /\.(?:js|jsx|mjs|ts|tsx|css|json|md|txt|svg|html|py)$/.test(entry.name)
    )
      add(child);
  }
}
for (const path of [
  "LICENSE",
  "NOTICE",
  "BRAND-LICENSE.md",
  "README.md",
  "DESIGN.md",
  "AGENTS.md",
  "CONTRIBUTING.md",
  "CHANGELOG.md",
  "index.html",
  "package.json",
  "package-lock.json",
  "vite.config.js",
  ".gitignore",
  "public/THIRD_PARTY_NOTICES.txt",
  "public/llms.txt",
  "public/agent-guide.md",
  "public/favicon.ico",
  "public/favicon.png",
  "public/favicon.svg",
])
  add(path);
for (const path of ["src", "scripts", "docs", "brand"]) walk(path);
// Fixed official assets, not any assets a user may have added to their workspace.
for (const name of [
  "mark.svg",
  "mark-white.svg",
  "mark-ink.svg",
  "logo-dark.svg",
  "logo-light.svg",
  "icon.svg",
  "icon-16.png",
  "icon-32.png",
  "icon-48.png",
  "icon-192.png",
  "icon-512.png",
  "social-card.svg",
  "social-card.png",
])
  add("public/brand/" + name);
entries["dot-cm-studio/SOURCE-NOTE.txt"] = new TextEncoder().encode(
  "Corresponding application source snapshot created when the development server or production build started. Run npm ci and npm run build to reproduce the app. Demonstration project folders and optional CI test fixtures are not needed to build the app and are excluded from this snapshot. Third-party dependencies and their precise versions are recorded in package-lock.json. No user project data is included.\n",
);
writeFileSync(join(legal, "source.zip"), zipSync(entries, { level: 6 }));
console.log("Prepared legal notices and application source snapshot.");
