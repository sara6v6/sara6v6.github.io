'use strict';

const el = id => document.getElementById(id),
  word = (en, zh) => document.documentElement.lang === 'zh-Hans' ? zh : en;
const frame = el('studio'),
  channel = sessionStorage.getItem('step.case.channel') || crypto.randomUUID();
sessionStorage.setItem('step.case.channel', channel);
frame.src = '../experiences/step-by-step/?lesson=health&quick=1&case=' + channel + (new URLSearchParams(location.search).get('test') === '1' ? '&test=1' : '');
let bound = sessionStorage.getItem('step.case.bound.' + channel);
function boundRecord() {
  if (!bound) return null;
  try {
    let a = JSON.parse(localStorage.getItem('step.civic.v2.attempt.' + bound));
    return a?.schema === 2 && a.task === 'health' && a.id === bound && a.channel === channel && a.source === 'case' ? a : null;
  } catch {
    return null;
  }
}
function path() {
  let a = boundRecord(),
    box = el('journey');
  box.replaceChildren();
  el('replayLink').hidden = a?.status!=='complete';
  if (!a) {
    box.textContent = word('Begin a clinic attempt above. Its path will appear here.', '在上方开始门诊练习后，即可查看本次路径。');
    return;
  }
  let p = document.createElement('p');
  p.textContent = word('This case attempt · ', '本次案例练习 · ') + a.id.slice(0, 8) + ' · ' + a.events.length + word(' events', ' 个事件');
  box.append(p);
  if(a.status!=='complete')return;
  const insight=document.createElement("div");insight.innerHTML=window.Evidence.summary(a,document.documentElement.lang.startsWith("zh")?"zh":"en");box.append(insight);
  let list = document.createElement('ol');
  for (let e of a.events.filter(e => e.before.screen !== e.after.screen || e.type === 'hint')) {
    let li = document.createElement('li');
    li.textContent = e.type === 'hint' ? word('Hint level ', '提示等级 ') + e.level : word(...{
      home: ['Phone home', '手机主屏'],
      entry: ['Care services', '医疗服务'],
      clinic: ['Clinic search', '查找门诊'],
      dept: ['Department', '科室'],
      date: ['Date and time', '日期与时段'],
      review: ['Review visit', '核对预约'],
      done: ['Confirmed', '已确认'],
      other: ['Community notices', '社区公告'],
      history: ['My visits', '我的预约']
    }[e.after.screen]);
    list.append(li);
  }
  list.className='actualPath';box.append(list);
}
window.addEventListener('message', e => {
  let m = e.data;
  if (e.origin !== location.origin || e.source !== frame.contentWindow || m?.type !== 'step.attempt.v2' || m.channel !== channel || typeof m.id !== 'string' || !/^[a-f0-9-]{36}$/.test(m.id)) return;
  let previous = bound;
  bound = m.id;
  if (!boundRecord()) {
    bound = previous;
    return;
  }
  sessionStorage.setItem('step.case.bound.' + channel, bound);
  path();
});
el('replayLink').onclick = () => {
  if (boundRecord()) frame.contentWindow.postMessage({
    type: 'step.replay',
    channel,
    id: bound
  }, location.origin);
};
window.addEventListener('portfolio-language', e => {
  path();
  frame.contentWindow?.postMessage({
    type: 'step.locale',
    channel,
    lang: e.detail
  }, location.origin);
});
path();

document.querySelectorAll('[data-demo]').forEach(b=>b.onclick=()=>{document.querySelectorAll('[data-demo]').forEach(other=>other.setAttribute('aria-pressed',other===b));el('demoframe').src='../experiences/step-by-step/?demo='+b.dataset.demo;});

function syncExhibits(){const lang=document.documentElement.lang==='zh-Hans'?'zh':'en';document.querySelectorAll('#heroLab iframe,#access-exhibit iframe,#demoframe').forEach(f=>f.contentWindow?.postMessage({type:'step.locale',lang},location.origin));}
window.addEventListener('portfolio-language',syncExhibits);
document.querySelectorAll('#heroLab iframe,#access-exhibit iframe,#demoframe').forEach(f=>f.addEventListener('load',syncExhibits));

window.addEventListener('message', event=>{
 if(event.origin!==location.origin||event.data?.type!=='studio.height')return;
 const frame=[...document.querySelectorAll('iframe')].find(f=>f.contentWindow===event.source);
 if(frame&&Number.isFinite(event.data.height))frame.style.height=Math.max(80,Math.min(15000,event.data.height))+'px';
});

