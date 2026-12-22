import { t } from "../i18n/index.js";
import React from "react";
import { Type, ImagePlus, Shapes, Copy, Trash2 } from "lucide-react";
import { ToolButton } from "./controls";
export function CanvasPanel({
  activeScene,
  activeVariant,
  canvas,
  add,
  addImage,
  multiSelect,
  setMultiSelect,
  selectedElements,
  cloneEls,
  del,
}) {
  return (
    <section>
      <div className="tools">
        <ToolButton name={t("Add text")} onClick={() => add("text")}>
          <Type />
          {t("Text")}
        </ToolButton>
        <label className="upload">
          <ImagePlus />
          {t("Image")}
          <input
            type="file"
            accept="image/png,image/webp,image/jpeg,image/gif"
            onChange={(ev) => {
              const file = ev.target.files?.[0];
              ev.target.value = "";
              if (file) addImage(file);
            }}
          />
        </label>
        <Shapes />
        <select
          aria-label={t("Shapes")}
          value=""
          onChange={(e) => add(e.target.value)}
        >
          <option disabled value="">
            {t("Shapes")}
          </option>
          <option value="rect">{t("Rectangle")}</option>
          <option value="ellipse">{t("Ellipse")}</option>
          <option value="triangle">{t("Triangle")}</option>
          <option value="star">{t("Star")}</option>
        </select>
        <ToolButton
          name="Multi"
          className={multiSelect ? "on" : ""}
          onClick={() => setMultiSelect(!multiSelect)}
        />
        <ToolButton
          name={t("Duplicate elements")}
          disabled={!selectedElements.length}
          onClick={cloneEls}
        >
          <Copy />
        </ToolButton>
        <ToolButton
          name={t("Delete elements")}
          disabled={!selectedElements.length}
          onClick={del}
        >
          <Trash2 />
        </ToolButton>
      </div>
      <div className="board" ref={canvas} />
      <div className="caption">
        {activeScene.name} · {activeScene.width} × {activeScene.height} px ·{" "}
        {activeVariant || "Base"}
      </div>
    </section>
  );
}
