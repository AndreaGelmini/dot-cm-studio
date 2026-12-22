import { readFolder, writeFolder, serialize } from "../storage/folder.js";
/**
 * One linked directory, one serialized operation queue. Polling is best-effort;
 * manual writes/reloads are queued and never silently ignored. No cross-process lock.
 */
export class FolderSession {
  #raw;
  #clean;
  #pending = Promise.resolve();
  #operations = 0;
  #closed = false;
  #io;
  constructor(dir, data, io = { readFolder, writeFolder }) {
    this.dir = dir;
    this.#raw = data.raw;
    this.#clean = serialize(data.project);
    this.#io = io;
  }
  get running() {
    return this.#operations > 0;
  }
  dirty(project) {
    return serialize(project) !== this.#clean;
  }
  close() {
    this.#closed = true;
  }
  request(mode, { getCurrent, canReload, replace, report }) {
    if (this.#closed || (mode === "poll" && this.#operations))
      return Promise.resolve();
    // In particular, a queued manual reload cannot discard a new local edit.
    const expectedLocal = mode === "reload" ? serialize(getCurrent()) : null;
    this.#operations++;
    const task = this.#pending
      .then(async () => {
        if (this.#closed) return;
        try {
          const data = await this.#io.readFolder(this.dir);
          if (this.#closed) return;
          const project = getCurrent(),
            dirty = this.dirty(project),
            changed = data.raw !== this.#raw;
          if (mode === "reload" && serialize(project) !== expectedLocal) {
            report("Reload suspended · new local changes");
            return;
          }
          if (mode === "reload" || (changed && !dirty && canReload())) {
            replace(data.project);
            this.#raw = data.raw;
            this.#clean = serialize(data.project);
            report("Updated from folder");
          } else if (changed) {
            report(
              dirty
                ? "Conflict · external and local changes"
                : "External change pending",
            );
            if (mode === "save") return { conflict: true };
          } else if (mode === "save" && dirty) {
            report("Saving…");
            const raw = await this.#io.writeFolder(
              this.dir,
              project,
              this.#raw,
            );
            if (this.#closed) return;
            this.#raw = raw;
            this.#clean = serialize(project);
            report(
              this.dirty(getCurrent())
                ? "Unsaved folder changes"
                : "Saved to folder",
            );
          } else report(dirty ? "Unsaved folder changes" : "Synced");
        } catch (e) {
          if (!this.#closed) report("Folder: " + e.message);
        }
      })
      .finally(() => {
        this.#operations--;
      });
    this.#pending = task.catch(() => {});
    return task;
  }
}
