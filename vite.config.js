import { readFileSync } from "node:fs";
import brand from "./brand/brand.json" with { type: "json" };
const escape = (value) =>
  String(value).replace(
    /[&<>"']/g,
    (c) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[c],
  );
// Use the very same generated mark as the header and favicon, but inline so
// the startup animation can target its four editable parts.
const brandSplash = {
  name: "brand-splash",
  transformIndexHtml: {
    order: "pre",
    handler(html) {
      const mark = readFileSync(
        new URL("./public/brand/mark.svg", import.meta.url),
        "utf8",
      ).replace(/<svg\b/, '<svg class="splash-mark" aria-hidden="true"');
      const wordmark = brand.wordmark.endsWith(".")
        ? escape(brand.wordmark.slice(0, -1)) +
          '<span class="splash-dot">.</span>'
        : escape(brand.wordmark);
      return html
        .replace(
          "<!-- BRAND_SPLASH -->",
          mark +
            '<div class="splash-name">' +
            wordmark +
            '</div><div class="splash-tag">' +
            escape(brand.tagline) +
            "</div>",
        )
        .replace("__BRAND_BACKGROUND__", escape(brand.colors.background))
        .replace("__BRAND_NAME__", escape(brand.name));
    },
  },
};
import tw from "@tailwindcss/vite";
export default {
  base: "./",
  plugins: [brandSplash, tw()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes("/node_modules/konva/")) return "konva";
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id))
            return "react";
        },
      },
    },
  },
};
