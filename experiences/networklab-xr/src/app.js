import { expose, note, config, context } from "./evidence.js";
import {
  devices,
  cables,
  wire,
  socket,
  title,
  initial,
  signal,
  command,
  reading,
  attempt,
  testSystem,
  advance,
} from "./model.js";
import {
  newSession,
  Recorder,
  storageKey,
  validSaved,
  csv,
} from "./session.js";
import { createScene } from "./scene.js";
import { topology, showRecord, compare, esc } from "./dashboard.js";
const $ = (id) => document.getElementById(id);
const tasks = {
  build: [
    "Build the broadcast path",
    "Restore the missing capture and network connections. Probe one checkpoint and test the receiver.",
  ],
  diagnose: [
    "One black screen, two causes",
    "Both cases begin with a blank receiver. Predict a cause and probe the platform before each repair. Compare the evidence from both cases.",
  ],
  capacity: [
    "Capacity under constraints",
    "Record an overloaded test. Predict and test a lower video rate, then explain the difference in headroom.",
  ],
};
const hints = {
  build: [
    "Check the receiver and the capture inputs.",
    "Follow the path from each source to its next device.",
    "Connect the loose capture lead to the encoder and the loose network lead to its matching downstream socket.",
  ],
  diagnose: [
    "Take the platform reading before changing anything.",
    "A silent platform and an active platform suggest different repair sites.",
    "If the platform is silent, inspect the router link. If it receives AVC, match the receiver decoder.",
  ],
  capacity: [
    "Save a test at the starting rate.",
    "Compare required rate and effective capacity at the router.",
    "Lower the video rate until the 10% overhead fits, then test again.",
  ],
};
let recordView = null;
let savedLegacy = null;
let s,
  rec,
  scene,
  recording = false,
  saveEnabled = false,
  poseEnabled = false,
  probe = false,
  src = "",
  dst = "",
  activeView = "equipment",
  xr = false;
const a = () => rec.a,
  info = (t) => {
    if (xr && scene) scene.tell(t);
    else $("feedback").textContent = t;
  },
  canAct = () =>
    s.status === "active" &&
    a().status === "active" &&
    !s.paused &&
    (s.mode !== "research" || s.pre !== null);
