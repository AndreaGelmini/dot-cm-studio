import { copy, validateProject, type Project } from "./model.ts";
export class ProjectStore {
  private current: Project;
  private past: Project[] = [];
  private future: Project[] = [];
  constructor(initial: Project) {
    validateProject(initial);
    this.current = copy(initial);
  }
  get canUndo() {
    return this.past.length > 0;
  }
  get canRedo() {
    return this.future.length > 0;
  }
  get state() {
    return copy(this.current);
  }
  commit(change: (draft: Project) => void) {
    const next = copy(this.current);
    change(next);
    next.revision = this.current.revision + 1;
    validateProject(next);
    this.past.push(this.current);
    if (this.past.length > 50) this.past.shift();
    this.future = [];
    this.current = copy(next);
    return this.state;
  }
  undo() {
    const p = this.past.pop();
    if (!p) return this.state;
    this.future.push(this.current);
    this.current = { ...p, revision: this.current.revision + 1 };
    return this.state;
  }
  redo() {
    const p = this.future.pop();
    if (!p) return this.state;
    this.past.push(this.current);
    this.current = { ...p, revision: this.current.revision + 1 };
    return this.state;
  }
}
