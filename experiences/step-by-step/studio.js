'use strict';

const $ = s => document.querySelector(s),
  KEY = 'step-living.v1.',
  prefsKey = KEY + 'preferences';
const defaults = {
  lang: 'en',
  size: '19',
  spacing: '1.55',
  gap:'8',
  contrast: false,
  speech: false,
  rate: '1',
  captions: true,
  motion: false,
  instructions: true
};
function read(k, fallback) {
  try {
    return JSON.parse(localStorage.getItem(k)) ?? fallback;
  } catch {
    return fallback;
  }
}
let prefs = {
    ...defaults,
    ...read(prefsKey, {})
  },
  view = 'home',
  chosen = 'health',
  active = null,
  guide = 0,
  playing = 0,
  exploreId = null,
  visibleSince = null,
  alertText = null,
  storageFailed = false;
// The centre owns the shared reading profile. Keep early local course settings readable.
const sharedPrefsKey = 'step.civic.v2.prefs';
const commonPreferences = ['contrast','speech','captions','instructions'];
const numericPreferences = ['size','spacing','gap','rate'];
const sharedPrefs = read(sharedPrefsKey, {});
for (const key of commonPreferences) {
  if (typeof sharedPrefs[key] === 'boolean') prefs[key] = sharedPrefs[key];
}
for (const key of numericPreferences) {
  if (Number.isFinite(sharedPrefs[key])) prefs[key] = String(sharedPrefs[key]);
}
if (typeof sharedPrefs.reduce === 'boolean') prefs.motion = sharedPrefs.reduce;
const T = (en, zh) => prefs.lang === 'zh' ? zh : en;
const L = p => T(...p);
const names = {
  health: ['Book a clinic visit', '预约门诊'],
  safety: ['Check an unexpected message', '核实可疑消息'],
  travel: ['Plan a local journey', '规划日常出行']
};
const desc = {
  health: ['Choose a clinic, find a time and review your booking.', '选择医院、查找时段并核对预约。'],
  safety: ['Examine a notice and verify it through a trusted channel.', '查看通知，通过可信渠道核实。'],
  travel: ['Compare routes and save one that fits your journey.', '比较路线，保存符合出行需要的方案。']
};
const modes = {
  watch: ['Watch', '观看演示'],
  guided: ['Guided practice', '引导练习'],
  independent: ['Independent practice', '自主练习']
};
const icons = {
  notice: 'M4 4h16v16H4z M7 8h10 M7 12h10 M7 16h6',
  health: 'M5 6h14v15H5z M9 6V3h6v3 M12 9v8 M8 13h8',
  safety: 'M12 2 3 6v6c0 5 5 8 9 10 4-2 9-5 9-10V6z M8 12l3 3 5-6',
  travel: 'M4 5h16v12H4z M7 17l-2 4m12-4 2 4M4 12h16M8 5v7m8-7v7'
};
function icon(k) {
  return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="' + icons[k] + '"/></svg>';
}
const clinics = [['Willow Clinic', '柳溪门诊'], ['Harbour Clinic', '港湾门诊']],
  depts = [['General Care', '全科'], ['Eye Care', '眼科']],
  times = [['Tuesday · 10:00', '周二 · 10:00'], ['Thursday · 14:00', '周四 · 14:00']];
const places = [['Library', '图书馆'], ['Market', '集市']],
  routes = [['Direct bus · 25 min · no changes', '直达公交 · 25 分钟 · 无换乘'], ['Express · 18 min · one change', '快线 · 18 分钟 · 换乘一次']];