function persist() {
  if (!saveEnabled) return;
  try {
    localStorage.setItem(
      storageKey,
      JSON.stringify({ s, poseEnabled, recording })
    );
  } catch {
    saveEnabled = false;
    info("Local storage unavailable. Export JSON to retain this session.");
  }
}
function log(type, detail = {}) {
  if (s.status === "ended" && type !== "session_ended") return;
  if (recording) {
    rec.event(type, detail);
    persist();
  }
}
function exposure(kind, value) {
  if (!recording) return;
  const e = expose(a(), kind, value);
  log("information_opened", e);
}
function modal(html) {
  $("dialogBody").innerHTML = html;
  if (!$("dialog").open) $("dialog").showModal();
}
function close() {
  $("dialog").close();
}
function options(items) {
  return items
    .map(([v, t]) => '<option value="' + esc(v) + '">' + esc(t) + "</option>")
    .join("");
}
function setup() {
  if (xr) return;
  let saved = false;
  try {
    saved = !!localStorage.getItem(storageKey);
  } catch {}
  modal(
    '<small>Local session</small><h2>Prepare the bench</h2><p>Starting a session closes the current attempt. Export a record you want to keep first.</p><div class="fields">' +
      '<label>Mode<select id="sm">' +
      options([
        ["guided", "Guided Lab"],
        ["open", "Open Lab"],
        ["research", "Research Session"],
      ]) +
      '</select></label><label>Technique<select id="sc">' +
      options([
        ["direct", "Direct spatial manipulation"],
        ["indirect", "Indirect spatial selection"],
      ]) +
      "</select></label>" +
      '<label>Work order<select id="st">' +
      options(Object.entries(tasks).map(([k, v]) => [k, v[0]])) +
      '</select></label><label>Task set<select id="ss"><option>A</option><option>B</option></select></label><label>Record source<select id="so">' +
      options([
        ["visitor_demo", "Visitor demonstration"],
        ["developer_test", "Developer verification"],
        ["xr_emulation", "XR emulation test"],
      ]) +
      "</select></label>" +
      '<label><input type="checkbox" id="sl"> Record events in memory</label><label><input type="checkbox" id="sp"> Include held-object coordinates (up to 10 Hz)</label></div><p>Optional local saves are unencrypted. Downloaded files stay on your device after a browser reset. Use an anonymous description.</p><button class="primary" id="start">Start session</button> ' +
      (saved ? '<button id="restore">Resume saved session</button>' : "")
  );
  $("sm").value = s.mode;
  $("sc").value = s.condition;
  $("st").value = a().task;
  $("ss").value = s.set;
  $("start").onclick = () => {
    const mode = $("sm").value,
      condition = $("sc").value,
      set = $("ss").value,
      task = $("st").value,
      source = $("so").value,
      record = $("sl").checked,
      pose = $("sp").checked;
    if ((mode === "research" || pose || source !== "visitor_demo") && !record) {
      $("sl").focus();
      $("sl").setCustomValidity("Enable event recording for this selection");
      $("sl").reportValidity();
      $("sl").setCustomValidity("");
      return;
    }
    stop();
    saveEnabled = false;
    newRun(mode, condition, set, task, source, record, pose);
    close();
    dashboard(false);
    if (mode === "research") baseline();
  };
  if (saved)
    $("restore").onclick = () => {
      try {
        const v = JSON.parse(localStorage.getItem(storageKey));
        if (!validSaved(v.s)) throw Error();
        if (v.s.schema_version === 1) {
          savedLegacy = v.s;
          if (!$("recordSource").querySelector("option[value=savedLegacy]")) {
            $("recordSource").add(
              new Option("Saved historical session", "savedLegacy")
            );
          }
          close();
          dashboard(true);
          $("recordSource").value = "savedLegacy";
          $("recordSource").dispatchEvent(new Event("change"));
          return;
        }
        stop();
        s = v.s;
        rec = new Recorder(s);
        recording = v.recording;
        poseEnabled = v.poseEnabled;
        saveEnabled = true;
        if (s.status === "active") {
          if (s.segments.at(-1).input === "xr-controller") {
            log("segment_interrupted", {
              reason: "saved_xr_record_restored_on_desktop",
            });
            s.segments.push({
              id: crypto.randomUUID(),
              display: "post-xr-" + s.device,
              input: s.input,
              start_seq: s.events.length + 1,
            });
            log("desktop_returned");
          }
          log("session_resumed");
        }
        clearUI();
        render();
        close();
        if (s.status === "ended") dashboard(true);
        if (s.status === "active" && s.mode === "research" && s.pre === null)
          baseline();
      } catch {
        info(
          "Saved record has an unsupported schema. Current session retained."
        );
        close();
      }
    };
}
function baseline() {
  modal(
    '<h2>Research session briefing</h2><p>This local prototype records your chosen technique. Try positioning the plug or selecting endpoints in Guided Lab first. You can stop at any time.</p><label>Baseline · Describe your previous experience troubleshooting a broadcast.<textarea id="baseAnswer"></textarea></label><button id="baselineDone">Save baseline</button>'
  );
  $("baselineDone").onclick = () => {
    if (!$("baseAnswer").value.trim()) return;
    s.pre = { response: $("baseAnswer").value };
    log("baseline_submitted");
    close();
    render();
  };
}
function stop() {
  if (!s || s.status !== "active") return;
  scene?.cancel();
  if (a().status === "active") {
    a().status = "abandoned";
    log("task_abandoned");
  }
  s.status = "ended";
  log("session_ended");
}
function newRun(mode, condition, set, task, source, record, pose) {
  s = newSession(
    mode,
    condition,
    set,
    task,
    source,
    matchMedia("(pointer:coarse)").matches ? "touch" : "mouse"
  );
  rec = new Recorder(s);
  recording = record;
  poseEnabled = pose;
  log("session_started");
  log("task_started", { state: a().state });
  clearUI();
  render();
}
function clearUI() {
  activeView = "equipment";
  scene?.clearProbe();
  scene?.setView(activeView);
  scene?.focus("");
  $("focus").value = "";
  $("settings").open = false;
  document
    .querySelectorAll("[data-view]")
    .forEach((b) =>
      b.setAttribute("aria-pressed", b.dataset.view === activeView)
    );
  $("viewname").textContent = "Equipment view";
  $("prediction").value = a().prediction;
  $("explain").value = a().explanation;
  src = "";
  dst = "";
  probe = false;
  $("advice").textContent = "";
  $("reading").textContent = "Choose a checkpoint";
  $("detail").textContent = "Select a recorded event.";
  info("Inspect a device or follow the patch instructions below.");
}
function act(action) {
  if (!canAct()) return;
  const old = a().state,
    res = command(old, action);
  if (action.kind === "connect") log("connection_attempted", action);
  if (res.error) {
    log(
      action.kind === "connect" ? "connection_rejected" : "command_rejected",
      { ...action, reason: res.error }
    );
    exposure("rejection", res.error);
    info(res.error);
    return;
  }
  a().state = res.state;
  a().explanation = "";
  $("explain").value = "";
  scene?.clearProbe();
  log(
    { connect: "connection_created", disconnect: "connection_removed" }[
      action.kind
    ] ?? "configuration_changed",
    { ...action, before: old, after: res.state }
  );
  info(
    action.kind === "connect"
      ? "Connected · " + wire(action.id).name + " → " + action.target
      : action.kind === "disconnect"
      ? "Unplugged · " + wire(action.id).name
      : "Configuration updated"
  );
  render();
}
function inspect(id) {
  if (!usable()) return;
  const r = { ...reading(a().state, id), stage: a().stage };
  scene?.showProbe({ ...r, number: a().readings.length + 1 });
  exposure("checkpoint", id);
  a().readings.push(r);
  log("signal_checkpoint_inspected", r);
  $("reading").textContent =
    title(id) +
    " · " +
    r.detail +
    (r.headroom === null ? "" : " · " + r.headroom.toFixed(2) + " Mb/s");
  info(r.detail);
  render();
}
function select(kind, id) {
  if (!canAct() || s.condition !== "indirect") return;
  if (!id) {
    if (kind === "plug") src = "";
    else dst = "";
    render();
    return;
  }
  exposure("endpoint", id);
  if (kind === "plug") {
    src = id;
    $("cable").value = id;
    log("source_port_selected", { id });
  } else {
    dst = id;
    $("socket").value = id;
    log("destination_port_selected", { id });
  }
  info("Patch · " + (src || "choose cable") + " → " + (dst || "choose socket"));
  render();
}
function confirm() {
  if (!canAct() || s.condition !== "indirect" || !src || !dst) return;
  log("connection_confirmed", { id: src, target: dst });
  act({ kind: "connect", id: src, target: dst });
  src = "";
  dst = "";
  render();
}
function test() {
  if (!canAct()) return;
  const t = testSystem(a());
  log("system_tested", { ...t, state: a().state });
  info(
    t.playback ? "Test passed · playback locked" : "Test saved · receiver dark"
  );
  render();
}
function usable() {
  return canAct();
}
function render() {
  if (!s) return;
  $("resumeBrief").hidden =
    s.status !== "active" || s.mode !== "research" || s.pre !== null;
  const w = a(),
    st = w.state,
    g = signal(st),
    ready = usable();
  $("mode").textContent = {
    guided: "Guided lab",
    open: "Open lab",
    research: "Research session",
  }[s.mode];
  $("attemptLabel").textContent =
    "WORK ORDER 0" +
    (Object.keys(tasks).indexOf(w.task) + 1) +
    " / SET " +
    s.set +
    (w.task === "diagnose"
      ? " / " + w.policy.toUpperCase() + " / CASE " + (w.stage + 1)
      : "");
  $("name").textContent = tasks[w.task][0];
  $("brief").textContent =
    w.task === "diagnose" && w.policy === "independent"
      ? "The receiver is dark. Restore playback, test it, and document what you observed."
      : tasks[w.task][1];
  $("pause").textContent = s.paused ? "Resume session" : "Pause session";
  $("pause").disabled = s.status !== "active" || w.status !== "active";
  $("abandon").disabled = s.status !== "active" || w.status !== "active";
  $("tech").textContent =
    s.condition === "direct" ? "Direct manipulation" : "Indirect selection";
  $("play").textContent = g.rx ? "● Playback locked" : "○ Dark";
  $("probe").setAttribute("aria-pressed", probe);
  $("probe").textContent = probe ? "Probe armed" : "Arm probe";
  $("instructions").textContent =
    s.condition === "direct"
      ? "Drag an amber plug to the front face of its socket. Lift and move a connected plug to unplug it."
      : "Select a cable and a socket on the bench or below, then confirm. Unplug a connected cable to move it.";
  $("cable").value = src;
  $("socket").value = dst;
  $("connect").disabled = !ready || s.condition !== "indirect" || !src || !dst;
  $("socket").disabled = s.condition === "direct";
  $("unplug").disabled = !ready || !src || !st.links[src];
  $("keys").hidden = s.condition !== "direct";
  $("rate").value = st.video;
  $("decoder").value = st.decoder;
  $("budget").textContent =
    w.task === "capacity"
      ? "Required = 1.10 × (video + " +
        st.audio +
        ") Mb/s. Capacity = " +
        st.nominal +
        " × " +
        st.factor +
        " Mb/s. Probe the router to inspect the margin."
      : "Encoder format · " + st.codec + "   /   Audio · " + st.audio + " Mb/s";
  $("testlist").textContent = w.tests
    .slice(-3)
    .map(
      (t) =>
        (t.playback ? "Locked" : "Dark") +
        " · " +
        t.video +
        " Mb/s" +
        (w.task === "capacity" ? " · " + t.headroom.toFixed(2) + " margin" : "")
    )
    .join("  /  ");
  $("evidence").textContent = w.readings
    .slice(-2)
    .map(
      (r) =>
        "Case " +
        (r.stage + 1) +
        " · " +
        r.detail +
        (r.headroom === null
          ? ""
          : " · " + r.headroom.toFixed(2) + " Mb/s margin")
    )
    .join("  |  ");
  $("network").innerHTML = topology(st);
  $("network").hidden = activeView !== "network";
  $("privacy").textContent = recording
    ? saveEnabled
      ? "Saving locally"
      : "Recording in memory"
    : "Recording off";
  $("finish").textContent =
    w.status === "completed" ? "Work order completed" : "Submit & check";
  for (const id of [
    "apply",
    "test",
    "predict",
    "hint",
    "finish",
    "saveExplanation",
    "probe",
  ])
    $(id).disabled = !ready;
  $("faults").hidden = s.mode !== "open" || w.task === "diagnose";
  $("restart").disabled = s.status !== "active";
  $("next").disabled = s.status !== "active";
  $("end").disabled = s.status !== "active";
  scene?.sync(st);
  persist();
}
function newAttempt(task) {
  scene?.cancel();
  if (a().status === "active") {
    a().status = "abandoned";
    log("task_abandoned");
  }
  s.paused = false;
  s.attempts.push(
    attempt(task, s.set, s.mode === "guided" ? "guided" : "independent")
  );
  log("task_started", { state: a().state });
  clearUI();
  render();
}
function saveExplanation() {
  if (!usable()) return;
  const text = $("explain").value.trim();
  a().explanation = text;
  if (!text) return;
  const prior = a().explanations.at(-1);
  const test = a().tests.findLast((t) => t.config_id === config(a()));
  if (
    prior?.text === text &&
    prior.config_id === config(a()) &&
    prior.test_id === (test?.id ?? null)
  )
    return;
  const n = note(a(), text, true);
  log("explanation_submitted", n);
  info(
    test
      ? "Explanation saved for this test"
      : "Explanation draft saved before testing"
  );
}
function finish() {
  if (!usable()) return;
  saveExplanation();
  const res = advance(a());
  if (res.error) {
    info(res.error);
    $("advice").textContent = res.error;
    return;
  }
  if (res.next) {
    log("fault_presented", { state: a().state });
    clearUI();
    info("Case 2 ready. The receiver is dark.");
  } else {
    log("task_completed", { state: a().state });
    info("Work order completed. Explanation retained for human review.");
  }
  render();
}
function download(text, name, type) {
  const u = URL.createObjectURL(new Blob([text], { type })),
    l = document.createElement("a");
  l.href = u;
  l.download = name;
  l.click();
  setTimeout(() => URL.revokeObjectURL(u), 1500);
}
function dashboard(on) {
  $("lab").hidden = on;
  $("dashboard").hidden = !on;
  $("work").setAttribute("aria-pressed", !on);
  $("records").setAttribute("aria-pressed", on);
  if (on) {
    $("recordSource").value = "";
    recordView = null;
    rec.tick();
    showRecord(s);
    if (!recording) $("summary").textContent = "";
    $("emptyRecord").hidden = recording;
    $("save").disabled = false;
    $("clear").disabled = false;
  }
  window.scrollTo(0, 0);
}
$("focus").innerHTML = options([
  ["", "Entire bench"],
  ["patch", "Network patch bay"],
  ...devices.map((d) => [d[0], d[1]]),
]);
$("focus").onchange = (e) => {
  if (usable()) exposure("focus", e.target.value);
  scene?.focus(e.target.value);
};
$("recenter").onclick = () => {
  $("focus").value = "";
  scene?.focus("");
};
$("cable").innerHTML = options([
  ["", "Choose cable"],
  ...cables.map((c) => [c.id, c.name + " · " + c.type]),
]);
$("socket").innerHTML = options([
  ["", "Choose socket"],
  ...cables.map((c) => [c.in, c.in + " · " + c.type]),
]);
$("cable").onchange = (e) => {
  if (s.condition === "direct") {
    src = e.target.value;
    render();
  } else select("plug", e.target.value);
};
$("socket").onchange = (e) => select("port", e.target.value);
$("probes").innerHTML = devices
  .map((d) => '<button data-probe="' + d[0] + '">' + d[2] + "</button>")
  .join("");
