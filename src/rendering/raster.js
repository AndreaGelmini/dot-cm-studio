import K from "konva";
import { resolveText, imageResourceId } from "../core/model.ts";
import { localAsset } from "../storage/folder.js";
/**
 * Raster renderer facade: resolves only the assets used by a scene/record,
 * caches decoded images within the current project snapshot, and shares
 * Konva layout between editor, preview and export.
 */
export function createRasterRenderer(project, dir) {
  const cache = new Map();
  async function load(id) {
    if (cache.has(id)) return cache.get(id);
    const task = (async () => {
      const resource = project.resources.find(
        (r) => r.id === id && r.kind === "image",
      );
      if (!resource) throw Error("Missing image resource: " + id);
      const im = new Image();
      const url =
        resource.dataUrl ||
        URL.createObjectURL(await localAsset(dir, resource.path));
      try {
        im.src = url;
        await im.decode();
        return im;
      } catch {
        throw Error("Could not decode " + resource.name);
      } finally {
        if (!resource.dataUrl) URL.revokeObjectURL(url);
      }
    })();
    cache.set(id, task);
    try {
      return await task;
    } catch (e) {
      cache.delete(id);
      throw e;
    }
  }
  async function prepare(scene, vars, { tolerant = false } = {}) {
    const images = new Map(),
      warnings = [];
    await Promise.all(
      scene.elements
        .filter((e) => e.kind === "image" && !e.hidden)
        .map(async (e) => {
          try {
            const id = imageResourceId(e, vars, project.resources);
            images.set(e.id, await load(id));
          } catch (error) {
            if (!tolerant) throw error;
            warnings.push(error.message);
          }
        }),
    );
    return { images, warnings };
  }
  async function render(scene, vars, format = "png") {
    if (!["png", "jpeg", "webp"].includes(format))
      throw Error("Unsupported format");
    await document.fonts.ready;
    const { images } = await prepare(scene, vars);
    const stage = build(
      document.createElement("div"),
      format === "jpeg" && scene.transparent
        ? { ...scene, transparent: false }
        : scene,
      vars,
      images,
    );
    try {
      const blob = await stage.toBlob({
        pixelRatio: 1,
        mimeType: "image/" + format,
        quality: 0.92,
      });
      if (!blob || blob.type !== "image/" + format)
        throw Error("Format not supported by browser: " + format);
      return blob;
    } finally {
      stage.destroy();
    }
  }
  return {
    prepare,
    render,
    mount: (container, scene, vars, prepared, selection, actions) =>
      build(container, scene, vars, prepared.images, selection, actions),
  };
}
function build(container, s, v, images, selection = [], actions) {
  const scale = actions
    ? Math.max(
        0.01,
        Math.min(
          (container.clientWidth - 48) / s.width,
          (container.clientHeight - 48) / s.height,
        ),
      )
    : 1;
  const stage = new K.Stage({
    container,
    width: s.width * scale,
    height: s.height * scale,
    scaleX: scale,
    scaleY: scale,
  });
  try {
    const layer = new K.Layer();
    stage.add(layer);
    const bg = new K.Rect({
      width: s.width,
      height: s.height,
      fill: s.transparent ? "rgba(0,0,0,0)" : s.background,
    });
    layer.add(bg);
    bg.on("click tap", () => actions?.pick(null));
    stage.on("click tap", (ev) => {
      if (ev.target === stage) actions?.pick(null);
    });
    const nodes = [];
    // Konva Transformer fans out dragend to every attached node. Commit once per gesture.
    let dragCommitted = false;
    for (const e of s.elements.filter((e) => !e.hidden)) {
      const { width: w, height: h, fill } = e,
        base = { width: w, height: h, fill };
      const g = new K.Group({
        id: e.id,
        x: e.x,
        y: e.y,
        width: w,
        height: h,
        rotation: e.rotation,
        opacity: e.opacity,
        draggable: !!actions,
      });
      let shape;
      switch (e.kind) {
        case "text":
          shape = new K.Text({
            ...base,
            text: resolveText(e.text, v),
            fontFamily: e.fontFamily,
            fontSize: e.fontSize,
            fontStyle: "bold",
            wrap: "word",
          });
          break;
        case "image":
          shape = images.has(e.id)
            ? new K.Image({ width: w, height: h, image: images.get(e.id) })
            : new K.Rect({
                width: w,
                height: h,
                fill: "#515960",
                stroke: "#ffd38a",
                dash: [5, 5],
                strokeWidth: 2,
              });

          break;
        case "ellipse":
          shape = new K.Ellipse({
            x: w / 2,
            y: h / 2,
            radiusX: w / 2,
            radiusY: h / 2,
            fill,
          });
          break;
        case "triangle":
        case "star": {
          let n = e.kind === "triangle" ? 3 : 10;
          shape = new K.Line({
            points: Array.from({ length: n }, (_, i) => {
              let a = (i * 2 * Math.PI) / n,
                r = n === 10 && i % 2 ? 0.44 : 1;
              return [
                (w * (1 + Math.sin(a) * r)) / 2,
                (h * (1 - Math.cos(a) * r)) / 2,
              ];
            }).flat(),
            closed: true,
            fill,
          });
          break;
        }
        case "path":
          shape = new K.Path({ data: e.path, fill });
          {
            const b = shape.getClientRect({ skipTransform: true });
            if (b.width > 0 && b.height > 0)
              shape.setAttrs({
                scaleX: w / b.width,
                scaleY: h / b.height,
                x: (-b.x * w) / b.width,
                y: (-b.y * h) / b.height,
              });
          }
          break;
        default:
          shape = new K.Rect(base);
      }
      g.add(shape);
      layer.add(g);
      nodes.push(g);
      g.on("click tap", (ev) => actions?.pick(e.id, ev.evt.shiftKey));
      g.on("dragend", () => {
        if (dragCommitted) return;
        dragCommitted = true;
        try {
          actions?.move(e.id, g.x() - e.x, g.y() - e.y);
        } finally {
          queueMicrotask(() => {
            dragCommitted = false;
          });
        }
      });
    }
    if (actions) {
      const tr = new K.Transformer({
        flipEnabled: false,
        rotateEnabled: true,
        anchorSize: 9,
        borderStroke: "#8edcff",
        anchorStroke: "#088cca",
      });
      layer.add(tr);
      tr.nodes(nodes.filter((n) => selection.includes(n.id())));
      tr.on("transformend", () =>
        actions.transform(
          tr.nodes().map((n) => ({
            id: n.id(),
            x: n.x(),
            y: n.y(),
            rotation: n.rotation(),
            width: Math.max(3, n.width() * n.scaleX()),
            height: Math.max(3, n.height() * n.scaleY()),
          })),
        ),
      );
    }
    layer.draw();
    return stage;
  } catch (e) {
    stage.destroy();
    throw e;
  }
}
