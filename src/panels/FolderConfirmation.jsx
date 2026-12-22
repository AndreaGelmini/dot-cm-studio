import React from "react";
import { t } from "../i18n/index.js";
import { Button } from "../ui/button";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "../ui/dialog";

export function FolderConfirmation({ approval, respond }) {
  return (
    <Dialog open={!!approval} onOpenChange={(open) => !open && respond(false)}>
      {approval && (
        <DialogContent>
          <DialogTitle>{t("Confirm folder link")}</DialogTitle>
          <DialogDescription>
            {t(
              approval.create
                ? "The folder does not contain project.json. Save the current project there?"
                : "Open the project in this folder? The current project remains in the local archive.",
            )}
          </DialogDescription>
          <div className="folder-confirmation-details">
            <small>{t("Folder")}</small>
            <strong>{approval.folder}/project.json</strong>
            <small>
              {t(approval.create ? "Current project" : "Project to link")}
            </small>
            <strong>{approval.project}</strong>
          </div>
          <div className="row">
            <Button variant="outline" onClick={() => respond(false)}>
              {t("Cancel")}
            </Button>
            <Button className="primary" onClick={() => respond(true)}>
              {t(approval.create ? "Create project.json" : "Link project")}
            </Button>
          </div>
        </DialogContent>
      )}
    </Dialog>
  );
}