document.querySelectorAll("[data-probe]").forEach(
  (b) =>
    (b.onclick = () => {
      if (usable()) inspect(b.dataset.probe);
    })
);
$("probe").onclick = () => {
  probe = !probe;
  render();
  info(probe ? "Point at a device to sample its state" : "Patch tool active");
};
$("connect").onclick = confirm;
$("unplug").onclick = () => act({ kind: "disconnect", id: src });
$("cancel").onclick = () => {
  scene?.cancel();
  src = "";
  dst = "";
  render();
  info("Selection cleared");
};
$("test").onclick = test;
$("predict").onclick = () => {
  const t = $("prediction").value.trim();
  const last = a().predictions.at(-1),
    now = context(a());
  if (
    t &&
    (t !== a().prediction ||
      last?.config_id !== config(a()) ||
      last.prior_tests.length !== now.prior_tests.length ||
      last.exposures.length !== now.exposures.length)
  ) {
    a().prediction = t;
    log("hypothesis_recorded", note(a(), t));
    info("Prediction recorded");
  }
};
$("apply").onclick = () => {
  const rate = Number($("rate").value),
    decoder = $("decoder").value;
  if (rate !== a().state.video) act({ kind: "video", value: rate });
  if (decoder !== a().state.decoder) act({ kind: "decoder", value: decoder });
};
$("hint").onclick = () => {
  const i = Math.min(a().hints++, 2);
  $("advice").textContent = hints[a().task][i];
  exposure("hint", $("advice").textContent);
  log("hint_requested", { level: i + 1 });
};
$("finish").onclick = finish;
$("saveExplanation").onclick = saveExplanation;
$("restart").onclick = () => {
  modal(
    '<h2>Restart this work order?</h2><p>Your current attempt stays in the session record.</p><button id="again">Start a fresh attempt</button>'
  );
  $("again").onclick = () => {
    newAttempt(a().task);
    close();
  };
};
$("next").onclick = () => {
  modal(
    '<h2>Choose work order</h2><div class="fields">' +
      Object.entries(tasks)
        .map(
          ([id, [name]]) =>
            '<button data-task="' + id + '">' + name + "</button>"
        )
        .join("") +
      "</div>"
  );
  document.querySelectorAll("[data-task]").forEach(
    (b) =>
      (b.onclick = () => {
        newAttempt(b.dataset.task);
        close();
      })
  );
};
$("end").onclick = () => {
  modal(
    '<h2>Close session</h2><label>Transfer · A new receiver is dark, but the platform receives video. What would you test next?<textarea id="transfer"></textarea></label><label>Perceived control<select id="agency"><option value="">Skip</option>' +
      [1, 2, 3, 4, 5].map((i) => "<option>" + i + "</option>").join("") +
      '</select> (1 low – 5 high)</label><label>Feeling present (1–5, optional)<input id="presence" type="number" min="1" max="5"></label><label>Operation effort (1–5, optional)<input id="effort" type="number" min="1" max="5"></label><p>These responses are retained for human review.</p><button id="endNow">Finish and inspect record</button>'
  );
  $("endNow").onclick = () => {
    if (![$("presence"), $("effort")].every((el) => el.reportValidity()))
      return;
    s.post = {
      presence: $("presence").value || null,
      effort: $("effort").value || null,
      transfer: $("transfer").value,
      agency: $("agency").value || null,
    };
    log("post_submitted");
    stop();
    close();
    render();
    dashboard(true);
  };
};
$("resumeBrief").onclick = baseline;
$("setup").onclick = setup;
$("recordSetup").onclick = () => {
  setup();
  $("sl").checked = true;
  $("sl").focus();
};
$("exploreRun").onclick = () => {
  $("recordSource").value = "diagnosis-v2";
  $("recordSource").dispatchEvent(new Event("change"));
};
$("records").onclick = () => dashboard(true);
$("back").onclick = $("work").onclick = () => dashboard(false);
$("examples").onclick = () =>
  compare((example) => {
    $("emptyRecord").hidden = true;
    recordView = example;
    $("recordSource").value = example.condition;
    $("save").disabled = true;
    $("clear").disabled = true;
  });
