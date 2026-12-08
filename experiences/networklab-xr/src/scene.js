import * as T from "three";
import { cables, devices, signal, wire, validate } from "./model.js";
const v = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z);
const C = {
  ink: 0x142229,
  frame: 0x364b50,
  white: 0xe5e5d8,
  tin: 0xa2b2ad,
  dark: 0x101a20,
  teal: 0x48c4ab,
  amber: 0xf89949,
  red: 0xf17359,
};
const slots = {
  cam: -2.67,
  mic: -1.93,
  enc: -1.12,
  sw: -0.18,
  rt: 0.74,
  srv: 1.61,
  rx: 2.58,
};
export let liveScene;
export function createScene(canvas, api) {
  const renderer = new T.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: false,
  });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.xr.enabled = true;
  renderer.xr.setReferenceSpaceType("local-floor");
  const scene = new T.Scene(),
    rig = new T.Group(),
    world = new T.Group(),
    camera = new T.PerspectiveCamera(33, 1, 0.02, 60);
  scene.background = new T.Color(0x8e9e9c);
  scene.fog = new T.FogExp2(0x9ba9a6, 0.025);
  scene.add(world, rig);
  rig.add(camera);
  const aim = v(0, 1.15, 0),
    ray = new T.Raycaster(),
    uv = new T.Vector2(),
    plane = new T.Plane(),
    cursor = v();
  let view = "equipment",
    yaw = 0.04,
    zoom = 1,
    held = null,
    orbit = null,
    lastPose = 0,
    hover = "",
    current = null,
    xrSession = null,
    controllerHeld = null;
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const targets = [],
    ports = {},
    plugs = {},
    anchors = {},
    paths = {},
    flow = {},
    deviceTargets = {},
    textures = [],
    matCache = new Map(),
    batches = new Map();
  const box = new T.BoxGeometry(1, 1, 1),
    cylinder = new T.CylinderGeometry(0.5, 0.5, 1, 24),
    sphere = new T.SphereGeometry(0.5, 16, 12);
  function mat(c) {
    if (!matCache.has(c))
      matCache.set(
        c,
        new T.MeshStandardMaterial({
          color: c,
          roughness: c === C.tin ? 0.29 : c === C.ink ? 0.73 : 0.52,
          metalness: c === C.tin ? 0.72 : c === C.frame ? 0.46 : 0.08,
        })
      );
    return matCache.get(c);
  }
  function part(x, y, z, w, h, d, c, geo = box, rot = [0, 0, 0]) {
    const key = geo.uuid + c,
      batch = batches.get(key) ?? { geo, m: mat(c), arr: [] };
    batches.set(key, batch);
    const o = new T.Object3D();
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    o.rotation.set(...rot);
    o.updateMatrix();
    batch.arr.push(o.matrix);
  }
  function plate(x, y, z, w, h, d, c) {
    part(x, y, z, w, h, d, c);
  }
  function drum(x, y, z, w, h, d, c, forward = false) {
    part(
      x,
      y,
      z,
      w,
      h,
      d,
      c,
      cylinder,
      forward ? [Math.PI / 2, 0, 0] : [0, 0, 0]
    );
  }
  function board(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new T.CanvasTexture(c);
    t.colorSpace = T.SRGBColorSpace;
    textures.push(t);
    return t;
  }
  function panel(x, y, z, w, h, t) {
    const m = new T.MeshBasicMaterial({ map: t, side: T.DoubleSide });
    const mesh = new T.Mesh(new T.PlaneGeometry(w, h), m);
    world.add(mesh);
    mesh.position.set(x, y, z);
    return mesh;
  }
  function label(x, y, z, w, h, txt, fg = "#e6e9da", bg = "#24353a") {
    return panel(
      x,
      y,
      z,
      w,
      h,
      board(512, 88, (q, W, H) => {
        q.fillStyle = bg;
        q.fillRect(0, 0, W, H);
        q.fillStyle = fg;
        q.font = "bold 47px monospace";
        q.textAlign = "center";
        q.textBaseline = "middle";
        q.fillText(txt, W / 2, H * 0.53, W - 26);
      })
    );
  }
  function bars(off = false) {
    return board(512, 288, (q, W, H) => {
      q.fillStyle = "#0d1c20";
      q.fillRect(0, 0, W, H);
      if (off) {
        q.strokeStyle = "#43555a";
        q.lineWidth = 2;
        q.strokeRect(16, 16, W - 32, H - 32);
        q.fillStyle = "#bac9bf";
        q.font = "23px monospace";
        q.textAlign = "center";
        q.fillText("NO PLAYBACK", W / 2, H * 0.52);
        return;
      }
      // Original vector landscape, framed as a broadcast camera return.
      const sky = q.createLinearGradient(0, 0, 0, H);
      sky.addColorStop(0, "#62a5ac");
      sky.addColorStop(0.72, "#f9bb80");
      sky.addColorStop(1, "#e5d1a9");
      q.fillStyle = sky;
      q.fillRect(0, 0, W, H);
      q.fillStyle = "#ffe4a1";
      q.beginPath();
      q.arc(375, 91, 35, 0, 2 * Math.PI);
      q.fill();
      for (const [y, amplitude, colour] of [
        [143, 34, "#638784"],
        [177, 26, "#396362"],
        [204, 17, "#1d4143"],
      ]) {
        q.fillStyle = colour;
        q.beginPath();
        q.moveTo(0, H);
        for (let x = 0; x <= W; x += 4)
          q.lineTo(
            x,
            y + amplitude * Math.sin(x / 78 + y) + 9 * Math.sin(x / 29)
          );
        q.lineTo(W, H);
        q.fill();
      }
      q.strokeStyle = "#e9f0dd";
      q.strokeRect(21, 18, 470, 245);
      q.fillStyle = "#142c31";
      q.fillRect(0, 223, W, 65);
      q.fillStyle = "#f6e7ca";
      q.font = "bold 25px monospace";
      q.fillText("FIELD FEED   /   RIDGELINE", 17, 252);
      q.font = "15px monospace";
      q.fillText("CAM 01     PROGRAM RETURN     16:9", 18, 276);
    });
  }
  // A small original equirectangular studio light map gives metal and glass a reflected highlight.
  const lightMap = board(256, 128, (q, w, h) => {
    const gradient = q.createLinearGradient(0, 0, 0, h);
    gradient.addColorStop(0, "#cddcdf");
    gradient.addColorStop(0.48, "#9aada9");
    gradient.addColorStop(0.54, "#516461");
    gradient.addColorStop(1, "#333d3f");
    q.fillStyle = gradient;
    q.fillRect(0, 0, w, h);
    q.fillStyle = "#fff2cf";
    q.fillRect(30, 22, 66, 15);
    q.fillStyle = "#e0f8ff";
    q.fillRect(151, 32, 76, 12);
    q.fillStyle = "#ede5c7";
    q.fillRect(107, 59, 8, 28);
  });
  lightMap.mapping = T.EquirectangularReflectionMapping;
  const pmrem = new T.PMREMGenerator(renderer);
  const reflections = pmrem.fromEquirectangular(lightMap);
  pmrem.dispose();
  // Matte panels and the floor need direct lighting only.
  for (const colour of [C.tin, 0x214455, 0x375e64]) {
    mat(colour).envMap = reflections.texture;
    mat(colour).envMapIntensity = 0.6;
  }
  function target(id, pos, w, h, d) {
    const mesh = new T.Mesh(box, new T.MeshBasicMaterial({ visible: false }));
    mesh.position.copy(pos);
    mesh.scale.set(w, h, d);
    mesh.userData.id = id;
    world.add(mesh);
    targets.push(mesh);
    return mesh;
  }
  // Continuous console with three work bays, recessed front patch strips and braced feet.
  plate(0, 0.87, -0.12, 6.5, 0.16, 1.58, C.white);
  plate(0, 0.73, -0.13, 6.4, 0.12, 1.5, C.frame);
  for (const x of [-2.96, -1.65, 1.34, 2.96]) {
    plate(x, 0.38, -0.24, 0.11, 0.7, 1.04, C.frame);
    plate(x, 0.055, -0.24, 0.26, 0.09, 1.21, C.ink);
  }
  plate(0, 0.34, -0.74, 6.06, 0.12, 0.12, C.tin);
  plate(0, -0.045, 0, 43, 0.08, 40, 0x788482);
  for (const x of [-3.12, -1.55, 1.21, 3.12]) {
    plate(x, 1, -0.87, 0.025, 0.11, 1.2, C.tin);
  }
  // Low plinth, chamfered-looking edge band and rubber feet across the three bays.
  plate(0, 0.782, 0.638, 6.39, 0.018, 0.028, 0x788982);
  for (const x of [-2.67, -0.17, 2.45])
    plate(x, 0.797, 0.643, 0.57, 0.018, 0.019, 0xa56e45);
  // Acoustic panels and restrained rear-wall workstation identifiers.
  for (let i = -11; i <= 11; i++) {
    plate(
      i * 0.43,
      1.86,
      -2.16,
      0.385,
      2.84,
      0.11,
      i % 3 === 0 ? 0x718481 : 0x637a77
    );
  }
  for (const x of [-3.2, -1.11, 1.05, 3.2]) {
    plate(x, 1.93, -2.047, 0.035, 2.6, 0.07, C.frame);
    plate(x, 1.93, -2.002, 0.013, 2.5, 0.022, 0xd3dcd0);
  }
  for (const x of [-2.16, 0, 2.13]) {
    plate(x, 2.38, -2.035, 1.76, 0.035, 0.055, 0xc9cdba);
    plate(x, 1.78, -2.025, 1.89, 0.73, 0.08, 0x42585a);
  }
  plate(0, 3.31, -2.01, 10, 0.035, 0.08, 0xc2cfc2);
  label(-2.16, 2.22, -2.07, 1.7, 0.17, "01  /  ACQUISITION");
  label(0.04, 2.22, -2.07, 1.65, 0.17, "02  /  TRANSPORT");
  label(2.13, 2.22, -2.07, 1.67, 0.17, "03  /  PLAYOUT");
  // Shoulder camera: mounting column, rails, lens rings, eyepiece, carry handle.
  const cam = slots.cam;
  drum(cam, 0.985, -0.15, 0.48, 0.06, 0.48, C.frame);
  drum(cam, 1.15, -0.15, 0.1, 0.31, 0.1, C.tin);
  plate(cam, 1.49, -0.13, 0.51, 0.36, 0.51, C.ink);
  plate(cam - 0.19, 1.52, -0.12, 0.16, 0.27, 0.35, C.frame);
  for (let i = 0; i < 5; i++)
    drum(
      cam,
      1.5,
      0.15 + 0.055 * i,
      0.31 + (i === 4 ? 0.06 : 0),
      0.056,
      0.31 + (i === 4 ? 0.06 : 0),
      i % 2 ? C.ink : C.frame,
      true
    );
  drum(cam, 1.5, 0.42, 0.24, 0.012, 0.24, 0x375e64, true);
  plate(cam, 1.78, -0.12, 0.07, 0.07, 0.36, C.ink);
  for (const z of [-0.26, 0.01]) plate(cam, 1.72, z, 0.07, 0.12, 0.06, C.frame);
  plate(cam - 0.2, 1.65, -0.26, 0.14, 0.12, 0.18, C.dark);
  plate(cam + 0.16, 1.56, 0.136, 0.048, 0.033, 0.018, C.red);
  // Optical coating, barrel rails, padded shoulder shelf and flip-out monitor.
  drum(cam, 1.5, 0.435, 0.18, 0.016, 0.18, 0x214455, true);
  for (let i = 0; i < 20; i++) {
    const angle = (i * Math.PI) / 10;
    part(
      cam + 0.155 * Math.cos(angle),
      1.5 + 0.155 * Math.sin(angle),
      0.32,
      0.018,
      0.018,
      0.085,
      C.ink,
      box,
      [0, 0, angle]
    );
  }
  for (const dx of [-0.222, 0.222])
    plate(cam + dx, 1.5, -0.34, 0.055, 0.28, 0.23, C.frame);
  drum(cam - 0.045, 1.545, 0.447, 0.044, 0.006, 0.044, 0x9bcbd2, true);
  for (const dx of [-0.14, 0.14])
    drum(cam + dx, 1.299, 0.02, 0.032, 0.57, 0.032, C.tin, true);
  plate(cam, 1.266, -0.19, 0.49, 0.07, 0.38, C.frame);
  plate(cam + 0.275, 1.75, -0.14, 0.31, 0.19, 0.04, C.ink);
  panel(cam + 0.275, 1.75, -0.113, 0.268, 0.15, bars());
  for (let k = 0; k < 4; k++)
    drum(cam - 0.2 + k * 0.057, 1.38, 0.139, 0.034, 0.014, 0.034, C.tin, true);
  // Microphone: base, upright, grille and cradle. Encoder/switch/router have distinct front panels.
  const mic = slots.mic;
  drum(mic, 0.995, -0.16, 0.37, 0.07, 0.37, C.frame);
  drum(mic, 1.19, -0.16, 0.05, 0.34, 0.05, C.tin);
  drum(mic, 1.48, -0.16, 0.16, 0.34, 0.16, C.ink);
  part(mic, 1.67, -0.16, 0.2, 0.24, 0.2, C.tin, sphere);
  for (let i = 0; i < 6; i++)
    drum(mic, 1.6 + i * 0.023, -0.16, 0.19, 0.009, 0.19, C.frame);
  for (const side of [-1, 1])
    plate(mic + 0.12 * side, 1.44, -0.16, 0.025, 0.23, 0.045, C.tin);
  for (let k = 0; k < 18; k++) {
    const angle = (k * Math.PI) / 9;
    part(
      mic + 0.088 * Math.cos(angle),
      1.65,
      -0.16 + 0.088 * Math.sin(angle),
      0.009,
      0.14,
      0.009,
      C.ink
    );
  }
  drum(mic, 1.36, -0.16, 0.275, 0.025, 0.275, C.frame);
  for (const [id, w, h] of [
    ["enc", 0.84, 0.29],
    ["sw", 0.82, 0.19],
    ["rt", 0.78, 0.24],
    ["srv", 0.66, 0.52],
  ]) {
    const x = slots[id],
      y = 0.96 + h / 2;
    plate(x, y, -0.2, w, h, 0.58, id === "enc" ? C.tin : C.ink);
    plate(x, y, 0.101, w - 0.035, h - 0.025, 0.024, C.frame);
    for (let j = 0; j < 8; j++)
      plate(
        x - w * 0.39 + j * 0.062,
        0.967 + h,
        -0.2,
        0.023,
        0.008,
        0.29,
        C.dark
      );
    for (const sign of [-1, 1]) {
      plate(
        x + sign * (w / 2 - 0.012),
        y,
        0.127,
        0.047,
        h * 0.94,
        0.035,
        C.tin
      );
      for (const yy of [-1, 1])
        drum(
          x + sign * (w / 2 - 0.012),
          y + yy * h * 0.32,
          0.149,
          0.021,
          0.008,
          0.021,
          C.ink,
          true
        );
    }
    label(
      x,
      y + h * 0.28,
      0.151,
      Math.min(0.29, w * 0.44),
      0.041,
      {
        enc: "AV  /  ENCODE",
        sw: "GbE  /  SWITCH",
        rt: "WAN  /  ROUTER",
        srv: "MEDIA  /  NODE",
      }[id],
      "#ede8d2",
      "#26383d"
    );
    if (id === "enc") {
      panel(
        x - 0.12,
        y,
        0.12,
        0.3,
        0.13,
        board(256, 90, (q) => {
          q.fillStyle = "#101e24";
          q.fillRect(0, 0, 256, 90);
          q.fillStyle = "#8dd9c0";
          q.font = "32px monospace";
          q.fillText("AVC  HD", 15, 59);
        })
      );
      drum(x + 0.24, y, 0.137, 0.11, 0.047, 0.11, C.tin, true);
    }
    if (id === "sw")
      for (let j = 0; j < 6; j++) {
        plate(x - 0.31 + 0.12 * j, y, 0.124, 0.087, 0.074, 0.015, C.dark);
        plate(
          x - 0.32 + 0.12 * j,
          y + 0.056,
          0.125,
          0.02,
          0.012,
          0.018,
          C.teal
        );
      }
    if (id === "rt")
      for (const side of [-1, 1]) {
        drum(x + side * 0.26, 1.43, -0.4, 0.034, 0.51, 0.034, C.frame);
        plate(x + side * 0.15, y, 0.129, 0.16, 0.039, 0.018, C.dark);
      }
    if (id === "srv")
      for (let j = 0; j < 4; j++) {
        plate(x, y - 0.16 + j * 0.1, 0.127, 0.51, 0.066, 0.028, C.tin);
        plate(x + 0.19, y - 0.16 + j * 0.1, 0.15, 0.038, 0.019, 0.018, C.teal);
      }
  }
  const rx = slots.rx;
  // Confidence monitor control row and tally, separate from the live programme image.
  for (let k = 0; k < 5; k++)
    drum(rx + 0.12 + 0.07 * k, 1.247, -0.143, 0.024, 0.011, 0.024, C.tin, true);
  plate(rx - 0.41, 1.247, -0.143, 0.04, 0.012, 0.012, C.teal);
  plate(rx, 0.99, -0.19, 0.64, 0.06, 0.38, C.frame);
  plate(rx, 1.14, -0.2, 0.1, 0.28, 0.07, C.tin);
  plate(rx, 1.55, -0.19, 1.05, 0.64, 0.08, C.dark);
  const screen = panel(rx, 1.56, -0.142, 0.97, 0.53, bars(true)),
    offTex = screen.material.map,
    onTex = bars();
  for (const [id, , code] of devices) {
    const x = slots[id];
    label(x, 0.867, 0.678, 0.66, 0.083, code);
    deviceTargets[id] = target(
      "device:" + id,
      v(x, 1.29, -0.15),
      id === "rx" ? 1 : 0.61,
      0.6,
      0.58
    );
  }
  // Equipment footprints anchor the models to the worktop.
  const shade = board(128, 128, (q, W, H) => {
    const g = q.createRadialGradient(W / 2, H / 2, 3, W / 2, H / 2, W / 2);
    g.addColorStop(0, "rgba(12,22,20,.55)");
    g.addColorStop(1, "rgba(12,22,20,0)");
    q.fillStyle = g;
    q.fillRect(0, 0, W, H);
  });
  const shadowMat = new T.MeshBasicMaterial({
    map: shade,
    transparent: true,
    depthWrite: false,
  });
  for (const [id] of devices) {
    const m = new T.Mesh(new T.PlaneGeometry(1.05, 0.88), shadowMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set(slots[id], 0.955, -0.14);
    world.add(m);
  }
  // Rear routing diagram, capture reference and platform status are functional work-bay displays.
  const rail = -1.97;
  const overview = board(768, 216, (q, W, H) => {
    q.fillStyle = "#182a30";
    q.fillRect(0, 0, W, H);
    q.strokeStyle = "#37534e";
    q.lineWidth = 1;
    for (let x = 0; x < W; x += 26) {
      q.beginPath();
      q.moveTo(x, 0);
      q.lineTo(x, H);
      q.stroke();
    }
    for (let y = 0; y < H; y += 25) {
      q.beginPath();
      q.moveTo(0, y);
      q.lineTo(W, y);
      q.stroke();
    }
    q.fillStyle = "#c4d8cc";
    q.font = "bold 24px monospace";
    q.fillText("BROADCAST   /   ROUTING REFERENCE", 23, 36);
    ["CAP", "ENC", "LAN", "WAN", "RX"].forEach((w, i) => {
      const x = 69 + i * 155;
      q.strokeStyle = "#8cb9a8";
      q.lineWidth = 4;
      if (i < 4) {
        q.beginPath();
        q.moveTo(x + 12, 108);
        q.lineTo(x + 143, 108);
        q.stroke();
      }
      q.strokeRect(x - 13, 95, 26, 26);
      q.font = "20px monospace";
      q.fillText(w, x - 20, 165);
    });
  });
  panel(-0.05, 1.77, rail, 2, 0.52, overview);
  panel(-2.12, 1.77, rail, 1.04, 0.56, onTex);
  const returnMonitor = panel(2.13, 1.77, rail, 1.04, 0.56, offTex);
  const byDevice = {},
    stripLabels = [];
  for (const c of cables) {
    (byDevice[c.from] ??= []).push([c, "out"]);
    (byDevice[c.to] ??= []).push([c, "in"]);
  }
  for (const [id, ends] of Object.entries(byDevice))
    ends.forEach(([c, side], i) => {
      const x = slots[id] + (i - (ends.length - 1) / 2) * 0.25,
        y = 1.055,
        z = 0.55;
      plate(x, y, 0.48, 0.21, 0.195, 0.14, C.frame);
      plate(x, y, 0.555, 0.145, 0.125, 0.021, C.tin);
      plate(x, y, 0.569, 0.097, 0.085, 0.015, C.dark);
      if (c.type === "SDI" || c.type === "XLR") {
        drum(x, y, 0.582, 0.13, 0.025, 0.13, C.tin, true);
        drum(x, y, 0.599, 0.092, 0.014, 0.092, C.dark, true);
        if (c.type === "XLR")
          for (const [dx, dy] of [
            [-0.023, 0.012],
            [0.023, 0.012],
            [0, -0.022],
          ])
            drum(x + dx, y + dy, 0.612, 0.014, 0.009, 0.014, C.tin, true);
      } else {
        plate(x, y + 0.028, 0.581, 0.055, 0.03, 0.012, C.dark);
        for (let pin = 0; pin < 5; pin++)
          plate(
            x - 0.032 + pin * 0.016,
            y - 0.023,
            0.583,
            0.006,
            0.026,
            0.007,
            0xc99b57
          );
      }
      stripLabels.push({
        x,
        y: y + 0.13,
        text: c.type + " " + (side === "in" ? "IN" : "OUT"),
      });
      if (side === "out") anchors[c.id] = v(x, y, 0.59);
      else {
        ports[c.in] = v(x, y, 0.625);
        target("port:" + c.in, ports[c.in], 0.155, 0.145, 0.012);
      }
    });
  const rows = stripLabels.length;
  const stripTexture = board(256, 64 * rows, (q, w, h) => {
    q.fillStyle = "#233337";
    q.fillRect(0, 0, w, h);
    q.fillStyle = "#f9ecd9";
    q.font = "bold 35px monospace";
    q.textAlign = "center";
    q.textBaseline = "middle";
    stripLabels.forEach((tag, i) => q.fillText(tag.text, w / 2, i * 64 + 32));
  });
  const positions = [],
    texcoords = [],
    indices = [];
  stripLabels.forEach(({ x, y }, i) => {
    const l = x - 0.1125,
      r = x + 0.1125,
      b = y - 0.024,
      t = y + 0.024,
      z = 0.556;
    positions.push(l, b, z, r, b, z, r, t, z, l, t, z);
    const hi = 1 - i / rows,
      lo = 1 - (i + 1) / rows;
    texcoords.push(0, lo, 1, lo, 1, hi, 0, hi);
    const k = 4 * i;
    indices.push(k, k + 1, k + 2, k, k + 2, k + 3);
  });
  const stripGeometry = new T.BufferGeometry();
  stripGeometry.setAttribute(
    "position",
    new T.Float32BufferAttribute(positions, 3)
  );
  stripGeometry.setAttribute("uv", new T.Float32BufferAttribute(texcoords, 2));
  stripGeometry.setIndex(indices);
  world.add(
    new T.Mesh(stripGeometry, new T.MeshBasicMaterial({ map: stripTexture }))
  );
  const plugMat = mat(C.amber),
    plugGeom = new T.BoxGeometry(0.105, 0.094, 0.16);
  for (const c of cables) {
    const p = new T.Mesh(plugGeom, plugMat);
    world.add(p);
    plugs[c.id] = p;
    p.userData.id = "plug:" + c.id;
    targets.unshift(p);
    const collar = new T.Mesh(
      new T.BoxGeometry(0.115, 0.105, 0.037),
      mat(C.ink)
    );
    collar.position.z = 0.046;
    p.add(collar);
    const geometry = new T.BufferGeometry();
    const line = new T.Mesh(
      geometry,
      mat(c.type === "LAN" ? 0x336e6b : 0x505f59)
    );
    world.add(line);
    paths[c.id] = line;
    const bead = new T.Mesh(
      sphere,
      new T.MeshBasicMaterial({ color: 0x75f5ce })
    );
    bead.scale.setScalar(0.046);
    world.add(bead);
    flow[c.id] = bead;
  }
  for (const b of batches.values()) {
    const m = new T.InstancedMesh(b.geo, b.m, b.arr.length);
    b.arr.forEach((a, i) => m.setMatrixAt(i, a));
    world.add(m);
  }
  scene.add(new T.HemisphereLight(0xf7ffef, 0x7a8178, 2));
  const key = new T.DirectionalLight(0xffead1, 2.5);
  key.position.set(-3, 6, 3);
  scene.add(key);
  const fill = new T.DirectionalLight(0xbcdff2, 1.1);
  fill.position.set(4, 3, -2);
  scene.add(fill);
  const ring = new T.Mesh(
    new T.TorusGeometry(0.116, 0.009, 6, 28),
    new T.MeshBasicMaterial({ color: 0xffbb56 })
  );
  world.add(ring);
  ring.visible = false;
  function home(c) {
    return current.links[c.id]
      ? ports[current.links[c.id]].clone()
      : anchors[c.id].clone().add(v(0, -0.22, 0.18));
  }
  function path(c) {
    const lineCheck = paths[c.id],
      ep = plugs[c.id].position;
    if (lineCheck.userData.end?.equals(ep)) return;
    lineCheck.userData.end = ep.clone();
    const a = anchors[c.id],
      b = plugs[c.id].position,
      curve = new T.CubicBezierCurve3(
        a,
        a.clone().add(v(0, -0.32, 0.38)),
        b.clone().add(v(0, -0.33, 0.27)),
        b
      );
    const line = paths[c.id];
    line.geometry.dispose();
    line.geometry = new T.TubeGeometry(curve, 18, 0.016, 6, false);
    line.userData.curve = curve;
  }
  function sync(s) {
    current = s;
    const g = signal(s);
    screen.material.map = g.rx ? onTex : offTex;
    returnMonitor.material.map = screen.material.map;
    for (const c of cables) {
      if (held?.id !== c.id) plugs[c.id].position.copy(home(c));
      path(c);
      flow[c.id].visible =
        view === "signal" && s.links[c.id] === c.in && g[c.from];
    }
  }
  function frame() {
    if (xrSession) return;
    const aspect = canvas.clientWidth / canvas.clientHeight;
    const distance =
      Math.max(
        4.9,
        6.95 / (2 * Math.tan(T.MathUtils.degToRad(16.5)) * aspect)
      ) * zoom;
    camera.aspect = aspect;
    camera.position.set(
      aim.x + Math.sin(yaw) * distance,
      aim.y + distance * 0.38,
      aim.z + Math.cos(yaw) * distance
    );
    camera.lookAt(aim);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }
  function resize() {
    renderer.setSize(canvas.clientWidth, canvas.clientHeight, false);
    frame();
  }
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  function pick() {
    const hits = ray.intersectObjects(targets, false);
    return hits[0]?.object.userData.id ?? "";
  }
  function pointer(e) {
    const b = canvas.getBoundingClientRect();
    uv.set(
      ((e.clientX - b.left) / b.width) * 2 - 1,
      1 - ((e.clientY - b.top) / b.height) * 2
    );
    ray.setFromCamera(uv, camera);
  }
  function nearest(p) {
    let id = "",
      d = Infinity;
    for (const [key, pos] of Object.entries(ports)) {
      const n = p.distanceTo(pos);
      if (n < d) {
        id = key;
        d = n;
      }
    }
    const ambiguous = Object.entries(ports).some(
      ([key, pos]) =>
        key !== id &&
        pos.distanceTo(p) <= 0.14 &&
        Math.abs(pos.distanceTo(p) - d) < 0.012
    );
    return { id, d, ambiguous };
  }
  function hold(id, point, ctrl = null, source = "desktop-drag-object") {
    if (held || !api.canAct()) return;
    const p = plugs[id];
    held = {
      id,
      start: p.position.clone(),
      offset: p.position.clone().sub(point),
      detached: false,
      source,
      ctrl,
      candidate: "",
    };
    controllerHeld = ctrl;
    if (ctrl) {
      held.local = ctrl.worldToLocal(world.localToWorld(p.position.clone()));
      held.relative = ctrl
        .getWorldQuaternion(new T.Quaternion())
        .invert()
        .multiply(p.getWorldQuaternion(new T.Quaternion()));
    }
    api.log("grab_started", { cable: id, source });
    p.material = mat(0xffc774);
    api.say("Holding " + wire(id).name + " · align with a socket");
  }
  function move(pos) {
    if (!held) return;
    const p = plugs[held.id];
    p.position.copy(pos);
    if (p.position.distanceTo(held.start) > 0.045 && !held.detached) {
      held.detached = true;
      if (current.links[held.id]) api.act({ kind: "disconnect", id: held.id });
    }
    path(wire(held.id));
    const n = nearest(pos);
    if (n.ambiguous) api.say("Between sockets · move toward one face");
    const candidate = !n.ambiguous && n.d <= 0.14 ? n.id : "";
    if (candidate !== held.candidate) {
      if (held.candidate)
        api.log("snap_candidate_exited", { target: held.candidate });
      held.candidate = candidate;
      if (candidate) {
        api.log("snap_candidate_entered", { target: candidate });
        api.say(
          candidate +
            " · " +
            (validate(current, held.id, candidate) || "Compatible socket")
        );
      }
    }
    ring.visible = !!candidate;
    if (candidate) {
      const aligned = p.quaternion.angleTo(new T.Quaternion()) <= Math.PI / 5;
      const reason =
        validate(current, held.id, candidate) ||
        (!aligned && "Rotate plug to align");
      ring.material.color.set(reason ? 0xff7359 : 0x67efbf);
      ring.position.copy(ports[candidate]);
      api.say(candidate + " · " + (reason || "Aligned · release to patch"));
    }
    if (performance.now() - lastPose >= 100 && api.allowPose()) {
      lastPose = performance.now();
      api.pose(pos.toArray(), held.id, held.source);
    }
  }
  function release(cancel = false) {
    if (!held) return;
    const h = held,
      p = plugs[h.id],
      n = nearest(p.position),
      angle = p.quaternion.angleTo(new T.Quaternion());
    held = null;
    controllerHeld = null;
    ring.visible = false;
    api.log("grab_released", {
      cable: h.id,
      cancel,
      distance_m: n.d,
      angle_rad: angle,
    });
    if (!cancel && h.detached) {
      if (!n.ambiguous && n.d <= 0.14 && angle <= Math.PI / 5)
        api.act({ kind: "connect", id: h.id, target: n.id });
      else {
        api.log("drop_outside_socket", { cable: h.id });
        api.say("Plug returned to its cable rest");
      }
    }
    p.material = plugMat;
    if (cancel) api.say("Grab cancelled");
    p.quaternion.identity();
    sync(current);
  }
  function choose(hit) {
    if (!hit || !api.canAct()) return;
    const [kind, id] = hit.split(":");
    if (api.probing() || kind === "device") {
      const d =
        kind === "device"
          ? id
          : kind === "plug"
          ? wire(id).from
          : cables.find((c) => c.in === id).to;
      api.inspect(d);
    } else if (api.condition() === "indirect") api.select(kind, id);
    else if (kind === "port") api.port(id);
  }
  canvas.onpointerdown = (e) => {
    if (xrSession) return;
    canvas.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    pointer(e);
    const hit = pick();
    if (
      hit.startsWith("plug:") &&
      api.condition() === "direct" &&
      !api.probing()
    ) {
      const id = hit.slice(5);
      plane.set(v(0, 0, 1), -plugs[id].position.z);
      ray.ray.intersectPlane(plane, cursor);
      hold(
        id,
        cursor,
        null,
        e.pointerType === "touch" ? "touch-drag-object" : "desktop-drag-object"
      );
      return;
    }
    orbit = { x: e.clientX, y: e.clientY, yaw, moved: false, hit };
  };
  canvas.onpointermove = (e) => {
    if (xrSession) return;
    pointer(e);
    if (held) {
      if (ray.ray.intersectPlane(plane, cursor)) {
        const p = cursor.clone().add(held.offset);
        if (p.distanceTo(held.start) > 0.045) {
          plane.constant = -0.625;
          ray.ray.intersectPlane(plane, cursor);
          p.copy(cursor).add(held.offset);
          p.z = 0.625;
        }
        move(p);
      }
      return;
    }
    if (orbit) {
      if (Math.abs(e.clientX - orbit.x) > 5) {
        orbit.moved = true;
        yaw = T.MathUtils.clamp(
          orbit.yaw - (e.clientX - orbit.x) * 0.004,
          -0.7,
          0.7
        );
        frame();
      }
      return;
    }
    const h = pick();
    if (h !== hover) {
      hover = h;
      canvas.style.cursor = h ? "pointer" : "grab";
      api.hover(h);
    }
  };
  canvas.onpointerup = (e) => {
    if (held) {
      release();
    } else if (orbit && !orbit.moved) choose(orbit.hit);
    orbit = null;
  };
  canvas.onpointercancel = () => {
    release(true);
    orbit = null;
  };
  function keydown(e) {
    if (xrSession) return;
    if (e.key === "Escape") {
      release(true);
      api.cancel();
      return;
    }
    if (e.key === "Home") {
      yaw = 0.04;
      zoom = 1;
      aim.set(0, 1.15, 0);
      frame();
      return;
    }
    if (e.key === "+" || e.key === "=") zoom = Math.max(0.45, zoom - 0.12);
    else if (e.key === "-") zoom = Math.min(1.4, zoom + 0.12);
    else if (e.key === "ArrowLeft") aim.x -= 0.25;
    else if (e.key === "ArrowRight") aim.x += 0.25;
    else return;
    e.preventDefault();
    frame();
  }
  canvas.addEventListener("keydown", keydown);
  // Spatial commands remain available while the immersive DOM is hidden.
  const statusBoard = board(1024, 144, (q, W, H) => {
    q.fillStyle = "#172b30";
    q.fillRect(0, 0, W, H);
  });
  const spatialReadout = panel(0, 2.31, -0.74, 3.7, 0.46, statusBoard);
  spatialReadout.visible = false;
  function tell(message) {
    api.say(message);
    const q = statusBoard.image.getContext("2d");
    q.fillStyle = "#182b30";
    q.fillRect(0, 0, 1024, 144);
    q.fillStyle = "#a4ccba";
    q.font = "23px monospace";
    q.fillText("SIGNAL PROBE  /  PATCH STATUS", 28, 41);
    q.fillStyle = "#f0f1df";
    q.font = "34px monospace";
    q.fillText(message, 28, 104, 966);
    statusBoard.needsUpdate = true;
  }
  const probeCard = panel(
    0,
    1.88,
    0.3,
    0.96,
    0.23,
    board(768, 184, () => {})
  );
  probeCard.visible = false;
  function showProbe(r) {
    probeCard.visible = true;
    probeCard.position.x = slots[r.device];
    probeCard.position.y = r.device === "cam" ? 1.89 : 1.73;
    const texture = probeCard.material.map,
      q = texture.image.getContext("2d");
    q.fillStyle = "#102b31";
    q.fillRect(0, 0, 768, 184);
    q.fillStyle = "#85e7c4";
    q.fillRect(0, 0, 12, 184);
    q.font = "bold 31px monospace";
    q.fillText(
      "SIM PROBE / " +
        r.device.toUpperCase() +
        "   REV " +
        r.revision +
        "   #" +
        r.number,
      32,
      55
    );
    q.fillStyle = "#fff4d7";
    q.font = "35px monospace";
    q.fillText(r.detail, 32, 110, 710);
    q.font = "24px monospace";
    q.fillText(
      r.headroom === null
        ? "CARRIER   " + (r.active ? "PRESENT" : "ABSENT")
        : "MARGIN   " + r.headroom.toFixed(2) + " Mb/s",
      32,
      156
    );
    texture.needsUpdate = true;
  }
  const buttons = [];
  for (const [i, word] of [
    "PROBE",
    "CONFIRM",
    "UNPLUG",
    "TEST",
    "PREV BAY",
    "NEXT BAY",
    "EXIT XR",
    "FORMAT",
    "RATE -",
    "RATE +",
    "FLOW",
    "CANCEL",
    "RECENTER",
    "RETEST",
  ].entries()) {
    const b = label(
      -2.64 + (i % 7) * 0.86,
      1.97 - Math.floor(i / 7) * 0.19,
      -0.74,
      0.77,
      0.145,
      word
    );
    b.userData.id = word;
    b.visible = false;
    buttons.push(b);
  }
  let bay = 0;
  function positionRig() {
    rig.position.set(bay * 0.68, 0, 1.07);
  }
  function controllerRay(ctrl) {
    ray.setFromXRController(ctrl);
  }
  const controllers = Array.from({ length: 2 }, (_, i) => {
    const ctrl = renderer.xr.getController(i),
      grip = renderer.xr.getControllerGrip(i);
    rig.add(ctrl, grip);
    const line = new T.Line(
      new T.BufferGeometry().setFromPoints([v(), v(0, 0, -2)]),
      new T.LineBasicMaterial({ color: 0x9fcbbb })
    );
    ctrl.add(line);
    function start() {
      if (!xrSession) return;
      controllerRay(ctrl);
      const btn = ray.intersectObjects(buttons)[0]?.object.userData.id;
      if (btn) {
        if (btn === "EXIT XR") xrSession.end();
        else if (btn === "RECENTER") {
          bay = 0;
          positionRig();
        } else if (btn.endsWith("BAY")) {
          bay = T.MathUtils.clamp(bay + (btn === "NEXT BAY" ? 1 : -1), -2, 2);
          positionRig();
        } else api.xrButton(btn);
        return;
      }
      if (api.condition() === "direct" && !api.probing()) {
        const p = world.worldToLocal(grip.getWorldPosition(v()));
        const candidates = Object.keys(plugs).sort(
          (a, b) =>
            plugs[a].position.distanceTo(p) - plugs[b].position.distanceTo(p)
        );
        const id = candidates[0],
          distance = plugs[id].position.distanceTo(p);
        if (
          distance < 0.24 &&
          plugs[candidates[1]].position.distanceTo(p) - distance < 0.025
        ) {
          tell("Between plugs · move closer to one connector");
          return;
        }
        if (distance < 0.24) {
          hold(id, p, grip, "xr-grip-object");
          return;
        }
      }
      choose(pick());
    }
    ctrl.addEventListener("selectstart", start);
    ctrl.addEventListener("selectend", () => {
      if (controllerHeld === grip) release();
    });
    ctrl.addEventListener("disconnected", () => {
      if (controllerHeld === grip) release(true);
    });
    return { ctrl, grip };
  });
  async function enter() {
    if (xrSession) return;
    const s = await navigator.xr.requestSession("immersive-vr", {
      requiredFeatures: ["local-floor"],
    });
    xrSession = s;
    release(true);
    world.scale.setScalar(0.58);
    world.position.y = 0.38;
    positionRig();
    buttons.forEach((b) => (b.visible = true));
    spatialReadout.visible = true;
    tell("Select a bay. Hold a nearby plug to patch.");
    s.addEventListener(
      "end",
      () => {
        release(true);
        xrSession = null;
        world.scale.setScalar(1);
        world.position.y = 0;
        rig.position.set(0, 0, 0);
        buttons.forEach((b) => (b.visible = false));
        spatialReadout.visible = false;
        api.xr(false);
        resize();
      },
      { once: true }
    );
    s.addEventListener("visibilitychange", () => {
      if (s.visibilityState !== "visible") release(true);
      api.log("xr_visibility", { state: s.visibilityState });
    });
    await renderer.xr.setSession(s);
    api.xr(true);
  }
  function projected(id) {
    const obj = id.startsWith("plug:")
      ? plugs[id.slice(5)]
      : targets.find((o) => o.userData.id === id);
    if (!obj) return null;
    const p = obj.getWorldPosition(v()).project(camera),
      b = canvas.getBoundingClientRect();
    return {
      x: b.x + ((p.x + 1) * b.width) / 2,
      y: b.y + ((1 - p.y) * b.height) / 2,
    };
  }
  renderer.setAnimationLoop((t) => {
    if (controllerHeld?.visible && held) {
      const g = controllerHeld;
      world.updateMatrixWorld();
      const pos = world.worldToLocal(g.localToWorld(held.local.clone()));
      plugs[held.id].quaternion.copy(
        g.getWorldQuaternion(new T.Quaternion()).multiply(held.relative)
      );
      move(pos);
    } else if (controllerHeld) release(true);
    for (const c of cables) {
      const bead = flow[c.id];
      if (bead.visible && paths[c.id].userData.curve)
        bead.position.copy(
          paths[c.id].userData.curve.getPoint(
            reduced.matches ? 0.5 : (t * 0.00045 + c.id.length * 0.12) % 1
          )
        );
    }
    renderer.render(scene, camera);
  });
  resize();
  const result = {
    sync,
    showProbe,
    clearProbe: () => {
      probeCard.visible = false;
    },
    enter,
    projected,
    tell,
    xrPoints(id) {
      const obj = id.startsWith("plug:")
        ? plugs[id.slice(5)]
        : [...targets, ...buttons].find((o) => o.userData.id === id);
      const sources = Array.from(xrSession.inputSources);
      const i = sources.findIndex((x) => x.handedness === "right");
      return {
        part: obj.getWorldPosition(v()).toArray(),
        grip: controllers[i].grip.getWorldPosition(v()).toArray(),
        rayOrigin: controllers[i].ctrl.getWorldPosition(v()).toArray(),
      };
    },
    keyLift(id) {
      hold(id, plugs[id].position.clone(), null, "keyboard-object");
    },
    keyPosition() {
      return held
        ? plugs[held.id].position
            .toArray()
            .map((x) => x.toFixed(2))
            .join(", ")
        : "Released";
    },
    keyMove(k) {
      if (!held) return false;
      if (k === "Enter") {
        release();
        return true;
      }
      if (k === "Escape") {
        release(true);
        return true;
      }
      const steps = {
        ArrowLeft: [-0.05, 0, 0],
        ArrowRight: [0.05, 0, 0],
        ArrowUp: [0, 0.05, 0],
        ArrowDown: [0, -0.05, 0],
        "[": [0, 0, -0.05],
        "]": [0, 0, 0.05],
      };
      if (!steps[k]) return false;
      move(plugs[held.id].position.clone().add(v(...steps[k])));
      return true;
    },
    cancel: () => release(true),
    setView(x) {
      view = x;
      sync(current);
    },
    focus(id) {
      if (held || xrSession) return;
      aim.x = id === "patch" ? (slots.rt + slots.srv) / 2 : id ? slots[id] : 0;
      aim.y = id === "patch" ? 1.03 : id ? 1.23 : 1.15;
      aim.z = id === "patch" ? 0.64 : id ? 0.1 : 0;
      zoom = id === "patch" ? 0.49 : id ? 0.42 : 1;
      frame();
    },
    stats: () => ({
      ...renderer.info.render,
      geometries: renderer.info.memory.geometries,
      textures: renderer.info.memory.textures,
    }),
    dispose() {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      scene.traverse((o) => {
        o.geometry?.dispose();
        o.material?.dispose?.();
      });
      reflections.dispose();
      textures.forEach((t) => t.dispose());
      renderer.dispose();
    },
  };
  liveScene = result;
  return result;
}
