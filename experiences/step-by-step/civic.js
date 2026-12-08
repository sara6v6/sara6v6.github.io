'use strict';

const $ = id => document.getElementById(id),
  params = new URLSearchParams(location.search);
const defaultPrefs = {
  language: 'en',
  size: 18,
  spacing: 1.55,
  gap: 8,
  contrast: false,
  speech: false,
  rate: 1,
  captions: true,
  reduce: false,
  instructions: true
};
const inExhibit = window !== parent && (Store.embedded || params.has('lab') || params.has('demo'));
const prefKey = Store.prefix + (inExhibit ? 'exhibit.prefs.' + (Store.channel || 'lab') : 'prefs');
let prefs = {
  ...defaultPrefs,
  ...Store.get(prefKey, {})
};
try {
  const language = localStorage.getItem('portfolio-language');
  if (language === 'en' || language === 'zh') prefs.language = language;
} catch {}
const t = (en, zh) => prefs.language === 'zh' ? zh : en,
  l = p => t(...p),
  esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  })[c]);
const shape = {
  health: 'M3 20h18M6 20V6h12v14M9 10h6m-3-3v6m-2 7v-4h4v4',
  safety: 'M12 2l8 4v5c0 6-5 9-8 11-3-2-8-5-8-11V6z M8 12l3 3 5-6',
  travel: 'M4 5h16v12H4z M6 11h12M7 17l-2 4m12-4 2 4',
  other: 'M4 4h16v16H4z M7 9h10m-10 5h7',
  history: 'M4 11a8 8 0 1 1 2 6M4 5v6h6m2-4v5l3 2',
  back: 'M15 5l-7 7 7 7',
  home: 'M2 11l10-8 10 8 M5 10v11h14V10',
  settings: 'M3 7h18M3 17h18M9 4v6m7 4v6',
  arrow: 'M5 12h14m-6-6 6 6-6 6',
  book: 'M3 4l9 3 9-3v15l-9 3-9-3z M12 7v14'
};
const icon = k => '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.7"><path d="' + shape[k] + '"/></svg>';
const mark = '<svg class="mark" viewBox="0 0 40 40" aria-hidden="true"><path fill="#193f70" d="M1 22h11V12h11V2h15v15H26v10H15v11H1z"/><path fill="#db9951" d="M23 27h15v11H23z"/></svg>';
const btn = (id, label, cls = '', attr = '') => '<button type="button" data-do="' + id + '" class="' + cls + '" ' + attr + '>' + label + '</button>';
const title = (en, zh) => '<h1 tabindex="-1" id="heading">' + t(en, zh) + '</h1>';
const modeName = m => l({
  watch: ['Watch', '观看演示'],
  guided: ['Guided practice', '引导练习'],
  independent: ['Independent practice', '自主练习']
}[m]);
let concept = 0,
  example = null;
let view = params.has('lab') ? 'lab' : params.has('lesson') ? 'course' : 'centre',
  unit = 0,
  notice = '',
  edit = false,
  timer = 0,
  selected = null,
  eventIndex = -1,
  filter = 'all',
  memory = null,
  manage = null,
  lastFocus = null;
const target = a => a.goal || variants[a.variant],
  fields = ['clinic', 'dept', 'day', 'time'],
  groups = [clinics, depts, days, times],
  names = [['Clinic', '门诊'], ['Department', '科室'], ['Day', '日期'], ['Time', '时间']];
