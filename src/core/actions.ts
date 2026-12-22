import {
  id,
  copy,
  newScene,
  type Project,
  type Campaign,
  type Scene,
  type Element,
} from "./model.ts";
export function duplicate(
  s: Scene,
  name = s.name + " · copy",
  width = s.width,
  height = s.height,
) {
  const n = copy(s),
    map = new Map<string, string>(),
    fresh = (x: string): string => {
      if (!map.has(x)) map.set(x, id());
      return map.get(x)!;
    };
  Object.assign(n, { id: id(), name, width, height });
  const scale = Math.min(width / s.width, height / s.height);
  for (const e of n.elements) {
    e.id = fresh(e.id);
    if (e.group) e.group = fresh(e.group);
    e.x = e.x * scale + (width - s.width * scale) / 2;
    e.y = e.y * scale + (height - s.height * scale) / 2;
    e.width *= scale;
    e.height *= scale;
    if (e.fontSize) e.fontSize *= scale;
    e.animations.forEach((a) => (a.id = id()));
  }
  for (const t of n.tracks) {
    t.id = id();
    t.referenceId = map.get(t.referenceId) || t.referenceId;
  }
  return n;
}
export function units(s: Scene): Element[][] {
  const m = new Map<string, Element[]>();
  for (const e of s.elements) {
    let key = e.group || e.id;
    if (!m.has(key)) m.set(key, []);
    m.get(key)!.push(e);
  }
  return [...m.values()];
}
export function bounds(es: Element[]) {
  const pts = es.flatMap((e) => {
    let a = (e.rotation * Math.PI) / 180;
    return [0, e.width].flatMap((x) =>
      [0, e.height].map((y) => [
        e.x + x * Math.cos(a) - y * Math.sin(a),
        e.y + x * Math.sin(a) + y * Math.cos(a),
      ]),
    );
  });
  let x = Math.min(...pts.map((p) => p[0])),
    y = Math.min(...pts.map((p) => p[1]));
  return {
    x,
    y,
    width: Math.max(...pts.map((p) => p[0])) - x,
    height: Math.max(...pts.map((p) => p[1])) - y,
  };
}
export function layout(
  s: Scene,
  ids: string[],
  axis: "x" | "y",
  point: number | "gap",
  reference: "scene" | "selection" | "first" | "last",
) {
  const size = axis === "x" ? "width" : "height",
    u = units(s)
      .filter((a) => a.some((e) => ids.includes(e.id)))
      .map((a) => ({ a, b: bounds(a) }));
  if (!u.length || (point === "gap" && u.length < 2)) return;
  const ref =
    reference === "scene"
      ? { x: 0, y: 0, width: s.width, height: s.height }
      : reference === "selection"
        ? bounds(u.flatMap((o) => o.a))
        : u.find((o) =>
            o.a.some(
              (e) => e.id === (reference === "first" ? ids[0] : ids.at(-1)),
            ),
          )?.b;
  if (!ref) return;
  if (point === "gap") {
    u.sort((a, b) => a.b[axis] - b.b[axis]);
    const gap =
      (ref[size] - u.reduce((n, o) => n + o.b[size], 0)) / (u.length - 1);
    let pos = ref[axis];
    for (const { a, b } of u) {
      a.forEach((e) => (e[axis] += pos - b[axis]));
      pos += gap + b[size];
    }
  } else
    for (const { a, b } of u)
      a.forEach(
        (e) => (e[axis] += ref[axis] - b[axis] + point * (ref[size] - b[size])),
      );
}

export function newCampaign(name: string, w: number, h: number): Campaign {
  return {
    id: id(),
    name,
    variables: {},
    scenes: [newScene("First scene", w, h)],
  };
}
export function newProject(name: string, w: number, h: number): Project {
  return {
    schemaVersion: 1,
    id: id(),
    name,
    revision: 0,
    resources: [],
    campaigns: [newCampaign("Campaign 1", w, h)],
  };
}
export function appendScene(
  project: Project,
  campaign: Campaign,
  scene: Scene,
) {
  const keys = new Set<string>();
  for (const e of scene.elements) {
    for (const m of (e.text || "").matchAll(/\{\{\s*([\w.-]+)\s*\}\}/g))
      keys.add(m[1]);
    if (e.assetVariable) keys.add(e.assetVariable);
  }
  for (const key of keys) {
    if (
      Object.hasOwn(campaign.variables, key) ||
      ["constructor", "prototype", "__proto__"].includes(key)
    )
      continue;
    const source = project.campaigns.find((c) =>
      Object.hasOwn(c.variables, key),
    );
    if (source) campaign.variables[key] = source.variables[key];
  }
  campaign.scenes.push(scene);
}
export function patchElements(
  scene: Scene,
  ids: string[],
  change: Partial<Element>,
) {
  scene.elements
    .filter((e) => ids.includes(e.id))
    .forEach((e) => Object.assign(e, change));
}
export function moveElements(
  scene: Scene,
  ids: string[],
  dx: number,
  dy: number,
) {
  for (const e of scene.elements.filter((e) => ids.includes(e.id))) {
    e.x += dx;
    e.y += dy;
  }
}
export function groupElements(scene: Scene, ids: string[]) {
  const key = id();
  const members = scene.elements.filter((e) => ids.includes(e.id));
  members.forEach((e) => (e.group = key));
  scene.elements = [
    ...scene.elements.filter((e) => !ids.includes(e.id)),
    ...members,
  ];
}
export function reorderUnit(scene: Scene, index: number, delta: number) {
  const u = units(scene),
    target = index + delta;
  if (index < 0 || index >= u.length || target < 0 || target >= u.length)
    return;
  u.splice(target, 0, ...u.splice(index, 1));
  scene.elements = u.flat();
}
export function copyVariable(c: Campaign, key: string) {
  const exists = (k: string) =>
    Object.hasOwn(c.variables, k) ||
    Object.values(c.variants || {}).some((v) => Object.hasOwn(v, k));
  let name = key + "_copia";
  while (exists(name)) name += "_2";
  if (Object.hasOwn(c.variables, key)) c.variables[name] = c.variables[key];
  for (const variant of Object.values(c.variants || {}))
    if (Object.hasOwn(variant, key)) variant[name] = variant[key];
}
export function deleteVariable(c: Campaign, key: string) {
  delete c.variables[key];
  for (const variant of Object.values(c.variants || {})) delete variant[key];
}
