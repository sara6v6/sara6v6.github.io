const films = [
  ["A-signature", "Spatial interaction", "空间操纵"],
  ["B-tour", "Walkthrough", "完整演示"],
  ["C-matched", "Condition comparison", "条件比较"],
  ["D-engineering", "Engineering evidence", "工程记录"],
  ["B-mobile", "Narrow viewport", "窄屏操作"],
  ["E-emulated", "Emulated WebXR", "模拟 WebXR"],
];
let selected = 0,
  zh = false;
const video = document.getElementById("video"),
  buttons = document.getElementById("filmTabs");
function labels() {
  buttons.replaceChildren();
  films.forEach((f, i) => {
    const b = document.createElement("button");
    b.textContent = f[zh ? 2 : 1];
    b.setAttribute("aria-pressed", selected === i);
    b.onclick = () => {
      load(i);
      buttons.children[i].focus({preventScroll:true});
    };
    buttons.append(b);
  });
  document.getElementById("filmLabel").textContent =
    films[selected][zh ? 2 : 1] +
    (zh ? " · 实际浏览器操作" : " · Recorded browser interaction");
}
function load(i) {
  selected = i;
  const name = films[i][0];
  video.pause();
  video.replaceChildren();
  video.src = "media/" + name + ".mp4";
  video.poster = "media/" + name + "-poster.jpg";
  for (const [code, label] of [
    ["en", "English"],
    ["zh", "中文"],
  ]) {
    const t = document.createElement("track");
    t.kind = "subtitles";
    t.srclang = code;
    t.label = label;
    t.src = "media/" + name + "." + code + ".vtt";
    video.append(t);
  }
  video.load();
  document.getElementById("transcript").href = "media/" + name + ".txt";
  labels();
}
function applyLanguage() {
  zh = document.documentElement.lang.startsWith('zh');
  document.querySelectorAll('[data-copy-zh]').forEach(el => {
    el.dataset.copyEn ??= el.textContent.trim();
    el.textContent = zh ? el.dataset.copyZh : el.dataset.copyEn;
  });
  for (const a of document.querySelectorAll('a[href*="experiences/networklab-xr/"]')) {
    const url = new URL(a.href);
    if (zh) url.searchParams.set('lang','zh');
    else url.searchParams.delete('lang');
    a.href = url.pathname + url.search;
  }
  labels();
  updateViews();
}
let state = 'before';
function updateViews() {
  document.querySelectorAll('[data-view-image]').forEach(link => {
    const view = link.dataset.viewImage;
    const url = 'media/uplink-' + state + '-' + view + '.jpg';
    const img = link.querySelector('img');
    link.href = url;
    img.src = url;
    const caption = link.parentElement.querySelector('figcaption').textContent;
    img.alt = zh ? caption + ' · ' + (state === 'after' ? '修复后' : '修复前') : caption + ' · ' + state + ' the uplink repair';
  });
  document.querySelectorAll('[data-state]').forEach(b => b.setAttribute('aria-pressed',b.dataset.state === state));
}
document.querySelectorAll('[data-state]').forEach(b => b.addEventListener('click',() => {
  state = b.dataset.state;
  updateViews();
}));
document.querySelector('#playComparison').onclick = () => {
  load(2);
  video.scrollIntoView({block:'center'});
  video.focus({preventScroll:true});
  video.play().catch(() => {});
};
window.addEventListener('portfolio-language',applyLanguage);
load(0);
applyLanguage();
for (const link of document.querySelectorAll('a[href="#films"]')) {
  link.addEventListener('click', () => {
    if (selected !== 0) load(0);
  });
}
