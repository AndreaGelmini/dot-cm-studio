import test from "node:test";
import assert from "node:assert/strict";
import {
  exampleProject,
  batchPlan,
  batchFilename,
  imageResourceId,
  validateProject,
} from "../src/core/model.ts";
import { parseDataset } from "../src/core/dataset.js";
import { readFolder, writeFolder } from "../src/storage/folder.js";
import fs from "node:fs";
test("batch selected template and stable slug name", () => {
  const c = exampleProject().campaigns[0],
    row = { title: "Casa", slug: "Una città" };
  assert.equal(batchPlan(c, [row, row], c.scenes[0].id).length, 2);
  assert.equal(
    batchFilename(2, "OG Image", row, "jpeg"),
    "002-og-image-una-citta.jpg",
  );
});
test("CSV accepts semicolon, quoted line breaks, escaped quotes", () => {
  assert.deepEqual(
    parseDataset('title;slug\r\n"Una ""casa""\nnuova";casa\r\n', "a.csv"),
    [{ title: 'Una "casa"\nnuova', slug: "casa" }],
  );
  assert.throws(() => parseDataset("a,b\n1", "a.csv"));
});
test("sample project supports image variables and path validation", () => {
  const p = JSON.parse(fs.readFileSync("examples/blog-casa/project.json"));
  validateProject(p);
  const c = p.campaigns[0],
    e = c.scenes[0].elements.find((e) => e.kind === "image");
  assert.equal(
    imageResourceId(e, c.records[2], p.resources),
    p.resources[2].id,
  );
  assert.equal(
    imageResourceId(e, { image: p.resources[1].name }, p.resources),
    p.resources[1].id,
  );
  assert.throws(() => imageResourceId(e, { image: "not-found" }, p.resources));
  p.resources[0].path = "assets/../outside.png";
  assert.throws(() => validateProject(p));
});
test("folder adapter refuses stale writes", async () => {
  let raw = null;
  const handle = {
    getFile: async () => new Blob([raw]),
    createWritable: async () => ({
      write: async (v) => {
        raw = v;
      },
      close: async () => {},
    }),
  };
  const dir = {
    getFileHandle: async (name, opts) => {
      if (raw === null && !opts?.create)
        throw new DOMException("Missing", "NotFoundError");
      return handle;
    },
  };
  const p = exampleProject();
  const initial = await writeFolder(dir, p, null);
  assert.equal((await readFolder(dir)).project.id, p.id);
  p.name = "Agent edit";
  p.revision++;
  await writeFolder(dir, p, initial);
  await assert.rejects(
    writeFolder(dir, { ...p, name: "UI edit" }, initial),
    /Conflict/,
  );
  assert.equal((await readFolder(dir)).project.name, "Agent edit");
});