const screenLabels = {
  home: ['Phone home', '手机主屏幕'],
  services: ['Community services', '社区服务'],
  clinic: ['Clinic appointments', '门诊预约'],
  hospital: ['Choose a clinic', '选择门诊'],
  dept: ['Choose a department', '选择科室'],
  time: ['Choose a time', '选择时段'],
  review: ['Review appointment', '核对预约'],
  messages: ['Messages', '消息'],
  notice: ['Delivery notice', '配送通知'],
  directoryHome:['Phone home','手机主屏'],
  official: ['Service directory', '服务名录'],
  verify: ['Delivery desk', '配送服务台'],
  report: ['Message options', '消息选项'],
  maps: ['Journey planner', '出行规划'],
  dest: ['Destination', '目的地'],
  routes: ['Compare routes', '比较路线'],
  trip: ['Review journey', '核对行程'],
  other: ['Community bulletin', '社区公告'],
  unsafe: ['Unverified message link', '未核实的消息链接'],
  done: ['Practice complete', '练习完成']
};
const paths = {
  health: ['home', 'services', 'clinic', 'hospital', 'dept', 'time', 'review', 'done'],
  safety: ['home', 'messages', 'notice', 'directoryHome', 'official', 'verify', 'report', 'done'],
  travel: ['home', 'maps', 'dest', 'routes', 'trip', 'done']
};
const eventsLabel = {
  task_started: ['Started', '开始任务'],
  screen_opened: ['Opened screen', '进入页面'],
  hint_requested: ['Requested help', '请求提示'],
  off_path_navigation: ['Left task route', '离开任务路径'],
  error_recovered: ['Returned to task', '返回任务路径'],
  back_navigation: ['Went back', '返回上一步'],
  target_selected: ['Made a selection', '作出选择'],
  task_completed: ['Completed', '完成任务'],
  task_abandoned: ['Left unfinished', '中止任务'],
  accessibility_preference_changed: ['Changed preference', '调整设置'],
  session_started: ['Session began', '会话开始'],
  mode_selected: ['Selected mode', '选择模式'],
  validation_feedback: ['Reviewed a mismatch', '查看不符项']
};
const resumeKey = KEY + (window === parent ? 'resume' : 'embed-resume');
const getSession = id => read(KEY + 'session.' + id, null);
function save() {
  if (!active) return;
  try {
    localStorage.setItem(KEY + 'session.' + active.id, JSON.stringify(active));
    sessionStorage.setItem(resumeKey, active.id);
  } catch {
    storageFailed = true;
  }
}
function event(type, detail = {}) {
  if (!active) return;
  active.events.push({
    actor:active.mode==='watch'?'demonstration':'learner',
    snapshot:{screen:active.screen,picks:{...active.picks},off:!!active.off,canBack:!!active.stack?.length && !active.closed},
    seq: active.events.length + 1,
    at: new Date().toISOString(),
    type,
    screen: active.screen,
    ...detail
  });
  save();
}
// Active time is a transparent, capped estimate; visible time is kept separately.
const engagementWindowMs = 60000;
let lastInteraction = null;
function markInteraction() {
  if (visibleSince === null || !active) return;
  const now = performance.now();
  if (lastInteraction !== null) active.activeMs = (active.activeMs || 0) + Math.min(engagementWindowMs, Math.max(0, now - lastInteraction));
  lastInteraction = now;
}
function clock() {
  if (visibleSince !== null && active) {
    markInteraction();
    lastInteraction = null;
    active.visibleMs += Math.max(0, performance.now() - visibleSince);
    visibleSince = null;
    save();
  }
}
function startClock() {
  if (active && !active.closed && view === 'practice' && !document.hidden && visibleSince === null) {visibleSince = performance.now(); lastInteraction = visibleSince;}
}
function stopWatch() {
  clearInterval(playing);
  playing = 0;
  if (window.speechSynthesis) window.speechSynthesis.cancel();
}
function speak(s) {
  if (prefs.speech && window.speechSynthesis) {
    speechSynthesis.cancel();
    let u = new SpeechSynthesisUtterance(s);
    u.lang = prefs.lang === 'en' ? 'en-US' : 'zh-CN';
    u.rate = Number(prefs.rate);
    speechSynthesis.speak(u);
  }
}
function launch(mode) {
  stopWatch();
  active = {
    schema: 1,
    id: crypto.randomUUID(),
    kind: new URLSearchParams(location.search).get('test') === '1' ? 'developer_test' : 'local_practice',
    task: chosen,
    mode,
    scenarioEdition: 2026,
    variant: chosen==='safety' && mode==='independent' ? 1 + sessions().filter(r=>r.task==='safety'&&r.mode==='independent').length%2 : mode==='independent'?1:0,
    screen: 'home',
    stack: [],
    picks: {},
    events: [],
    visibleMs: 0,
    activeMs: 0,
    closed: false,
    off: false
  };
  view = 'practice';
  guide = 0;
  alertText = null;
  event('session_started');
  event('mode_selected', {
    mode
  });
  event('task_started');
  event('screen_opened');
  startClock();
  render(true);
}
function move(to) {
  const a = active;
  let off = !paths[a.task].includes(to);
  if (!a.off && off) event('off_path_navigation', {
    to
  });
  if (a.off && !off) event('error_recovered', {
    to
  });
  a.off = off;
  a.stack.push(a.screen);
  a.screen = to;
  guide = 0;
  alertText = null;
  event('screen_opened');
  render(true);
}
function back() {
  if (!active.stack.length) return;
  let to = active.stack.pop();
  event('back_navigation', {
    to
  });
  if (active.off && paths[active.task].includes(to)) event('error_recovered', {
    to
  });
  active.off = !paths[active.task].includes(to);
  active.screen = to;
  guide = 0;
  alertText = null;
  event('screen_opened');
  render(true);
}
function goal(a = active) {
  const v = a.variant;
  if (extra[a.task]) return extraGoal(a);
  if (a.task === 'health') return [clinics[v], depts[v], times[v]].map(L).join(' / ');
  if (a.task === 'travel') return L(places[v]) + ' · ' + (v ? T('fastest route', '用时最短') : T('no changes', '无需换乘'));
  return T('Compare the parcel notice with an independent directory record and decide what to do.','将包裹通知与独立名录记录进行比对，然后决定如何处理。');
}
function correct() {
  let a = active,
    p = a.picks,
    v = a.variant;
  if (extra[a.task]) return extraCorrect(a);
  return a.task === 'health' ? p.hospital === v && p.dept === v && p.time === v : a.task === 'travel' ? p.dest === v && p.routes === v : p.verified === 1;
}
function complete() {
  if (!active || active.closed) return;
  if (!correct()) {
    alertText = ['Your choices differ from the task. Check the details below and change a selection.', '所选内容与任务不同。请核对下方详情并修改。'];
    event('validation_feedback');
    render();
    $('#notice').textContent = L(alertText);
    return;
  }
  clock();
  active.closed = true;
  move('done');
  event('task_completed');
  stopWatch();
  render(true);
}
function leave() {
  clock();
  stopWatch();
  if (active && !active.closed) {
    event('task_abandoned');
    active.closed = true;
    save();
  }
  active = null;
  try {
    sessionStorage.removeItem(resumeKey);
  } catch {}
  view = 'home';
  render(true);
}
const btn = (action, label, cls = '') => '<button class="' + cls + '" data-act="' + action + '">' + label + '</button>';
const opt = (action, label) => btn(action, label + ' <span aria-hidden="true">›</span>', 'option');
function actionFor() {
  let a = active,
    s = a.screen,
    p = paths[a.task],
    next = p[p.indexOf(s) + 1];
  if (a.off) return 'back';
  if (extra[a.task]) return extraNext(a);
  if (['hospital', 'dept', 'time', 'dest', 'routes'].includes(s)) return 'pick:' + s + ':' + a.variant;
  if(a.task==='safety'&&s==='notice')return 'go:directoryHome';
  if(a.task==='safety'&&s==='directoryHome')return 'go:official';
  if(s==='report' && a.task==='safety')return ['disposition:report','disposition:keep','disposition:defer'][a.variant];
  if (s === 'verify') return 'verified';
  if (next === 'done') return 'finish';
  return 'go:' + next;
}
function actionName() {
  const a = actionFor(),
    s = active.screen;
  if (a.startsWith('adjust:')) {
    let b = [...document.querySelectorAll('[data-act]')].find(b => b.dataset.act === a);
    if (b) return b.textContent;
    return T('Adjust the service details', '调整服务选项');
  }
  if(a.startsWith('disposition:'))return L(dispositions[a.split(':')[1]]);
  if (a === 'keep')return T('Keep verified reminder','保留已核实提醒');
  if (a === 'back') return T('Back', '返回');
  if (a === 'verified') return T('Return to message options', '返回消息选项');
  if (a === 'finish') return active.task === 'safety' ? T('Report this notice', '举报此通知') : T('Confirm', '确认');
  if (a.startsWith('pick:')) return L({
    hospital: clinics,
    dept: depts,
    time: times,
    dest: places,
    routes
  }[s][active.variant]);
  return L(screenLabels[a.slice(3)] || screenLabels.home);
}
function hintText() {
  if (guide === 1) return goal();
  if (guide === 2 && ['review', 'trip'].includes(active.screen)) return T('Read each line against your brief. Open the line you want to change.', '逐行对照任务要求，点开需要更改的那一行。');
  if (guide === 2 && active.screen === 'notice') return T('Who supplied the payment route? Find a source independent of the sender.', '缴费入口是谁提供的？试着找一个独立于发送者的核实渠道。');
  if (guide === 2 && active.screen === 'routes') return T('Compare the number of changes as well as the journey time.', '同时比较换乘次数和用时。');
  if (guide === 2) return active.off ? T('Use Back to leave this service.', '使用返回离开此服务。') : T('Compare this screen with the next part of your task. You can revisit any earlier choice.', '对照任务要求查看当前页面，可返回修改之前的选择。');
  return T('Choose ', '请选择「') + actionName() + (prefs.lang === 'zh' ? '」。' : '.');
}
function options(list, key) {
  return list.map((x, i) => opt('pick:' + key + ':' + i, L(x))).join('');
}
const tile = (to, task, label) => '<button class="appTile" data-act="go:' + to + '"><span class="stamp">' + icon(task) + '</span>' + label + '</button>';
const dispositions={keep:['Keep this notice','保留通知'],report:['Report a conflict','举报冲突'],defer:['Set aside and check later','暂缓并稍后核实']};
function phone(a = active, readOnly = false) {
  let s = a.screen,
    p = a.picks,
    v = a.variant,
    h = '';
  switch (s) {
    case 'home':
      if (extra[a.task]) {
        h = '<div class="phoneArt"><img alt="" src="street.svg"></div><div class="appTiles">' + tile(a.task, a.task, L(extra[a.task].service)) + tile('other', 'notice', L(screenLabels.other)) + '</div>';
        break;
      }
      h = '<div class="phoneArt"><img alt="" src="street.svg"></div><div class="appTiles">' + tile('services', 'health', L(screenLabels.services)) + tile('messages', 'safety', L(screenLabels.messages)) + tile('maps', 'travel', L(screenLabels.maps)) + tile('other', 'notice', L(screenLabels.other)) + '</div>';
      break;
    case 'services':
      h = opt('go:clinic', L(screenLabels.clinic)) + opt('go:other', L(screenLabels.other));
      break;
    case 'clinic':
      h = '<img class="clinicArt" src="street.svg" alt=""><p>' + T('Community outpatient services', '社区门诊服务') + '</p>' + opt('go:hospital', T('Book a visit', '预约就诊'));
      break;
    case 'time':
      h = '<div class="schedule">' + times.map((t, i) => '<button data-act="pick:time:' + i + '"><span>' + L(t).split(' · ')[0] + '</span><strong>' + L(t).split(' · ')[1] + '</strong></button>').join('') + '</div>';
      break;
    case 'routes':
      h = courseGraphic('travel',1)+'<p>'+T('Schematic connections · fictional routes','连接示意 · 虚构线路')+'</p><div class="routeList">' + routes.map((r, i) => '<button data-act="pick:routes:' + i + '"><span class="lineMap" aria-hidden="true"><i></i><i></i>' + (i ? '<b>⇄</b>' : '') + '<i></i></span>' + L(r) + '</button>').join('') + '</div>';
      break;
    case 'hospital':
    case 'dept':
    case 'dest':
      h = options({
        hospital: clinics,
        dept: depts,
        time: times,
        dest: places,
        routes
      }[s], s);
      break;
    case 'review':
    case 'trip':
      {
        let keys = s === 'review' ? ['hospital', 'dept', 'time'] : ['dest', 'routes'];
        h = keys.map(k => opt('go:' + k, L({
          hospital: clinics,
          dept: depts,
          time: times,
          dest: places,
          routes
        }[k][p[k]] || ['Choose', '请选择']) + ' · ' + T('Change', '修改'))).join('') + btn('finish', T('Confirm', '确认'), 'primary');
        break;
      }
    case 'messages':
      h = opt('go:notice', L(screenLabels.notice)) + opt('go:other', L(screenLabels.other));
      break;
    case 'notice':
      h = '<p class="message">' + (v && a.scenarioEdition ? T('Your parcel is ready at North Desk until Friday. No payment is requested.','包裹已到北服务台，可在周五前领取。无需缴费。') : v ? T('Parcel redelivery failed. Pay a fee today to arrange another delivery.', '包裹二次配送失败。请于今日缴费重新安排配送。') : T('A parcel is on hold. Pay a holding fee today to release it.', '包裹正在暂存。请在今天缴纳保管费领取。')) + '</p>' + (v&&a.scenarioEdition?'':opt('go:unsafe', T('View payment request', '查看缴费请求'))) + opt('go:directoryHome', T('Leave message · Phone home', '离开消息 · 返回手机主屏'));
      break;
    case 'unsafe':
      h = '<p>' + T('This request came from the message sender. You can check with the delivery desk separately.', '此请求来自消息发送方。可通过独立的配送服务台核实。') + '</p>' + btn('back', T('Return to message', '返回消息'));
      break;
    case 'directoryHome': h='<div class="appTiles">'+tile('official','notice',L(screenLabels.official))+tile('messages','safety',L(screenLabels.messages))+'</div>';break;
    case 'official':
      h = opt('go:verify', L(screenLabels.verify)) + opt('go:other', L(screenLabels.other));
      break;
    case 'verify':
      h = '<p>' + (v===2 ? T('Parcel record · lookup pending · desk and deadline unavailable.','包裹记录 · 待更新 · 暂无服务台及期限信息。') : a.scenarioEdition && v ? T('Parcel record · North Desk · available until Friday · no fee.','包裹记录 · 北服务台 · 周五前可领取 · 无需缴费。') : T('Delivery desk record: no fee is due for this practice parcel.', '配送服务台记录：此练习包裹无需缴费。')) + '</p>' + opt('verified', T('Return to message options', '返回消息选项'));
      break;
    case 'report':
      h=Object.entries(dispositions).map(([k,p])=>btn('disposition:'+k,L(p))).join('');
      break;
    case 'maps':
      h = opt('go:dest', T('Find a destination', '查找目的地')) + opt('go:other', L(screenLabels.other));
      break;
    case 'other':
      h = '<p>' + T('The neighbourhood library is open on Saturday.', '社区图书馆周六开放。') + '</p>' + btn('back', T('Back to previous screen', '返回上一屏'));
      break;
    case 'done':
      h = '<div class="receipt"><b>' + T('Practice record', '练习记录') + '</b><p>' + goal(a) + '</p>' + T('Saved on this device.', '已保存在本设备。') + '</div>' + btn('home', T('Choose another task', '选择其他任务')) + btn('explore', T('View my path', '查看操作路径'));
      break;
  }
  if (extra[a.task] && [a.task, a.task + 'Work', a.task + 'Review'].includes(s)) h = extraView(a);
  if (a.off && ['services', 'maps', 'messages'].includes(s)) {
    h = '<p>' + T('This service is available in a different practice. Return to the phone to continue your current task.', '这项服务属于另一项练习，可返回手机主屏继续当前任务。') + '</p>' + btn('back', T('Return to phone', '返回手机'));
  }
  return '<div class="device"><div class="bar"><span>' + T('Neighbourhood phone', '社区模拟手机') + '</span><span>' + T('Simulation', '模拟') + '</span></div><article><h2 tabindex="-1" id="screen">' + L(screenLabels[s]) + '</h2>' + (!readOnly && alertText ? '<p role="alert" class="hint">' + L(alertText) + '</p>' : '') + h + '</article>' + (a.stack.length && !a.closed ? '<div class="bar">' + btn('back', T('← Back', '← 返回')) + '</div>' : '') + '</div>';
}
function explanation(){const u=curriculum[active.task];if(!u)return actionName();if(active.task==='safety'){return L(active.screen==='notice'?u[2]:active.screen==='verify'?u[5].slice(2):active.screen==='directoryHome'?u[4].slice(2):u[3].slice(2))}
 const position=paths[active.task].indexOf(active.screen);return L(u[position<2?3:position<4?4:5].slice(2))}
