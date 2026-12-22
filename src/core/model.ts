export type Keyframe = {
  timeMs: number;
  value: number | string;
  easing?: string;
};
export type Animation = {
  id: string;
  property: string;
  keyframes: Keyframe[];
  kind?: "property" | "drawn";
  handAssetId?: string;
};
export type Element = {
  id: string;
  name: string;
  kind: "text" | "rect" | "ellipse" | "star" | "triangle" | "path" | "image";
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  fill: string;
  text?: string;
  fontSize?: number;
  fontFamily?: string;
  path?: string;
  assetId?: string;
  assetVariable?: string;
  hidden?: boolean;
  group?: string;
  opacity: number;
  animations: Animation[];
};
export type Track = {
  id: string;
  kind: "video" | "audio" | "voice" | "captions" | "element";
  referenceId: string;
  startMs: number;
  durationMs: number;
  sourceOffsetMs?: number;
  volume?: number;
};
export type Scene = {
  id: string;
  name: string;
  width: number;
  height: number;
  background: string;
  transparent?: boolean;
  durationMs: number;
  elements: Element[];
  tracks: Track[];
};
export type Campaign = {
  id: string;
  name: string;
  variables: Record<string, string>;
  variants?: Record<string, Record<string, string>>;
  records?: Record<string, string>[];
  scenes: Scene[];
};
export type Resource = {
  id: string;
  name: string;
  kind: "image" | "font" | "audio" | "video" | "svg";
  mime: string;
  dataUrl?: string;
  path?: string;
  license?: string;
};
export type Project = {
  schemaVersion: 1;
  id: string;
  name: string;
  revision: number;
  campaigns: Campaign[];
  resources: Resource[];
};
export const id = () => globalThis.crypto.randomUUID();
export const copy = <T>(x: T): T => structuredClone(x);
export const resolveText = (text: string, vars: Record<string, string>) =>
  text.replace(/\{\{\s*([\w.-]+)\s*\}\}/g, (original, key: string) =>
    Object.hasOwn(vars, key) ? vars[key] : original,
  );
export function newElement(
  kind: Element["kind"],
  patch: Partial<Element> = {},
): Element {
  return {
    id: id(),
    name: kind,
    kind,
    x: 80,
    y: 80,
    width: 320,
    height: 140,
    rotation: 0,
    fill: "#b9fa79",
    opacity: 1,
    animations: [],
    ...(kind === "text"
      ? { text: "New text", fontSize: 48, fontFamily: "Arial" }
      : {}),
    ...patch,
  };
}
export function newScene(name: string, width = 1080, height = 1350): Scene {
  return {
    id: id(),
    name,
    width,
    height,
    background: "#142820",
    durationMs: 4000,
    elements: [],
    tracks: [],
  };
}
export function exampleProject(): Project {
  const scenes = [
    newScene("Post social"),
    newScene("Banner", 1200, 628),
    newScene("Volantino", 794, 1123),
  ];
  for (const s of scenes) {
    const m = Math.min(s.width, s.height);
    s.elements = [
      newElement("rect", {
        name: "Accento",
        x: m * 0.09,
        y: m * 0.09,
        width: m * 0.32,
        height: m * 0.018,
      }),
      newElement("text", {
        name: "Titolo",
        x: m * 0.09,
        y: s.height * 0.23,
        width: s.width - m * 0.18,
        height: s.height * 0.36,
        text: "{{title}}",
        fontSize: Math.round(m * 0.09),
        fill: "#f0f8e9",
      }),
      newElement("text", {
        name: "Sottotitolo",
        x: m * 0.09,
        y: s.height * 0.72,
        width: s.width - m * 0.18,
        height: s.height * 0.15,
        text: "{{subtitle}}",
        fontSize: Math.round(m * 0.04),
      }),
    ];
  }
  return {
    schemaVersion: 1,
    id: id(),
    name: "Studio Nord",
    revision: 0,
    resources: [],
    campaigns: [
      {
        id: id(),
        name: "Lancio / Primavera",
        variables: {
          title: "FORMA. COLORE. MOVIMENTO.",
          subtitle: "Una campagna, infinite variazioni.",
        },
        scenes,
      },
    ],
  };
}
const finite = (v: unknown): v is number =>
  typeof v === "number" && Number.isFinite(v);
