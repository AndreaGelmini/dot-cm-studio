import { ProjectStore } from "../core/store.ts";
import { exampleProject, id } from "../core/model.ts";
import { archive, saveProject } from "../storage/archive.ts";
/**
 * Workspace owns project selection, validated history and serialized persistence.
 * React subscribes to snapshots; no other module writes IndexedDB directly.
 */
export class Workspace {
  #projects;
  #store;
  #current;
  #snapshot;
  #persist;
  #note;
  #revision = 0;
  #queue = Promise.resolve();
  #listeners = new Set();
  constructor(projects, initial, persist = saveProject, note = "Local") {
    this.#projects = new Map(projects);
    this.#store = new ProjectStore(initial);
    this.#current = this.#store.state;
    this.#persist = persist;
    this.#note = note;
    this.#projects.set(initial.id, this.#current);
    this.#publish();
  }
  get current() {
    return this.#current;
  }
  getProject(id) {
    return this.#projects.get(id);
  }
  getSnapshot = () => this.#snapshot;
  subscribe = (listener) => {
    this.#listeners.add(listener);
    return () => this.#listeners.delete(listener);
  };
  #publish() {
    this.#snapshot = {
      project: this.#current,
      projects: [...this.#projects.values()],
      note: this.#note,
      canUndo: this.#store.canUndo,
      canRedo: this.#store.canRedo,
    };
    this.#listeners.forEach((fn) => fn());
  }
  note(message) {
    this.#note = message;
    this.#publish();
  }
  #apply(next) {
    this.#current = next;
    this.#projects.set(next.id, next);
    const token = ++this.#revision;
    this.note("Saving…");
    this.#queue = this.#queue
      .then(() => this.#persist(next))
      .then(() => {
        if (token === this.#revision) this.note("Saved locally");
      })
      .catch(() => {
        if (token === this.#revision)
          this.note("Save error · export JSON");
      });
    return next;
  }
  commit(change) {
    return this.#apply(this.#store.commit(change));
  }
  open(project) {
    this.#store = new ProjectStore(project);
    return this.#apply(this.#store.state);
  }
  undo() {
    return this.#store.canUndo
      ? this.#apply(this.#store.undo())
      : this.#current;
  }
  redo() {
    return this.#store.canRedo
      ? this.#apply(this.#store.redo())
      : this.#current;
  }
  async recovery(project) {
    const recovery = {
      ...structuredClone(project),
      id: id(),
      name: project.name + " · local recovery",
    };
    // Serialize writes with ordinary saves; recovery must not change active project.
    const save = this.#queue.then(() => this.#persist(recovery, false));
    this.#queue = save.catch(() => {});
    await save;
    this.#projects.set(recovery.id, recovery);
    this.#publish();
    return recovery;
  }
  flush() {
    return this.#queue;
  }
}
export async function loadWorkspace() {
  let data,
    note = "Local";
  try {
    data = await archive();
    if (data.invalid.length)
      note =
        "Some invalid projects were not loaded (they remain in the archive).";
  } catch {
    data = { docs: new Map() };
    note = "Archive unavailable. Export JSON.";
  }
  const initial =
    data.docs.get(data.latest) ||
    [...data.docs.values()][0] ||
    exampleProject();
  const workspace = new Workspace(data.docs, initial, saveProject, note);
  if (!data.docs.size) {
    try {
      await saveProject(initial);
    } catch {
      workspace.note("Archive unavailable · export JSON");
    }
  }
  return workspace;
}