$("json").onclick = () => {
  rec.tick();
  const viewed = recordView ?? s;
  download(
    JSON.stringify(viewed, null, 2),
    "networklab-" + viewed.id + ".json",
    "application/json"
  );
};
$("csv").onclick = () =>
  download(
    csv((recordView ?? s).events),
    "events-" + (recordView ?? s).id + ".csv",
    "text/csv"
  );
$("save").onclick = () => {
  saveEnabled = true;
  persist();
  showRecord(s);
  $("summary").append(
    saveEnabled ? " · Saved on this device" : " · Save failed"
  );
};
$("clear").onclick = () => {
  localStorage.removeItem(storageKey);
  saveEnabled = false;
  $("summary").append(" · Saved copy cleared");
};
$("inject").onclick = () => {
  const f = $("faultSelect").value;
  if (!usable()) return;
  if (f === "uplink") act({ kind: "disconnect", id: "wan" });
  if (f === "mismatch") act({ kind: "decoder", value: "HEVC" });
  if (f === "load") act({ kind: "video", value: 12 });
  log("fault_injected", { fault: f });
};
$("guide").onclick = () =>
  modal(
    "<h2>Operating the bench</h2><p>Amber connectors are the free ends of captive cables. Drag a plug across the patch strip to a socket. Drag empty space to turn the view. Use the focus menu for a close-up.</p><p>In indirect mode, choose the two endpoints and confirm. A probe reading records the current checkpoint. In either mode, use the same test, configuration and hints.</p><p>Keyboard: focus the viewport, use ← / → to pan, + / − to zoom and Home to recenter. The patch bay includes keyboard positioning. In XR, trigger beside a plug to hold, then release. Use the bay buttons to shift your seated viewpoint. End XR at any time.</p>"
  );
