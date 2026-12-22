import brand from "../../brand/brand.json";
import { AboutDialog } from "./AboutDialog.jsx";
import { replaySplash } from "../brand/splash.js";
import { t } from "../i18n/index.js";
import React from "react";
import { Plus, Undo2, Redo2, FolderOpen, Download } from "lucide-react";
import { ToolButton, download } from "./controls";
export function WorkspaceHeader({
  projectDoc,
  projects,
  switchTo,
  setModal,
  undo,
  canUndo,
  canRedo,
  note,
  importProject,
  folder,
  busy,
  locale,
  setLanguage,
}) {
  const { connection, linkNote } = folder;
  return (
    <header>
      <button
        className="workspace-brand"
        type="button"
        onClick={replaySplash}
        aria-label={t("Replay splash")}
        title={t("Replay splash")}
      >
        <img src={import.meta.env.BASE_URL + "brand/mark.svg"} alt="" />
        <span className="workspace-brand-name">
          {brand.wordmark.endsWith(".") ? (
            <>
              {brand.wordmark.slice(0, -1)}
              <span className="brand-dot">.</span>
            </>
          ) : (
            brand.wordmark
          )}
        </span>
      </button>
      <select
        aria-label={t("Project")}
        value={projectDoc.id}
        onChange={(e) =>
          switchTo(projects.find((q) => q.id === e.target.value))
        }
      >
        {projects.map((q) => (
          <option key={q.id} value={q.id}>
            {q.name}
          </option>
        ))}
      </select>
      <ToolButton
        name={t("New project")}
        onClick={() => setModal("New project")}
      >
        <Plus /> {t("Project")}
      </ToolButton>
      <ToolButton name={t("Undo")} disabled={!canUndo} onClick={() => undo()}>
        <Undo2 />
      </ToolButton>
      <ToolButton
        name={t("Redo")}
        disabled={!canRedo}
        onClick={() => undo(true)}
      >
        <Redo2 />
      </ToolButton>
      <small role="status">{t(note)}</small>
      <ToolButton
        name={t("Export project JSON")}
        onClick={() =>
          download(new Blob([JSON.stringify(projectDoc)]), "detihnnt.json")
        }
      >
        Backup
      </ToolButton>
      <label className="upload" title={t("Import project JSON")}>
        <FolderOpen />
        {t("Open")}
        <input
          type="file"
          accept=".json"
          onChange={async (e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) importProject(file);
          }}
        />
      </label>
      <ToolButton
        name={t("Link folder")}
        disabled={!!connection || folder.connecting}
        onClick={folder.connect}
      >
        <FolderOpen /> {t(folder.connecting ? "Connecting…" : "Link folder")}
      </ToolButton>
      <ToolButton
        name={t("Generate batch")}
        onClick={() => setModal("Generate batch")}
      >
        Batch
      </ToolButton>
      <ToolButton
        className="primary"
        name={t("Export image")}
        disabled={busy}
        onClick={() => setModal("Export image")}
      >
        <Download /> {t("Export")}
      </ToolButton>
      <select
        aria-label={t("Language")}
        value={locale}
        onChange={(e) => setLanguage(e.target.value)}
      >
        <option value="en">English</option>
        <option value="it">Italiano</option>
      </select>
      <AboutDialog />
      {connection && (
        <div className="folder-status">
          <span>
            <b>{connection.dir.name}/project.json</b> ·{" "}
            <span role="status">{t(linkNote)}</span>
          </span>
          <ToolButton name={t("Save to folder")} onClick={folder.save}>
            {t("Save file")}
          </ToolButton>
          <ToolButton name={t("Reload from disk")} onClick={folder.reload}>
            {t("Reload")}
          </ToolButton>
          <ToolButton name={t("Unlink folder")} onClick={folder.detach}>
            {t("Unlink")}
          </ToolButton>
        </div>
      )}
    </header>
  );
}