function watchControls() {
  return '<div class="row">' + btn('watchplay', playing ? T('Pause', '暂停') : T('Play steps', '播放步骤')) + btn('watchnext', T('Next step', '下一步')) + btn('watchrestart', T('Replay', '重新观看')) + '</div>' + (prefs.captions ? '<p class="hint">' + explanation() + ' · ' + actionName() + '</p>' : '');
}
function shortOpen(k) {
  return '<button aria-label="' + T('Open ', '进入') + L(names[k]) + '" data-act="task:' + k + '">' + T('Open practice →', '进入练习 →') + '</button>';
}
function home() {
  return '<section class="hero"><div><p class="eyebrow">' + T('Everyday digital practice', '数字生活练习') + '</p><h1>' + T('Step by Step', '一步一步') + '</h1><p>' + T('Digital confidence, one everyday task at a time.', '从一件日常小事开始，自在使用数字服务。') + '</p></div><img src="street.svg" alt=""></section><h2>' + T('What would you like to practise?', '今天想练习什么？') + '</h2><ul class="tasks">' + ['health', 'safety', 'travel'].map(k => '<li><span class="stamp">' + icon(k) + '</span><div><h3>' + L(names[k]) + '</h3><p>' + L(desc[k]) + '</p></div>' + shortOpen(k) + '</li>').join('') + '</ul><details><summary>' + T('The seven original curriculum areas', '原课程的七个生活领域') + '</summary><p>' + T('Shopping, food, home, travel, health, learning and scam prevention. Four more short practice activities are available below.', '衣、食、住、行、医、学及防诈。以下还有四项简短的情境练习。') + '</p><ul class="tasks">' + Object.keys(extra).map(k => '<li><span class="stamp">' + icon(k) + '</span><div><h3>' + L(names[k]) + '</h3><p>' + L(desc[k]) + '</p></div>' + shortOpen(k) + '</li>').join('') + '</ul></details>';
}
function media() {
  if (!['health', 'safety', 'travel'].includes(chosen)) return '';
  return '<details class="film"><summary>' + T('Watch a recorded walkthrough', '观看操作录屏') + '</summary><p>' + T('2026 simulation with English and Chinese captions.', '2026 年模拟操作，提供中英文字幕。') + '</p><video controls playsinline preload="none" poster="media/' + chosen + '.jpg" src="media/' + chosen + '.mp4"><track kind="subtitles" src="media/' + chosen + '-en.vtt" srclang="en" label="English" ' + (prefs.lang === 'en' ? 'default' : '') + '><track kind="subtitles" src="media/' + chosen + '-zh.vtt" srclang="zh" label="简体中文" ' + (prefs.lang === 'zh' ? 'default' : '') + '></video></details>';
}
let lessonStep=0;
function teachingCourse(){
 const u=curriculum[chosen],part=u[3+lessonStep];
 return '<div class="courseHeader"><div><p class="eyebrow">'+T('Everyday learning studio','日常学习空间')+'</p><h1>'+L(names[chosen])+'</h1><p>'+L(u[0])+'</p></div><div class="courseAim"><b>'+T('Your learning goal','学习目标')+'</b><p>'+L(u[1])+'</p></div></div><section class="fieldLesson"><div class="learningPlate">'+courseGraphic(chosen,lessonStep)+'<h2>'+L(part)+'</h2><p>'+T(part[2],part[3])+'</p></div><div><h2>'+T('Read the service','读懂服务')+'</h2><p>'+L(u[2])+'</p><div class="learningStops">'+u.slice(3,6).map((pair,i)=>'<button aria-pressed="'+(i===lessonStep)+'" data-act="concept:'+i+'"><b>0'+(i+1)+'</b> '+L(pair)+'</button>').join('')+'</div><details><summary>'+L(u[6])+'</summary><p>'+T(u[6][2],u[6][3])+'</p></details></div></section><section><h2>'+T('Put it into practice','动手练习')+'</h2><p>'+T('Choose a demonstration, ask for support as you practise, or try a changed task yourself. All services and records are fictional.','可选择观看演示、带着提示练习或独立完成变化后的任务。所有服务和记录均为虚构。')+'</p><div class="row">'+Object.keys(modes).map(m=>btn('mode:'+m,L(modes[m]),m==='guided'?'primary':'')).join('')+'</div></section><details><summary>'+T('Takeaway guide','操作指南')+'</summary>'+guideContent()+'</details>'+(['safety','travel'].includes(chosen)?'<p><a href="guide-'+chosen+'-'+prefs.lang+'.html">'+T('Illustrated learner guide','图解操作指南')+'</a></p>':'')+media();
}
function guideContent(){const u=curriculum[chosen];return '<article class="printGuide"><h2>'+L(names[chosen])+'</h2><p>'+L(u[1])+'</p><ol>'+u.slice(3,6).map(p=>'<li><strong>'+L(p)+'</strong><p>'+T(p[2],p[3])+'</p></li>').join('')+'</ol><p>'+L(u[6])+' '+T(u[6][2],u[6][3])+'</p>'+btn('print',T('Print guide','打印指南'))+'</article>'}
function courseGraphic(task,stage){
 const motifs={safety:['M15 28h76v49H15zm0 0 38 28 38-28','M120 50h31m-12-10 12 10-12 10','M180 24h63v54h-63zm10 16h40m-40 13h26'],travel:['M12 70h70l30-40h52l38 40h46','M55 70h43l30-20h34l30 20','M154 28v24'],shop:['M24 30h48l-4 41H28z','M102 49h30m-15-15v30','M160 22h69v57h-69zm12 17h42m-42 16h30'],meal:['M15 48h66q-6 34-33 34T15 48z','M112 67q-13-30 13-42 15 27-13 42z','M163 28h71v50h-71zm14 17h42'],living:['M15 20h70v59H15zm12 18h44m-44 16h28','M108 42h27m-27 12h27','M158 20h72v59h-72zm12 18h44m-44 16h28'],study:['M15 30q19-8 38 2 17-9 35-2v44q-20-7-35 0-18-8-38 0zm38 2v41','M110 48h28m-9-9 9 9-9 9','M167 21h61v58h-61zm14 0v32l9-7 9 7V21']};
 return '<svg aria-hidden="true" viewBox="0 0 260 100"><rect width="260" height="100" rx="4" fill="#e7eff3"/>'+motifs[task].map((d,i)=>'<path d="'+d+'" stroke="'+(i===stage?'#0c4f72':'#7395a5')+'" stroke-width="'+(i===stage?4:2)+'" fill="none" stroke-linejoin="round"/>').join('')+'</svg>';
}
function select() {
  if(curriculum[chosen])return teachingCourse();
  return '<p class="eyebrow">' + T('Practice studio', '练习空间') + '</p><h1>' + L(names[chosen]) + '</h1><p>' + L(desc[chosen]) + '</p><p>' + T('The services and records are fictional. You can leave or go back at any point.', '所有服务和记录均为虚构，可随时退出或返回。') + '</p><div class="row">' + Object.keys(modes).map(m => btn('mode:' + m, L(modes[m]), m === 'guided' ? 'primary' : '')).join('') + '</div><details><summary>' + T('Practising with someone?', '两人一起练习？') + '</summary><p>' + T('Let the learner hold the device. Ask what they expect to happen before offering a clue. At the end, invite them to explain how to change a choice.', '让学习者自己操作。提供线索前，先询问他们预计会发生什么。完成后，请他们讲解如何修改选择。') + '</p></details>' + media() + btn('home', T('← All tasks', '← 全部任务'));
}
function practice() {
  return '<div class="workspace"><aside><p class="eyebrow">' + L(modes[active.mode]) + '</p><h1>' + L(names[active.task]) + '</h1><div class="receipt"><b>' + T('Your task', '本次任务') + '</b><p>' + goal() + '</p></div>' + (active.closed ? '' : active.mode === 'watch' ? watchControls() : (prefs.instructions && active.mode === 'guided' ? '<p>' + T('Start on the phone. Use Back whenever you want to revisit a choice.', '从手机主屏开始，可随时返回修改选择。') + '</p>' : '') + btn('readgoal', T('Read task aloud', '朗读任务')) + ' ' + btn('hint', guide === 3 ? T('Read clue again', '重读提示') : T('Get a clue', '获取提示')) + (guide ? '<p class="hint">' + guide + ' / 3 · ' + hintText() + '</p>' : '')) + (!active.closed ? '<p>' + btn('exit', T('Leave practice', '离开练习')) + '</p>' : '') + '</aside>' + phone() + '</div>';
}
/* Four short 2026 activities extend the seven-domain historical curriculum.
   Each uses the same session, hint, navigation and completion contracts. */
