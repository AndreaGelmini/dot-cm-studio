import { t } from "../i18n/index.js";
import React from "react";
import { TextContent } from "./TextContent";
import {
  Eye,
  EyeOff,
  ArrowUp,
  ArrowDown,
  AlignStartVertical,
  AlignCenterVertical,
  AlignEndVertical,
  AlignStartHorizontal,
  AlignCenterHorizontal,
  AlignEndHorizontal,
} from "lucide-react";
import { ToolButton, Field, panelTabs } from "./controls";
import { layout, groupElements, reorderUnit } from "../core/actions.ts";
export function Inspector({
  activeScene,
  selectedElements,
  selectedElement,
  layerUnits,
  selectedUnits,
  selectedIds,
  setSelection,
  rightPanel,
  setRightPanel,
  alignmentReference,
  setAlignmentReference,
  resolvedVariables,
  commit,
  patch,
  pick,
  color,
  setModal,
}) {
  return (
    <aside>
      {panelTabs(["Properties", "Layers", "Align"], rightPanel, setRightPanel)}
      {rightPanel === "Layers" ? (
        <>
          <h3>{t("Front ↑")}</h3>
          {[...layerUnits].reverse().map((g, j) => {
            const e = g[0],
              idx = layerUnits.length - 1 - j,
              keys = g.map((e) => e.id);
            function reorder(delta) {
              commit((a) => reorderUnit(a, idx, delta));
            }
            return (
              <article
                key={e.id}
                className={selectedIds.includes(e.id) ? "on" : ""}
              >
                <ToolButton
                  name={g.length > 1 ? t("Group · ") + g.length : e.name}
                  onClick={(ev) => pick(e.id, ev.shiftKey)}
                />
                <div className="row">
                  <ToolButton
                    name={e.hidden ? t("Show") : t("Hide")}
                    onClick={() => {
                      patch({ hidden: !e.hidden }, keys);
                      setSelection([]);
                    }}
                  >
                    {e.hidden ? <EyeOff /> : <Eye />}
                  </ToolButton>
                  <ToolButton
                    name={t("Raise")}
                    disabled={!j}
                    onClick={() => reorder(1)}
                  >
                    <ArrowUp />
                  </ToolButton>
                  <ToolButton
                    name={t("Lower")}
                    disabled={!idx}
                    onClick={() => reorder(-1)}
                  >
                    <ArrowDown />
                  </ToolButton>
                </div>
              </article>
            );
          })}
          <ToolButton
            disabled={selectedUnits.length < 2}
            name={t("Group")}
            onClick={() => {
              commit((a) => groupElements(a, selectedIds));
            }}
          />
          <ToolButton
            disabled={!selectedElements.some((e) => e.group)}
            name={t("Ungroup")}
            onClick={() => patch({ group: undefined })}
          />
        </>
      ) : rightPanel === "Align" ? (
        <>
          <h3>{t("Relative to")}</h3>
          <select
            value={alignmentReference}
            onChange={(e) => setAlignmentReference(e.target.value)}
          >
            {["Scene", "Selection", "First selected", "Last selected"].map(
              (label) => (
                <option key={label} value={label}>
                  {t(label)}
                </option>
              ),
            )}
          </select>
          {["x", "y"].map((ax, k) => (
            <article key={ax}>
              <h3>{k ? t("Vertical") : t("Horizontal")}</h3>
              <div className="row">
                {(k
                  ? [
                      AlignStartHorizontal,
                      AlignCenterHorizontal,
                      AlignEndHorizontal,
                    ]
                  : [AlignStartVertical, AlignCenterVertical, AlignEndVertical]
                ).map((Icon, i) => (
                  <ToolButton
                    key={i}
                    name={
                      [
                        t("Left"),
                        t("Center X"),
                        t("Right"),
                        t("Top"),
                        t("Center Y"),
                        t("Bottom"),
                      ][k * 3 + i]
                    }
                    disabled={!selectedElements.length}
                    onClick={() =>
                      commit((a) =>
                        layout(
                          a,
                          selectedIds,
                          ax,
                          i / 2,
                          {
                            Scene: "scene",
                            Selection: "selection",
                            "First selected": "first",
                            "Last selected": "last",
                          }[alignmentReference],
                        ),
                      )
                    }
                  >
                    <Icon />
                  </ToolButton>
                ))}
              </div>
              <ToolButton
                name={t("Equal spacing")}
                disabled={
                  selectedUnits.length < 3 ||
                  !["Scene", "Selection"].includes(alignmentReference)
                }
                onClick={() =>
                  commit((a) =>
                    layout(
                      a,
                      selectedIds,
                      ax,
                      "gap",
                      alignmentReference === "Scene" ? "scene" : "selection",
                    ),
                  )
                }
              />
            </article>
          ))}
          <small>
            {t(
              "To distribute spacing, select at least three objects and choose Scene or Selection.",
            )}
          </small>
        </>
      ) : !selectedElements.length ? (
        <>
          <h3>{t("Scene")}</h3>
          <Field
            label={t("Name")}
            value={activeScene.name}
            save={(v) => commit((a) => (a.name = v))}
          />
          <Field
            label={t("Background")}
            type="color"
            value={activeScene.background}
            save={color}
          />
          <label className="row checkbox-row">
            <input
              type="checkbox"
              checked={!!activeScene.transparent}
              onChange={(e) =>
                commit((a) => (a.transparent = e.target.checked))
              }
            />{" "}
            {t("Transparent background")}
          </label>
          <ToolButton
            name={t("Bulk background")}
            onClick={() => setModal("Bulk background")}
          />
          <p>
            {t(
              "Select an object to edit it. Use Shift or Multi to select several.",
            )}
          </p>
        </>
      ) : (
        <>
          <h3>
            {selectedElement?.name || selectedElements.length + t(" elements")}
          </h3>
          {selectedElement && (
            <Field
              label={t("Layer name")}
              value={selectedElement.name}
              save={(name) => patch({ name })}
            />
          )}
          {selectedElement?.kind === "text" && (
            <TextContent
              key={selectedElement.id}
              element={selectedElement}
              vars={resolvedVariables}
              patch={patch}
            />
          )}
          {selectedElement?.kind === "image" && (
            <>
              <label>
                {t("Dynamic image")}
                <select
                  aria-label={t("Image variable")}
                  value={selectedElement.assetVariable || ""}
                  onChange={(e) =>
                    patch({ assetVariable: e.target.value || undefined })
                  }
                >
                  <option value="">{t("Fixed image")}</option>
                  {Object.keys(resolvedVariables).map((k) => (
                    <option key={k} value={k}>
                      {k}
                    </option>
                  ))}
                </select>
              </label>
              <small>
                {t(
                  "The variable value must be the name or ID of an image resource. Upload dataset images in Batch.",
                )}
              </small>
            </>
          )}
          {selectedElement && (
            <div className="props">
              {["x", "y", "width", "height", "rotation"].map((k, i) => (
                <Field
                  key={k}
                  label={
                    ["X", "Y", t("Width"), t("Height"), t("Rotation °")][i]
                  }
                  type="number"
                  value={Math.round(selectedElement[k])}
                  save={(v) => patch({ [k]: v })}
                />
              ))}
            </div>
          )}
          <Field
            label={t("Opacity %")}
            type="number"
            min="0"
            max="100"
            value={Math.round(selectedElements[0].opacity * 100)}
            save={(v) => patch({ opacity: v / 100 })}
          />
          <ToolButton name={t("Deselect")} onClick={() => setSelection([])} />
        </>
      )}
    </aside>
  );
}
