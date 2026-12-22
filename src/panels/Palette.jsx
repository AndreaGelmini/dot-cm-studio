import { t } from "../i18n/index.js";
import React from "react";
export function Palette({ selectedElements, activeScene, color }) {
  return (
    <footer>
      <span>{selectedElements.length ? t("Fill") : t("Background")}</span>
      <input
        aria-label={t("Custom color")}
        type="color"
        value={selectedElements[0]?.fill || activeScene.background}
        onChange={(e) => color(e.target.value)}
      />
      {"101519 27353d 526476 93a5b1 d4dfde ffffff ffd1cf ff7375 d74364 ff995b ffdb64 e6ff96 b9fa79 4ed79c 00aa93 5bdadf 5ca4ff 4e66ea 9f82ff e599ff ff9bcc"
        .split(" ")
        .map((x) => (
          <button
            key={x}
            title={"#" + x}
            style={{ background: "#" + x }}
            onClick={() => color("#" + x)}
          />
        ))}
    </footer>
  );
}
