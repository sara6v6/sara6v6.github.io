import { attempt, wire, socket } from "./model.js";
export const storageKey = "networklab.saved.v1";
export function newSession(
  mode,
  condition,
  set,
  task,
  source = "visitor_demo",
  input = "mouse"
) {
  const s = {
    schema_version: 2,
    app_version: "2.0.0",
    simulation_version: "broadcast-1",
    id: crypto.randomUUID(),
    source,
    condition,
    set,
    mode,
    input,
    device: input === "touch" ? "touch-browser" : "desktop",
    assignment: "operator-selected",
    started_at: new Date().toISOString(),
    status: "active",
    attempts: [
      attempt(task, set, mode === "guided" ? "guided" : "independent"),
    ],
    events: [],
    poses: [],
    pre: null,
    post: null,
    clock: 0,
    visible: 0,
  };
  s.segments = [
    { id: crypto.randomUUID(), display: s.device, input, start_seq: 1 },
  ];
  return s;
}
export class Recorder {
  constructor(s) {
    this.s = s;
    this.frozen = s.status === "ended";
    this.base = s.clock;
    this.visibleBase = s.visible;
    this.origin = performance.now();
    this.mark = this.origin;
    this.visible = true;
  }
  get a() {
    return this.s.attempts.at(-1);
  }
  tick() {
    if (this.frozen) return;
    this.frozen = this.s.status === "ended";
    const t = performance.now();
    this.s.clock = this.base + t - this.origin;
    if (this.visible) this.visibleBase += t - this.mark;
    this.mark = t;
    this.s.visible = this.visibleBase;
  }
  event(type, detail = {}) {
    this.tick();
    const s = this.s,
      a = this.a;
    const e = {
      id: crypto.randomUUID(),
      seq: s.events.length + 1,
      time_ms: Math.round(s.clock),
      visible_ms: Math.round(s.visible),
      timestamp: new Date().toISOString(),
      session: s.id,
      condition: s.condition,
      attempt: a.id,
      task: a.task,
      stage: a.stage,
      display_segment: s.segments.at(-1).id,
      source: s.source,
      scenario_id: a.id + "/" + a.stage,
      config_id: a.id + "/" + a.stage + "/" + a.state.revision,
      type,
      detail,
    };
    s.events.push(e);
    return e;
  }
  sample(point, id, source) {
    this.tick();
    this.s.poses.push({
      time_ms: Math.round(this.s.clock),
      attempt: this.a.id,
      stage: this.a.stage,
      source,
      id,
      display_segment: this.s.segments.at(-1).id,
      xyz: point.map((x) => +x.toFixed(4)),
    });
  }
  hide(hidden) {
    this.tick();
    this.visible = !hidden;
    this.event(hidden ? "paused" : "resumed");
  }
}
export function validSaved(s) {
  if (
    !s ||
    ![1, 2].includes(s.schema_version) ||
    !["direct", "indirect"].includes(s.condition) ||
    !["A", "B"].includes(s.set) ||
    !["visitor_demo", "developer_test", "xr_emulation"].includes(s.source) ||
    !["active", "ended"].includes(s.status)
  )
    return false;
  if (
    !Array.isArray(s.attempts) ||
    !s.attempts.length ||
    !Array.isArray(s.events) ||
    !Array.isArray(s.poses) ||
    !Number.isFinite(s.clock) ||
    !Number.isFinite(s.visible)
  )
    return false;
  if (
    s.schema_version === 2 &&
    (!Array.isArray(s.segments) ||
      !s.segments.length ||
      s.segments.some(
        (x) =>
          !x ||
          typeof x.id !== "string" ||
          typeof x.input !== "string" ||
          typeof x.display !== "string"
      ))
  )
    return false;
  const ids = new Set();
  for (const a of s.attempts) {
    if (
      !a ||
      typeof a.id !== "string" ||
      ids.has(a.id) ||
      !["active", "completed", "abandoned"].includes(a.status) ||
      !["build", "diagnose", "capacity"].includes(a.task)
    )
      return false;
    if (
      !Array.isArray(a.readings) ||
      !Array.isArray(a.tests) ||
      !Array.isArray(a.cases) ||
      typeof a.prediction !== "string" ||
      typeof a.explanation !== "string"
    )
      return false;
    if (
      s.schema_version === 2 &&
      (!["predictions", "explanations", "exposures"].every((key) =>
        Array.isArray(a[key])
      ) ||
        !["guided", "independent"].includes(a.policy))
    )
      return false;
    const n = a.state;
    if (
      !n ||
      !n.links ||
      typeof n.links !== "object" ||
      ![n.video, n.audio, n.factor, n.nominal, n.revision].every(
        Number.isFinite
      )
    )
      return false;
    const links = Object.entries(n.links);
    if (
      new Set(Object.values(n.links)).size !== links.length ||
      links.some(
        ([c, t]) => !wire(c) || !socket(t) || wire(c).type !== socket(t).type
      )
    )
      return false;
    ids.add(a.id);
  }
  const eventIds = new Set();
  for (const [i, e] of s.events.entries()) {
    if (
      !e ||
      eventIds.has(e.id) ||
      !Number.isFinite(e.time_ms) ||
      !ids.has(e.attempt) ||
      e.seq !== i + 1 ||
      e.session !== s.id ||
      e.condition !== s.condition
    )
      return false;
    eventIds.add(e.id);
  }
  return s.poses.every(
    (p) =>
      p &&
      ids.has(p.attempt) &&
      Array.isArray(p.xyz) &&
      p.xyz.length === 3 &&
      p.xyz.every(Number.isFinite)
  );
}
export function csv(events) {
  const keys = [
    "seq",
    "time_ms",
    "visible_ms",
    "timestamp",
    "session",
    "attempt",
    "condition",
    "task",
    "stage",
    "type",
    "display_segment",
    "source",
    "scenario_id",
    "config_id",
    "detail",
  ];
  return [
    keys,
    ...events.map((e) =>
      keys.map((k) => (typeof e[k] === "object" ? JSON.stringify(e[k]) : e[k]))
    ),
  ]
    .map((row) =>
      row
        .map((v) => '"' + String(v ?? "").replaceAll('"', '""') + '"')
        .join(",")
    )
    .join("\r\n");
}