const extra = {
  shop: {
    name: ['Edit a shopping basket', '修改购物篮'],
    desc: ['Adjust the number of bags and check the basket before collection.', '调整购物袋数量，核对后保存自提清单。'],
    service: ['Local shop', '社区商店'],
    work: ['Basket', '购物篮'],
    review: ['Collection list', '自提清单'],
    goals: [['Prepare one reusable bag for collection.', '准备一个可自提的环保袋。'], ['Prepare two reusable bags for collection.', '准备两个可自提的环保袋。']]
  },
  meal: {
    name: ['Adapt a lunch order', '调整午餐订单'],
    desc: ['Check the ingredients and change a soup order before saving it.', '查看配料，修改汤品后保存午餐单。'],
    service: ['Lunch counter', '午餐柜台'],
    work: ['Soup options', '汤品选项'],
    review: ['Meal ticket', '取餐单'],
    goals: [['Save vegetable soup without croutons.', '保存一份不加面包丁的蔬菜汤。'], ['Save tomato soup without croutons.', '保存一份不加面包丁的番茄汤。']]
  },
  living: {
    name: ['Check a household statement', '核对生活账单'],
    desc: ['Look up a dated household statement and match it to the notice.', '查找对应日期的生活账单并与通知核对。'],
    service: ['Household desk', '生活服务台'],
    work: ['Statement archive', '账单档案'],
    review: ['Statement check', '账单核对'],
    goals: [['Find the April water statement and flag a duplicate notice.', '找到四月水费账单，标记重复通知。'], ['Find the May water statement and flag a duplicate notice.', '找到五月水费账单，标记重复通知。']]
  },
  study: {
    name: ['Save a lesson for later', '保存稍后学习的课程'],
    desc: ['Browse a library, preview a lesson and bookmark your place.', '浏览课程库，预览并收藏课程。'],
    service: ['Learning library', '学习资源库'],
    work: ['Lesson shelf', '课程书架'],
    review: ['Saved place', '学习书签'],
    goals: [['Bookmark the reading lesson at the second page.', '将阅读课第二页存为书签。'], ['Bookmark the audio lesson at the second page.', '将音频课第二页存为书签。']]
  }
};
for (const [k, c] of Object.entries(extra)) {
  names[k] = c.name;
  desc[k] = c.desc;
  paths[k] = ['home', k, k + 'Work', k + 'Review', 'done'];
  screenLabels[k] = c.service;
  screenLabels[k + 'Work'] = c.work;
  screenLabels[k + 'Review'] = c.review;
}
Object.assign(icons, {
  shop: 'M3 5h3l2 11h11l2-8H7 M9 20h2m6 0h2',
  meal: 'M3 11h18c0 10-18 10-18 0z M8 4v4m5-5v5m5-5v5',
  living: 'M2 11l10-8 10 8 M5 10v11h14V10 M10 21v-6h4v6',
  study: 'M3 4l9 3 9-3v15l-9 3-9-3z M12 7v15'
});
function extraGoal(a) {
  return L(extra[a.task].goals[a.variant]);
}
function extraCorrect(a) {
  let p = a.picks,
    v = a.variant;
  return {
    shop: p.qty === v + 1,
    meal: (p.soup ?? 0) === v && p.plain === 1,
    living: (p.month ?? 0) === v && p.flag === 1,
    study: (p.lesson ?? 0) === v && p.page === 1
  }[a.task];
}
function extraView(a) {
  let k = a.task,
    c = extra[k],
    s = a.screen,
    p = a.picks;
  if (s === k) return '<p>' + L(c.desc) + '</p>' + opt('go:' + k + 'Work', L(c.work)) + opt('go:other', L(screenLabels.other));
  let qty = p.qty || 0,
    month = p.month || 0,
    lesson = p.lesson || 0,
    page = p.page || 0,
    soup = p.soup || 0;
  const soups = [['Vegetable soup', '蔬菜汤'], ['Tomato soup', '番茄汤']],
    months = [['April', '四月'], ['May', '五月']],
    lessons = [['Reading settings', '阅读设置'], ['Audio controls', '音频设置']];
  const modify = (key, n, label) => btn('adjust:' + key + ':' + n, label);
  let h = '',
    receipt = '';
  if (k === 'shop') {
    receipt = T('Reusable bag', '环保袋') + ' × ' + qty;
    h = '<p>' + receipt + '</p><div class="row">' + modify('qty', Math.max(0, qty - 1), T('Remove one', '减少一个')) + modify('qty', Math.min(6, qty + 1), T('Add one', '增加一个')) + '</div>';
  }
  if (k === 'meal') {
    receipt = L(soups[soup]) + ' · ' + (p.plain ? T('no croutons', '不加面包丁') : T('with croutons', '加面包丁'));
    h = soups.map((x, i) => modify('soup', i, L(x))).join(' ') + '<p>' + T('Ingredients: vegetables or tomato, broth; croutons are optional.', '配料：蔬菜或番茄、汤底。面包丁可选。') + '</p>' + modify('plain', p.plain ? 0 : 1, p.plain ? T('Add croutons', '加入面包丁') : T('Remove croutons', '去掉面包丁'));
  }
  if (k === 'living') {
    receipt = L(months[month]) + ' · ' + (p.flag ? T('Duplicate flagged', '已标记重复') : T('Unmarked', '未标记'));
    h = months.map((x, i) => modify('month', i, L(x))).join(' ') + '<div class="receipt">' + L(months[month]) + ' · ' + T('Water service', '供水服务') + '<p>' + T('Statement and reminder have the same reference: ', '账单和提醒的编号相同：') + (month ? 'W-05' : 'W-04') + '</p></div>' + modify('flag', p.flag ? 0 : 1, p.flag ? T('Undo flag', '撤销标记') : T('Flag duplicate notice', '标记重复通知'));
  }
  if (k === 'study') {
    let slides = [[['Open reading settings.', '打开阅读设置。'], ['Choose a comfortable text size.', '选择舒适的字号。']], [['Open audio settings.', '打开音频设置。'], ['Move the speech rate control.', '调节朗读语速。']]];
    receipt = L(lessons[lesson]) + ' · ' + T('Page ', '页 ') + (page + 1);
    h = lessons.map((x, i) => modify('lesson', i, L(x))).join(' ') + '<blockquote>' + L(slides[lesson][page]) + '</blockquote>' + modify('page', page ? 0 : 1, page ? T('Previous page', '上一页') : T('Next page', '下一页'));
  }
  if (s === k + 'Review') return '<div class="receipt">' + receipt + '</div>' + opt('go:' + k + 'Work', T('Make a change', '修改')) + btn('finish', T('Confirm', '确认'), 'primary');
  return h + '<p aria-live="polite">' + receipt + '</p>' + opt('go:' + k + 'Review', L(c.review));
}
function extraNext(a) {
  let k = a.task,
    p = a.picks,
    v = a.variant;
  if (a.screen === 'home') return 'go:' + k;
  if (a.screen === k) return 'go:' + k + 'Work';
  if (a.screen === k + 'Review') return 'finish';
  if (a.off) return 'back';
  if (!extraCorrect(a)) {
    if (k === 'shop') return 'adjust:qty:' + ((p.qty || 0) < v + 1 ? (p.qty || 0) + 1 : (p.qty || 0) - 1);
    if (k === 'meal') return (p.soup || 0) !== v ? 'adjust:soup:' + v : 'adjust:plain:1';
    if (k === 'living') return (p.month || 0) !== v ? 'adjust:month:' + v : 'adjust:flag:1';
    if (k === 'study') return (p.lesson || 0) !== v ? 'adjust:lesson:' + v : 'adjust:page:1';
  }
  return 'go:' + k + 'Review';
}
function sessions() {
  try {
    return Object.keys(localStorage).filter(k => k.startsWith(KEY + 'session.')).map(k => read(k, null)).filter(a => a?.schema === 1 && Array.isArray(a.events)).sort((a, b) => b.events[0].at.localeCompare(a.events[0].at));
  } catch {
    return [];
  }
}
function metrics(a) {
  let count = t => a.events.filter(e => e.type === t).length;
  return {
    completed: count('task_completed') > 0,
    explicit: a.events.some(e => e.type === 'hint_requested' && e.level === 3),
    off: count('off_path_navigation'),
    recover: count('error_recovered'),
    hints: count('hint_requested'),
    visibleSeconds: Math.round(a.visibleMs / 1000),
    activeSeconds: Number.isFinite(a.activeMs) ? Math.round(a.activeMs / 1000) : null,
    changedBriefCompleted: a.mode === 'independent' && count('task_completed') === 1
  };
}
let replayIndex=-1;
function replayScreen(attempt, event) {
  const state = event.snapshot;
  if (!state || !Object.hasOwn(screenLabels, state.screen)) {
    return '<p>'+T('This older event contains no screen snapshot.', '这条较早的事件没有保存界面快照。')+'</p>';
  }
  const model = {task:attempt.task, variant:attempt.variant, scenarioEdition:attempt.scenarioEdition,
    screen:state.screen, picks:state.picks, off:state.off, closed:state.screen==='done',
    stack:state.canBack ? ['previous'] : []};
  const preview=document.createElement('template');
  preview.innerHTML=phone(model,true);
  for (const control of preview.content.querySelectorAll('button')) {
    const label=document.createElement('span');
    label.className='recordedControl '+control.className;
    label.append(...control.childNodes);
    control.replaceWith(label);
  }
  for (const node of preview.content.querySelectorAll('[tabindex],[id],[aria-live]')) {
    node.removeAttribute('tabindex'); node.removeAttribute('id'); node.removeAttribute('aria-live');
  }
  return '<figure class="recordedScreen"><figcaption>'+T('Recorded service screen · read only','已记录的服务界面 · 只读')+'</figcaption>'+preview.innerHTML+'</figure>';
}

