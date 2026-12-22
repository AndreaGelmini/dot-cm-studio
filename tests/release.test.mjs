import test from "node:test";
import assert from "node:assert/strict";
import {
  exampleProject,
  validateProject,
  newElement,
  copy,
} from "../src/core/model.ts";
import {
  appendScene,
  duplicate,
  copyVariable,
  layout,
} from "../src/core/actions.ts";
import { ProjectStore } from "../src/core/store.ts";
import { Workspace } from "../src/application/workspace.js";
import { FolderSession } from "../src/application/folder-session.js";
import { serialize } from "../src/storage/folder.js";
import { prepareBatch, runBatch } from "../src/automation/batch.js";
import { parseDataset } from "../src/core/dataset.js";
import { unzipSync, strFromU8 } from "fflate";

test("workspace serializes saves and recovery does not change current project", async () => {
  const p = exampleProject(),
    writes = [];
  const ws = new Workspace(new Map(), p, async (q, current = true) => {
    await new Promise((r) => setTimeout(r, 5));
    writes.push([q.name, current]);
  });
  ws.commit((q) => (q.name = "A"));
  ws.commit((q) => (q.name = "B"));
  const recovery = await ws.recovery(p);
  await ws.flush();
  assert.deepEqual(writes, [
    ["A", true],
    ["B", true],
    [recovery.name, false],
  ]);
  assert.equal(ws.current.name, "B");
  ws.undo();
  ws.redo();
  await ws.flush();
  assert.equal(ws.current.name, "B");
});
test("commit isolates external draft references", () => {
  const p = exampleProject(),
    s = new ProjectStore(p),
    rows = [{ title: "A" }];
  s.commit((q) => (q.campaigns[0].records = rows));
  rows[0].title = "outside";
  assert.equal(s.state.campaigns[0].records[0].title, "A");
});
test("malformed modifiers and reserved dictionary keys rejected", () => {
  for (const bad of [
    { a: null },
    JSON.parse('{"__proto__":{"title":"x"}}'),
    { a: { title: 9 } },
  ]) {
    const p = exampleProject();
    p.campaigns[0].variants = bad;
    assert.throws(() => validateProject(p));
  }
  const p = exampleProject();
  p.campaigns[0].scenes[0].elements[0].animations = [null];
  assert.throws(() => validateProject(p));
});
test("variant-only variable copy and dynamic binding transfer preserve data", () => {
  const p = exampleProject(),
    source = p.campaigns[0],
    target = {
      id: crypto.randomUUID(),
      name: "Other",
      variables: {},
      scenes: [duplicate(source.scenes[0])],
    };
  source.variants = { en: { only: "English" } };
  copyVariable(source, "only");
  assert.equal(source.variants.en.only_copia, "English");
  assert.equal(Object.hasOwn(source.variables, "only_copia"), false);
  source.variables.photo = "house.png";
  source.scenes[0].elements[0].assetVariable = "photo";
  p.campaigns.push(target);
  appendScene(p, target, duplicate(source.scenes[0]));
  assert.equal(target.variables.photo, "house.png");
});
test("CSV blank line ignored but explicit empty record retained", () => {
  assert.deepEqual(parseDataset("title,slug\n,\n\nA,a\n", "x.csv"), [
    { title: "", slug: "" },
    { title: "A", slug: "a" },
  ]);
});
test("folder saves requested during a poll are queued, no silent drop", async () => {
  let local = exampleProject(),
    disk = copy(local),
    raw = serialize(disk),
    reports = [],
    release;
  const gate = new Promise((r) => (release = r));
  const io = {
    readFolder: async () => {
      await gate;
      return { raw, project: copy(disk) };
    },
    writeFolder: async (_, q, expected) => {
      assert.equal(expected, raw);
      disk = copy(q);
      raw = serialize(q);
      return raw;
    },
  };
  const link = new FolderSession({}, { raw, project: disk }, io);
  const ctx = {
    getCurrent: () => local,
    canReload: () => true,
    replace: (p) => (local = p),
    report: (s) => reports.push(s),
  };
  const poll = link.request("poll", ctx);
  local = { ...local, name: "Local", revision: 1 };
  const save = link.request("save", ctx);
  release();
  await Promise.all([poll, save]);
  assert.equal(disk.name, "Local");
  assert.equal(link.dirty(local), false);
  disk = { ...disk, name: "Agent", revision: 2 };
  raw = serialize(disk);
  local = { ...local, name: "User", revision: 2 };
  const result = await link.request("save", ctx);
  assert.equal(result.conflict, true);
  assert.equal(disk.name, "Agent");
  await link.request("reload", ctx);
  assert.equal(local.name, "Agent");
});
test("folder reload cannot discard edits made after confirmation", async () => {
  let p = exampleProject(),
    local = copy(p),
    release;
  const gate = new Promise((r) => (release = r));
  const session = new FolderSession(
    {},
    { raw: serialize(p), project: p },
    {
      readFolder: async () => {
        await gate;
        return { raw: serialize(p), project: p };
      },
      writeFolder: async () => {
        throw Error("unexpected");
      },
    },
  );
  const reports = [];
  const pending = session.request("reload", {
    getCurrent: () => local,
    canReload: () => true,
    replace: () => {
      throw Error("must not replace");
    },
    report: (s) => reports.push(s),
  });
  local = { ...local, name: "Edited meanwhile", revision: 1 };
  release();
  await pending;
  assert.match(reports[0], /suspended/);
});
test("batch service unique filenames, manifest, no template mutation, cooperative cancellation", async () => {
  const p = exampleProject(),
    c = p.campaigns[0];
  c.scenes.forEach((s) => (s.name = "Same"));
  const initial = serialize(p);
  const plan = prepareBatch(p, c, c.variables, [
    { slug: "duplicate" },
    { slug: "duplicate" },
  ]);
  const renderer = {
    render: async () =>
      new Blob([new Uint8Array([0, 1, 2])], { type: "image/png" }),
  };
  const blob = await runBatch(plan, renderer, "png");
  const zip = unzipSync(new Uint8Array(await blob.arrayBuffer())),
    manifest = JSON.parse(strFromU8(zip["manifest.json"]));
  assert.equal(manifest.files.length, 6);
  assert.equal(new Set(manifest.files.map((f) => f.name)).size, 6);
  assert.equal(Object.keys(zip).length, 7);
  assert.equal(serialize(p), initial);
  const controller = new AbortController();
  await assert.rejects(
    runBatch(plan, renderer, "png", {
      signal: controller.signal,
      onProgress: () => controller.abort(),
    }),
    (e) => e.name === "AbortError",
  );
});
test("batch refuses missing image and excessive pixels before render", () => {
  const p = exampleProject(),
    c = p.campaigns[0];
  c.scenes[0].width = 8192;
  c.scenes[0].height = 8192;
  assert.throws(
    () => prepareBatch(p, c, c.variables, [{}, {}], c.scenes[0].id),
    /megapixel/,
  );
});