document.querySelectorAll('[data-phase]').forEach(button=>button.addEventListener('click',()=>{document.querySelectorAll('[data-phase]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));document.querySelectorAll('[data-phase-note]').forEach(n=>n.hidden=n.dataset.phaseNote!==button.dataset.phase)}));
// The same selected item drives every view of the historical aggregates.
const areaChoice = el('atlasSelect');
function showArea() {
  for (const panel of document.querySelectorAll('[data-area]')) panel.hidden = panel.dataset.area !== areaChoice.value;
  for (const opt of areaChoice.options) opt.textContent = word(opt.dataset.nameEn,opt.dataset.nameZh);
}
areaChoice.addEventListener('change',showArea);
showArea();
let view = 'means';
let frequency = [];
let loadError = false;
const selects = el('itemSelect'), rank = el('rank');
function drawEvidence() {
  const box = el('chartBody'), selected = historicalItems.find(r=>r.item===selects.value);
  const rows = [...historicalItems];
  if(rank.checked) rows.sort((x,y)=>Number(y.difference)-Number(x.difference));
  rank.disabled=view==='distribution';
  selects.disabled=view==='table';
  for(const b of el('chartModes').children) b.setAttribute('aria-pressed',String(view===b.dataset.view));
  el('chartDetail').textContent = selected.item+' · '+word('Before','前测')+' '+selected.pre+' · '+word('After','后测')+' '+selected.post+' · '+word('Absolute difference','绝对差值')+' '+selected.difference+word(' points',' 分');
  if(view==='means'||view==='difference') {
    const means=view==='means',scale=means?[1,2,3,4,5]:[0,1,2,3,4];
    box.innerHTML='<p class="chartLegend">'+(means?word('○ Before   ● After · mean response on a 1–5 scale','○ 前测　● 后测 · 五档量表上的题项均值'):word('Absolute difference between reported item means · scale points','前后测题项均值的绝对差 · 单位为分'))+'</p><div class="tickline">'+scale.map(n=>'<span>'+n+'</span>').join('')+'</div>'+rows.map(r=>{
      const left=means?(r.pre-1)*25:0,right=means?(r.post-1)*25:r.difference*25;
      return '<button class="itemLine" data-q="'+r.item+'" aria-pressed="'+(r===selected)+'"><b>'+r.item+'</b><span aria-hidden="true" class="trackLine"><i class="'+(means?'pair':'distance')+'" style="left:'+left+'%;width:'+(right-left)+'%"></i></span><span>'+ (means?r.pre+' → '+r.post:r.difference)+'</span></button>';
    }).join('');
    return;
  }
  if (!frequency.length) { box.textContent=loadError?word('Counts unavailable. Use the CSV below.','暂时无法显示频数，可下载下方 CSV。'):word('Loading response counts…','正在读取作答频数……');return; }
  const counts=(id,period)=>frequency.find(row=>row[1]===id&&row[0]===period).slice(2,7).map(Number);
  if (view==='distribution') {
    const pre=counts(selected.item,'pre'),post=counts(selected.item,'post');
    box.innerHTML='<p class="chartLegend">'+word('Response count by option · 30 forms per period','各选项作答数 · 每个测次各 30 份')+'</p><div class="distKey">'+word('Before · outlined   /   After · filled','前测 · 空心条　/　后测 · 实心条')+'</div>'+pre.map((n,i)=>'<div class="pairRow"><b>'+word('Option ','选项 ')+(i+1)+'</b><div>'+[n,post[i]].map((v,j)=>'<div class="freqTrack"><i class="f'+j+'" style="width:'+v/30*100+'%"></i><span>'+v+'</span></div>').join('')+'</div></div>').join('');
  } else {
    box.innerHTML='<div class="tableWrap" tabindex="0"><table><caption>'+word('Response counts by scale option and period; 30 forms per row','各测次与各选项作答频数，每行共 30 份')+'</caption><thead><tr>'+[word('Item','题项'),word('Period','测次'),'1','2','3','4','5',word('Mean','均值'),word('Absolute difference','绝对差值')].map(c=>'<th scope="col">'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.map(r=>['pre','post'].map(k=>'<tr><th scope="row">'+r.item+'</th><td>'+ (k==='pre'?word('Before','前测'):word('After','后测'))+'</td>'+counts(r.item,k).map(n=>'<td>'+n+'</td>').join('')+'<td>'+r[k]+'</td><td>'+r.difference+'</td></tr>').join('')).join('')+'</tbody></table></div>';
  }
}
el('chartModes').addEventListener('click',e=>{const b=e.target.closest('[data-view]');if(b){view=b.dataset.view;drawEvidence();}});
el('chartBody').addEventListener('click',e=>{const b=e.target.closest('[data-q]');if(b){selects.value=b.dataset.q;drawEvidence();el('chartBody').querySelector('[data-q="'+selects.value+'"]').focus({preventScroll:true});}});
selects.addEventListener('change',drawEvidence);
rank.addEventListener('change',drawEvidence);
window.addEventListener('portfolio-language',()=>{showArea();drawEvidence();});
drawEvidence();
fetch('../experiences/step-by-step/frequencies.csv').then(r=>{if(!r.ok)throw Error();return r.text();}).then(s=>{frequency=s.trim().split(/\r?\n/).slice(1).map(r=>r.split(','));drawEvidence();}).catch(()=>{loadError=true;drawEvidence();});

function translateHeroImages() {
  for (const img of document.querySelectorAll('[data-alt-zh]')) {
    if (!img.dataset.altEn) img.dataset.altEn=img.alt;
    img.alt=word(img.dataset.altEn,img.dataset.altZh);
  }
}
window.addEventListener('portfolio-language',translateHeroImages);
translateHeroImages();
