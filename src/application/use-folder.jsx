import { t } from "../i18n/index.js";
import { useEffect, useRef, useState } from "react";
import { FolderSession } from "./folder-session.js";
import { readFolder, writeFolder, serialize } from "../storage/folder.js";
export function useFolder(workspace, { replace, editing }) {
  const [connection, setConnection] = useState(null),
    [linkNote, setLinkNote] = useState(""),
    [approval, setApproval] = useState(null),
    [connecting, setConnecting] = useState(false);
  const ref = useRef(null),
    latest = useRef({ replace, editing }),
    opening = useRef(false),
    approvalResolver = useRef(null);
  latest.current = { replace, editing };
  function askApproval(details) {
    return new Promise((resolve) => {
      approvalResolver.current = resolve;
      setApproval(details);
    });
  }
  function respond(accepted) {
    const resolve = approvalResolver.current;
    approvalResolver.current = null;
    setApproval(null);
    resolve?.(accepted);
  }
  function detach() {
    ref.current?.close();
    ref.current = null;
    setConnection(null);
    setLinkNote("");
  }
  function maySwitch() {
    if (opening.current) return false;
    const link = ref.current;
    if (!link) return true;
    if (link.running) {
      alert(t("Wait for synchronization to finish."));
      return false;
    }
    if (
      link.dirty(workspace.current) &&
      !confirm(
        t(
          "The project has unsaved folder changes. They remain in the local archive. Unlink?",
        ),
      )
    )
      return false;
    detach();
    return true;
  }
  async function connect() {
    if (!window.showDirectoryPicker) {
      alert(
        t(
          "This browser does not support direct folder access. Use Chromium/Chrome/Edge on localhost or HTTPS. Open and JSON Backup are still available.",
        ),
      );
      return;
    }
    if (ref.current || opening.current) return;
    opening.current = true;
    setConnecting(true);
    try {
      const dir = await window.showDirectoryPicker({ mode: "readwrite" });
      let data;
      try {
        data = await readFolder(dir);
      } catch (e) {
        if (e.name !== "NotFoundError") throw e;
      }
      const create = !data;
      const project = data?.project || workspace.current;
      if (
        !(await askApproval({
          create,
          folder: dir.name,
          project: project.name,
        }))
      )
        return;
      if (create) {
        data = { raw: await writeFolder(dir, project, null), project };
      } else {
        const current = await readFolder(dir);
        if (current.raw !== data.raw)
          throw Error(
            "The folder changed while confirmation was open. Link it again.",
          );
        const previous = workspace.getProject(data.project.id);
        if (previous && serialize(previous) !== serialize(data.project))
          await workspace.recovery(previous);
      }
      const link = new FolderSession(dir, data);
      ref.current = link;
      setConnection(link);
      setLinkNote("Synced");
      latest.current.replace(data.project);
    } catch (e) {
      if (e.name !== "AbortError") alert(t(e.message));
    } finally {
      opening.current = false;
      setConnecting(false);
    }
  }
  async function sync(mode) {
    const link = ref.current;
    if (!link) return;
    const result = await link.request(mode, {
      getCurrent: () => workspace.current,
      canReload: () =>
        !latest.current.editing &&
        !document.activeElement?.matches("input,textarea,select"),
      replace: (p) => latest.current.replace(p),
      report: (note) => {
        if (ref.current === link) setLinkNote(note);
      },
    });
    if (result?.conflict && ref.current === link)
      alert(
        t(
          "project.json has changed. Export a local backup or reload the file on disk.",
        ),
      );
  }
  function reload() {
    if (
      !ref.current?.dirty(workspace.current) ||
      confirm(t("Discard local changes and reload the file on disk?"))
    )
      sync("reload");
  }
  useEffect(() => {
    if (!connection) return;
    const timer = setInterval(() => sync("poll"), 1200);
    const refresh = () => {
      if (!document.hidden) sync("poll");
    };
    window.addEventListener("focus", refresh);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      window.removeEventListener("focus", refresh);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [connection]);
  useEffect(() => {
    if (!connection) return;
    const protect = (e) => {
      if (connection.dirty(workspace.current)) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", protect);
    return () => window.removeEventListener("beforeunload", protect);
  }, [connection]);
  return {
    connection,
    linkNote,
    approval,
    connecting,
    respond,
    connect,
    maySwitch,
    save: () => sync("save"),
    reload,
    detach: maySwitch,
  };
}
