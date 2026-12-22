import { t } from "../i18n/index.js";
import React from "react";
import { Copy, Clipboard, Trash2, Plus } from "lucide-react";
import { ToolButton, Field, panelTabs } from "./controls";
import { duplicate, copyVariable, deleteVariable } from "../core/actions.ts";
export function CampaignPanel({
  projectDoc,
  activeCampaign,
  activeScene,
  campaignIndex,
  sceneIndex,
  leftPanel,
  setLeftPanel,
  setCampaignIndex,
  setSceneIndex,
  setVariant,
  setSelection,
  activeVariant,
  variants,
  resolvedVariables,
  clipboardScene,
  setClipboardScene,
  setModal,
  append,
  commit,
  setNote,
}) {
  return (
    <aside>
      {panelTabs(["Scenes", "Data"], leftPanel, setLeftPanel)}
      <h3>{t("Campaign")}</h3>
      <div className="row">
        <select
          aria-label={t("Campaign")}
          value={campaignIndex}
          onChange={(e) => {
            setCampaignIndex(+e.target.value);
            setSceneIndex(0);
            setVariant("");
            setSelection([]);
          }}
        >
          {projectDoc.campaigns.map((b, i) => (
            <option key={b.id} value={i}>
              {b.name}
            </option>
          ))}
        </select>
        <ToolButton
          name={t("New campaign")}
          onClick={() => setModal("New campaign")}
        >
          <Plus />
        </ToolButton>
      </div>
      {leftPanel === "Scenes" ? (
        <>
          <h3>
            {t("Scenes ·")} {activeCampaign.scenes.length}
          </h3>
          {activeCampaign.scenes.map((j, i) => (
            <ToolButton
              key={j.id}
              className={"scenes " + (j === activeScene ? "on" : "")}
              name={j.name}
              onClick={() => {
                setSceneIndex(i);
                setSelection([]);
              }}
            >
              <i
                style={{
                  background: j.background,
                  aspectRatio: j.width / j.height,
                }}
              />
              <span>
                {j.name}
                <small>
                  {j.width} × {j.height}
                </small>
              </span>
            </ToolButton>
          ))}
          <div className="row">
            <ToolButton
              name={t("Duplicate scene")}
              onClick={() => append(duplicate(activeScene))}
            >
              <Copy />
            </ToolButton>
            <ToolButton
              name={t("Copy scene")}
              onClick={() => {
                setClipboardScene(activeScene);
                setNote("Scene copied");
              }}
            >
              <Clipboard />
            </ToolButton>
            <ToolButton
              name={t("Paste scene")}
              disabled={!clipboardScene}
              onClick={() => append(duplicate(clipboardScene))}
            >
              {t("Paste")}
            </ToolButton>
            <ToolButton
              name={t("Delete scene")}
              disabled={activeCampaign.scenes.length === 1}
              onClick={() => {
                if (confirm(t("Delete ") + activeScene.name + "?")) {
                  commit((a, b) => b.scenes.splice(sceneIndex, 1));
                  setSelection([]);
                }
              }}
            >
              <Trash2 />
            </ToolButton>
          </div>
          <ToolButton
            className="outlineBtn"
            name={t("Create scene")}
            onClick={() => setModal("Create scene")}
          >
            <Plus /> {t("Create scene")}
          </ToolButton>
          <h3>{t("Project")}</h3>
          <Field
            label={t("Name")}
            value={projectDoc.name}
            save={(name) => name.trim() && commit((a, b, q) => (q.name = name))}
          />
        </>
      ) : (
        <>
          <h3>{t("A/B tests and languages")}</h3>
          <div className="row">
            <select
              aria-label={t("Variant")}
              value={activeVariant}
              onChange={(e) => setVariant(e.target.value)}
            >
              <option value="">Base</option>
              {Object.keys(variants).map((k) => (
                <option key={k}>{k}</option>
              ))}
            </select>
            <ToolButton
              name={t("New variant")}
              onClick={() => setModal("New variant")}
            >
              <Plus />
            </ToolButton>
          </div>
          {activeVariant && (
            <ToolButton
              name={t("Remove variant")}
              onClick={() => {
                if (confirm(t("Remove ") + activeVariant + "?")) {
                  commit((a, b) => delete b.variants[activeVariant]);
                  setVariant("");
                }
              }}
            />
          )}
          <h3>{t("Shared data")}</h3>
          {Object.entries(resolvedVariables).map(([k, v]) => (
            <article key={k}>
              <Field
                label={k}
                value={v}
                save={(val) =>
                  commit(
                    (a, b) =>
                      ((activeVariant
                        ? b.variants[activeVariant]
                        : b.variables)[k] = val),
                  )
                }
              />
              <div className="row">
                <ToolButton
                  name={t("Copy ") + k}
                  onClick={() => {
                    commit((a, b) => copyVariable(b, k));
                  }}
                >
                  <Copy />
                </ToolButton>
                {activeVariant && Object.hasOwn(variants[activeVariant], k) && (
                  <ToolButton
                    name={t("Inherit")}
                    onClick={() =>
                      commit((a, b) => delete b.variants[activeVariant][k])
                    }
                  />
                )}
                <ToolButton
                  name={t("Delete ") + k}
                  onClick={() => {
                    if (
                      confirm(
                        t("Delete ") +
                          k +
                          t(
                            " in all variants? Placeholders will remain visible.",
                          ),
                      )
                    )
                      commit((a, b) => deleteVariable(b, k));
                  }}
                >
                  <Trash2 />
                </ToolButton>
              </div>
            </article>
          ))}
          <ToolButton
            name={t("New variable")}
            onClick={() => setModal("New variable")}
          />
        </>
      )}
    </aside>
  );
}