const value = (i, n) => n == null ? '—' : i === 3 ? times[n] : l(groups[i][n]);
const brief = a => target(a).map((v, i) => value(i, v)).join(' · ');
const all = () => Store.all().filter(a => params.get('test') === '1' ? a.kind === 'developer_test' : a.kind !== 'developer_test');
const visitKey = () => Store.prefix + 'visits.' + (Store.embedded ? Store.channel + '.' : '') + (params.get('test') === '1' ? 'test' : 'practice');
function visits() {
  return Store.get(visitKey(), []);
}
let replayClock=0;
function stopReplay(){clearInterval(replayClock);replayClock=0;}
function stop() {
  clearInterval(timer);
  timer = 0;
  if (window.speechSynthesis) speechSynthesis.cancel();
}
function go(v) {
  stopReplay();
  if (view === 'phone' && v !== 'phone') {
    stop();
    Store.pause();
  }
  view = v;
  notice = '';
  render(true);
  if (v === 'phone') Store.start();
}
function say(s) {
  if (prefs.speech && window.speechSynthesis) {
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(s);
    u.lang = t('en-US', 'zh-CN');
    u.rate = Number(prefs.rate);
    speechSynthesis.speak(u);
  }
}
function serviceArt(k) {
  if (k === 'health') return '<svg class="art" viewBox="0 0 260 100" aria-hidden="true"><rect width="260" height="100" fill="#c6ded3"/><g transform="rotate(-7 130 50)"><rect x="69" y="18" width="120" height="75" rx="4" fill="#648f84"/><rect x="62" y="11" width="120" height="75" rx="4" fill="#fff9e8"/><path fill="#286a65" d="M62 11h120v17H62z"/><path fill="#e8b86c" d="M78 40h24v24H78z"/><path d="M85 52h11m-6-5v11m21-14h48m-48 14h35" stroke="#355269" stroke-width="3"/></g></svg>';
  return '<svg class="art" viewBox="0 0 260 100" aria-hidden="true">' + (k === 'safety' ? '<rect width="260" height="100" fill="#eedac7"/><path d="M51 27h123v57H51z" fill="#e5a16e"/><path d="m52 28 60 42 62-42" fill="#fff0d9" stroke="#9b643e" stroke-width="2"/><path d="m177 17 26 9v17q0 20-26 32-26-12-26-32V26z" fill="#305f60"/><path d="m164 45 8 8 17-18" fill="none" stroke="#ffefd2" stroke-width="4"/>' : '<rect width="260" height="100" fill="#d3dff0"/><g stroke="#eef4fb" stroke-width="9"><path d="M-5 18l277 69M11 102l231-108M65 0l32 100m51-100 49 100"/></g><path d="M40 75h58l31-38h86" fill="none" stroke="#25539a" stroke-width="7"/><g fill="#fff9ea" stroke="#25539a" stroke-width="3"><circle cx="40" cy="75" r="8"/><circle cx="129" cy="37" r="6"/><circle cx="215" cy="37" r="8"/></g>') + '</svg>';
}
function neighbourhoodSign(k){
  const drawings={
    shop:'<path d="M9 14h30l-2 23H12z" fill="#bad2c8"/><path d="M16 17v-5a7 7 0 0 1 14 0v5" fill="none" stroke="#315868" stroke-width="3"/>',
    meal:'<ellipse cx="24" cy="25" rx="19" ry="10" fill="#cbdde1"/><ellipse cx="24" cy="24" rx="13" ry="6" fill="#fff7dc"/><path d="M18 24q4-12 11-2l4 3" fill="#c78b53"/>',
    living:'<path d="m4 21 19-15 21 15-4 1v17H9V21" fill="#96b5ad"/><path d="M16 25h8v14h-8zM29 20h8v8h-8z" fill="#fff5d9"/>',
    study:'<path d="M4 12q11-4 20 3 10-7 20-3v23q-10-3-20 3-10-6-20-3z" fill="#bacbdc"/><path d="M24 15v23m7-25v10l4-3 4 1V11" stroke="#3c6380" fill="#edbc70"/>'
  };
  return '<svg aria-hidden="true" viewBox="0 0 48 48">'+drawings[k]+'</svg>';
}
function centre() {
  const serviceRecords=Object.keys(localStorage).filter(k=>k.startsWith('step-living.v1.session.')).map(k=>Store.get(k,null)).filter(r=>r?.schema===1 && Object.hasOwn(domains,r.task) && /^[a-f0-9-]{36}$/.test(r.id) && Array.isArray(r.events) && r.kind===(params.get('test')==='1'?'developer_test':'local_practice')).sort((a,b)=>String(b.events[0]?.at).localeCompare(String(a.events[0]?.at)));
  let records = all(),
    open = records.find(a => a.status === 'open' && a.source === 'studio');
  return '<section class="hero"><div><p class="over">' + t('Digital living · Learning centre', '数字生活 · 学习中心') + '</p>' + title('Everyday services, at your pace.', '按自己的节奏，练习数字生活。') + '<p>' + t('Learn everyday digital tasks in a practice neighbourhood. Start with a clinic visit, or choose another course below.', '在模拟社区里练习日常数字服务。从门诊预约开始，也可以选择下面的其他课程。') + '</p>' + btn('course', t('Explore the clinic lesson', '进入门诊课程') + ' →') + '</div><img src="neighbourhood.svg" alt=""></section><section><div class="sectionhead"><h2>' + t('Everyday courses', '日常课程') + '</h2></div><div class="curriculum">' + ['health', 'safety', 'travel'].map(k => '<button class="courseLink" data-do="domain:' + k + '">' + serviceArt(k) + '<b>' + l(domains[k]) + ' →</b><span>' + t(domains[k][2], domains[k][3]) + '</span></button>').join('') + '</div><div class="serviceIndex">' + ['shop', 'meal', 'living', 'study'].map(k => btn('domain:' + k, neighbourhoodSign(k)+'<span>'+l(domains[k])+'<small>'+t('Short lesson','短课')+'</small></span>')).join('') + '</div></section><section class="recordBand"><h3>' + t('Your practice on this device', '本机练习记录') + '</h3><p>' + ((records.length||serviceRecords.length) ? t('Completed activities: ', '已完成活动：') + (records.filter(a => a.status === 'complete').length+serviceRecords.filter(r=>r.events.some(e=>e.type==='task_completed')).length) : t('Your first saved path will appear here when you begin a practice.', '开始练习后，可在这里查看自己的操作路径。')) + '</p><div class="row">' + (open ? btn('resume:' + open.id, t('Continue practice', '继续练习'), 'primary') : '') + btn('analytics', t('Learning paths', '学习路径')) + btn('companion', t('Practising together', '一起练习')) + '</div>'+records.slice(0,3).map(r=>'<div class="activity">'+btn('analytics:'+r.id,modeName(r.mode)+' · '+l(Store.classification(r)))+'<time>'+new Date(r.started).toLocaleDateString(prefs.language)+'</time></div>').join('')+serviceRecords.slice(0,3).map(r=>'<div class="activity"><a href="course.html?attempt='+r.id+'">'+l(domains[r.task])+' · '+t('Review path','回看路径')+'</a></div>').join('')+'</section>';
}
function lessonVisual() {
  const labels = [['Clinic', '门诊'], ['Department', '科室'], ['Slot', '时段']],
    example = [l(clinics[0]), l(depts[0]), t('Tue 8 · 10:00', '周二 8 日 · 10:00')],
    meaning = [['The clinic is the place where the visit will happen. Check its name and neighbourhood.', '门诊是就诊地点。请核对名称和所在街区。'], ['A department is a service inside the clinic. A clinic name alone does not identify the department.', '科室是门诊内提供服务的部门。仅看门诊名称无法确认具体科室。'], ['A slot is one date and one time. Check both before saving your visit.', '时段包含一个日期和一个时间。保存前两项都要核对。']];
  return '<div class="lessonPlate"><div class="lessonTicket"><p class="over">' + t('Practice appointment', '模拟预约') + '</p>' + labels.map((x, i) => btn('concept:' + i, '<small>' + l(x) + '</small><strong>' + example[i] + '</strong>', 'ticketField', 'aria-pressed="' + (concept === i) + '"')).join('') + '</div></div><div class="conceptNote" aria-live="polite"><strong>' + l(labels[concept]) + '</strong><p>' + l(meaning[concept]) + '</p></div>';
}
function courseView() {
  if (params.has('quick')) return title('Check a draft visit','核对一笔预约草稿')+'<p>'+t('Compare a prepared booking with your brief. Change what differs and confirm. You can inspect every step afterwards.','对照任务核查预约草稿，修改不符之处后确认。完成后可以逐步回放。')+'</p>'+btn('quick',t('Open the draft','打开预约草稿'),'primary');
  const c = course[unit];
  return '<div class="titleblock">' + btn('centre', '← ' + t('Learning centre', '学习中心'), 'plain') + '<p class="over">' + t('Healthcare · Appointment skills', '医疗 · 预约技能') + '</p>' + title('Book a clinic visit', '预约一次门诊') + '</div><div class="courseGrid"><figure class="courseCover">' + lessonVisual() + '<div><h3>' + t('What you will practise', '你将练习') + '</h3><p>' + t('Find a clinic, choose a department and time, then check or change a saved visit.', '查找门诊、选择科室与时段，再核对或修改已保存的预约。') + '</p></div></figure><div><div class="chapters">' + course.map((x, i) => btn('unit:' + i, '<span class="num">0' + (i + 1) + '</span>' + l(x), 'chapter', 'aria-pressed="' + (unit === i) + '"')).join('') + '</div><article class="teaching"><h2>' + l(c) + '</h2><p>' + t(c[2], c[3]) + '</p><p>' + l(teachingNotes[unit]) + '</p><div class="row">' + btn('start:' + ['watch', 'watch', 'guided', 'independent', 'guided', 'independent'][unit], unit < 2 ? t('Open the demonstration', '进入逐步演示') : unit === 2 || unit === 4 ? t('Start guided practice', '开始引导练习') : t('Start an independent task', '开始自主任务'), 'primary') + '</div></article></div></div><div class="row spaced">' + btn('guide', t('Print-friendly guide', '可打印操作指南')) + btn('companion', t('Companion guidance', '陪练指导')) + '</div><p><a href="guide-health-'+prefs.language+'.html">'+t('Illustrated learner guide','图解操作指南')+'</a></p><details class="film"><summary>'+t('Watch the clinic visit walkthrough','观看门诊预约讲解')+'</summary><video controls playsinline preload="none" poster="media/health.jpg" src="media/health.mp4"><track default kind="subtitles" srclang="en" label="English" src="media/health-en.vtt"><track kind="subtitles" srclang="zh" label="简体中文" src="media/health-zh.vtt"></video></details>';
}
const svc = (id, k, main, sub = '') => btn(id, icon(k) + '<span>' + main + (sub ? '<small>' + sub + '</small>' : '') + '</span><span aria-hidden="true">›</span>', 'svc');
function expected(a) {
  let [c, d, day, slot] = target(a);
  if(a.screen==='review'){const i=fields.findIndex((field,j)=>a.picks[field]!==target(a)[j]);if(i>=0)return 'edit:'+['clinic','dept','date','date'][i];}
  return {
    home: 'open:entry',
    entry: 'open:clinic',
    clinic: 'clinic:' + c,
    dept: 'dept:' + d,
    date: a.picks.clinic===2 ? (a.preferredSlot===slot?'slotday:'+day:'prefer:'+slot) : a.picks.day !== day ? 'day:' + day : 'time:' + slot,
    review: 'confirm',
    other: 'back',
    history: 'back'
  }[a.screen];
}
function detail(p) {
  return fields.map((key, i) => '<dt>' + l(names[i]) + '</dt><dd>' + value(i, p[key]) + '</dd>').join('');
}
function phoneBody(a) {
  const s = a.screen,
    p = a.picks;
  let h = '';
  switch (s) {
    case 'home':
      h = '<div class="phome"><img src="clinic-print.svg" alt=""></div><div class="apps">' + btn('open:entry', icon('health') + t('Care services', '医疗服务')) + btn('open:other', icon('other') + t('Local notices', '社区公告')) + '</div>';
      break;
    case 'entry':
      h = '<img class="miniArt" src="clinic-print.svg" alt="">' + svc('open:clinic', 'health', t('Book a visit', '预约就诊'), t('Browse clinics and available slots', '浏览门诊与可约时段')) + svc('open:history', 'history', t('My visits', '我的预约'));
      break;
    case 'clinic':
      h = '<label>' + t('Search the clinic directory', '搜索门诊名录') + '<input class="search" id="clinic-search" type="search" autocomplete="off" placeholder="' + t('Clinic or neighbourhood', '门诊或街区') + '"></label><div id="clinic-results">' + clinics.map((c, i) => svc('clinic:' + i, 'health', l(c), t(c[2], c[3]))).join('') + '</div><p id="nomatch" hidden>' + t('No match. Clear the search to see all clinics.', '未找到匹配门诊。清除搜索以查看全部门诊。') + '</p>';
      break;
    case 'dept':
      h = '<p>' + value(0, p.clinic) + '</p>' + depts.map((d, i) => svc('dept:' + i, 'health', l(d))).join('');
      break;
    case 'date':
      if(p.clinic===2){
        const preferred=a.preferredSlot;
        h='<div class="calendarHead"><strong>'+l(clinics[2])+'</strong><small>'+t('Time-first booking','按时段选日期')+'</small></div><p>'+t('Choose a time to find which days offer it. Check the date on the receipt.','先选时段，再查看哪些日期可约。请在预约单上核对日期。')+'</p><div class="slots">'+times.map((v,i)=>btn('prefer:'+i,v,'choice','aria-pressed="'+(preferred===i)+'"')).join('')+'</div>';
        if(Number.isInteger(preferred))h+='<div class="days">'+days.map((d,i)=>btn('slotday:'+i,l(d),'choice',slotsFor({...p,day:i}).includes(preferred)?'':'disabled')).join('')+'</div>';
        break;
      }
      h = '<div class="calendarHead"><strong>' + t('December 2026', '2026 年 12 月') + '</strong><small>' + t('Practice calendar', '模拟日历') + '</small></div><div class="days">' + days.map((d, i) => btn('day:' + i, '<small>' + l(d).split(' ')[0] + '</small><strong>' + (8 + i) + '</strong>', 'choice', 'aria-pressed="' + (p.day === i) + '"')).join('') + '</div>' + (p.day != null ? '<strong>' + t('Available times', '可预约时段') + '</strong><div class="slots">' + times.map((v, i) => btn('time:' + i, v, 'choice', (!slotsFor(p).includes(i) ? 'disabled ' : '') + 'aria-pressed="' + (p.time === i) + '"')).join('') + '</div>' : '<p>' + t('Select a day to see its times.', '选日期后查看时段。') + '</p>');
      break;
    case 'review':
      h = '<div class="slip">' + fields.map((f, i) => '<div class="reviewline"><div><small>' + l(names[i]) + '</small><strong>' + value(i, p[f]) + '</strong></div>' + btn('edit:' + ['clinic', 'dept', 'date', 'date'][i], t('Edit', '修改'), 'plain', 'aria-label="' + t('Edit ', '修改') + l(names[i]) + '"') + '</div>').join('') + '</div>' + btn('confirm', t('Confirm visit', '确认预约'), 'primary');
      break;
    case 'done':
      h = '<div class="slip"><strong>' + t('Appointment confirmation', '预约确认单') + '</strong><dl>' + detail(p) + '</dl></div>' + btn('analytics:' + a.id, t('Explore this learning path', '探索本次学习路径'), 'primary') + ' ' + btn('visits', t('Manage visits', '管理预约'));
      break;
    case 'other':
      h = '<p>' + t('The reading room opens on Saturday. You can return to the phone to find medical services.', '阅览室周六开放。可返回手机主屏查找医疗服务。') + '</p>';
      break;
    case 'history':
      h = historyView(false);
      break;
  }
  return h;
}
function phone(a) {
  return '<div class="phone"><div class="status"><span>' + t('Practice phone', '模拟手机') + '</span><svg aria-hidden="true" viewBox="0 0 48 18"><path fill="#264459" d="M1 14h3V9H1zm5 0h3V6H6zm5 0h3V3h-3z"/><rect x="22" y="4" width="21" height="10" rx="2" fill="none" stroke="#294758"/><path fill="#294758" d="M24 6h15v6H24zm20 1h2v4h-2z"/></svg></div><div class="apphead">' + icon('health') + t('Neighbourhood Care', '社区医疗') + '</div><article><h3 tabindex="-1" id="screen">' + l(steps[a.screen]) + '</h3>' + (notice ? '<p class="alert" role="status">' + esc(notice) + '</p>' : '') + phoneBody(a) + '</article>' + (a.status === 'open' ? '<nav>' + btn('back', icon('back') + t('Back', '返回'), 'plain', !a.stack.length ? 'disabled' : '') + btn('open:home', icon('home') + t('Home', '主屏'), 'plain') + '</nav>' : '') + '</div>';
}
function hint(a) {
  if (a.hint === 1) return t('Keep the visit brief in view. Which detail are you choosing now?', '对照预约要求。你现在正在选择哪一项？');
  if (a.hint === 2) return t(steps[a.screen][2], steps[a.screen][3]);
  let action = expected(a) || '';
  if(a.screen==='review' && action.startsWith('edit:')){const i=fields.findIndex((f,j)=>a.picks[f]!==target(a)[j]);return t('Open Edit beside ','在此项目旁点修改：')+l(names[i])+' · '+value(i,target(a)[i]);}
  return t('Use the outlined control. ', '使用带轮廓标记的操作项。') + (a.screen === 'date' || a.screen === 'clinic' || a.screen === 'dept' ? brief(a) : t(steps[a.screen][2], steps[a.screen][3]));
}
function work() {
  let a = Store.a;
  let html = '<div class="bench"><aside><p class="over">' + modeName(a.mode) + '</p>' + title('Book a clinic visit', '预约一次门诊') + '<div class="brief"><strong>' + t('Visit brief', '本次预约要求') + '</strong>' + brief(a) + '</div>' + (a.status !== 'open' ? '' : a.mode === 'watch' ? '<div class="coach"><strong>' + t('Why this step matters', '为什么做这一步') + '</strong>' + (prefs.captions ? '<p>' + t(steps[a.screen][2], steps[a.screen][3]) + '</p>' : '') + '<div class="row">' + btn('watchback', t('Previous', '上一步'), '', '' + (!a.stack.length ? 'disabled' : '')) + btn('play', timer ? t('Pause', '暂停') : t('Play', '播放')) + btn('watchnext', t('Next step', '下一步'), 'primary') + btn('restart', t('Replay', '重播')) + '</div><details><summary>' + t('Check your understanding', '想一想') + '</summary><p>' + t('If the time differs, where could you fix it? Open the time row on the review slip.', '时段不符时，在哪里修改？在核对单打开时段这一行。') + '</p></details></div>' : '<div class="coach">' + (prefs.instructions && a.mode === 'guided' ? '<p>' + t('Try the phone yourself. Ask for a clue whenever you want one.', '亲自操作手机，需要时可请求提示。') + '</p>' : '') + btn('hint', a.hint ? t('More guidance', '更多指导') : t('Ask for a clue', '请求提示'), '', '' + (a.hint === 3 ? 'disabled' : '')) + (a.hint ? '<p>' + a.hint + ' / 3 · ' + hint(a) + '</p>' + btn('hidehint', t('Hide clue', '收起提示'), 'plain') : '') + '</div>') + '<div class="row">' + (Store.embedded ? btn('case-reading', t('Reading settings', '阅读设置'), 'plain') : btn('course', t('Pause and return to course', '返回课程'), 'plain')) + (a.status === 'open' ? btn('abandon', t('End attempt', '结束本次练习'), 'plain') : '') + '</div></aside>' + phone(a) + '</div>';
  if (matchMedia('(max-width:760px)').matches) {
    const tmp = document.createElement('template');
    tmp.innerHTML = html;
    const aside = tmp.content.querySelector('aside'),
      bench = tmp.content.querySelector('.bench'),
      coach = aside.querySelector('.coach'),
      actions = aside.querySelector(':scope > .row');
    if (coach) bench.append(coach);
    if (actions) bench.append(actions);
    return tmp.innerHTML;
  }
  return html;
}
function historyView(manageable) {
  let list = visits();
  return (manageable ? title('My practice visits', '我的模拟预约') : '') + '<p>' + t('Fictional appointments saved on this device.', '以下虚构预约保存在本机。') + '</p>' + (!list.length ? '<p>' + t('Your confirmed visit will appear here.', '确认后即可在这里找到预约。') + '</p>' : list.map(v => '<div class="recordrow"><div><b>' + value(0, v.picks.clinic) + '</b><p>' + value(1, v.picks.dept) + ' · ' + value(2, v.picks.day) + ' · ' + value(3, v.picks.time) + '</p></div>' + (manageable ? btn('modify:' + v.id, t('Change time', '改约')) + btn('cancel:' + v.id, t('Cancel visit', '取消预约')) : '') + '</div>').join(''));
}
function confirmVisit() {
  let a = Store.a;
  if (!a || a.status !== 'open') return;
  let mismatches = fields.map((f, i) => a.picks[f] !== target(a)[i] ? l(names[i]) : null).filter(Boolean);
  if (mismatches.length) {
    notice = t('Check these details against your brief: ', '请对照预约要求核对：') + mismatches.join(' / ');
    Store.record('review_feedback', () => {}, {
      category: 'task_specific_fields',
      fields: fields.filter((f, i) => a.picks[f] !== target(a)[i])
    });
    return;
  }
  Store.record('completed', () => {
    a.status = 'complete';
    a.screen = 'done';
  }, {category:'service_confirmation'});
  stop();
  if (a.mode !== 'watch') {
    let list = visits();
    if (!list.some(v => v.id === a.id)) {
      list.push({
        id: a.id,
        picks: {
          ...a.picks
        }
      });
      Store.put(visitKey(), list);
    }
  }
}
function begin(mode) {
  example = null;
  Store.begin(mode);
  view = 'phone';
  edit = false;
  notice = '';
  render(true);
}
function openCorrection() {
  begin('independent');
  const [clinic,dept,day,time]=target(Store.a);
  Store.record('draft_opened', () => {
    Store.a.screen='review';
    Store.a.picks={clinic,dept,day,time:slotsFor({clinic,dept,day}).find(slot=>slot!==time)};
  }, {category:'scenario_setup'}, 'system');
  render();
}
function perform(action) {
  let [op, k] = action.split(':'),
    a = Store.a;
  if (!a || a.status !== 'open') return;
  notice = '';
  if (op === 'open' || op === 'back') { edit = a.edit = false; if (op === 'open') Store.change(k); else Store.back(); }else if (op === 'edit') {
    edit = true;
    a.edit = true;
    Store.change(k);
  } else if (op === 'confirm') confirmVisit();else if (['clinic', 'dept', 'day', 'time'].includes(op)) {
    let i = Number(k);
    if (!Number.isInteger(i) || !groups[fields.indexOf(op)][i] || (op === 'time' && !slotsFor(a.picks).includes(i))) return;
    Store.pick(op, i);
    if (op !== 'day') {
      Store.change(edit && fields.every(f => a.picks[f] != null) ? 'review' : {
        clinic: 'dept',
        dept: 'date',
        time: 'review'
      }[op]);
      edit = false;
      a.edit = false;
      Store.save();
    }
  }
  if(Store.embedded && params.has('quick') && a.status==='complete'){selected=a.id;eventIndex=-1;filter='all';go('analytics');return;}
  render(true);
}
function watchNext() {
  let a = Store.a,
    action = expected(a);
  if (action) {
    perform(action);
    say(t(steps[a.screen][2], steps[a.screen][3]));
  }
}
function graph(a, idx) {
  const route = a.events.filter(e => e.before.screen !== e.after.screen);
  const nodes = [...new Set([a.events[0].before.screen, ...route.map(e => e.after.screen)])];
  const size = nodes.length,
    W = 620,
    H = Math.ceil(size / 3) * 95 + 34;
  const pos = i => ({
    x: 103 + (Math.floor(i / 3) % 2 === 0 ? i % 3 : 2 - i % 3) * 204,
    y: 47 + Math.floor(i / 3) * 95
  });
  let lines = '',
    seen = new Set();
  for (const e of route) {
    const i = nodes.indexOf(e.before.screen),
      j = nodes.indexOf(e.after.screen),
      key = i + '-' + j;
    if (seen.has(key)) continue;
    seen.add(key);
    const u = pos(i),
      v = pos(j),
      ret = j < i;
    let x = u.x,
      y = u.y,
      tx = v.x,
      ty = v.y;
    let path;
    if (u.y === v.y) {
      let sign = Math.sign(tx - x),
        jump = Math.abs(i - j) > 1 || ret;
      path = jump ? 'M' + x + ' ' + (y - 15) + ' Q' + (x + tx) / 2 + ' ' + (y - 55) + ' ' + tx + ' ' + (ty - 15) : 'M' + (x + sign * 77) + ' ' + y + ' L' + (tx - sign * 78) + ' ' + ty;
    } else {
      path = 'M' + x + ' ' + (y + Math.sign(ty - y) * 20) + ' Q' + x + ' ' + (y + ty) / 2 + ' ' + tx + ' ' + (ty - Math.sign(ty - y) * 20);
    }
    lines += '<path d="' + path + '" fill="none" stroke="' + (ret ? '#995e37' : '#476f87') + '" stroke-width="2" ' + (ret ? 'stroke-dasharray="4 3"' : '') + ' marker-end="url(#direction)"/>';
  }
  const marks = nodes.map((s, i) => {
    let {
        x,
        y
      } = pos(i),
      list = a.events.filter(e => e.after.screen === s && (e.before.screen !== s || e.type === 'started')),
      hint = a.events.filter(e => e.after.screen === s && e.type === 'hint').length,
      on = a.events[idx]?.after.screen === s;
    return '<g transform="translate(' + x + ' ' + y + ')"><rect x="-77" y="-19" width="154" height="38" rx="5" fill="' + (on ? '#1b456c' : '#edf2f5') + '" stroke="' + (on ? '#1b456c' : '#90a7b4') + '"/><text text-anchor="middle" y="5" fill="' + (on ? 'white' : '#193950') + '" font-size="14">' + l(steps[s]) + '</text><text text-anchor="middle" y="36" fill="#435e70" font-size="11">' + list.length + ' ' + t('visit(s)', '次访问') + (hint ? ' · ' + hint + ' ' + t('hint(s)', '次提示') : '') + '</text></g>';
  }).join('');
  return '<div class="graph" tabindex="0" aria-label="' + t('Recorded navigation map', '真实操作路径图') + '"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + t('Actual screen visits; dashed arrows return to earlier screens', '实际访问页面；虚线箭头返回较早页面') + '"><defs><marker id="direction" markerWidth="7" markerHeight="7" refX="5" refY="3" orient="auto"><path d="m0 0 6 3-6 3" fill="none" stroke="#456175"/></marker></defs>' + lines + marks + '</svg></div>';
}
function replaySurface(e, a) {
  if (!e) return '';
  const snapshot = {
    ...a,
    ...e.after,
    picks: {
      ...e.after.picks
    },
    stack: []
  };
  let html = snapshot.screen === 'history' ? '<p>' + t('Visit list contents were not recorded.', '历史预约列表内容未记录。') + '</p>' : phoneBody(snapshot);
  let temp = document.createElement('template');
  temp.innerHTML = html;
  temp.content.querySelectorAll('button,input').forEach(control => {
    let span = document.createElement('span');
    span.className = control.className + ' replayControl';
    span.innerHTML = control.innerHTML || esc(control.placeholder || '');
    control.replaceWith(span);
  });
  temp.content.querySelectorAll('[id]').forEach(node => node.removeAttribute('id'));
  return '<details open><summary>' + t('View this recorded service screen', '查看该事件的服务界面') + '</summary><div class="readonlyPhone"><b>' + l(steps[snapshot.screen]) + '</b>' + temp.innerHTML + '</div></details>';
}
function analytics() {
  let rows = example ? [example] : all();
  if (Store.embedded && !example) rows = rows.filter(x => x.channel === Store.channel);
  let a = rows.find(x => x.id === selected) || (selected ? null : rows[0]);
  if (!a) return title('Learning paths', '学习路径') + '<div class="recordBand"><h3>' + t('See how a visit comes together', '查看一次预约的形成过程') + '</h3><p>' + t('Open a clinic practice. Your actual choices and returns will appear here.', '进入门诊练习，这里会呈现你的真实选择和返回操作。') + '</p>' + btn('course', t('Open lesson', '进入课程')) + ' ' + btn('example', t('Inspect a recorded developer example', '查看真实开发测试示例')) + '</div>';
  selected = a.id;
  let evs = a.events.filter(e => filter === 'all' || (filter === 'nav' ? e.before.screen !== e.after.screen : filter === 'help' ? ['hint','access','review_feedback'].includes(e.type) : e.type === 'selected'));
  let e = evs.find(e => e.seq === eventIndex + 1) || evs.at(-1);
  if (e) eventIndex = e.seq - 1;
  let prefixEvents = a.events.slice(0, eventIndex + 1);
  let hints = prefixEvents.filter(e => e.type === 'hint'),
    back = prefixEvents.filter(e => e.type === 'back').length;
  return '<p class="over">' + t('Learning analytics studio', '学习过程分析') + '</p>' + title('A visit, traced', '回看一次预约') + '<label>' + t('Saved attempt', '已保存的练习') + '<select id="attempt-select" class="historyselect">' + rows.map(r => '<option value="' + r.id + '" ' + (r.id === a.id ? 'selected' : '') + '>' + modeName(r.mode) + ' · ' + new Date(r.started).toLocaleString() + ' · ' + r.id.slice(0, 5) + '</option>').join('') + '</select></label><div class="brief"><b>' + l(Store.classification(a)) + '</b><p>' + brief(a) + '</p><small>' + (a.kind === 'developer_test' ? t('Developer test', '开发测试') : a.source === 'case' ? t('Case study attempt', '案例页练习') : t('Studio practice', '平台练习')) + ' · ' + a.id.slice(0, 8) + '</small></div><div class="insights"><div><h2>' + t('Navigation map', '操作路径图') + '</h2>' + graph(a, eventIndex) + '<p>' + t('Solid arcs follow first visits. Dashed arcs return to an earlier screen.', '实线朝向后续页面，虚线返回较早访问的页面。') + '</p><div class="meta">' + [[t('Task hints', '任务提示'), hints.length], [t('Field-specific feedback','具体纠错'),prefixEvents.filter(x=>x.type==='review_feedback').length], [t('Reading adjustments','阅读设置调整'),prefixEvents.filter(x=>x.type==='access').length], [t('Back actions', '返回操作'), back], [t('Visible', '可见时长'), e?.visibleMs == null ? '—' : Math.round(e.visibleMs / 1000) + ' s'], [t('Active estimate', '活跃估计'), e?.activeMs == null ? '—' : Math.round(e.activeMs / 1000) + ' s'], [t('Elapsed to selection', '至选中事件用时'), Math.round((e?.elapsedMs || 0) / 1000) + ' s']].map(x => '<span>' + x[0] + '<strong>' + x[1] + '</strong></span>').join('') + '</div></div><div class="trace"><h2>' + t('Replay the record', '回放操作记录') + '</h2><label>' + t('Event filter', '事件筛选') + '<select id="filter">' + [['all', ['All events', '全部事件']], ['nav', ['Page changes', '切换页面']], ['help', ['Support and feedback', '支持与反馈']], ['choice', ['Choices', '选择']]].map(([k, p]) => '<option value="' + k + '" ' + (k === filter ? 'selected' : '') + '>' + l(p) + '</option>').join('') + '</select></label>' + (e ? '<label>' + t('Event', '事件') + ' ' + e.seq + ' / ' + a.events.length + '<input id="timeline" type="range" min="0" max="' + (evs.length - 1) + '" value="' + evs.indexOf(e) + '" data-indices="' + evs.map(v => v.seq - 1) + '"></label><div class="row">' + btn('prev-event', t('Previous', '上一条'), '', '' + (evs.indexOf(e) === 0 ? 'disabled' : '')) + btn('play-events', replayClock ? t('Pause replay','暂停回放') : t('Play replay','播放回放')) + btn('next-event', t('Next', '下一条'), '', '' + (evs.indexOf(e) === evs.length - 1 ? 'disabled' : '')) + '</div><section class="snapshot"><p class="over">' + t('Recorded state', '已记录的状态') + ' · +' + (e.elapsedMs / 1000).toFixed(1) + ' s</p><h3>' + l(steps[e.after.screen]) + '</h3><p>' + l(eventLabels[e.type] || [e.type, e.type]) + (e.level ? ' · ' + e.level : '') + '</p><dl>' + detail(e.after.picks) + '</dl></section>' + (e.visibleMs==null?'<p>'+t('Earlier record: per-event time estimates were not saved.','早期记录没有保存逐事件用时估计。')+'</p>':'') + replaySurface(e, a) + '<p class="timingNote">'+t('Selected event','选中事件')+' · '+(e.category || e.type)+' · '+esc(e.id.split('.').at(-1))+'</p><details><summary>' + t('Inspect this event', '查看此条事件') + '</summary><pre>' + esc(JSON.stringify(e, null, 2)) + '</pre></details>' : '<p>' + t('No matching events in this attempt.', '本次练习没有匹配的事件。') + '</p>') + '</div></div><p>'+t('Time is an estimate of visible interaction. A return can be a deliberate check. Reading tools do not count as task help.','用时仅估计页面可见时的交互。返回可能是主动核对。阅读工具不计为任务帮助。')+'</p><div class="row spaced">' + btn('export:json', 'JSON ↓') + btn('export:csv', 'CSV ↓') + (example ? btn('leave-example', t('Back to my records', '返回本机记录')) : btn('delete', t('Delete this attempt', '删除本次练习')) + btn('clear', t('Clear clinic practice data', '清除 门诊练习数据')) + (a.status === 'open' ? btn('resume:' + a.id, t('Resume this attempt', '继续本次练习')) : '') + btn('example', t('Developer example', '开发测试示例'))) + '</div>';
}
const eventLabels = {
  watch_rewind: ['Previous demonstration state', '返回演示步骤'],
  started: ['Attempt began', '开始练习'],
  screen_opened: ['Opened screen', '打开页面'],
  back: ['Returned', '返回'],
  selected: ['Selected detail', '选择项目'],
  hint: ['Requested help', '请求提示'],
  hint_hidden: ['Closed hint', '收起提示'],
  completed: ['Confirmed target', '确认目标预约'],
  abandoned: ['Ended attempt', '结束练习'],
  time_filter:['Filtered by time','按时段筛选'],
  draft_opened: ['Scenario draft opened','打开预设任务草稿'],
  review_feedback: ['Checked mismatched details', '核对不符项目'],
  access: ['Changed reading support', '调整阅读支持']
};
const prefNames = {
  size: ['Text size', '文字大小'],
  spacing: ['Line spacing', '行距'],
  gap: ['Control spacing', '操作间距'],
  contrast: ['High contrast', '高对比度'],
  speech: ['Spoken instruction', '语音讲解'],
  rate: ['Playback speed', '播放速度'],
  captions: ['Show Watch captions', '显示演示字幕'],
  reduce: ['Reduce motion', '减少动效'],
  instructions: ['Show practice instructions', '显示操作说明']
};
function prefForm(keys = Object.keys(prefNames), exhibit=false) {
  return '<div class="settings">' + keys.map(k=>[k,prefNames[k]]).map(([k, p]) => {
    let opts = {
      size: [18, 22, 26, 36],
      spacing: [1.55, 1.8, 2],
      gap: [8, 14, 20],
      rate: [0.75, 1, 1.25]
    }[k];
    if(k==='size' && !opts.includes(prefs.size)) opts=[...opts,prefs.size].sort((a,b)=>a-b);
    if(exhibit && opts && k!=='rate'){
      const sample=k==='size'?['A','A','A','A']:k==='spacing'?['≡','≡','≡']:['↔','↔','↔'];
      return '<fieldset class="scaleChoice"><legend>'+l(p)+'</legend><div>'+opts.map((v,i)=>'<label><input type="radio" name="lab-'+k+'" data-pref="'+k+'" value="'+v+'" '+(v===prefs[k]?'checked':'')+'><span><b aria-hidden="true" style="font-size:'+(1+i*.14)+'em">'+(sample[i]||sample.at(-1))+'</b>'+v+(k==='spacing'?' ×':' px')+'</span></label>').join('')+'</div></fieldset>';
    }
    return '<label>' + l(p) + (opts ? '<select data-pref="' + k + '">' + opts.map(v => '<option ' + (prefs[k] === v ? 'selected' : '') + '>' + v + '</option>').join('') + '</select>' : '<input type="checkbox" data-pref="' + k + '" ' + (prefs[k] ? 'checked' : '') + '>') + '</label>';
  }).join('') + '</div>';
}
let labPicks={clinic:0,dept:0,day:0,time:1},labField=-1,inspect=false;
function labReceipt(){
  const a={screen:'review',picks:labPicks};
  const template=document.createElement('template'); template.innerHTML=phoneBody(a);
  template.content.querySelectorAll('[data-do^="edit"]').forEach((b,i)=>b.dataset.do='labedit:'+i);
  const check=template.content.querySelector('[data-do="confirm"]');
  check.dataset.do='sample';check.id='measure';check.textContent=t('Read this receipt','查看确认单');
  return '<div class="inspection '+(inspect?'bounds':'')+'"><p class="over">'+t('Practice receipt · Reading preview','模拟预约单 · 阅读预览')+'</p>'+template.innerHTML+
    (labField<0?'':'<div class="row">'+groups[labField].map((v,i)=>btn('labvalue:'+i,value(labField,i))).join('')+'</div>')+
    '<p id="sampledetail" hidden>'+detailReceipt()+'</p></div>';
}
function detailReceipt(){return fields.map((f,i)=>value(i,labPicks[f])).join(' · ')}
function lab() {
  return title('Accessibility lab', '无障碍体验室') + '<p>'+t('Read the receipt, try changing one detail, then adjust the controls to suit your hand and eye.','先阅读预约单，试着修改一项，再调整阅读与操作方式。')+'</p><div class="labs"><div class="labTools"><h2>'+t('Read a line','阅读一行')+'</h2>'+prefForm(['size','spacing','contrast'],true)+'<h2>'+t('Reach a control','点选控件')+'</h2>'+prefForm(['gap','reduce'],true)+'<h2>'+t('Follow an explanation','跟随讲解')+'</h2>'+prefForm(['speech','rate','captions','instructions'])+'</div><div>' + labReceipt() + btn('bounds',t('Inspect touch targets','检查触控范围'),'','aria-pressed="'+inspect+'"') + '<div class="readout" id="measurements"></div><p>' + t('Use Tab and Shift+Tab to move between controls. Speech uses the voices available on your device.', '使用 Tab 或 Shift+Tab 在控件间移动。语音讲解使用本设备可用的语音。') + '</p>' + btn('resetprefs', t('Reset reading settings', '恢复默认阅读设置')) + '</div></div>';
}
function measure() {
  let n = $('measure');
  if (!n) return;
  let s = getComputedStyle(n),
    lum = c => {
      let rgb = c.match(/[\d.]+/g).slice(0, 3).map(x => {
        let f = Number(x) / 255;
        return f <= .04045 ? f / 12.92 : ((f + .055) / 1.055) ** 2.4;
      });
      return rgb[0] * .2126 + rgb[1] * .7152 + rgb[2] * .0722;
    },
    v = [lum(s.color), lum(s.backgroundColor)].sort((a, b) => b - a),
    r = n.getBoundingClientRect();
  $('measurements').textContent = t('Read this receipt button · text contrast ', '查看确认单按钮 · 文字对比度 ') + ((v[0] + .05) / (v[1] + .05)).toFixed(2) + ':1 · ' + Math.round(r.width) + ' × ' + Math.round(r.height) + ' CSS px · ' + s.fontSize + ' · ' + t('Reading width','阅读区宽度')+' '+ Math.round(n.parentElement.getBoundingClientRect().width)+' px';
  if(inspect) document.querySelectorAll('.inspection button').forEach((b,i)=>{const r=b.getBoundingClientRect(); b.dataset.bounds=(i+1)+' · '+Math.round(r.width)+'×'+Math.round(r.height)});
}
function modal(name, html) {
  lastFocus = document.activeElement;
  $('dialog').innerHTML = '<h2 id="dialog-title">' + name + '</h2>' + html + '<div class="row spaced">' + btn('close', t('Close', '关闭')) + '</div>';
  if (!$('dialog').open) $('dialog').showModal();
}
let coaching=0;
function companion() {
  modal(t('Practise alongside someone', '一起陪练'), '<p><b>'+t('The receipt shows a different time. What could you say?','确认单上的时间不符。陪练者可以怎么问？')+'</b></p><div class="row">'+[t('Wait','等待'),t('Ask','提问'),t('Point','提示')].map((label,i)=>btn('coaching:'+i,label,'','aria-pressed="'+(coaching===i)+'"')).join('')+'</div><blockquote>'+l([['Leave the phone with the learner. Allow time to compare two lines.','让学习者拿着手机，留出比较两行信息的时间。'],['Which detail would you check against your brief?','你想先对照任务核对哪一项？'],['Look for the control next to the time. Would you like to try it?','看看时间旁边的控件，你想自己试一试吗？']][coaching])+'</blockquote><ol>' + [['Let the learner hold the device. Ask which part of the brief they want to find first.', '把设备交给学习者，问他们想先找到任务中的哪项信息。'], ['Wait while they look. Ask what they expect a control to do before pointing it out.', '先等待观察，指出控件前先询问他们预期的效果。'], ['If a time differs, invite them to find an editable line. Let them make the change.', '若时段不符，请他们找到可修改的项目，自己完成改动。'], ['Try the next brief with less guidance. Invite the learner to explain how to recover.', '下一次减少提示，请学习者讲解如何撤回或修改。']].map(x => '<li>' + l(x) + '</li>').join('') + '</ol>');
}
function persistPrefs() {
  Store.put(prefKey, prefs);
  if (!inExhibit) localStorage.setItem('portfolio-language', prefs.language);
}
function render(focus = false) {
  document.documentElement.lang = t('en', 'zh-Hans');
  document.documentElement.style.fontSize = prefs.size + 'px';
  document.body.style.lineHeight = prefs.spacing;
  document.body.style.setProperty('--gap', prefs.gap + 'px');
  document.body.classList.toggle('contrast', prefs.contrast);
  document.body.dataset.reduce = prefs.reduce ? 'true' : 'false';
  $('mast').innerHTML = '<a class="brand" href="index.html">' + mark + 'Step by Step</a><nav>' + btn('centre', t('Learn', '学习'), 'plain') + btn('analytics', t('My paths', '学习路径'), 'plain') + btn('settings', icon('settings') + t('Reading', '阅读')) + btn('lang', t('中文', 'EN')) + '</nav>';
  $('main').innerHTML = {
    centre,
    course: courseView,
    phone: work,
    analytics,
    lab,
    visits: () => historyView(true)
  }[view]();
  $('foot').innerHTML = '<a href="../../projects/elderly-digital-literacy-course.html">' + t('← Portfolio case study', '← 作品集案例') + '</a>' + btn('privacy', t('Local data and privacy', '本机数据与隐私'), 'plain');
  if (view === 'phone' && Store.a.status === 'open' && (Store.a.hint === 3 || Store.a.mode === 'watch')) document.querySelector('[data-do="' + expected(Store.a) + '"]')?.classList.add('point');
  if (view === 'lab') measure();
  if (focus) {
    ($('screen') || $('heading') || $('main')).focus({
      preventScroll: true
    });
    if (view !== 'phone') window.scrollTo(0, 0);
  }
}
function act(action) {
  let [op, k] = action.split(':'),
    a = Store.a;
  if (['open', 'back', 'edit', 'confirm', 'clinic', 'dept', 'day', 'time'].includes(op)) {
    perform(action);
    return;
  }
  switch (op) {
    case 'prefer':
      if(a?.status==='open' && a.screen==='date' && a.picks.clinic===2 && times[Number(k)]){
        Store.record('time_filter',()=>a.preferredSlot=Number(k),{target:'time',value:Number(k)});render();document.querySelector('[data-do="prefer:'+k+'"]')?.focus();
      }
      break;
    case 'slotday':
      if(a?.status==='open' && a.screen==='date' && a.picks.clinic===2 && slotsFor({...a.picks,day:Number(k)}).includes(a.preferredSlot)){
        Store.pick('day',Number(k));perform('time:'+a.preferredSlot);
      }break;
    case 'domain':
      if (k !== 'health') {
        location.href = 'course.html?domain=' + k;
        return;
      }
    case 'course':
      go('course');
      break;
    case 'centre':
      if(window===parent){location.href='learning.html';break}go('centre');
      break;
    case 'concept':
      concept = Number(k);
      render();
      document.querySelector('[data-do="concept:' + k + '"]').focus();
      break;
    case 'unit':
      unit = Number(k);
      render();
      document.querySelector('[data-do="unit:' + k + '"]').focus();
      break;
    case 'start':
      stop();
      begin(k);
      break;
    case 'play-events':
      if (replayClock) stopReplay();
      else {
        if (document.querySelector('[data-do="next-event"]')?.disabled) {eventIndex = Number($('timeline').dataset.indices.split(',')[0]); render();}
        replayClock=setInterval(()=>{const b=document.querySelector('[data-do="next-event"]'); if(view!=='analytics'||!b||b.disabled){stopReplay();if(view==='analytics')render();}else b.click()}, 1050);
      }
      render(); break;
    case 'quick':
      openCorrection(); break;
    case 'watchnext':
      watchNext();
      break;
    case 'watchback':
      stop();
      if (a.screen === 'date' && a.picks.day != null) {
        Store.record('watch_rewind', () => {
          delete a.picks.day;
          delete a.picks.time;
        });
        render(true);
      } else perform('back');
      break;
    case 'restart':
      stop();
      if (a.status === 'open') Store.record('abandoned', () => a.status = 'abandoned');
      begin('watch');
      break;
    case 'play':
      if (timer) stop();else {
        say(t(steps[a.screen][2], steps[a.screen][3]));
        timer = setInterval(watchNext, 5500 / prefs.rate);
      }
      render();
      break;
    case 'hint':
      if (a.hint < 3) {
        let level = a.hint + 1;
        Store.record('hint', () => a.hint = level, {
          level, category: ['','goal','contextual','explicit'][level]
        });
        render();
        $('live').textContent = hint(a);
        say(hint(a));
        document.querySelector('[data-do="hidehint"]')?.focus();
      }
      break;
    case 'hidehint':
      Store.record('hint_hidden', () => a.hint = 0);
      render();
      document.querySelector('[data-do="hint"]').focus();
      break;
    case 'resume':
      if (Store.resume(k)) {
        edit = !!Store.a.edit;
        go('phone');
      }
      break;
    case 'abandon':
      modal(t('End this attempt?', '结束本次练习？'), '<p>' + t('Your recorded path will stay available.', '已记录的路径仍可查看。') + '</p>' + btn('end', t('End attempt', '确认结束')));
      break;
    case 'end':
      Store.record('abandoned', () => a.status = 'abandoned');
      $('dialog').close();
      go('analytics');
      break;
    case 'analytics':
      example = null;
      selected = k || null;
      eventIndex = -1;
      filter = 'all';
      go('analytics');
      break;
    case 'prev-event':
    case 'next-event':
      {
        const seq = $('timeline').dataset.indices.split(',').map(Number),
          i = seq.indexOf(eventIndex);
        eventIndex = seq[i + (op === 'next-event' ? 1 : -1)] ?? eventIndex;
        render();
        $('timeline').focus();
        break;
      }
    case 'example':
      fetch('developer-example.json').then(r => {
        if (!r.ok) throw Error('unavailable');
        return r.json();
      }).then(r => {
        if (r.schema === 2 && r.kind === 'developer_test') {
          example = r;
          selected = r.id;
          eventIndex = -1;
          filter = 'all';
          go('analytics');
        }
      }).catch(() => {
        $('live').textContent = t('Example unavailable.', '示例暂不可用。');
      });
      break;
    case 'leave-example':
      example = null;
      selected = null;
      go('analytics');
      break;
    case 'export':
      Store.exportFile(example || Store.by(selected), k);
      break;
    case 'delete':
    case 'clear':
      modal(t('Remove saved data?', '清除保存的数据？'), '<p>' + (op === 'clear' ? t('This removes all clinic attempts and saved visits on this device.', '将清除本机所有 门诊练习与预约。') : t('Only this selected attempt will be removed.', '将清除选中的本次练习。')) + '</p>' + btn(op === 'clear' ? 'clear-ok' : 'delete-ok', t('Confirm deletion', '确认清除')));
      break;
    case 'clear-ok':
      Store.all().forEach(r => Store.remove(r.id));
      for (const suffix of ['test', 'practice']) localStorage.removeItem(Store.prefix + 'visits.' + (Store.embedded ? Store.channel + '.' : '') + suffix);
    case 'delete-ok':
      if (selected) Store.remove(selected);
      selected = null;
      $('dialog').close();
      go('analytics');
      break;
    case 'case-reading':
      modal(t('Reading and accessibility','阅读与无障碍'),prefForm());
      break;
    case 'settings':
      stop();
      modal(t('Reading and accessibility', '阅读与无障碍'), prefForm() + btn('lab', t('Open accessibility lab', '进入无障碍体验室')));
      break;
    case 'lab':
      if ($('dialog').open) $('dialog').close();
      go('lab');
      break;
    case 'labedit': labField=Number(k);render();document.querySelector('[data-do^="labvalue"]')?.focus();break;
    case 'labvalue': labPicks[fields[labField]]=Number(k);{const old=labField; labField=-1;render();document.querySelector('[data-do="labedit:'+old+'"]')?.focus();}break;
    case 'bounds': inspect=!inspect;render();document.querySelector('[data-do="bounds"]').focus();break;
    case 'sample':
      $('sampledetail').hidden = !$('sampledetail').hidden;
      break;
    case 'resetprefs':
      prefs = {
        ...defaultPrefs,
        language: prefs.language
      };
      persistPrefs();
      render();
      break;
    case 'lang':
      prefs.language = t('zh', 'en');
      persistPrefs();
      render();
      break;
    case 'close':
      $('dialog').close();
      if (lastFocus?.dataset.do) document.querySelector('[data-do="' + lastFocus.dataset.do + '"]')?.focus();
      break;
    case 'coaching': coaching=Number(k);$('dialog').close();companion();document.querySelector('[data-do="coaching:'+k+'"]').focus();break;
    case 'companion':
      companion();
      break;
    case 'guide':
      modal(t('Clinic visit guide', '门诊预约指南'), '<ol>' + course.map(c => '<li><strong>' + l(c) + '</strong><p>' + t(c[2], c[3]) + '</p></li>').join('') + '</ol>' + btn('print', t('Print', '打印')));
      break;
    case 'print':
      window.print();
      break;
    case 'privacy':
      modal(t('Records stay on this device', '记录保存在本机'), '<p>' + t('Each practice saves its screens, service selections, hints and access preferences. Search text is never recorded. Inspect, export or erase attempts in My paths.', '每次练习保存页面、服务选择、提示和阅读设置。搜索文字不会记录。可在学习路径查看、导出或删除记录。') + '</p>');
      break;
    case 'visits':
      go('visits');
      break;
    case 'modify':
      manage = k;
      modal(t('Choose a new time', '选择新时段'), '<div class="slots">' + slotsFor(visits().find(v=>v.id===manage)?.picks || {}).map(i => btn('reschedule:' + i, times[i])).join('') + '</div>');
      break;
    case 'reschedule':
      {
        let list = visits(),
          v = list.find(v => v.id === manage);
        if (v && slotsFor(v.picks).includes(Number(k))) v.picks.time = Number(k);
        Store.put(visitKey(), list);
        $('dialog').close();
        render();
        break;
      }
    case 'cancel':
      manage = k;
      modal(t('Cancel this simulated visit?', '取消这笔模拟预约？'), btn('cancel-ok', t('Cancel visit', '确认取消')));
      break;
    case 'cancel-ok':
      Store.put(visitKey(), visits().filter(v => v.id !== manage));
      $('dialog').close();
      render();
      break;
  }
}
document.addEventListener('click', e => {
  let b = e.target.closest('[data-do]');
  if (b) act(b.dataset.do);
});
document.addEventListener('input', e => {
  if (e.target.id === 'clinic-search') {
    let q = e.target.value.trim().toLowerCase(),
      n = 0;
    document.querySelectorAll('#clinic-results button').forEach(b => {
      b.hidden = !b.textContent.toLowerCase().includes(q);
      if (!b.hidden) n++;
    });
    $('nomatch').hidden = n > 0;
  }
  if (e.target.id === 'timeline') {
    eventIndex = Number(e.target.dataset.indices.split(',')[e.target.value]);
    render();
    $('timeline').focus();
  }
});
document.addEventListener('change', e => {
  let k = e.target.dataset.pref;
  if (k) {
    prefs[k] = e.target.type === 'checkbox' ? e.target.checked : Number(e.target.value);
    persistPrefs();
    if (view === 'phone' && Store.a.status === 'open') Store.record('access', () => {}, {
      preference: k,
      value: prefs[k]
    }, 'learner');
    render();
    if (view === 'lab') (document.querySelector('[data-pref="' + k + '"]:checked')||document.querySelector('[data-pref="' + k + '"]'))?.focus();
  } else if (e.target.id === 'attempt-select') {
    selected = e.target.value;
    eventIndex = -1;
    render();
  } else if (e.target.id === 'filter') {
    filter = e.target.value;
    eventIndex = -1;
    render();
    $('filter').focus();
  }
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    stop();
    Store.pause();
  } else if (view === 'phone') Store.start();
});
window.addEventListener('message', e => {
  if (window !== parent && e.origin === location.origin && e.source === parent && e.data?.type === 'step.locale' && (Store.embedded ? e.data.channel === Store.channel : params.has('lab') || params.has('demo')) && ['en', 'zh'].includes(e.data.lang)) {
    prefs.language = e.data.lang;
    render();
  }
});
if (Store.embedded && params.has('quick')) {
  const prior=Store.saved();
  if (prior?.channel===Store.channel && ['open','complete'].includes(prior.status)) {
    Store.resume(prior.id);
    edit=!!Store.a.edit;
    view='phone';
  } else openCorrection();
} else if (performance.getEntriesByType('navigation')[0]?.type === 'reload' && Store.saved()?.status === 'open') {
  Store.resume(Store.saved().id);
  edit = !!Store.a.edit;
  view = 'phone';
}
render();
window.addEventListener('message', e => {
  const m = e.data;
  if (e.origin !== location.origin || e.source !== parent || !Store.embedded || m?.type !== 'step.replay' || m.channel !== Store.channel) return;
  const r = Store.by(m.id);
  if (r?.channel === Store.channel && r.source === 'case') {
    example = null;
    selected = r.id;
    eventIndex = -1;
    filter = 'all';
    go('analytics');
  }
});
matchMedia('(max-width:760px)').addEventListener('change', () => {
  if (view === 'phone') render();
});

if (/^[0-4]$/.test(params.get('demo')||'')) {
 fetch('examples/'+params.get('demo')+'.json').then(r=>r.json()).then(r=>{if(r.kind!=='developer_test')return; example=r;selected=r.id;eventIndex=0;go('analytics')}).catch(()=>{$('live').textContent=t('Replay unavailable','暂时无法回放')});
}

if(window!==parent){
 document.body.classList.add('embedded');
 let pending=false;
 function notifyHeight(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;parent.postMessage({type:'studio.height',height:Math.ceil(document.body.getBoundingClientRect().height)+4},location.origin)})}
 new ResizeObserver(notifyHeight).observe(document.body);notifyHeight();
}
