import brand from "../../brand/brand.json";
import React from "react";
import { Info } from "lucide-react";
import { t } from "../i18n/index.js";
import { ToolButton } from "./controls";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
} from "../ui/dialog";
import pkg from "../../package.json";

export function AboutDialog() {
  const base = import.meta.env.BASE_URL;
  return (
    <Dialog>
      <DialogTrigger asChild>
        <ToolButton name={t("About DOT CM Studio")}>
          <Info />
        </ToolButton>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>{brand.name}</DialogTitle>
        <DialogDescription>
          {t("Local-first creative automation studio.")} · {pkg.version}
        </DialogDescription>
        <div className="about-brand">
          <img src={base + "brand/mark.svg"} alt="" />
          <div>
            <b>{t("Project conceived and maintained by Andrea Gelmini.")}</b>
            <p>{t("Originally developed as detihnnt.")}</p>
          </div>
        </div>
        <p>
          {t(
            "Software licensed under GNU AGPL v3. Official brand artwork has separate terms. The software is provided without warranty.",
          )}
        </p>
        <div className="about-links">
          <a href={base + "legal/LICENSE.txt"} target="_blank" rel="noreferrer">
            {t("Software license")}
          </a>
          <a href={base + "legal/NOTICE.txt"} target="_blank" rel="noreferrer">
            {t("Attribution and notices")}
          </a>
          <a
            href={base + "legal/BRAND-LICENSE.md"}
            target="_blank"
            rel="noreferrer"
          >
            {t("Brand use policy")}
          </a>
          <a
            href={base + "THIRD_PARTY_NOTICES.txt"}
            target="_blank"
            rel="noreferrer"
          >
            {t("Third-party licenses")}
          </a>
          <a
            href={base + "legal/source.zip"}
            download="dot-cm-studio-source.zip"
          >
            {t("Download corresponding source")}
          </a>
        </div>
      </DialogContent>
    </Dialog>
  );
}
