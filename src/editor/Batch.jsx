import { t } from "../i18n/index.js";
import React, { useState, useEffect, useRef, useMemo } from "react";
import { Button } from "../ui/button";
import { Copy, Trash2 } from "lucide-react";
import { validateRows } from "../core/model.ts";
import { parseDataset } from "../core/dataset.js";
import { createRasterRenderer } from "../rendering/raster.js";
import { prepareBatch, runBatch } from "../automation/batch.js";

export function Batch({
  project,
  campaign,
  scene,
  vars,
  dir,
  download,
  onSave,
  onAssets,
  onDone,
  onBusy,
}) {
  const [rows, setRows] = useState(() =>
    campaign.records?.length
      ? campaign.records
      : [{ ...vars, slug: "record-1" }],
  );
  const [scope, setScope] = useState(scene.id);
  const [format, setFormat] = useState("png");
  const [index, setIndex] = useState(0);
  const [mode, setMode] = useState("table");
  const [json, setJson] = useState("");
  const [problem, setProblem] = useState("");
  const [preview, setPreview] = useState("");
  const [previewError, setPreviewError] = useState("");
  const [progress, setProgress] = useState(null);
  const cancel = useRef(null);
  const renderer = useMemo(
    () => createRasterRenderer(project, dir),
    [project, dir],
  );
  const chosen = campaign.scenes.find((s) => s.id === scope) || scene;
  const elements = (scope ? [chosen] : campaign.scenes).flatMap(
    (s) => s.elements,
  );
  const imageKeys = new Set(
    elements.map((e) => e.assetVariable).filter(Boolean),
  );
  const placeholderKeys = elements.flatMap((e) =>
    [...(e.text || "").matchAll(/\{\{\s*([\w.-]+)\s*\}\}/g)].map((m) => m[1]),
  );
  const keys = [
    ...new Set([
      ...Object.keys(vars),
      ...rows.flatMap(Object.keys),
      ...placeholderKeys,
      ...imageKeys,
      "slug",
    ]),
  ].filter((k) => !["__proto__", "constructor", "prototype"].includes(k));
  const plan = useMemo(() => {
    try {
      return {
        ...prepareBatch(project, campaign, vars, rows, scope),
        error: "",
      };
    } catch (e) {
      return { jobs: [], error: e.message };
    }
  }, [rows, scope, project, campaign, vars]);
  const row = rows[index];
  const previewVars = { ...vars, ...row };
  useEffect(() => {
    let dead = false,
      url = "";
    setPreview("");
    setPreviewError("");
    if (!row) return;
    const t = setTimeout(async () => {
      try {
        const blob = await renderer.render(chosen, previewVars, format);
        if (!dead) {
          url = URL.createObjectURL(blob);
          setPreview(url);
        }
      } catch (e) {
        if (!dead) setPreviewError(e.message);
      }
    }, 300);
    return () => {
      dead = true;
      clearTimeout(t);
      if (url) URL.revokeObjectURL(url);
    };
  }, [rows, index, scope, format, renderer, campaign, scene, vars]);
  const editing = progress !== null;
  async function generate() {
    if (plan.error || editing || mode === "json") return;
    const controller = new AbortController();
    cancel.current = controller;
    setProgress(0);
    setProblem("");
    onBusy(true);
    try {
      const blob = await runBatch(plan, renderer, format, {
        signal: controller.signal,
        onProgress: setProgress,
        yieldToUI: () => new Promise((r) => setTimeout(r, 0)),
      });
      download(blob, "detihnnt-batch.zip");
      onDone();
    } catch (e) {
      if (e.name !== "AbortError") setProblem(e.message);
      else setProblem("Batch cancelled. No ZIP generated.");
    } finally {
      setProgress(null);
      onBusy(false);
    }
  }
  function changeCell(i, k, value) {
    setRows((old) => old.map((r, j) => (i === j ? { ...r, [k]: value } : r)));
  }
  function loadRows(v) {
    validateRows(v);
    setRows(v);
    setIndex(0);
    setMode("table");
    setProblem("");
  }
  return (
    <div className="batch-content">
      <div className="batch-options">
        <label>
          {t("Template to render")}
          <select
            aria-label={t("Template to render")}
            disabled={editing}
            value={scope}
            onChange={(e) => setScope(e.target.value)}
          >
            {campaign.scenes.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} · {s.width}×{s.height}
              </option>
            ))}
            <option value="">{t("All campaign scenes")}</option>
          </select>
        </label>
        <label>
          {t("Format")}
          <select
            aria-label={t("Batch format")}
            value={format}
            disabled={editing}
            onChange={(e) => setFormat(e.target.value)}
          >
            <option value="png">PNG</option>
            <option value="jpeg">JPEG</option>
            <option value="webp">WebP</option>
          </select>
        </label>
      </div>
      <div className="batch-work">
        <div className="batch-dataset">
          <div className="row batch-toolbar">
            <h3>Record · {rows.length}</h3>
            <Button
              variant="outline"
              disabled={editing}
              onClick={() => {
                setJson(JSON.stringify(rows, null, 2));
                setMode(mode === "json" ? "table" : "json");
              }}
            >
              {mode === "json" ? t("Table") : "JSON"}
            </Button>
            <label className="upload">
              {t("Import CSV / JSON")}
              <input
                disabled={editing}
                type="file"
                accept=".csv,.json"
                onChange={async (e) => {
                  try {
                    const f = e.target.files[0];
                    if (f) loadRows(parseDataset(await f.text(), f.name));
                  } catch (x) {
                    setProblem(x.message);
                  } finally {
                    e.target.value = "";
                  }
                }}
              />
            </label>
          </div>
          {mode === "json" ? (
            <>
              <textarea
                aria-label={t("JSON rows")}
                value={json}
                disabled={editing}
                onChange={(e) => setJson(e.target.value)}
              />
              <Button
                disabled={editing}
                onClick={() => {
                  try {
                    loadRows(parseDataset(json));
                  } catch (e) {
                    setProblem(e.message);
                  }
                }}
              >
                {t("Apply JSON")}
              </Button>
            </>
          ) : (
            <>
              <div className="dataset-scroll">
                <table className="dataset-table">
                  <thead>
                    <tr>
                      <th>Record</th>
                      {keys.map((k) => (
                        <th key={k}>{k}</th>
                      ))}
                      <th>{t("Actions")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={i} className={index === i ? "active-row" : ""}>
                        <td>
                          <button
                            onClick={() => setIndex(i)}
                            aria-label={t("Preview record ") + (i + 1)}
                            disabled={editing}
                          >
                            {i + 1}
                          </button>
                        </td>
                        {keys.map((k) => (
                          <td key={k}>
                            {imageKeys.has(k) ? (
                              <select
                                aria-label={k + " record " + (i + 1)}
                                value={r[k] ?? ""}
                                disabled={editing}
                                onChange={(e) =>
                                  changeCell(i, k, e.target.value)
                                }
                              >
                                <option value="">{t("Base image")}</option>
                                {project.resources
                                  .filter((a) => a.kind === "image")
                                  .map((a) => (
                                    <option key={a.id} value={a.id}>
                                      {a.name}
                                    </option>
                                  ))}
                                {r[k] &&
                                  !project.resources.some(
                                    (a) => a.id === r[k],
                                  ) && <option value={r[k]}>{r[k]}</option>}
                              </select>
                            ) : (
                              <input
                                aria-label={k + " record " + (i + 1)}
                                value={r[k] ?? ""}
                                placeholder={vars[k] || ""}
                                disabled={editing}
                                onChange={(e) =>
                                  changeCell(i, k, e.target.value)
                                }
                              />
                            )}
                          </td>
                        ))}
                        <td className="row">
                          <Button
                            variant="ghost"
                            aria-label={t("Duplicate record ") + (i + 1)}
                            disabled={editing || rows.length >= 100}
                            onClick={() => {
                              setRows((old) => [...old, { ...r }]);
                              setIndex(rows.length);
                            }}
                            title={t("Duplicate record")}
                          >
                            <Copy />
                          </Button>
                          <Button
                            variant="ghost"
                            aria-label={t("Delete record ") + (i + 1)}
                            disabled={editing || rows.length === 1}
                            onClick={() => {
                              setRows((old) => old.filter((_, j) => i !== j));
                              setIndex(
                                Math.max(0, Math.min(index, rows.length - 2)),
                              );
                            }}
                            title={t("Delete record")}
                          >
                            <Trash2 />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <div className="row batch-toolbar">
                <Button
                  variant="outline"
                  disabled={editing || rows.length >= 100}
                  onClick={() => {
                    setRows((old) => [...old, {}]);
                    setIndex(rows.length);
                  }}
                >
                  + Record
                </Button>
                <Button
                  variant="outline"
                  disabled={editing}
                  onClick={() => {
                    try {
                      if (onSave(rows) === false)
                        throw Error("Could not save records.");
                      setProblem("Records saved in campaign.");
                    } catch (e) {
                      setProblem(e.message);
                    }
                  }}
                >
                  {t("Save records")}
                </Button>
                <label className="upload">
                  {t("Upload images")}
                  <input
                    type="file"
                    multiple
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    disabled={editing}
                    onChange={async (e) => {
                      try {
                        await onAssets([...e.target.files]);
                      } catch (x) {
                        setProblem(x.message);
                      } finally {
                        e.target.value = "";
                      }
                    }}
                  />
                </label>
              </div>
              <small>
                {t(
                  "One row = one variation. Omitted cell: base value; empty cell: empty text. The slug helps name files.",
                )}
              </small>
            </>
          )}
        </div>
        <div className="batch-preview">
          <h3>
            {t("Preview · record")} {index + 1}
          </h3>
          <div className="preview-checker">
            {preview ? (
              <img src={preview} alt={t("Result record ") + (index + 1)} />
            ) : (
              <small>{t(previewError || "Rendering…")}</small>
            )}
          </div>
          <div className="row">
            <Button
              variant="ghost"
              disabled={index === 0 || editing}
              onClick={() => setIndex((i) => i - 1)}
            >
              ←
            </Button>
            <span>
              {index + 1} / {rows.length}
            </span>
            <Button
              variant="ghost"
              disabled={index === rows.length - 1 || editing}
              onClick={() => setIndex((i) => i + 1)}
            >
              →
            </Button>
          </div>
          <small>
            {chosen.name}
            {!scope ? t(" · First preview; all scenes will be rendered") : ""}
          </small>
        </div>
      </div>
      <div className="batch-result">
        <div>
          <b>
            {t(plan.error) ||
              plan.jobs.length + t(" images from ") + rows.length + " record"}
          </b>
          <small>
            {t(problem) ||
              (format === "jpeg"
                ? t(
                    "JPEG uses the background color even when the scene is transparent.",
                  )
                : t(
                    "The template stays unchanged. Use Save records to keep the dataset.",
                  ))}
          </small>
        </div>
        <div className="row">
          {editing ? (
            <>
              <span role="status">
                {progress} / {plan.jobs.length}
              </span>
              <Button variant="outline" onClick={() => cancel.current?.abort()}>
                {t("Cancel batch")}
              </Button>
            </>
          ) : (
            <Button
              className="primary"
              disabled={!!plan.error || !plan.jobs.length || mode === "json"}
              onClick={generate}
            >
              {t("Generate ZIP")}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}
