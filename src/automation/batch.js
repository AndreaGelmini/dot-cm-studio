import { batchPlan, batchFilename, imageResourceId } from "../core/model.ts";
import { zipSync, strToU8 } from "fflate";
export function prepareBatch(project, campaign, vars, rows, sceneId) {
  const jobs = batchPlan(
    { ...campaign, variables: vars },
    rows,
    sceneId || undefined,
  );
  const scenes = new Map(campaign.scenes.map((s) => [s.id, s]));
  let pixels = 0;
  if (jobs.length > 1000)
    throw Error("Batch too large: maximum 1000 images.");
  for (const job of jobs) {
    const scene = scenes.get(job.sceneId);
    pixels += scene.width * scene.height;
    for (const element of scene.elements.filter(
      (e) => e.kind === "image" && !e.hidden,
    ))
      imageResourceId(element, job.variables, project.resources);
  }
  if (pixels > 1e8)
    throw Error("Batch too large: maximum 100 total megapixels");
  return {
    jobs,
    scenes,
    projectId: project.id,
    revision: project.revision,
    campaignId: campaign.id,
  };
}
export async function runBatch(
  plan,
  renderer,
  format,
  { signal, onProgress = () => {}, yieldToUI = () => Promise.resolve() } = {},
) {
  if (!["png", "jpeg", "webp"].includes(format))
    throw Error("Unsupported format");
  const files = Object.create(null),
    manifest = [];
  let bytes = 0;
  for (const job of plan.jobs) {
    signal?.throwIfAborted();
    const scene = plan.scenes.get(job.sceneId);
    let name = batchFilename(job.row, job.sceneName, job.variables, format);
    const original = name;
    for (let i = 2; Object.hasOwn(files, name); i++)
      name = original.replace(/\.[^.]+$/, (m) => "-" + i + m);
    const blob = await renderer.render(scene, job.variables, format);
    signal?.throwIfAborted();
    const data = new Uint8Array(await blob.arrayBuffer());
    bytes += data.byteLength;
    if (bytes > 256 * 1024 * 1024)
      throw Error("Batch exceeds 256 MB; split the export.");
    files[name] = data;
    manifest.push({
      ...job,
      name,
      width: scene.width,
      height: scene.height,
      format,
      transparent: !!scene.transparent && format !== "jpeg",
    });
    onProgress(manifest.length);
    await yieldToUI();
  }
  signal?.throwIfAborted();
  files["manifest.json"] = strToU8(
    JSON.stringify(
      {
        projectId: plan.projectId,
        revision: plan.revision,
        campaignId: plan.campaignId,
        files: manifest,
      },
      null,
      2,
    ),
  );
  return new Blob([zipSync(files, { level: 0 })], { type: "application/zip" });
}
