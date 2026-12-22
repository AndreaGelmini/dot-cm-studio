import { validateProject, type Project } from "../core/model.ts";
type Stored = { key: IDBValidKey; value: unknown };
function open(): Promise<IDBDatabase> {
  return new Promise((ok, no) => {
    const request = indexedDB.open("detihnnt", 1);
    request.onupgradeneeded = () =>
      request.result.createObjectStore("projects");
    request.onsuccess = () => ok(request.result);
    request.onerror = () => no(request.error);
  });
}
function transactionDone(tx: IDBTransaction): Promise<void> {
  return new Promise((ok, no) => {
    tx.oncomplete = () => ok();
    tx.onerror = () => no(tx.error);
    tx.onabort = () => no(tx.error || Error("Transaction aborted"));
  });
}
export async function saveProject(p: Project, makeCurrent = true) {
  validateProject(p);
  const db = await open();
  try {
    const tx = db.transaction("projects", "readwrite");
    const done = transactionDone(tx);
    tx.objectStore("projects").put(p, p.id);
    if (makeCurrent) tx.objectStore("projects").put(p.id, "currentId");
    await done;
  } finally {
    db.close();
  }
}
export async function archive() {
  const db = await open();
  try {
    const tx = db.transaction("projects", "readonly");
    const done = transactionDone(tx);
    const entries = await new Promise<Stored[]>((ok, no) => {
      const result: Stored[] = [];
      const req = tx.objectStore("projects").openCursor();
      req.onerror = () => no(req.error);
      req.onsuccess = () => {
        const cursor = req.result;
        if (!cursor) {
          ok(result);
          return;
        }
        result.push({ key: cursor.key, value: cursor.value });
        cursor.continue();
      };
    });
    await done;
    const docs = new Map<string, Project>();
    const invalid: string[] = [];
    let latest: string | undefined;
    let legacy: Project | undefined;
    for (const { key, value } of entries) {
      if (key === "currentId") {
        if (typeof value === "string") latest = value;
        continue;
      }
      try {
        validateProject(value);
        if (key !== "active" && key !== value.id)
          throw Error("Archive key mismatch");
        if (key === "active") legacy = value;
        else docs.set(value.id, value);
      } catch {
        invalid.push(String(key));
      }
    }
    // Never let a legacy record overwrite an already migrated or edited document.
    if (legacy && !docs.has(legacy.id)) {
      const migration = db.transaction("projects", "readwrite");
      const migrated = transactionDone(migration);
      const os = migration.objectStore("projects");
      os.put(legacy, legacy.id);
      os.delete("active");
      if (!latest || !docs.has(latest)) {
        latest = legacy.id;
        os.put(latest, "currentId");
      }
      await migrated;
      docs.set(legacy.id, legacy);
    }
    return { docs, latest, invalid };
  } finally {
    db.close();
  }
}
