import { t } from "../i18n/index.js";
import React from "react";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "../ui/dialog";
import { Button } from "../ui/button";
import { Batch } from "../editor/Batch";
import { download } from "./controls";
import { validateRows } from "../core/model.ts";
export function EditorDialog({
  modal,
  setModal,
  busy,
  setBusy,
  projectDoc,
  activeCampaign,
  activeScene,
  resolvedVariables,
  connection,
  commit,
  addResources,
  format,
  setFormat,
  exportSingle,
  submit,
}) {
  const dims = ["New project", "Create scene", "New campaign"].includes(modal);
  const all = () =>
    projectDoc.campaigns.flatMap((activeCampaign) => activeCampaign.scenes);
  return (
    <Dialog open={!!modal} onOpenChange={(v) => !v && !busy && setModal("")}>
      <DialogContent
        showCloseButton={!busy}
        className={modal === "Generate batch" ? "batch-dialog" : ""}
      >
        <DialogTitle>{t(modal)}</DialogTitle>
        <DialogDescription>
          {modal === "Generate batch"
            ? t(
                "Choose a template, enter or import a dataset, preview and generate one file per record.",
              )
            : modal === "Export image"
              ? t("Export the current scene with the active data.")
              : modal === "New variant"
                ? t(
                    "Use a name like it-A or en-B. Change individual values in Data.",
                  )
                : modal === "Bulk background"
                  ? t("The change can be undone in one step.")
                  : t("Set the details and confirm.")}
        </DialogDescription>
        {modal === "Generate batch" ? (
          <Batch
            project={projectDoc}
            campaign={activeCampaign}
            scene={activeScene}
            vars={resolvedVariables}
            dir={connection?.dir}
            download={download}
            onSave={(rows) => {
              validateRows(rows);
              return commit((a, b) => {
                b.records = rows;
              });
            }}
            onAssets={addResources}
            onDone={() => setModal("")}
            onBusy={setBusy}
          />
        ) : modal === "Export image" ? (
          <>
            <label>
              {t("Format")}
              <select
                aria-label={t("Image format")}
                value={format}
                onChange={(e) => setFormat(e.target.value)}
                disabled={busy}
              >
                <option value="png">{t("PNG · transparency")}</option>
                <option value="jpeg">{t("JPEG · solid background")}</option>
                <option value="webp">{t("WebP · transparency")}</option>
              </select>
            </label>
            <small>
              {activeScene.width} × {activeScene.height} px ·{" "}
              {activeScene.transparent && format === "jpeg"
                ? t("Use the background color as a fill")
                : activeScene.transparent
                  ? t("Transparent background")
                  : t("Solid background")}
            </small>
            <Button className="primary" disabled={busy} onClick={exportSingle}>
              {busy ? t("Exporting…") : t("Download image")}
            </Button>
          </>
        ) : (
          <form onSubmit={submit}>
            {modal === "Bulk background" ? (
              <>
                <select name="scope">
                  <option value="campaign">
                    {t("Campaign ·")} {activeCampaign.scenes.length}{" "}
                    {t("scenes")}
                  </option>
                  <option value="project">
                    {t("Project ·")} {all().length} {t("scenes")}
                  </option>
                </select>
                <input
                  name="color"
                  type="color"
                  defaultValue={activeScene.background}
                />
                <label>
                  {t("Transparency")}
                  <select name="transparency">
                    <option value="keep">{t("Unchanged")}</option>
                    <option value="yes">{t("Transparent")}</option>
                    <option value="no">{t("Solid background")}</option>
                  </select>
                </label>
              </>
            ) : (
              <label>
                {t("Name")}
                <input name="name" required maxLength={70} />
              </label>
            )}
            {modal === "New variable" && (
              <label>
                {t("Value")}
                <input name="value" />
              </label>
            )}
            {dims && (
              <div className="props">
                {["w", "h"].map((k, i) => (
                  <label key={k}>
                    {i ? t("Height") : t("Width")} in px
                    <input
                      name={k}
                      type="number"
                      min="1"
                      max="8192"
                      required
                      defaultValue={i ? activeScene.height : activeScene.width}
                    />
                  </label>
                ))}
              </div>
            )}
            {modal === "Create scene" && (
              <label>
                {t("Content")}
                <select name="source">
                  <option value="">{t("Empty scene")}</option>
                  {projectDoc.campaigns.map((activeCampaign) => (
                    <optgroup
                      label={activeCampaign.name}
                      key={activeCampaign.id}
                    >
                      {activeCampaign.scenes.map((activeScene) => (
                        <option value={activeScene.id} key={activeScene.id}>
                          {t("Copy from")} {activeScene.name}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </label>
            )}
            <Button className="primary">{t("Confirm")}</Button>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
