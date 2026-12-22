import test from "node:test";
import assert from "node:assert/strict";
import {
  exampleProject,
  resolveText,
  batchPlan,
  validateProject,
} from "../src/core/model.ts";
import { ProjectStore } from "../src/core/store.ts";
test("valid initial project and portable round-trip", () => {
  const p = exampleProject();
  validateProject(JSON.parse(JSON.stringify(p)));
  assert.equal(p.campaigns[0].scenes.length, 3);
});
test("template binding preserves unknown fields", () =>
  assert.equal(
    resolveText("{{title}} / {{missing}}", { title: "Ciao" }),
    "Ciao / {{missing}}",
  ));
test("batch creates each scene/row without changing source", () => {
  const p = exampleProject(),
    c = p.campaigns[0],
    before = JSON.stringify(c);
  const jobs = batchPlan(c, [{ title: "A" }, { title: "B" }]);
  assert.equal(jobs.length, 6);
  assert.equal(jobs[3].variables.title, "B");
  assert.equal(JSON.stringify(c), before);
});
test("undo/redo preserves revision monotonicity", () => {
  const p = exampleProject(),
    store = new ProjectStore(p);
  store.commit((d) => (d.name = "Nuovo"));
  assert.equal(store.undo().name, p.name);
  assert.equal(store.redo().name, "Nuovo");
  assert.equal(store.state.revision, 3);
});
test("invalid mutation is atomic", () => {
  const store = new ProjectStore(exampleProject()),
    before = store.state;
  assert.throws(() =>
    store.commit((d) => (d.campaigns[0].scenes[0].width = 0)),
  );
  assert.deepEqual(store.state, before);
});
test("bad dataset and invalid schema rejected", () => {
  assert.throws(() => batchPlan(exampleProject().campaigns[0], [{ title: 9 }]));
  assert.throws(() => validateProject({ schemaVersion: 99 }));
});
import { duplicate, layout } from "../src/core/actions.ts";
test("copy is independent and fits a new canvas", () => {
  const s = exampleProject().campaigns[0].scenes[0],
    n = duplicate(s, "Mini", 540, 675);
  assert.notEqual(s.id, n.id);
  assert.notEqual(s.elements[1].id, n.elements[1].id);
  assert.equal(n.elements[0].width, s.elements[0].width / 2);
});
test("alignment moves grouped items as one and respects reference", () => {
  const s = exampleProject().campaigns[0].scenes[0],
    [a, b, c] = s.elements;
  a.group = b.group = "group";
  b.x = a.x + 10;
  c.x = 30;
  layout(s, [c.id, a.id, b.id], "x", 0, "first");
  assert.equal(a.x, 30);
  assert.equal(b.x, 40);
});
test("equal spacing preserves outer edges", () => {
  const s = exampleProject().campaigns[0].scenes[0];
  s.elements.forEach((e, i) => {
    e.x = [0, 50, 200][i];
    e.width = 20;
  });
  layout(
    s,
    s.elements.map((e) => e.id),
    "x",
    "gap",
    "selection",
  );
  assert.equal(s.elements[1].x, 100);
});