document.querySelectorAll("[data-view]").forEach(
  (b) =>
    (b.onclick = () => {
      activeView = b.dataset.view;
      if (usable()) exposure("view", activeView);
      log("representation_changed", { view: activeView });
      document
        .querySelectorAll("[data-view]")
        .forEach((t) => t.setAttribute("aria-pressed", b === t));
      $("viewname").textContent = b.textContent + " view";
      scene?.setView(activeView);
      render();
    })
);
const entry = new URLSearchParams(location.search);
newRun(
  entry.get("task") === "diagnose" ? "open" : "guided",
  entry.get("tech") === "indirect" ? "indirect" : "direct",
  "A",
  entry.get("task") === "diagnose" ? "diagnose" : "build",
  "visitor_demo",
  false,
  false
);
$("settings").ontoggle = () => {
  if ($("settings").open && usable()) exposure("configuration", config(a()));
};
$("abandon").onclick = () => {
  modal(
    '<h2>Abandon this attempt?</h2><p>Your observations will stay in the record.</p><button id="leaveAttempt">Abandon attempt</button>'
  );
  $("leaveAttempt").onclick = () => {
    scene?.cancel();
    a().status = "abandoned";
    log("task_abandoned");
    s.paused = false;
    close();
    render();
  };
};
$("pause").onclick = () => {
  scene?.cancel();
  s.paused = !s.paused;
  log(s.paused ? "work_paused" : "work_resumed");
  render();
};
$("recordSource").onchange = async (e) => {
  const key = e.target.value;
  if (!key) {
    dashboard(true);
    return;
  }
  try {
    const run =
      key === "savedLegacy"
        ? savedLegacy
        : await (await fetch("./examples/" + key + ".json")).json();
    if (!validSaved(run)) throw Error();
    if ($("recordSource").value !== key) return;
    showRecord(run);
    $("emptyRecord").hidden = true;
    recordView = run;
    $("save").disabled = $("clear").disabled = true;
  } catch {
    dashboard(true);
    $("summary").append(" · Example unavailable");
  }
};
try {
  scene = createScene($("scene"), {
    canAct: usable,
    condition: () => s.condition,
    probing: () => probe,
    log,
    say: (t) => {
      $("feedback").textContent = t;
    },
    hover: (h) => {
      $("viewname").textContent = h
        ? h.replace(":", " · ")
        : activeView + " view";
    },
    act,
    select,
    inspect,
    port: (id) => {
      exposure("port", id);
      log("port_inspected", {
        id,
        occupied: Object.values(a().state.links).includes(id),
      });
      info(
        id +
          " · " +
          (Object.values(a().state.links).includes(id)
            ? "occupied"
            : "available")
      );
    },
    cancel: () => $("cancel").click(),
    allowPose: () => poseEnabled && recording,
    pose: (xyz, id, source) => {
      rec.sample(xyz, id, source);
      s.poses.at(-1).segment = s.events.findLast(
        (e) => e.type === "grab_started"
      )?.seq;
    },
    xrButton: (b) =>
      ({
        PROBE: () => $("probe").click(),
        CONFIRM: confirm,
        TEST: test,
        RETEST: test,
        FORMAT: () =>
          act({
            kind: "decoder",
            value: a().state.decoder === "AVC" ? "HEVC" : "AVC",
          }),
        "RATE -": () => act({ kind: "video", value: a().state.video - 1 }),
        "RATE +": () => act({ kind: "video", value: a().state.video + 1 }),
        FLOW: () =>
          document
            .querySelector(
              "[data-view=" +
                (activeView === "signal" ? "equipment" : "signal") +
                "]"
            )
            .click(),
        CANCEL: () => $("cancel").click(),
        UNPLUG: () => $("unplug").click(),
      }[b]?.()),
    xr: (on) => {
      xr = on;
      if (on) {
        s.segments.push({
          id: crypto.randomUUID(),
          display:
            s.source === "xr_emulation"
              ? "emulated-xr"
              : "xr-runtime-unverified",
          input: "xr-controller",
          start_seq: s.events.length + 1,
        });
      }
      log(on ? "xr_entered" : "xr_ended", {
        provenance:
          s.source === "xr_emulation" ? "emulated" : "runtime-unverified",
      });
      $("device").textContent = on ? "IMMERSIVE XR" : "DESKTOP 3D";
      if (!on) {
        s.segments.push({
          id: crypto.randomUUID(),
          display: "post-xr-" + s.device,
          input: s.input,
          start_seq: s.events.length + 1,
        });
        log("desktop_returned");
        info("Desktop restored. Continue this work order.");
        render();
      }
    },
  });
  render();
} catch (e) {
  info(
    "3D renderer unavailable. Use indirect selection in Session setup. " +
      e.message
  );
}
$("lift").onclick = () => {
  if (!src || !usable() || !scene) {
    info("Choose a cable first");
    return;
  }
  scene.keyLift(src);
  $("lift").focus();
};
$("lift").onkeydown = (e) => {
  if (scene?.keyMove(e.key)) {
    e.preventDefault();
    $("position").textContent = scene.keyPosition();
  }
};
(async () => {
  try {
    const ok =
      scene && (await navigator.xr?.isSessionSupported("immersive-vr"));
    $("xr").disabled = !ok;
    $("xr").textContent = ok ? "Enter XR" : "XR unavailable";
  } catch {
    $("xr").textContent = "XR unavailable";
  }
})();
$("xr").onclick = async () => {
  try {
    if (!usable()) return;
    await scene.enter();
  } catch (e) {
    info("XR entry failed · " + e.message);
  }
};
document.addEventListener("visibilitychange", () => {
  if (recording && s.status === "active") rec.hide(document.hidden);
  if (document.hidden) scene?.cancel();
  persist();
});
window.addEventListener("pagehide", () => {
  scene?.cancel();
  persist();
});

import { installLanguage } from "./language.js";
installLanguage();
