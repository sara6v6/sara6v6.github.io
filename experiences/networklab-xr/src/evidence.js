// Identical settings reached in different revisions have the same content key.
export function settingsKey(s) {
  return JSON.stringify([
    Object.entries(s.links).sort(),
    s.codec,
    s.decoder,
    s.video,
    s.audio,
    s.nominal,
    s.factor,
  ]);
}
export const scenario = (a) => a.id + "/" + a.stage;
export const config = (a) => scenario(a) + "/" + a.state.revision;
export function context(a) {
  const tests = a.tests.filter((t) => t.stage === a.stage);
  const exposures = a.exposures.filter((e) => e.stage === a.stage);
  return {
    prior_tests: tests.map((t) => t.id),
    exposures: exposures.map((e) => e.id),
    timing: tests.some((t) => t.settings_key === settingsKey(a.state))
      ? "retrospective"
      : tests.length || exposures.length || a.state.revision > 0
      ? "after_evidence"
      : "pre_test",
  };
}
export function note(a, text, explanation = false) {
  const revisions = explanation ? a.explanations : a.predictions;
  const previous = revisions.findLast((p) => p.scenario_id === scenario(a));
  const n = {
    id: crypto.randomUUID(),
    replaces: previous?.id ?? null,
    scenario_id: scenario(a),
    config_id: config(a),
    text,
    ...context(a),
  };
  if (explanation)
    n.test_id = a.tests.findLast((t) => t.config_id === config(a))?.id ?? null;
  revisions.push(n);
  return n;
}
export function expose(a, kind, value) {
  const e = {
    id: crypto.randomUUID(),
    stage: a.stage,
    config_id: config(a),
    kind,
    value,
  };
  a.exposures.push(e);
  return e;
}
export function compareSettings(first, last) {
  if (!first || !last) return null;
  const changed = Object.keys(first.state).filter(
    (k) =>
      k !== "revision" &&
      (k === "links"
        ? JSON.stringify(Object.entries(first.state.links).sort()) !==
          JSON.stringify(Object.entries(last.state.links).sort())
        : first.state[k] !== last.state[k])
  );
  return {
    test_a: first.id,
    test_b: last.id,
    changed,
    single_video: changed.length === 1 && changed[0] === "video",
  };
}
