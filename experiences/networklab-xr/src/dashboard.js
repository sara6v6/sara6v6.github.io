import { validSaved } from "./session.js";
export const esc = (x) =>
  String(x ?? "").replace(
    /[&<>"']/g,
    (c) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[
        c
      ])
  );
const $ = (id) => document.getElementById(id);
export function topology(s, masked) {
  const nodes = [
    ["cam", 70, 70],
    ["mic", 70, 175],
    ["enc", 175, 122],
    ["sw", 270, 122],
    ["rt", 365, 122],
    ["srv", 466, 122],
    ["rx", 565, 122],
  ];
  const paths = Object.entries(s.links)
    .map(([id, dst]) => {
      const from = {
          video: "cam",
          audio: "mic",
          lan: "enc",
          trunk: "sw",
          wan: "rt",
          stream: "srv",
        }[id],
        a = nodes.find((n) => n[0] === from),
        b = nodes.find((n) => n[0] === dst.split("-")[0]);
      return (
        '<path d="M' +
        (a[1] + 18) +
        " " +
        a[2] +
        " L" +
        (b[1] - 23) +
        " " +
        b[2] +
        '" marker-end="url(#arrow)" />'
      );
    })
    .join("");
  return (
    '<svg viewBox="0 0 630 245" role="img" aria-label="Current directed connections"><defs><marker id="arrow" markerWidth="5" markerHeight="5" refX="4" refY="2.5" orient="auto"><path d="M0 0L5 2.5L0 5" fill="#9addbc"/></marker></defs><g fill="none" stroke="#9addbc" stroke-width="2">' +
    paths +
    "</g>" +
    nodes
      .map(
        ([id, x, y]) =>
          '<g transform="translate(' +
          x +
          " " +
          y +
          ')"><rect x="-20" y="-17" width="40" height="34" rx="5" fill="#405452" stroke="#b9cfc2"/><text y="5" fill="white" text-anchor="middle" font-family="monospace">' +
          id.toUpperCase() +
          "</text></g>"
      )
      .join("") +
    "</svg>"
  );
}
export function showRecord(s) {
  $("rawEvent").hidden = true;
  $("rawEvent").open = false;
  $("detail").textContent = "Select a recorded event.";
  $("summary").textContent = [
    s.source,
    s.mode,
    s.condition,
    s.segments?.map((x) => x.display + " / " + x.input).join(" → ") ||
      s.device + " / " + s.input,
    s.attempts.filter((a) => a.status === "completed").length +
      " completed of " +
      s.attempts.length,
    Math.round(s.clock / 1000) + " s elapsed",
    Math.round(s.visible / 1000) + " s visible",
    s.events.filter((e) => e.type === "hint_requested").length + " hints",
    validSaved(s) ? "Session structure valid" : "Invalid structure",
  ].join("  ·  ");
  $("events").replaceChildren();
  for (const e of s.events.toReversed()) {
    const li = document.createElement("li"),
      b = document.createElement("button");
    const label = e.type.replaceAll("_", " ");
    const data = e.detail;
    const subject = data.device || data.target || data.kind || "";
    b.textContent =
      (e.time_ms / 1000).toFixed(1) +
      " s  " +
      label +
      (subject ? " · " + subject : "");
    b.onclick = () => {
      const segment = s.segments?.find((x) => x.id === e.display_segment);
      const lines = [
        label.toUpperCase(),
        e.task +
          " / case " +
          (e.stage + 1) +
          "  ·  " +
          e.condition +
          "  ·  " +
          (segment?.display || s.device) +
          "  ·  " +
          s.source,
        data.text || data.detail || data.reason || "",
        data.timing ? "Response timing · " + data.timing : "",
      ];
      if (data.before && data.after) {
        lines.push(
          "Before → after",
          ...Object.keys(data.after)
            .filter(
              (k) =>
                JSON.stringify(data.before[k]) !== JSON.stringify(data.after[k])
            )
            .map(
              (k) =>
                k +
                "   " +
                JSON.stringify(data.before[k]) +
                " → " +
                JSON.stringify(data.after[k])
            )
        );
      }
      if (e.type === "system_tested")
        lines.push(
          (data.playback ? "Playback locked" : "Dark receiver") +
            "  ·  margin " +
            data.headroom.toFixed(2) +
            " Mb/s"
        );
      if (data.id && data.target) lines.push(data.id + " → " + data.target);
      if (data.device)
        lines.push(
          "Checkpoint · " + data.device + "  /  revision " + data.revision
        );
      if (data.test_id) lines.push("Linked test · " + data.test_id);
      lines.push(
        "Event " + e.seq + "  ·  " + (e.time_ms / 1000).toFixed(2) + " s"
      );
      $("detail").textContent = lines.filter(Boolean).join("\n");
      $("rawEvent").hidden = false;
      $("payload").textContent = JSON.stringify(e, null, 2);
    };
    li.append(b);
    $("events").append(li);
  }
  const groups = new Map();
  for (const p of s.poses) {
    const k = [p.attempt, p.stage, p.source, p.id, p.segment].join("/");
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(p);
  }
  if (!groups.size) {
    $("path").textContent =
      s.condition === "indirect"
        ? "Indirect selection records endpoints. A continuous plug path is unavailable."
        : "No movement samples in this session.";
    return;
  }
  const xy = (p) => [(p.xyz[0] + 3.45) * 88, 130 - (p.xyz[1] - 0.4) * 130];
  $("path").innerHTML = [...groups.values()]
    .map((points) => {
      const first = points[0],
        last = points.at(-1);
      const release = s.events
        .slice(first.segment)
        .find((e) => e.type === "grab_released");
      const result =
        release &&
        s.events
          .slice(release.seq, release.seq + 1)
          .find((e) => e.type === "connection_attempted");
      const target = result?.detail.target || "no submitted socket";
      const dots = points
        .map((p) => {
          const [x, y] = xy(p);
          return '<circle cx="' + x + '" cy="' + y + '" r="2" fill="#125d50"/>';
        })
        .join("");
      const [sx, sy] = xy(first),
        [ex, ey] = xy(last);
      return (
        '<figure><svg viewBox="0 0 610 135" role="img" aria-label="Sampled plug path in local x and y"><rect width="610" height="135" fill="#e2eae0"/><polyline stroke="#146956" fill="none" stroke-width="2" points="' +
        points.map((p) => xy(p).join(",")).join(" ") +
        '"/>' +
        dots +
        '<circle cx="' +
        sx +
        '" cy="' +
        sy +
        '" r="4" stroke="#18332f" fill="white"/><rect x="' +
        (ex - 3) +
        '" y="' +
        (ey - 3) +
        '" width="6" height="6" fill="#9a4a28"/></svg><figcaption>' +
        esc(first.id) +
        " → " +
        esc(target) +
        " · " +
        esc(first.source) +
        " · " +
        points.length +
        " samples · bench-local x/y (m). Circle = start, square = end.</figcaption></figure>"
      );
    })
    .join("");
}
export async function compare(onSelect) {
  try {
    const sessions = await Promise.all(
      ["direct", "indirect"].map(async (c) => {
        const r = await fetch("./examples/" + c + ".json");
        if (!r.ok) throw Error();
        return r.json();
      })
    );
    if (!sessions.every((s) => validSaved(s) && s.source === "developer_test"))
      throw Error();
    const rows = [
      "connection_attempted",
      "connection_rejected",
      "connection_created",
      "signal_checkpoint_inspected",
      "system_tested",
      "task_completed",
    ].map((type) => [
      type,
      ...sessions.map((s) => s.events.filter((e) => e.type === type).length),
    ]);
    $("comparison").innerHTML =
      "<h2>Matched developer runs</h2><p>Build task, set A, desktop mouse. Counts describe these two scripted paths.</p><table><tr><th>Shared event</th><th>Direct</th><th>Indirect</th></tr>" +
      rows
        .map(
          (r) =>
            "<tr>" + r.map((x) => "<td>" + esc(x) + "</td>").join("") + "</tr>"
        )
        .join("") +
      "</table><p>Grab and source-selection events have different meanings. Inspect each technique in its own record.</p>";
    sessions.forEach((s) => {
      const b = document.createElement("button");
      b.textContent = "Inspect " + s.condition + " example";
      b.onclick = () => {
        showRecord(s);
        onSelect?.(s);
      };
      $("comparison").append(b);
    });
  } catch {
    $("comparison").textContent =
      "Development examples unavailable in this build.";
  }
}
