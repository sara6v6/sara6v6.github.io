import './case-exhibits.mjs';
const p = '../experiences/reflection-studio/', frame = document.querySelector('#practice'), flow = document.querySelector('#flowtext');
let film = document.querySelector('#film');
let movie = 'short';
const en = () => !document.documentElement.lang.startsWith('zh');
const narrowFilm = matchMedia('(max-width: 650px)');
const primaryFilms = ['short','walkthrough'];
let take;
function draw() {
    const transcript = document.querySelector('#transcript');
    transcript.href = p + 'media/' + take + '-transcript.txt';
    transcript.textContent = en() ? 'Read the bilingual transcript' : '阅读双语文字稿';
    const note = document.querySelector('#film-context');
    const narrow = take.endsWith('-narrow');
    note.textContent = narrow ? (en() ? 'Narrow-screen recording of the working studio.' : '工作台窄屏操作实录。')
      : primaryFilms.includes(movie) ? (en() ? 'Full desktop viewport.' : '完整桌面视口实录。')
      : (en() ? 'Earlier desktop recording. The full original viewport is preserved.' : '较早的桌面实录，保留当时的完整视口。');
}
function media() {
    const previous = [...film.textTracks];
    const language = previous.length ? previous.find(track=>track.mode==='showing')?.language : 'en';
    film.pause();
    // A fresh native player retires the outgoing cue renderer when switching aspect ratios.
    const next=film.cloneNode(false);
    next.removeAttribute('src');
    film.replaceWith(next);
    film=next;
    take = movie + (narrowFilm.matches ? '-narrow' : '');
    const dimensions = narrowFilm.matches ? [414,820] : primaryFilms.includes(movie) ? [1440,936] : [1360,1216];
    film.width=dimensions[0]; film.height=dimensions[1];
    film.style.aspectRatio=dimensions.join(' / ');
    film.dataset.layout=narrowFilm.matches?'portrait':'desktop';
    film.poster=p+'media/'+take+'.jpg';
    film.replaceChildren();
    for(const [lang,label] of [['en','English'],['zh','简体中文']]){
        const track=document.createElement('track');
        track.kind='captions';track.label=label;track.srclang=lang;
        track.src=p+'media/'+take+'-'+lang+'.vtt';track.default=lang==='en';
        film.append(track);
    }
    const activePlayer=film;
    activePlayer.addEventListener('loadedmetadata',()=>{
        for(const t of activePlayer.textTracks)t.mode=t.language===language?'showing':'disabled';
    },{once:true});
    activePlayer.src=p+'media/'+take+'.mp4';
    document.querySelectorAll('[data-film]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.film===movie)));
    draw();
}
// A rotation during a viewing keeps its playhead, subtitles and complete recorded viewport.
narrowFilm.addEventListener('change',()=>{if(film.paused && !film.currentTime)media()});
document.addEventListener('click', e => { if (e.target.closest('[data-film]')) {
    movie = e.target.closest('[data-film]').dataset.film;
    media();
} });
const teacher=document.querySelector('#teacher-practice');teacher.addEventListener('load',sync);
function sync() { teacher.contentWindow.postMessage({type:'reflection-studio-language',lang:en()?'en':'zh'},location.origin); frame.contentWindow.postMessage({ type: 'reflection-studio-language', lang: en() ? 'en' : 'zh' }, location.origin); draw(); }
frame.addEventListener('load', sync);
window.addEventListener('portfolio-language', sync);
window.addEventListener('message', e => { const sender=[frame,teacher].find(f=>e.source===f.contentWindow); if (sender && e.origin === location.origin && e.data?.type === 'reflection-studio-height' && Number.isFinite(e.data.height))
    sender.style.height = Math.max(220, Math.min(e.data.height + 4, 16000)) + 'px'; });
media();
let trace = null;
function trail() { const host = document.querySelector('#trail'); host.replaceChildren(); const l = en() ? 0 : 1; for (const [key, e, z] of [['initial', 'First reading', '初判'], ['candidate', 'Revealed candidate', '揭示的模型候选'], ['reviewed', 'Reviewed reading', '终判']]) {
    const col = document.createElement('div'), cap = document.createElement('small'), v = document.createElement('p');
    cap.textContent = l ? z : e;
    const list = trace?.[key];
    v.textContent = list === null || list === undefined ? (l ? '尚未记录' : 'Awaiting action') : list.length ? list.join(' + ') : '∅';
    col.append(cap, v);
    host.append(col);
} if(trace?.initial && trace.segment==='D01.01'){
    const note=document.createElement('p');
    note.textContent=trace.caseCandidateAtFiling==='yes'
      ? (l?'提交初判前，快速演示已揭示该模型候选。':'The Quick walkthrough had shown the model candidate before you filed this reading.')
      : (l?'首屏已介绍此片段。提交前是否在别处见过模型候选无法确认。':'The opening introduced this passage. Earlier exposure to the model outside this record is unknown.');
    host.append(note);
} if (trace?.reviewed && trace?.initial) {
    const a = new Set(trace.initial), b = new Set(trace.reviewed), u = new Set([...a, ...b]), i = [...a].filter(x => b.has(x)).length;
    const line = document.createElement('p');
    line.textContent = (l ? '此片段的初判至终判重叠' : 'Initial-to-final overlap for this passage') + ' · ' + (u.size ? i + ' / ' + u.size : '—') + ' · ' + trace.segment;
    host.append(line);
} }
window.addEventListener('message', e => { const d = e.data; if (e.source !== frame.contentWindow || e.origin !== location.origin || d?.type !== 'reflection-decision' || typeof d.workspace !== 'string' || typeof d.segment !== 'string')
    return; if (!['initial', 'candidate', 'reviewed'].every(k => d[k] === null || Array.isArray(d[k]) && d[k].length <= 128 && d[k].every(x => typeof x === 'string' && x.length < 80)))
    return; trace = d; trail(); });
window.addEventListener('portfolio-language', trail);
trail();