const obj = (x: unknown): x is Record<string, any> =>
  !!x && typeof x === "object" && !Array.isArray(x);
const safeKey = (key: string) =>
  !!key && !["__proto__", "constructor", "prototype"].includes(key);
const stringMap = (x: unknown): x is Record<string, string> =>
  obj(x) &&
  Object.entries(x).every(([key, v]) => safeKey(key) && typeof v === "string");
export const MAX_PROJECT_BYTES = 64 * 1024 * 1024;
export function parseProject(raw: string): Project {
  if (new TextEncoder().encode(raw).byteLength > MAX_PROJECT_BYTES)
    throw Error("Project JSON exceeds 64 MB");
  const p: unknown = JSON.parse(raw);
  validateProject(p);
  return p;
}
export function validateProject(value: unknown): asserts value is Project {
  if (
    !obj(value) ||
    value.schemaVersion !== 1 ||
    typeof value.id !== "string" ||
    typeof value.name !== "string" ||
    !Number.isSafeInteger(value.revision) ||
    value.revision < 0 ||
    !Array.isArray(value.resources) ||
    !Array.isArray(value.campaigns) ||
    !value.campaigns.length
  )
    throw Error("Invalid project or unsupported schema");
  const ids = new Set<string>();
  const unique = (item: any) => {
    if (
      !obj(item) ||
      typeof item.id !== "string" ||
      !item.id ||
      ids.has(item.id) ||
      typeof item.name !== "string"
    )
      throw Error("Duplicate ID or invalid object");
    ids.add(item.id);
  };
  unique(value);
  for (const r of value.resources) {
    unique(r);
    if (
      !["image", "font", "audio", "video", "svg"].includes(r.kind) ||
      typeof r.mime !== "string"
    )
      throw Error("Invalid resource");
    if (
      r.path !== undefined &&
      (typeof r.path !== "string" ||
        !/^assets\/[a-zA-Z0-9_./ -]+$/.test(r.path) ||
        r.path
          .split("/")
          .some((part: string) => !part || part === "." || part === ".."))
    )
      throw Error("Invalid resource path: use assets/...");
    if (
      r.kind === "image" &&
      (!/^image\/(png|jpeg|webp|gif)$/.test(r.mime) ||
        (r.dataUrl !== undefined &&
          (typeof r.dataUrl !== "string" ||
            !r.dataUrl.startsWith("data:" + r.mime + ";base64,"))))
    )
      throw Error("Unsupported image format");
    if (r.kind === "image" && !r.dataUrl && !r.path)
      throw Error("Image resource without source");
    if (
      r.dataUrl !== undefined &&
      (typeof r.dataUrl !== "string" ||
        !/^data:[^;,]+;base64,[A-Za-z0-9+/=]+$/.test(r.dataUrl))
    )
      throw Error("Non-local resource");
  }
  for (const c of value.campaigns) {
    unique(c);
    if (
      !stringMap(c.variables) ||
      (c.variants !== undefined &&
        (!obj(c.variants) ||
          !Object.entries(c.variants).every(
            ([key, v]) => safeKey(key) && stringMap(v),
          ))) ||
      !Array.isArray(c.scenes) ||
      !c.scenes.length
    )
      throw Error("Invalid campaign");
    if (c.records !== undefined) validateRows(c.records, true);
    for (const s of c.scenes) {
      unique(s);
      if (
        !Number.isInteger(s.width) ||
        !Number.isInteger(s.height) ||
        s.width < 1 ||
        s.height < 1 ||
        s.width > 8192 ||
        s.height > 8192 ||
        !finite(s.durationMs) ||
        s.durationMs < 1 ||
        typeof s.background !== "string" ||
        (s.transparent !== undefined && typeof s.transparent !== "boolean") ||
        !Array.isArray(s.elements) ||
        !Array.isArray(s.tracks)
      )
        throw Error("Invalid scene");
      for (const t of s.tracks) {
        if (
          !obj(t) ||
          typeof t.id !== "string" ||
          !t.id ||
          typeof t.referenceId !== "string" ||
          !["video", "audio", "voice", "captions", "element"].includes(
            t.kind,
          ) ||
          !finite(t.startMs) ||
          t.startMs < 0 ||
          !finite(t.durationMs) ||
          t.durationMs <= 0
        )
          throw Error("Invalid track");
      }
      for (const e of s.elements) {
        unique(e);
        if (
          ![
            "text",
            "rect",
            "ellipse",
            "star",
            "triangle",
            "path",
            "image",
          ].includes(e.kind) ||
          !["x", "y", "width", "height", "rotation", "opacity"].every((k) =>
            finite(e[k]),
          ) ||
          e.width <= 0 ||
          e.height <= 0 ||
          e.opacity < 0 ||
          e.opacity > 1 ||
          typeof e.fill !== "string" ||
          !Array.isArray(e.animations)
        )
          throw Error("Invalid element");
        if (e.hidden !== undefined && typeof e.hidden !== "boolean")
          throw Error("Invalid element visibility");
        if (e.group !== undefined && (typeof e.group !== "string" || !e.group))
          throw Error("Invalid group");
        if (e.kind === "path" && (typeof e.path !== "string" || !e.path))
          throw Error("Invalid graphic path");
        for (const a of e.animations) {
          if (
            !obj(a) ||
            typeof a.id !== "string" ||
            !a.id ||
            typeof a.property !== "string" ||
            !Array.isArray(a.keyframes) ||
            a.keyframes.some(
              (k: unknown) =>
                !obj(k) ||
                !finite(k.timeMs) ||
                k.timeMs < 0 ||
                (typeof k.value !== "string" && !finite(k.value)),
            )
          )
            throw Error("Invalid animation");
        }
        if (
          e.kind === "text" &&
          (typeof e.text !== "string" ||
            !finite(e.fontSize) ||
            e.fontSize <= 0 ||
            (e.fontFamily !== undefined && typeof e.fontFamily !== "string"))
        )
          throw Error("Invalid text");
        if (
          e.assetVariable !== undefined &&
          (typeof e.assetVariable !== "string" ||
            !safeKey(e.assetVariable) ||
            !/^[a-zA-Z_][\w.-]*$/.test(e.assetVariable))
        )
          throw Error("Invalid image variable");
        if (
          e.kind === "image" &&
          !value.resources.some(
            (r: any) => r.id === e.assetId && r.kind === "image",
          )
        )
          throw Error("Missing image");
      }
    }
  }
}
export function validateRows(
  rows: unknown,
  allowEmpty = false,
): asserts rows is Record<string, string>[] {
  if (
    !Array.isArray(rows) ||
    (!allowEmpty && !rows.length) ||
    rows.length > 100 ||
    rows.some((r) => !stringMap(r))
  )
    throw Error("Dataset: 1 to 100 objects with string values");
}
export function batchPlan(
  campaign: Campaign,
  rows: Record<string, string>[],
  sceneId?: string,
) {
  validateRows(rows);
  const scenes = sceneId
    ? campaign.scenes.filter((s) => s.id === sceneId)
    : campaign.scenes;
  if (!scenes.length) throw Error("Template not found");
  return rows.flatMap((row, i) =>
    scenes.map((s) => ({
      sceneId: s.id,
      sceneName: s.name,
      row: i + 1,
      variables: { ...campaign.variables, ...row },
    })),
  );
}

export function imageResourceId(
  element: Element,
  vars: Record<string, string>,
  resources: Resource[],
) {
  const variable = element.assetVariable;
  const target =
    variable && Object.hasOwn(vars, variable) ? vars[variable] : "";
  if (!target) return element.assetId;
  const byId = resources.find((r) => r.kind === "image" && r.id === target);
  if (byId) return byId.id;
  const matches = resources.filter(
    (r) => r.kind === "image" && (r.name === target || r.path === target),
  );
  if (matches.length !== 1)
    throw Error("Image not found or ambiguous: " + target);
  return matches[0].id;
}
export function batchFilename(
  row: number,
  scene: string,
  vars: Record<string, string>,
  format: string,
) {
  const slug = (v: string) =>
    v
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 70) || "asset";
  return (
    String(row).padStart(3, "0") +
    "-" +
    slug(scene) +
    "-" +
    slug(vars.slug || vars.title || "record") +
    "." +
    (format === "jpeg" ? "jpg" : format)
  );
}
