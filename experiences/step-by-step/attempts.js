'use strict';

const Store = (() => {
  const prefix = 'step.civic.v2.',
    query = new URLSearchParams(location.search),
    channel = query.get('case'),
    embedded = window !== parent && /^[a-f0-9-]{36}$/.test(channel || ''),
    origin = embedded ? 'case' : 'studio',
    scope = prefix + 'resume.' + (embedded ? channel : 'studio');
  const get = (key, fallback) => {
    try {
      return JSON.parse(localStorage.getItem(key)) ?? fallback;
    } catch {
      return fallback;
    }
  };
  const put = (key, value) => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      document.getElementById('live').textContent = 'Storage unavailable / 无法保存至本机';
    }
  };
  const valid = a => a?.schema === 2 && Array.isArray(a.events) && Object.hasOwn(steps, a.screen);
  const by = id => valid(get(prefix + 'attempt.' + id, null)) ? get(prefix + 'attempt.' + id, null) : null;
  const all = () => Object.keys(localStorage).filter(k => k.startsWith(prefix + 'attempt.')).map(k => get(k, null)).filter(a=>valid(a) && (embedded ? a.channel===channel : a.source!=='case')).sort((a, b) => b.started - a.started);
  let a = null,
    running = false,
    tick = 0,
    lastInput = 0;
  const start = () => {
    if (!running && a?.status === 'open' && !document.hidden) {
      running = true;
      tick = lastInput = performance.now();
    }
  };
  const accrue = (input = false) => {
    if (!running || !a) return;
    const now = performance.now();
    a.visibleMs += Math.max(0, now - tick);
    a.activeMs += Math.max(0, Math.min(now, lastInput + 60000) - tick);
    tick = now;
    if (input) lastInput = now;
  };
  function save() {
    if (!a) return;
    put(prefix + 'attempt.' + a.id, a);
    sessionStorage.setItem(scope, a.id);
    if (embedded) parent.postMessage({
      type: 'step.attempt.v2',
      channel,
      id: a.id
    }, location.origin);
  }
  function pause() {
    accrue();
    running = false;
    save();
  }
  const snap = () => ({
    screen: a.screen,
    editing: !!a.edit,
    preferredSlot:a.preferredSlot??null,
    picks: {
      ...a.picks
    },
    hint: a.hint,
    status: a.status
  });
  function record(type, mutate = () => {}, data = {}, actor) {
    if (!a) return;
    accrue(true);
    const before = snap();
    mutate();
    const at = Date.now(),
      seq = a.events.length + 1;
    a.events.push({
      seq,
      id: a.id + '.' + seq,
      type,
      at,
      elapsedMs: Math.max(a.events.at(-1)?.elapsedMs || 0, at - a.started),
      visibleMs: Math.round(a.visibleMs),
      activeMs: Math.round(a.activeMs),
      actor: actor || (a.mode === 'watch' ? 'demonstration' : 'learner'),
      before,
      after: snap(),
      ...data
    });
    if (a.status !== 'open') running = false;
    save();
  }
  function begin(mode) {
    pause();
    const history = all().filter(r => r.mode === 'independent' && r.source === origin);
    const variant = mode === 'independent' ? 1 + history.length % 3 : 0;
    a = {
      schema: 2,
      id: crypto.randomUUID(),
      task: 'health',
      source: origin,
      channel: embedded ? channel : null,
      kind: query.get('test') === '1' ? 'developer_test' : 'local_practice',
      mode,
      variant,
      goal: [...variants[variant]],
      started: Date.now(),
      screen: 'home',
      stack: [],
      picks: {},
      status: 'open',
      hint: 0,
      events: [],
      visibleMs: 0,
      activeMs: 0,
      initialPrefs: get(prefix + (embedded ? 'exhibit.prefs.' + channel : 'prefs'), {})
    };
    start();
    record('started', () => {}, {}, 'system');
    return a;
  }
  function change(to) {
    if (!Object.hasOwn(steps, to) || a.screen === to) return;
    record('screen_opened', () => {
      a.stack.push(a.screen);
      a.screen = to;
      a.hint = 0;
    });
  }
  function back() {
    if (!a.stack.length) return;
    record('back', () => {
      a.screen = a.stack.pop();
      a.hint = 0;
    });
  }
  function pick(key, n) {
    if (a.picks[key] === n) return;
    record('selected', () => {
      const changed = a.picks[key] !== undefined;
      a.picks[key] = n;
      if (changed && key === 'clinic') delete a.picks.dept;
      if (changed && (key === 'dept' || key === 'clinic')) delete a.picks.day;
      if (!slotsFor(a.picks).includes(a.picks.time)) delete a.picks.time;
    }, {
      target: key,
      value: n
    });
  }
  function classification(r) {
    return window.Evidence.label(r);
  }
  function resume(id) {
    pause();
    a = by(id);
    if (!a) return false;
    start();
    save();
    return true;
  }
  function remove(id) {
    if (a?.id === id) {
      running = false;
      a = null;
    }
    localStorage.removeItem(prefix + 'attempt.' + id);
    if (sessionStorage.getItem(scope) === id) sessionStorage.removeItem(scope);
  }
  function exportFile(r, fmt) {
    let body = JSON.stringify(r, null, 2);
    if (fmt === 'csv') {
      const keys = ['id', 'seq', 'at', 'elapsedMs', 'actor', 'type', 'level', 'category', 'preference', 'target', 'value'];
      body = [keys.concat(['before', 'after']).join(','), ...r.events.map(e => keys.map(k => e[k] ?? '').concat([e.before.screen, e.after.screen]).join(','))].join('\n');
    }
    const u = URL.createObjectURL(new Blob([body], {
        type: fmt === 'csv' ? 'text/csv' : 'application/json'
      })),
      l = document.createElement('a');
    l.href = u;
    l.download = 'step-' + r.id + '.' + fmt;
    l.click();
    setTimeout(() => URL.revokeObjectURL(u), 1000);
  }
  window.addEventListener('pagehide', pause);
  return {
    prefix,
    get,
    put,
    all,
    by,
    begin,
    change,
    back,
    pick,
    record,
    save,
    pause,
    start,
    classification,
    resume,
    remove,
    exportFile,
    embedded,
    channel,
    origin,
    get a() {
      return a;
    },
    saved: () => by(sessionStorage.getItem(scope))
  };
})();
