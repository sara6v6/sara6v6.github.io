import { scenario, config, settingsKey, compareSettings } from "./evidence.js";
// A directed teaching model. Every source has one captive cable and one movable end.
export const devices = [
  ["cam", "Field camera", "CAM 01"],
  ["mic", "Studio microphone", "MIC 02"],
  ["enc", "AV encoder", "ENC 03"],
  ["sw", "Access switch", "SW 04"],
  ["rt", "Uplink router", "RTR 05"],
  ["srv", "Media platform", "SRV 06"],
  ["rx", "Confidence monitor", "RX 07"],
];
export const cables = [
  ["video", "cam", "enc", "SDI", "Video"],
  ["audio", "mic", "enc", "XLR", "Audio"],
  ["lan", "enc", "sw", "LAN", "Feed"],
  ["trunk", "sw", "rt", "LAN", "Trunk"],
  ["wan", "rt", "srv", "WAN", "Uplink"],
  ["stream", "srv", "rx", "LAN", "Stream"],
].map(([id, from, to, type, name]) => ({
  id,
  from,
  to,
  type,
  name,
  out: from + "-" + id,
  in: to + "-" + id,
}));
export const wire = (id) => cables.find((c) => c.id === id);
export const socket = (id) => cables.find((c) => c.in === id);
export const title = (id) => devices.find((d) => d[0] === id)?.[1] ?? id;
export function initial(task = "build", set = "A", fault = 0) {
  const links = Object.fromEntries(cables.map((c) => [c.id, c.in]));
  const s = {
    links,
    codec: "AVC",
    decoder: "AVC",
    video: set === "B" ? 4 : 5,
    audio: 0.128,
    nominal: set === "B" ? 6 : 8,
    factor: 0.9,
    revision: 0,
  };
  if (task === "build") {
    delete links[set === "A" ? "video" : "audio"];
    delete links[set === "A" ? "wan" : "trunk"];
  }
  if (task === "diagnose") {
    const cut = (fault === 0) === (set === "A");
    if (cut) delete links[set === "A" ? "wan" : "trunk"];
    else s.decoder = "HEVC";
  }
  if (task === "capacity") s.video = set === "A" ? 8 : 6;
  return s;
}
export function validate(s, id, target) {
  const c = wire(id),
    t = socket(target);
  if (!c || !t) return "Unknown port";
  if (c.type !== t.type) return "Connector type mismatch";
  if (Object.values(s.links).includes(target)) return "Socket occupied";
  if (s.links[id]) return "Unplug cable first";
  return null;
}
export function command(s, action) {
  const { kind, id, target, value } = action;
  let error = null;
  const next = { ...s, links: { ...s.links }, revision: s.revision + 1 };
  if (kind === "connect") {
    error = validate(s, id, target);
    if (!error) next.links[id] = target;
  } else if (kind === "disconnect") {
    if (!s.links[id]) error = "Already disconnected";
    else delete next.links[id];
  } else if (kind === "decoder") {
    if (!["AVC", "HEVC"].includes(value) || s.decoder === value)
      error = "No valid change";
    else next.decoder = value;
  } else if (kind === "video") {
    if (!Number.isFinite(value) || value < 1 || value > 15 || value === s.video)
      error = "Choose a different rate from 1 to 15 Mb/s";
    else next.video = value;
  } else error = "Unknown command";
  return { state: error ? s : next, error };
}
export function signal(s) {
  const linked = (id) => s.links[id] === wire(id).in;
  const enc = linked("video") && linked("audio"),
    sw = enc && linked("lan"),
    rt = sw && linked("trunk"),
    srv = rt && linked("wan");
  const required = 1.1 * (s.video + s.audio),
    capacity = s.nominal * s.factor,
    headroom = capacity - required;
  return {
    cam: true,
    mic: true,
    enc,
    sw,
    rt,
    srv,
    rx: srv && linked("stream") && s.codec === s.decoder && headroom >= 0,
    required,
    capacity,
    headroom,
  };
}
export function reading(s, id) {
  const g = signal(s);
  const details = {
    cam: "Video carrier present",
    mic: "Audio carrier present",
    enc: g.enc ? "Encoding " + s.codec : "Missing capture input",
    sw: g.sw ? "Local feed present" : "No local feed",
    rt: g.rt ? "Router ingress present" : "No router ingress",
    srv: g.srv
      ? "Platform receiving " + s.codec
      : "Platform receives no stream",
    rx: g.rx
      ? "Playback locked"
      : !g.srv
      ? "No decodable input"
      : s.codec !== s.decoder
      ? "Incoming " + s.codec + " / decoder " + s.decoder
      : g.headroom < 0
      ? "Transport budget exceeded"
      : "Check receiver input",
  };
  return {
    device: id,
    active: g[id],
    detail: details[id],
    headroom: id === "rt" ? g.headroom : null,
    revision: s.revision,
  };
}
export function attempt(task, set, policy = "guided") {
  return {
    id: crypto.randomUUID(),
    task,
    set,
    policy,
    predictions: [],
    explanations: [],
    exposures: [],
    stage: 0,
    status: "active",
    prediction: "",
    explanation: "",
    readings: [],
    tests: [],
    cases: [],
    hints: 0,
    state: initial(task, set),
  };
}
export function testSystem(a) {
  const g = signal(a.state);
  const t = {
    id: crypto.randomUUID(),
    scenario_id: scenario(a),
    config_id: config(a),
    settings_key: settingsKey(a.state),
    prediction_id:
      a.predictions.findLast((p) => p.config_id === config(a))?.id ?? null,
    state: structuredClone(a.state),
    stage: a.stage,
    revision: a.state.revision,
    playback: g.rx,
    video: a.state.video,
    headroom: g.headroom,
    platform: g.srv,
  };
  a.tests.push(t);
  return t;
}
export function checkpoint(a) {
  if (a.status !== "active") return "Attempt closed";
  const independent = a.task === "diagnose" && a.policy === "independent";
  if (!independent && !a.prediction.trim()) return "Record a prediction";
  const read = a.readings.filter((p) => p.stage === a.stage);
  if (!independent && !read.length) return "Take a probe reading";
  const last = a.tests.at(-1);
  if (
    !last ||
    last.stage !== a.stage ||
    last.revision !== a.state.revision ||
    !last.playback
  )
    return "Restore playback and test the current configuration";
  if (
    a.task === "diagnose" &&
    !independent &&
    !read.some((p) => p.device === "srv" && p.revision === 0)
  )
    return "Restart this case and sample platform ingress before repair";
  if (
    a.task === "capacity" &&
    (!read.some((p) => p.device === "rt") ||
      !a.tests.some((t) => !t.playback && t.headroom < 0) ||
      new Set(a.tests.map((t) => t.video)).size < 2)
  )
    return "Save a failed budget test and a successful test at another rate";
  if (!independent && !a.explanation.trim())
    return "Submit the observation and your explanation";
  return null;
}
export function advance(a) {
  const error = checkpoint(a);
  if (error) return { error };
  const last = a.tests.at(-1);
  a.cases.push({
    scenario_id: scenario(a),
    test_id: last.id,
    operational_success: last.playback,
    inspected: a.readings
      .filter((p) => p.stage === a.stage)
      .map((p) => p.device),
    exposure_ids: a.exposures
      .filter((e) => e.stage === a.stage)
      .map((e) => e.id),
    explanation_id: a.explanation
      ? a.explanations.findLast(
          (n) => n.test_id === last.id && n.text === a.explanation
        )?.id ?? null
      : null,
    review: a.explanation.trim() ? "awaiting_human_review" : "absent",
    comparison:
      a.task === "capacity"
        ? compareSettings(
            a.tests.find((t) => t.headroom < 0),
            last
          )
        : null,
    stage: a.stage,
    prediction: a.prediction,
    explanation: a.explanation,
  });
  if (a.task === "diagnose" && a.stage === 0) {
    a.stage = 1;
    a.prediction = "";
    a.explanation = "";
    a.state = initial(a.task, a.set, 1);
    return { next: true };
  }
  a.status = "completed";
  return { complete: true };
}
