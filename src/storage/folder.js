import {
  validateProject,
  parseProject,
  MAX_PROJECT_BYTES,
} from "../core/model.ts";
export const serialize = (p) => JSON.stringify(p, null, 2) + "\n";
export async function readFolder(dir) {
  const h = await dir.getFileHandle("project.json");
  const file = await h.getFile();
  if (file.size > MAX_PROJECT_BYTES) throw Error("project.json exceeds 64 MB");
  const raw = await file.text();
  const project = parseProject(raw);
  return { raw, project };
}
export async function writeFolder(dir, p, expected) {
  validateProject(p);
  let current = null;
  try {
    current = (await readFolder(dir)).raw;
  } catch (e) {
    if (e.name !== "NotFoundError") throw e;
  }
  if (current !== expected)
    throw Error("Conflict: project.json has changed. Nothing was overwritten.");
  const raw = serialize(p);
  if (new TextEncoder().encode(raw).length > MAX_PROJECT_BYTES)
    throw Error("project.json exceeds 64 MB");
  const h = await dir.getFileHandle("project.json", { create: true });
  const w = await h.createWritable();
  try {
    await w.write(raw);
    await w.close();
  } catch (e) {
    await w.abort().catch(() => {});
    throw e;
  }
  return raw;
}
export async function localAsset(dir, path) {
  const parts = path.split("/");
  if (
    !dir ||
    parts[0] !== "assets" ||
    parts.some((p) => !p || p === "." || p === ".." || p.includes("\\"))
  )
    throw Error("Link the folder containing " + path);
  let sub = dir;
  for (const part of parts.slice(0, -1))
    sub = await sub.getDirectoryHandle(part);
  const file = await (await sub.getFileHandle(parts.at(-1))).getFile();
  if (file.size > 20 * 1024 * 1024 || !/\.(png|jpe?g|webp|gif)$/i.test(path))
    throw Error("Unsupported resource: " + path);
  return file;
}
