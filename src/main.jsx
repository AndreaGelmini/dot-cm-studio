import { dismissSplash } from "./brand/splash.js";
import {
  t,
  getLanguage,
  setLanguage,
  subscribeLanguage,
} from "./i18n/index.js";
import { FolderConfirmation } from "./panels/FolderConfirmation.jsx";
import React, {
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { createRoot } from "react-dom/client";
import { loadWorkspace } from "./application/workspace.js";
import { useFolder } from "./application/use-folder.jsx";
import {
  newScene,
  newElement,
  parseProject,
  MAX_PROJECT_BYTES,
  id,
} from "./core/model.ts";
import {
  units,
  duplicate,
  newProject,
  newCampaign,
  appendScene,
  patchElements,
  moveElements,
} from "./core/actions.ts";
import { createRasterRenderer } from "./rendering/raster.js";
import { useCanvas } from "./rendering/use-canvas.jsx";
import { importImages } from "./storage/images.js";
import { WorkspaceHeader } from "./panels/WorkspaceHeader.jsx";
import { CampaignPanel } from "./panels/CampaignPanel.jsx";
import { CanvasPanel } from "./panels/CanvasPanel.jsx";
import { Inspector } from "./panels/Inspector.jsx";
import { Palette } from "./panels/Palette.jsx";
import { EditorDialog } from "./panels/EditorDialog.jsx";
import { download } from "./panels/controls.jsx";
import "./style.css";

const workspace = await loadWorkspace();
function App() {
  useEffect(() => {
    dismissSplash();
  }, []);
  const locale = useSyncExternalStore(subscribeLanguage, getLanguage);
  const {
    project: projectDoc,
    projects,
    note,
    canUndo,
    canRedo,
  } = useSyncExternalStore(workspace.subscribe, workspace.getSnapshot);
  const [campaignIndex, setCampaignIndex] = useState(0),
    [sceneIndex, setSceneIndex] = useState(0),
    [selectedIds, setSelection] = useState([]),
    [leftPanel, setLeftPanel] = useState("Scenes"),
    [rightPanel, setRightPanel] = useState("Properties"),
    [modal, setModal] = useState(""),
    [variant, setVariant] = useState(""),
    [clipboardScene, setClipboardScene] = useState(null),
    [multiSelect, setMultiSelect] = useState(false),
    [alignmentReference, setAlignmentReference] = useState("Scene"),
    [format, setFormat] = useState("png"),
    [busy, setBusy] = useState(false);
  const activeCampaign =
      projectDoc.campaigns[campaignIndex] || projectDoc.campaigns[0],
    activeScene = activeCampaign.scenes[sceneIndex] || activeCampaign.scenes[0];
  const variants = activeCampaign.variants || {},
    activeVariant = Object.hasOwn(variants, variant) ? variant : "";
  const resolvedVariables = useMemo(
    () => ({
      ...activeCampaign.variables,
      ...activeCampaign.variants?.[activeVariant],
    }),
    [activeCampaign, activeVariant],
  );
  const layerUnits = useMemo(() => units(activeScene), [activeScene]),
    selectedElements = activeScene.elements.filter((e) =>
      selectedIds.includes(e.id),
    ),
    selectedUnits = layerUnits.filter((a) =>
      a.some((e) => selectedIds.includes(e.id)),
    ),
    selectedElement =
      selectedElements.length === 1 ? selectedElements[0] : null;
  const view = useRef(null);
  view.current = { projectId: projectDoc.id, sceneId: activeScene.id };
  const setNote = (message) => workspace.note(message);
  function open(q) {
    workspace.open(q);
    setCampaignIndex(0);
    setSceneIndex(0);
    setSelection([]);
    setClipboardScene(null);
    setVariant("");
    setLeftPanel("Scenes");
  }
  const folder = useFolder(workspace, { replace: open, editing: !!modal });
  const { connection } = folder;
  function switchTo(q) {
    if (!q || !folder.maySwitch()) return false;
    open(q);
    return true;
  }
  function commit(change) {
    try {
      const next = workspace.commit((q) => {
        if (q.id !== projectDoc.id) throw Error("The project changed.");
        const campaign = q.campaigns.find((a) => a.id === activeCampaign.id);
        const scene = campaign?.scenes.find((a) => a.id === activeScene.id);
        if (!campaign || !scene) throw Error("The scene changed.");
        change(scene, campaign, q);
      });
      if (!next.campaigns[campaignIndex]) {
        setCampaignIndex(0);
        setSceneIndex(0);
      } else if (!next.campaigns[campaignIndex].scenes[sceneIndex])
        setSceneIndex(0);
      return true;
    } catch (e) {
      alert(t(e.message));
      return false;
    }
  }
  function pick(key, add = false) {
    if (!key) return setSelection([]);
    const group = layerUnits.find((g) => g.some((e) => e.id === key));
    if (!group) return setSelection([]);
    const keys = group.map((e) => e.id);
    setSelection((old) =>
      multiSelect || add
        ? old.includes(key)
          ? old.filter((i) => !keys.includes(i))
          : [...old, ...keys.filter((i) => !old.includes(i))]
        : keys,
    );
  }
  const patch = (obj, keys = selectedIds) =>
    commit((a) => patchElements(a, keys, obj));
  function move(key, x, y) {
    const keys = selectedIds.includes(key)
      ? selectedIds
      : layerUnits.find((g) => g.some((e) => e.id === key))?.map((e) => e.id) ||
        [];
    if (!keys.length) return;
    if (commit((a) => moveElements(a, keys, x, y))) setSelection(keys);
  }
  const renderer = useMemo(
    () => createRasterRenderer(projectDoc, connection?.dir),
    [projectDoc, connection],
  );
  const canvas = useCanvas({
    renderer,
    scene: activeScene,
    vars: resolvedVariables,
    ids: selectedIds,
    actions: {
      pick,
      move,
      transform: (items) =>
        commit((a) => items.forEach((o) => patchElements(a, [o.id], o))),
    },
    onError: setNote,
  });
  function add(kind, resource) {
    const element = newElement(kind, {
      name:
        resource?.name ||
        t(
          {
            text: "Text",
            rect: "Rectangle",
            star: "Star",
            triangle: "Triangle",
            ellipse: "Ellipse",
          }[kind] || kind,
        ),
      ...(kind === "text" ? { text: t("New text") } : {}),
    });
    if (
      commit((a, b, q) => {
        if (resource) {
          q.resources.push(resource);
          element.assetId = resource.id;
        }
        a.elements.push(element);
      })
    ) {
      setSelection([element.id]);
      setRightPanel("Properties");
    }
  }
  async function addImage(file) {
    const target = view.current;
    try {
      const [resource] = await importImages([file]);
      if (
        view.current.projectId !== target.projectId ||
        view.current.sceneId !== target.sceneId
      )
        throw Error("The scene changed during import; try again.");
      add("image", resource);
    } catch (e) {
      alert(t(e.message));
    }
  }
  async function addResources(files) {
    const resources = await importImages(files);
    if (
      resources.length &&
      !commit((a, b, q) => q.resources.push(...resources))
    )
      throw Error("Could not save images.");
  }
  function cloneEls() {
    const list = duplicate({
      ...activeScene,
      elements: selectedElements,
    }).elements;
    list.forEach((e) => {
      e.x += 16;
      e.y += 16;
    });
    if (commit((a) => a.elements.push(...list)))
      setSelection(list.map((e) => e.id));
  }
  function del() {
    if (
      commit(
        (a) =>
          (a.elements = a.elements.filter((e) => !selectedIds.includes(e.id))),
      )
    )
      setSelection([]);
  }
  function undo(redo = false) {
    setClipboardScene(null);
    const q = redo ? workspace.redo() : workspace.undo();
    if (!q.campaigns[campaignIndex]) {
      setCampaignIndex(0);
      setSceneIndex(0);
    } else if (!q.campaigns[campaignIndex].scenes[sceneIndex]) setSceneIndex(0);
    setSelection([]);
  }
  useEffect(() => {
    const key = (e) => {
      if (
        modal ||
        folder.approval ||
        e.target.closest?.("input,textarea,select,[contenteditable=true]")
      )
        return;
      if (e.ctrlKey || e.metaKey) {
        if (e.key.toLowerCase() === "z") {
          e.preventDefault();
          undo(e.shiftKey);
          return;
        }
        if (e.key.toLowerCase() === "d" && selectedElements.length) {
          e.preventDefault();
          cloneEls();
          return;
        }
      }
      if (!selectedElements.length) return;
      if (e.key === "Delete") del();
      if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) {
        e.preventDefault();
        const step = e.shiftKey ? 10 : 1;
        move(
          selectedElements[0].id,
          step * ((e.key === "ArrowRight") - (e.key === "ArrowLeft")),
          step * ((e.key === "ArrowDown") - (e.key === "ArrowUp")),
        );
      }
    };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  });
  function append(scene) {
    if (commit((a, b, q) => appendScene(q, b, scene))) {
      setSceneIndex(activeCampaign.scenes.length);
      setSelection([]);
      setLeftPanel("Scenes");
      return true;
    }
    return false;
  }
  async function importProject(file) {
    try {
      if (file.size > MAX_PROJECT_BYTES)
        throw Error("Project JSON exceeds 64 MB");
      const q = parseProject(await file.text());
      q.id = id();
      q.name += " · " + t("imported");
      switchTo(q);
    } catch (e) {
      alert(t(e.message));
    }
  }
  function submit(ev) {
    ev.preventDefault();
    const f = Object.fromEntries(new FormData(ev.target)),
      name = f.name?.trim(),
      w = +f.w,
      h = +f.h;
    if (
      "name" in f &&
      (!name || ["constructor", "prototype", "__proto__"].includes(name))
    )
      return alert(t("Choose a valid name"));
    let ok = false;
    if (modal === "New project") ok = switchTo(newProject(name, w, h));
    if (modal === "New campaign") {
      ok = commit((a, b, q) => q.campaigns.push(newCampaign(name, w, h)));
      if (ok) {
        setCampaignIndex(projectDoc.campaigns.length);
        setSceneIndex(0);
        setVariant("");
        setSelection([]);
      }
    }
    if (modal === "Create scene") {
      const source = projectDoc.campaigns
        .flatMap((k) => k.scenes)
        .find((a) => a.id === f.source);
      ok = append(
        source ? duplicate(source, name, w, h) : newScene(name, w, h),
      );
    }
    if (modal === "New variable") {
      if (
        !/^[a-zA-Z_][\w.-]*$/.test(name) ||
        Object.hasOwn(resolvedVariables, name) ||
        Object.values(variants).some((v) => Object.hasOwn(v, name))
      )
        return alert(t("Use a unique name without spaces, e.g. promo_it"));
      ok = commit((a, b) => (b.variables[name] = f.value));
    }
    if (modal === "New variant") {
      if (Object.hasOwn(variants, name)) return alert(t("Name already exists"));
      ok = commit((a, b) => {
        b.variants ??= {};
        b.variants[name] = { ...variants[activeVariant] };
      });
      if (ok) setVariant(name);
    }
    if (modal === "Bulk background") {
      ok = commit((a, b, q) =>
        (f.scope === "project" ? q.campaigns : [b]).forEach((k) =>
          k.scenes.forEach((j) => {
            j.background = f.color;
            if (f.transparency !== "keep")
              j.transparent = f.transparency === "yes";
          }),
        ),
      );
    }
    if (ok) setModal("");
  }
  async function exportSingle() {
    setBusy(true);
    try {
      const blob = await renderer.render(
        activeScene,
        resolvedVariables,
        format,
      );
      download(
        blob,
        (activeScene.name || "scene").replace(/[^a-zA-Z0-9_-]+/g, "-") +
          "." +
          (format === "jpeg" ? "jpg" : format),
      );
      setModal("");
    } catch (e) {
      alert(t(e.message));
    } finally {
      setBusy(false);
    }
  }
  const color = (val) =>
    selectedElements.length
      ? patch({ fill: val })
      : commit((a) => (a.background = val));
  return (
    <>
      <WorkspaceHeader
        {...{
          projectDoc,
          projects,
          switchTo,
          setModal,
          undo,
          canUndo,
          canRedo,
          note,
          importProject,
          folder,
          busy,
          locale,
          setLanguage,
        }}
      />
      <main>
        <CampaignPanel
          {...{
            projectDoc,
            activeCampaign,
            activeScene,
            campaignIndex,
            sceneIndex,
            leftPanel,
            setLeftPanel,
            setCampaignIndex,
            setSceneIndex,
            setVariant,
            setSelection,
            activeVariant,
            variants,
            resolvedVariables,
            clipboardScene,
            setClipboardScene,
            setModal,
            append,
            commit,
            setNote,
          }}
        />
        <CanvasPanel
          {...{
            activeScene,
            activeVariant,
            canvas,
            add,
            addImage,
            multiSelect,
            setMultiSelect,
            selectedElements,
            cloneEls,
            del,
          }}
        />
        <Inspector
          {...{
            activeScene,
            selectedElements,
            selectedElement,
            layerUnits,
            selectedUnits,
            selectedIds,
            setSelection,
            rightPanel,
            setRightPanel,
            alignmentReference,
            setAlignmentReference,
            resolvedVariables,
            commit,
            patch,
            pick,
            color,
            setModal,
          }}
        />
      </main>
      <FolderConfirmation approval={folder.approval} respond={folder.respond} />
      <Palette {...{ selectedElements, activeScene, color }} />
      <EditorDialog
        {...{
          modal,
          setModal,
          busy,
          setBusy,
          projectDoc,
          activeCampaign,
          activeScene,
          resolvedVariables,
          connection,
          commit,
          addResources,
          format,
          setFormat,
          exportSingle,
          submit,
        }}
      />
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