function sessionTrace(a){
 const idx=Math.min(a.events.length-1,replayIndex<0?a.events.length-1:replayIndex),ev=a.events[idx];
 let screens=a.events.filter(e=>e.type==='screen_opened');
 return '<nav class="pathRibbon" aria-label="'+T('Recorded screens','已访问页面')+'">'+screens.map(e=>btn('replay:'+ (e.seq-1),L(screenLabels[e.screen]))).join(' → ')+'</nav><label>'+T('Explore an event','选择事件')+' <input type="range" id="eventRange" min="0" max="'+(a.events.length-1)+'" value="'+idx+'"></label><section class="eventProof"><small>'+T('Event','事件')+' '+ev.seq+' / '+a.events.length+'</small><h3>'+L(screenLabels[ev.screen])+'</h3><p>'+L(eventsLabel[ev.type])+(ev.level?' · '+ev.level:'')+'</p>'+replayScreen(a,ev)+'<details><summary>'+T('Recorded details','记录详情')+'</summary><pre>'+JSON.stringify(ev,null,2).replaceAll('<','&lt;')+'</pre></details></section>';
}
function explorer() {
  const all = sessions(),
    a = all.find(x => x.id === exploreId) || all[0];
  if (!a) return '<h1>' + T('Learning path', '学习路径') + '</h1><p>' + T('A practice task will create your first local record.', '完成一次练习后可在此查看本机记录。') + '</p>' + btn('home', T('Open practice', '进入练习'));
  exploreId = a.id;
  let m = metrics(a);
  return (active && !active.closed ? btn('resume', T('← Resume task', '← 继续任务')) : '') + '<p class="eyebrow">' + T('Learning path explorer', '学习路径分析') + '</p><h1>' + L(names[a.task]) + '</h1><label>' + T('Local session', '本机会话') + ' <select id="history">' + all.map(x => '<option value="' + x.id + '" ' + (x.id === a.id ? 'selected' : '') + '>' + L(names[x.task]) + ' · ' + L(modes[x.mode]) + ' · ' + x.events[0].at.replace("T", " ").slice(0, 19) + '</option>').join('') + '</select></label><p>' + T('Practice on this device', '本机练习') + ' · ' + (a.kind === 'developer_test' ? T('Developer test session', '开发测试会话') : T('Local practice session', '本机练习会话')) + '</p><div class="metrics">' + [[T('Outcome', '结果'), L(window.Evidence.label(a))], [T('Help requests', '请求提示'), m.hints], [T('Departures / returns', '偏离 / 返回'), m.off + ' / ' + m.recover], [T('Changed brief completed', '完成变式任务'), a.mode !== 'independent' ? T('Different mode', '其他模式') : m.changedBriefCompleted ? T('Completed', '已完成') : T('Unfinished', '未完成')], [T('Visible task time', '任务可见时间'), m.visibleSeconds + ' s'], [T('Active-time estimate', '活跃时长估计'), m.activeSeconds === null ? '—' : m.activeSeconds + ' s']].map(v => '<div><b>' + v[0] + '</b><br>' + v[1] + '</div>').join('') + '</div><h2>' + T('Recorded path', '实际操作路径') + '</h2>' + sessionTrace(a) + '<div class="row">' + btn('json', T('Download JSON', '下载 JSON')) + btn('csv', T('Download CSV', '下载 CSV')) + btn('home', T('All tasks', '全部任务')) + '</div>';
}
const settingNames = {
  size: ['Text size', '字号'],
  gap: ['Control spacing', '控件间距'],
  spacing: ['Line spacing', '行距'],
  contrast: ['High contrast', '高对比度'],
  speech: ['Read instructions aloud', '朗读操作提示'],
  rate: ['Speech and demonstration speed', '朗读及演示速度'],
  captions: ['Show demonstration captions', '显示演示字幕'],
  motion: ['Reduce motion', '减少动效'],
  instructions: ['Show guided instructions', '显示引导说明'],
  lang: ['Language', '语言']
};
function settings() {
  let rows = '';
  for (const [key, opts] of Object.entries({
    size: [...new Set(['18', '19', '22', '26', '36', prefs.size])].sort((a,b)=>a-b),
    gap: ['8','14','20'],
    spacing: ['1.55', '1.8', '2'],
    contrast: null,
    speech: null,
    rate: ['0.75', '1', '1.25'],
    captions: null,
    motion: null,
    instructions: null
  })) {
    rows += '<label>' + L(settingNames[key]) + (opts ? '<select data-pref="' + key + '">' + opts.map(v => '<option ' + (prefs[key] === v ? 'selected' : '') + '>' + v + '</option>').join('') + '</select>' : '<input type="checkbox" data-pref="' + key + '" ' + (prefs[key] ? 'checked' : '') + '>') + '</label>';
  }
  $('#preferencesContent').innerHTML = '<h2 id="prefTitle">' + T('Reading and support', '阅读与辅助') + '</h2>' + rows + '<p>' + T('Speech depends on the voices installed on this device. Written instructions remain available.', '朗读效果取决于设备已安装的语音，可随时阅读文字说明。') + '</p>' + btn('resetprefs', T('Reset settings', '恢复默认设置')) + ' ' + btn('closeprefs', T('Done', '完成'), 'primary');
}
function render(focus = false) {
  document.documentElement.lang = prefs.lang === 'zh' ? 'zh-Hans' : 'en';
  document.documentElement.style.fontSize = prefs.size + 'px';
  document.body.style.lineHeight = prefs.spacing;
  document.body.style.setProperty('--control-gap',prefs.gap+'px');
  document.body.classList.toggle('contrast', prefs.contrast);
  document.body.dataset.reduceMotion = String(prefs.motion || matchMedia('(prefers-reduced-motion: reduce)').matches);
  document.querySelector('.skip').textContent = T('Skip to practice', '跳至练习');
  $('#courseHome').textContent = T('← Learning centre','← 学习中心');
  $('#language').textContent = T('中文', 'English');
  $('#settings').textContent = T('Reading settings', '阅读设置');
  $('#case').textContent = T('← Portfolio case study', '← 作品集案例');
  $('#research').textContent = T('Learning path explorer', '学习路径分析');
  $('#main').innerHTML = {
    home,
    select,
    practice,
    explorer
  }[view]() + (storageFailed ? '<p role="alert">' + T('Storage is unavailable. Progress will last for this visit only.', '本地存储不可用，进度仅在本次访问中保留。') + '</p>' : '');
  if (focus) {
    ($('#screen') || $('#main')).focus({
      preventScroll: true
    });
  }
}
function download(ext) {
  let a = getSession(exploreId);
  if (!a) return;
  const cols = ['seq', 'at', 'type', 'screen', 'to', 'key', 'choice', 'level', 'preference', 'value'];
  let data = ext === 'json' ? JSON.stringify(a, null, 2) : [cols.join(','), ...a.events.map(e => cols.map(k => JSON.stringify(String(e[k] ?? ''))).join(','))].join('\r\n');
  let url = URL.createObjectURL(new Blob([data], {
      type: ext === 'json' ? 'application/json' : 'text/csv;charset=utf-8'
    })),
    el = document.createElement('a');
  el.href = url;
  el.download = 'step-' + a.id + '.' + ext;
  el.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
function act(action) {
  let [op, key, value] = action.split(':');
  switch (op) {
    case 'replay':replayIndex=Number(key);render();document.querySelector('#eventRange')?.focus();break;
    case 'concept': lessonStep=Number(key);render();document.querySelector('[data-act="concept:'+key+'"]').focus();break;
    case 'print': window.print();break;
    case 'adjust':
      active.picks[key] = Number(value);
      event('target_selected', {
        key,
        choice: Number(value)
      });
      render();
      [...document.querySelectorAll('[data-act]')].find(b => b.dataset.act.startsWith('adjust:' + key + ':'))?.focus();
      break;
    case 'readgoal':
      if (window.speechSynthesis) {
        let u = new SpeechSynthesisUtterance(goal());
        u.lang = prefs.lang === 'en' ? 'en-US' : 'zh-CN';
        u.rate = Number(prefs.rate);
        speechSynthesis.cancel();
        speechSynthesis.speak(u);
      } else {
        $('#notice').textContent = T('Speech is unavailable. Your task is shown above.', '朗读不可用，任务要求已显示在上方。');
      }
      break;
    case 'task':
      chosen = key;lessonStep=0;
      view = 'select';
      render(true);
      break;
    case 'mode':
      launch(key);
      break;
    case 'home':
      if(!active || active.closed){location.href='index.html';break;}leave();
      break;
    case 'exit':
      if (confirm(T('Leave this practice and keep its path?', '离开本次练习并保留操作记录？'))) leave();
      break;
    case 'go':
      move(key);
      break;
    case 'back':
      back();
      break;
    case 'pick':
      active.picks[key] = Number(value);
      event('target_selected', {
        key,
        choice: Number(value)
      });
      move({
        hospital: 'dept',
        dept: 'time',
        time: 'review',
        dest: 'routes',
        routes: 'trip'
      }[key]);
      break;
    case 'verified':
      active.picks.verified = 1;
      event('target_selected', {
        key: 'verified',
        choice: 1
      });
      move('report');
      break;
    case 'disposition':{
      if(active?.closed||active?.screen!=='report')break;
      const expected=['report','keep','defer'][active.variant];
      event('target_selected',{key:'disposition',choice:key});
      if(key===expected){complete();break}
      event('validation_feedback',{category:'task_specific'});move('verify');
      alertText=['Compare the reference, request and what the directory actually establishes.','请对照编号、具体要求，以及名录实际能证明的内容。'];render();break}
    case 'recheck': alertText=['Compare the location and collection deadline again before reporting a mismatch.','举报不符信息前，请再次核实取件地点与期限。'];event('validation_feedback');move('verify');alertText=['Check the location and collection deadline.','请核对取件地点与期限。'];render();break;
    case 'keep':if(active.task==='safety' && active.screen==='report' && active.variant===1)complete();break;
    case 'finish':
      complete();
      break;
    case 'hint':
      guide = Math.min(guide + 1, 3);
      event('hint_requested', {
        level: guide
      });
      render();
      $('#notice').textContent = hintText();
      speak(hintText());
      document.querySelector('[data-act="hint"]').focus();
      break;
    case 'watchnext':
      speak(explanation());
      act(actionFor());
      break;
    case 'watchplay':
      if (playing) stopWatch();else playing = setInterval(() => {
        if (active && !active.closed) act('watchnext');else stopWatch();
      }, 3500 / Number(prefs.rate));
      render();
      break;
    case 'watchrestart':
      clock();
      event('task_abandoned');
      active.closed = true;
      save();
      launch('watch');
      break;
    case 'explore':
      clock();
      stopWatch();
      exploreId = active?.id;
      view = 'explorer';
      render(true);
      break;
    case 'json':
    case 'csv':
      download(op);
      break;
    case 'closeprefs':
      $('#preferences').close();
      break;
    case 'resetprefs':
      prefs = {
        ...defaults,
        lang: prefs.lang
      };
      persistPrefs();
      settings();
      render();
      break;
  }
}
function persistPrefs() {
  try {
    localStorage.setItem(prefsKey, JSON.stringify(prefs));
    const shared = read(sharedPrefsKey, {});
    for (const key of numericPreferences) shared[key] = Number(prefs[key]);
    for (const key of commonPreferences) shared[key] = prefs[key];
    shared.reduce = prefs.motion;
    shared.language = prefs.lang;
    localStorage.setItem(sharedPrefsKey, JSON.stringify(shared));
  } catch {
    storageFailed = true;
  }
}
document.addEventListener('click', e => {
  markInteraction();
  let b = e.target.closest('[data-act]');
  if (b) act(b.dataset.act);
});
document.addEventListener('change', e => {
  markInteraction();
  let key = e.target.dataset.pref;
  if (key) {
    prefs[key] = e.target.type === 'checkbox' ? e.target.checked : e.target.value;
    persistPrefs();
    if (active && !active.closed) event('accessibility_preference_changed', {
      preference: key,
      value: prefs[key]
    });
    render();
  } else if (e.target.id === 'history') {
    exploreId = e.target.value;
    render();
    $('#history').focus();
  }
});
$('#language').onclick = () => {
  prefs.lang = T('zh', 'en');
  try {
    localStorage.setItem('portfolio-language', prefs.lang);
  } catch {}
  persistPrefs();
  render();
  if ($('#preferences').open) settings();
};
$('#settings').onclick = () => {
  if (playing) {
    stopWatch();
    render();
  }
  settings();
  $('#preferences').showModal();
};
$('#research').onclick = () => {
  if (view === 'practice' && !active.closed) {
    clock();
    stopWatch();
    exploreId = active.id;
    view = 'explorer';
    render(true);
  } else act('explore');
};
document.addEventListener('click', e => {
  if (e.target.closest('[data-act="resume"]')) {
    view = 'practice';
    startClock();
    render(true);
  }
});
window.addEventListener('pagehide', clock);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    clock();
    stopWatch();
  } else startClock();
});
try {
  let id = sessionStorage.getItem(resumeKey),
    a = id && getSession(id);
  if (a && !a.closed && performance.getEntriesByType('navigation')[0]?.type === 'reload') {
    active = a;
    chosen = a.task;
    view = 'practice';
    startClock();
  }
} catch {}
try {
  const globalLang = localStorage.getItem('portfolio-language');
  if (globalLang === 'en' || globalLang === 'zh') prefs.lang = globalLang;
} catch {}
window.addEventListener('message', e => {
  if (e.origin !== location.origin || e.source !== parent) return;
  if (e.data?.language === 'en' || e.data?.language === 'zh') {
    prefs.lang = e.data.language;
    persistPrefs();
    render();
  }
});
if (!active && new URLSearchParams(location.search).get('lesson') === 'health') {
  view = 'select';
  chosen = 'health';
}
render();
const legacyTask = new URLSearchParams(location.search).get('domain');
if (!active && Object.hasOwn(names, legacyTask)) { chosen = legacyTask; view = 'select'; render(); }

document.addEventListener('input',e=>{if(e.target.id==='eventRange'){replayIndex=Number(e.target.value);render();document.querySelector('#eventRange').focus()}});

const historyId=new URLSearchParams(location.search).get('attempt');
if(historyId && /^[a-f0-9-]{36}$/.test(historyId) && getSession(historyId)){exploreId=historyId;view='explorer';render()}
