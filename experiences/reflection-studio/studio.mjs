import { choiceSpace, pairedReadings, readingExhibit } from './interpretation.mjs';
import { uid, compare, sentences, span, checkRun, fresh, event, auditRows, csv, redact } from './core.mjs';
const app = document.querySelector('#app'), params = new URLSearchParams(location.search), embed = params.has('embed'), key = 'reflection-studio:synthetic:1', esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const [corpus, original, runs, concepts] = await Promise.all(['corpus', 'codebook', 'runs', 'concepts'].map(async (n) => { const r = await fetch(n + '.json'); if (!r.ok)
    throw Error(n); return r.json(); })).catch(() => { app.textContent = 'Project files could not be opened. Reload from the local HTTP preview. 无法打开项目，请通过本地 HTTP 预览重新加载。'; throw Error('Project files unavailable'); });
const [developerReading, schemaReceipt, editionExample] = await Promise.all(['developer-reading.json','receipts/D01.01.json','developer-edition.json'].map(async path => (await fetch(path)).json()));
const sharedCodes=choiceSpace(schemaReceipt);
let demonstration=false, pendingReading=uid();
const visitID=uid();
const seenRuns=new Map();
const guidedEntry=params.get('entry')==='guided-case';
let quickReveal=guidedEntry && params.get('quick')==='revealed';
window.addEventListener('message', ev=>{
    if(embed && guidedEntry && ev.origin===location.origin && ev.source===parent &&
       ev.data?.type==='case-quick-reveal' && ev.data.segment==='D01.01') quickReveal=true;
});
function exposureAtFiling(segment){
    const casePassage=guidedEntry && segment==='D01.01';
    return {casePassagePresented:casePassage?'yes':'unknown', quickCandidateShown:casePassage&&quickReveal?'yes':'unknown', otherPriorExposure:'unknown', independentTrial:false};
}
let state = fresh(corpus.documents, original), lang = params.get('lang') === 'zh' ? 1 : 0, view = params.get('view') || 'desk', sid = params.get('segment') || (params.get('view')==='notebook'?'D01.01':'D01.02'), mode = 'human-first', activeId = null, selected = [], evidence = null, memo = '', decision = 'retain', term = '', chosen = 'OBS', compareId = '', inspect = 'initial', privacyDoc = 'D04', marks = [], confirmed = false, preview = '', status = '', undo = [], redo = [], caseSize = 0;
function canRestore(s) {
    if (!s || s.schema !== 1 || !Array.isArray(s.documents) || !s.documents.length || !Array.isArray(s.books) || !s.books.length || !Array.isArray(s.records) || !Array.isArray(s.events) || !s.privacy || !s.notebook) return false;
    if (!s.documents.every(d => typeof d.id === 'string' && Array.isArray(d.title) && Array.isArray(d.context) && Array.isArray(d.segments) && d.segments.length && d.segments.every(u => typeof u.id === 'string' && Array.isArray(u.text) && u.text.length === 2 && u.text.every(t => typeof t === 'string')))) return false;
    const units = new Map(s.documents.flatMap(d => d.segments.map(u => [u.id,u])));
    if (!s.books.every(b => Array.isArray(b.codes) && b.codes.length && b.codes.every(c => c.id && c.name && c.definition))) return false;
    return s.records.every(r => {
        const unit = units.get(r.segment);
        if (!unit || !s.books.some(b => b.version === r.book) || !r.initial || !Array.isArray(r.revisions)) return false;
        return [r.initial, r.final, ...r.revisions].filter(Boolean).every(j => {
            if (!Array.isArray(j.codes) || typeof j.memo !== 'string' || !j.span) return false;
            const q = j.span, text = [...unit.text[q.language === 'en' ? 0 : 1]];
            return Number.isInteger(q.start) && Number.isInteger(q.end) && q.start >= 0 && q.end > q.start && q.end <= text.length && text.slice(q.start,q.end).join('') === q.quote;
        });
    });
}
try {
    if (!embed) {
        const saved = JSON.parse(localStorage.getItem(key));
        if (canRestore(saved)) state = saved;
        else if (saved) queueMicrotask(()=>message('The saved copy has incompatible fields or evidence ranges. A fresh working copy is open. 已打开新工作副本，旧副本字段或证据范围不兼容。'));
    }
}
catch { }
if (!state.documents.some(d => d.id === privacyDoc)) privacyDoc=state.documents[0].id;
const tr = (a, b) => lang ? b : a, loc = a => Array.isArray(a) ? a[lang] ?? a[0] : a, $ = s => document.querySelector(s), all = () => state.documents.flatMap(d => d.segments), seg = () => all().find(s => s.id === sid) || all()[0], doc = () => state.documents.find(d => d.segments.some(s => s.id === seg().id)), book = () => state.books.at(-1), rec = () => state.records.find(r => r.id === activeId), run = () => runs.find(r => r.segment === seg().id && checkRun(r, seg(), book())), bt = (a, v, label, cls = '', extra = '') => '<button type="button" data-a="' + a + '" data-v="' + esc(v) + '" class="' + cls + '" ' + extra + '>' + label + '</button>', opt = (v, t, sel) => '<option value="' + esc(v) + '" ' + (v === sel ? 'selected' : '') + '>' + esc(t) + '</option>', codeName = (id, b = book()) => loc(b.codes.find(c => c.id === id)?.name || id), tags = (ids, b) => ids.map(id => '<span class="tag">' + esc(codeName(id, b)) + '</span>').join('') || '∅', tag = s => '<span class="tag">' + s + '</span>', pill = (a, b) => '<span class="eyebrow">' + tr(a, b) + '</span>', para = s => '<p>' + s + '</p>', line = (name, val) => '<div class="line"><b>' + name + '</b><span>' + val + '</span></div>';
const pages = { desk: ['Research desk', '研究台'], annotate: ['Annotation', '文本标注'], review: ['Disagreement review', '分歧复核'], book: ['Codebook studio', '编码手册'], privacy: ['Data preparation', '数据准备'], audit: ['Agreement & audit', '一致与审计'], notebook: ['Reflection notebook', '反思笔记'], data: ['Reproducibility', '复现与导出'] };
const icons = { desk: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z', annotate: 'M4 4h12v5 M4 4v16h12v-5 M9 15l2-5 7-7 3 3-7 7z', review: 'M3 6h12l-3-3 M21 18H9l3 3 M3 6v6 M21 18v-6', book: 'M3 4q6-2 9 2 4-4 9-2v14q-5-2-9 2-4-4-9-2z M12 6v14', privacy: 'M12 2l8 4v6q0 6-8 10-8-4-8-10V6z M8 12l3 3 5-6', audit: 'M3 20h18 M5 16V9 M11 16V4 M17 16v-5', notebook: 'M5 3h14v18H5z M8 7h8 M8 11h8 M8 15h5', data: 'M12 3v12 M7 10l5 5 5-5 M4 16v5h16v-5' };
const icon = k => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + icons[k] + '"/></svg>';
function message(s) { status = s; $('#status').textContent = s; }
function snapshot() { undo.push(JSON.stringify(state)); if (undo.length > 35)
    undo.shift(); redo = []; preview = ''; }
function clearDraft() { pendingReading=uid(); activeId = null; selected = []; evidence = null; memo = ''; decision = 'retain'; }
function selectUnit(id, restore = true) { sid = id; clearDraft(); if (restore) {
    const r = state.records.filter(x => x.segment === id && x.book === book().version && x.mode === mode).at(-1);
    if (r) {
        activeId = r.id;
        const h = r.final || r.initial;
        selected = [...h.codes];
        evidence = h.span;
        memo = h.memo;
        decision = r.final?.decision || 'retain';
    }
} }
function go(v) { view = pages[v] ? v : 'desk'; preview = ''; render(); $('#main').focus({ preventScroll: true }); if (!embed)
    window.scrollTo(0, 0); }
function heading(kicker, title, desc = '') { return pill(...kicker) + '<h1>' + title + '</h1>' + (desc ? '<p class="lede">' + desc + '</p>' : ''); }
function listDoc() { return '<label>' + tr('Reflection document', '反思文档') + '<select id="doc">' + state.documents.map(d => opt(d.id, d.id + ' · ' + loc(d.title), doc().id)).join('') + '</select></label>'; }
function marked(s) { const q = evidence; if (s.id !== seg().id || !q || q.language !== (lang ? 'zh-Hans' : 'en'))
    return esc(loc(s.text)); const points = [...loc(s.text)]; return esc(points.slice(0, q.start).join('')) + '<mark>' + esc(points.slice(q.start, q.end).join('')) + '</mark>' + esc(points.slice(q.end).join('')); }
function folio() { let d = doc(); return '<section class="folio"><div class="folio-top">' + pill('Source document', '原始文本') + '<span>' + d.id + ' / ' + corpus.version + '</span></div>' + listDoc() + '<p class="context">' + esc(loc(d.context)) + ' · ' + tr('Synthetic teaching reflection', '合成教学反思') + '</p>' + bt('context', '', tr('Show / hide surrounding units', '显示或收起上下文'), 'context-toggle small') + '<div class="passages">' + d.segments.map((s, i) => '<div class="passage ' + (s.id === seg().id ? 'here' : '') + '"><button type="button" data-a="unit" data-v="' + s.id + '" title="' + tr('Select unit', '选择单元') + '" aria-pressed="' + (s.id === seg().id) + '">' + String(i + 1).padStart(2, '0') + '</button><p lang="' + (lang ? 'zh-Hans' : 'en') + '">' + marked(s) + '</p></div>').join('') + '</div></section>'; }
function modelCard(r) { if (!r)
    return '<aside class="alert">' + tr('No compatible recorded model run. You can complete a human-only review.', '没有版本匹配的模型记录，可继续人工复核。') + '</aside>'; return '<section class="model">' + pill('Recorded local model · English input', '本机模型实录 · 英文输入') + '<h3>' + esc(codeName(r.code)) + '</h3><blockquote lang="en">' + esc(r.quote) + '</blockquote><p lang="en">' + esc(r.rationale) + '</p>' + line(tr('Selected alternative', '所选替代解释'), esc(r.alternative)) + line(tr('Evidence range', '证据区间'), '[' + r.span.join(', ') + ')') + para(tr('Source span and frozen code checked. The rationale and alternative were selected from fixed options. You decide whether this reasoning fits the passage.','引文与冻结编码已核对。理由和替代解释来自固定选项，语义是否贴合原文由你判断。'))+'<small>' + r.id + ' · ' + r.model + '</small><a class="receipt" href="receipts/' + encodeURIComponent(r.segment) + '.json" target="_blank" rel="noopener">' + tr('Inspect request and raw response ↗', '查看请求及原始响应 ↗') + '</a></section>'; }
function annotation() {
    const r = rec(), s = seg(), b = book(), shown = r?.revealed || mode === 'ai-first', locked = !!r && !r.revealed && !r.final;
    return heading(['Fieldwork / coding desk', '研究现场 / 编码台'], tr('Read before you code.', '先读原文，再编码。'))  + '<p class="quiet">'+(guidedEntry&&s.id==='D01.01'?tr('Guided case passage. The opening introduces this interpretation before this reading.','案例引导片段。首屏已在本次判读前介绍该解释。'):tr('The reveal order applies within this workspace. Earlier exposure elsewhere is unknown.','揭示顺序仅适用于本工作区，其他场合的接触情况未知。'))+'</p>' + (guided ? '<aside class="tour"><b>' + tr('Guided reading', '分步判读') + '</b><p>' + (!r ? tr('Choose the words that support your reading, pick any relevant codes and file a memo.', '选择能支持判读的原文、标签，写下理由后保存。') : !r.revealed ? tr('Your first reading is sealed. Reveal the recorded local suggestion.', '初判已锁定，现在可以揭示本机模型实录。') : !r.final ? tr('Check the suggestion against the source; explain what you will keep or revise.', '根据原文复核建议，说明保留或修订的理由。') : tr('Your decision is filed. Open the trail to inspect what changed.', '已保存复核决定。打开轨迹检查变化。')) + '</p>' + bt('endguide', '', tr('Dismiss guide', '收起引导'), 'small') + '</aside>' : '') + '<div class="tools">' + bt('mode', 'human-first', tr('Human first', '人工先行'), mode === 'human-first' ? 'on' : '') + bt('mode', 'ai-first', tr('AI first', '模型先行'), mode === 'ai-first' ? 'on' : '') + bt('new', '', tr('New reading', '另建一次判读')) + '</div><div class="workspace">' + folio() + '<section class="decision"><div class="folio-top">' + pill('Decision sheet', '判读单') + '<span>' + esc(s.id) + '</span></div><h2>' + tr(r?.final ? 'Filed interpretation' : r?.revealed ? 'Review the suggestion' : 'Your reading', r?.final ? '已归档判读' : r?.revealed ? '复核建议' : '我的判读') + '</h2>' + (shown ? '<div class="judge-pair">'+(r?.initial?'<section class="sealed">'+pill('Sealed human judgment','已锁定的人工判断')+tags(r.initial.codes)+'<blockquote>'+esc(r.initial.span.quote)+'</blockquote><p>'+esc(r.initial.memo)+'</p></section>':'')+modelCard(run())+'</div>' : '<p class="quiet">' + (state.records.some(x => x.segment === s.id && x.revealed && x.run) || state.events.some(x => x.type === 'ai_first_exposure' && x.run && x.segment === s.id && x.reading !== pendingReading) ? tr('A suggestion was already visible in this session. This repeat reading is marked as exposed.', '此次会话中已看过建议，重复判读将标记为已接触。') : tr('The model reading stays covered until you file your own.', '提交初判前，模型建议保持隐藏。')) + '</p>') + (r?.initial ? '<details><summary>' + tr('Sealed first reading', '已锁定的初判') + '</summary>' + tags(r.initial.codes) + '<p>' + esc(r.initial.span.quote) + '</p><p>' + esc(r.initial.memo) + '</p></details>' : '') +
        '<fieldset ' + (locked ? 'disabled' : '') + '><legend>' + tr('1 · Mark the evidence', '1 · 标出证据') + '</legend>' + sentences(loc(s.text)).map(q => bt('quote', q, esc(q), 'quote ' + (evidence?.quote === q ? 'on' : ''), 'aria-pressed="' + (evidence?.quote === q) + '"')).join('') + bt('selection', '', tr('Use selected source text', '使用原文中选中的文字'), 'small') + (evidence ? '<small>' + tr('Marked', '已选') + ' [' + evidence.start + ', ' + evidence.end + ') · ' + esc(evidence.quote) + '</small>' : '') + '</fieldset>' +
        '<fieldset ' + (locked ? 'disabled' : '') + '><legend>' + tr('2 · Interpret the passage', '2 · 解释这段原文') + '</legend><div class="choices">' + b.codes.filter(c => c.active && (!embed || expanded || ['OBS', 'INT', 'UNC'].includes(c.id))).map(c => bt('code', c.id, esc(loc(c.name)), 'chip ' + (selected.includes(c.id) ? 'on' : ''), 'aria-pressed="' + selected.includes(c.id) + '"')).join('') + '</div>' + (embed ? bt('expandcodes', '', expanded ? tr('Show three core codes', '显示三个核心编码') : tr('View full codebook choices', '查看全部可选编码'), 'small') : '') + '<details><summary>' + tr('Definitions for this reading', '本次判读的操作定义') + '</summary>' + b.codes.filter(c => c.active && (!embed || expanded || ['OBS', 'INT', 'UNC'].includes(c.id))).map(c => line(esc(loc(c.name)), esc(loc(c.definition)))).join('') + '</details><label>' + tr('Evidence memo · required', '证据理由 · 必填') + '<textarea id="memo" rows="2" placeholder="' + tr('What does this wording support?', '这段文字能支持什么解释？') + '">' + esc(memo) + '</textarea></label></fieldset>' +
        (!r ? bt('seal', '', tr('File first reading', '保存初判'), 'primary') : locked ? bt('reveal', '', tr('Reveal another reading', '揭示另一种判读'), 'primary') : '<label>' + tr('Review decision', '复核决定') + '<select id="decision">' + [['retain', 'Keep my reading', '保留人工判读'], ['accept', 'Adopt suggestion', '采纳建议'], ['modify', 'Revise coding', '修改编码'], ['reject', 'Reject suggestion', '拒绝建议'], ['uncertain', 'Remain uncertain', '保留不确定性'], ['unresolved', 'Leave unresolved', '暂缓解决'], ['codebook', 'Request codebook review', '提交手册复核']].map(x => opt(x[0], tr(x[1], x[2]), decision)).join('') + '</select></label>' + bt('file', '', tr(r.final ? 'File a revision' : 'File review decision', r.final ? '保存修订' : '保存复核决定'), 'primary') + (r.final ? '<details><summary>' + tr('Revisions of this reading', '本项判读修订历史') + ' (' + r.revisions.length + ')</summary>' + r.revisions.map((h, i) => '<p><b>' + String(i + 1) + '</b> · ' + esc(h.decision) + ' · ' + tags(h.codes) + '<br>' + esc(h.memo) + '</p>').join('') + '</details>' + bt('nav', 'audit', tr('Inspect decision trail →', '查看判读轨迹 →')) : '')) + '</section></div>';
}
function binding() { return rec()?.final || rec()?.initial; }
function persistReading(action) { const s = seg(), r = rec(); if (!evidence || !memo.trim()) {
    (evidence ? $('#memo') : $('[data-a="quote"]'))?.focus();
    message(tr('Mark a source passage and explain your reading first.', '请先标出原文并说明判读理由。'));
    return;
} const at = new Date().toISOString(), h = { codes: [...selected], span: { ...evidence }, memo: memo.trim(), at }; if (action === 'seal' && !r) {
    snapshot();
    const id = uid(), nr = { id, sessionID: visitID, exposureContext:exposureAtFiling(s.id), previouslyExposed: [...(seenRuns.get(s.id)||[])].some(id=>id!==pendingReading) ||  state.records.some(x => x.segment === s.id && x.revealed && x.run) || state.events.some(x => x.type === 'ai_first_exposure' && x.run && x.segment === s.id && x.reading !== pendingReading), segment: s.id, book: book().version, corpus: corpus.version, mode, initial: h, revealed: mode === 'ai-first', run: mode === 'ai-first' ? run()?.id || null : null, revisions: [] };
    state.records.push(nr);
    activeId = id;
    event(state, 'initial_filed', { record:id, sessionID:visitID, mode, segment:s.id, exposureContext:nr.exposureContext, exposed: !!nr.run || nr.previouslyExposed || nr.exposureContext.quickCandidateShown==='yes' });
}
else if (action === 'file' && r?.revealed) {
    if (decision === 'retain' && !compare(selected, r.initial.codes).exact) {
        message(tr('The label set has changed. Choose Revise coding or restore the initial codes.', '标签集已经改变。请选“修改编码”，或恢复初判标签。'));
        return;
    }
    if (decision === 'accept' && (!run() || !compare(selected, run().code === 'NONE' ? [] : [run().code]).exact)) {
        message(tr('To adopt the suggestion, select its code set or choose a different decision.', '若采纳建议，请选择对应标签，或选择其他复核决定。'));
        return;
    }
    if (r.final && r.final.memo === h.memo && r.final.span.quote === h.span.quote && r.final.decision === decision && compare(r.final.codes, selected).exact) {
        message(tr('This decision is already filed.', '此决定已保存。'));
        return;
    }
    snapshot();
    r.final = { ...h, decision };
    r.revisions.push(structuredClone(r.final));
    event(state, 'review_filed', { record: r.id, decision, revision: r.revisions.length });
    compareId = r.id;
}
else
    return; render(); message(tr('Decision recorded in this workspace.', '判读已记入本工作区。')); }
function desk() { const d = doc(); return '<div class="desk-intro"><div>' + heading(['Fieldnotes / Research desk', '研究札记 / 研究台'], tr('One classroom moment.<br><i>Several possible readings.</i>', '一个课堂瞬间。<br><i>多种可能的判读。</i>'), tr('Examine the words, mark your evidence, then compare your interpretation with a recorded model reading.', '审读原文、标出证据，再将你的解释与模型实录进行对照。')) + bt('nav', 'annotate', tr('Open coding desk →', '进入编码台 →'), 'primary') + bt('teacherroute','',tr('Teacher reflection →','教师反思 →'),'guide')+bt('demodesk', '', tr('Explore a recorded developer reading', '查看只读开发判读实录'), 'small') + bt('guide', '', tr('Guided demonstration', '分步演示'), 'small') + '</div><div class="specimen">' + pill('Specimen 01 / Seminar discussion', '样本 01 / 研讨课讨论') + '<p>' + esc(loc(state.documents[0].segments[0].text)) + '</p><div class="join">' + tr('Reported action', '报告的行动') + '<span></span>' + tr('Possible meaning', '可能的含义') + '</div><p class="pencil">' + esc(loc((state.documents[0].segments[1] || state.documents[0].segments[0]).text)) + '</p></div></div><div class="section-title"><h2>' + tr('Document register', '文档目录') + '</h2><small>' + all().length + ' ' + tr('synthetic units', '个合成单元') + '</small></div><div class="register">' + state.documents.map(d => bt('document', d.id, '<small>' + d.id + '</small><b>' + esc(loc(d.title)) + '</b><span>' + esc(loc(d.context)) + '</span><strong>↗</strong>')).join('') + '</div><div class="tools">' + bt('nav', 'review', tr('Review a disagreement', '复核一项分歧')) + bt('nav', 'privacy', tr('Inspect the privacy boundary', '检查隐私边界')) + bt('nav', 'notebook', tr('Open practitioner notebook', '打开教师反思笔记')) + '</div>'; }
function bookForm() {
    const b = state.draftBook || book(), items = b.codes.filter(c => (c.id + ' ' + c.name.join(' ')).toLowerCase().includes(term.toLowerCase())), c = b.codes.find(c => c.id === chosen) || b.codes[0];
    return heading(['Methods / operational definitions', '方法 / 操作定义'], tr('Codebook studio', '编码手册'), tr('Apply a frozen definition in the coding desk. Open a working copy here to propose concepts, group them and consolidate the boundaries.', '编码台使用冻结定义。在此打开工作副本，提出候选概念、分组并确定边界。')) + '<div class="tools">' + tag('v' + b.version + (state.draftBook ? tr(' · working copy', ' · 工作副本') : tr(' · frozen', ' · 已冻结'))) + bt('draft', '', tr('Open working copy', '打开工作副本')) + (state.draftBook ? bt('freeze', '', tr('Freeze new version', '冻结新版本'), 'primary') : '') + bt('calibrate', '', tr('Calibrate on document 01', '用文档 01 校准')) + '</div><div class="split"><aside><label>' + tr('Find a definition', '搜索定义') + '<input id="term" value="' + esc(term) + '"></label><div class="index">' + items.map(c => bt('choose', c.id, '<small>' + c.id + '</small>' + esc(loc(c.name)), 'item ' + (chosen === c.id ? 'on' : ''))).join('') + '</div></aside><article class="paper">' + pill(c.parent, c.parent) + '<h2>' + esc(loc(c.name)) + '</h2><p class="lede">' + esc(loc(c.definition)) + '</p>' + [['include', 'Include', '纳入'], ['exclude', 'Exclude', '排除'], ['anchor', 'Anchor example', '锚定示例'], ['boundary', 'Counterexample', '反例'], ['overlap', 'Overlap rule', '重叠规则']].map(([k, e, z]) => line(tr(e, z), esc(loc(c[k])))).join('') + line(tr('Status', '状态'), c.active ? tr('Active', '启用') : tr('Retired', '弃用')) +
        (state.draftBook ? '<div class="edit"><label>' + tr('Name or new concept', '名称或新概念') + '<input id="cname"></label><label>' + tr('Definition / concept memo', '定义 / 概念备忘') + '<textarea id="cdef"></textarea></label><label>' + tr('Category', '类别') + '<input id="cgroup" value="' + esc(c.parent) + '"></label>' + [['include', 'Include', '纳入'], ['exclude', 'Exclude', '排除'], ['anchor', 'Anchor example', '锚定示例'], ['boundary', 'Counterexample', '反例'], ['overlap', 'Overlap', '重叠规则']].map(([k, en, zh]) => '<label>' + tr(en, zh) + '<input id="book-' + k + '" value="' + esc(loc(c[k])) + '"></label>').join('') + '<div class="tools">' + bt('newcode', '', tr('Propose concept', '提出概念')) + bt('rename', '', tr('Update definition / group', '更新定义或分组')) + bt('retire', '', tr('Retire code', '弃用编码')) + '</div><label>' + tr('Merge selected code into', '将目前编码并入') + '<select id="merge">' + b.codes.filter(x => x.active && x.id !== c.id).map(x => opt(x.id, loc(x.name), '')).join('') + '</select></label>' + bt('merge', '', tr('Record merge', '记录合并')) + '</div>' : '') + '</article></div>';
}
const identifiers = [['Rowan Vale', '罗文'], ['Lantern Quay School', '灯湾学校'], ['STUDENT-DEMO-407', 'STUDENT-DEMO-407'], ['rowan@example.invalid', 'rowan@example.invalid'], ['Mira Demo', '米拉示例'], ['+1 202-555-0143', '+1 202-555-0143']];
function prepWork() {
    const d = state.documents.find(x => x.id === privacyDoc), raw = d.segments.map(s => loc(s.text)).join('\n'), p = state.privacy[d.id + ':' + lang] || { terms: identifiers.map(loc).filter(x => raw.includes(x)), confirmed: false };
    marks = p.terms;
    confirmed = p.confirmed;
    return heading(['Data preparation / privacy inspector', '数据准备 / 隐私检查'], tr('Inspect what would leave.', '检查可能传出的内容。'), tr('The demonstration opens synthetic documents only. Review the marked identifiers and the details a local reader could recognise.', '此演示仅打开合成文档。请检查标识符，以及熟悉当地情况的人可能认出的细节。')) + '<label>' + tr('Document', '文档') + '<select id="privacyDoc">' + state.documents.map(x => opt(x.id, x.id + ' · ' + loc(x.title), d.id)).join('') + '</select></label><div class="duo"><section class="paper">' + pill('Source / synthetic only', '原文 / 合成数据') + '<h2>' + esc(loc(d.title)) + '</h2>' + d.segments.map(s => '<p><small>' + s.id + '</small> ' + esc(loc(s.text)) + '</p>').join('') + '</section><section class="paper tinted"><h2>' + tr('Redaction workprint', '脱敏校样') + '</h2><div class="choices">' + marks.map(m => bt('unmark', m, esc(m) + ' ×', 'chip')).join('') + '</div><label>' + tr('Additional identifying phrase · exact text', '其他识别线索 · 原文短语') + '<input id="manual"></label>' + bt('mark', '', tr('Mask phrase', '遮盖短语')) + '<blockquote>' + esc(redact(raw, marks)).replaceAll('\n', '<br>') + '</blockquote><p>' + tr('Check indirect identifiers, including a unique role paired with a day. Automatic matches cover only listed demonstration strings.', '请检查独特角色与日期等组合线索。自动匹配仅覆盖预设演示字符串。') + '</p>' + bt('confirmmask', '', confirmed ? tr('Reviewed locally ✓', '已本地复核 ✓') : tr('Confirm local review', '确认本地复核'), 'primary') + '</section></div><details><summary>' + tr('Segment boundaries · split or join', '意义单元边界 · 拆分或合并') + '</summary><label>' + tr('Unit to edit', '编辑单元') + '<select id="editunit">' + d.segments.map(x => opt(x.id, x.id + ' · ' + loc(x.text).slice(0, 42), '')).join('') + '</select></label><p>' + tr('Enter a character boundary in both translations. Previously coded units are protected. Edited units receive new IDs and have no model run.', '输入两种译文各自的字符边界。已编码单元受保护。编辑后使用新编号，不再关联模型记录。') + '</p><label>English<input type="number" id="cut0" min="1"></label><label>简体中文<input type="number" id="cut1" min="1"></label><div class="tools">' + bt('split', '', tr('Split unit', '拆分单元')) + bt('join', '', tr('Join with next', '与下一条合并')) + '</div></details>';
}
function prep() { return prepWork() + bt('removedoc', '', tr('Remove document from working copy…', '从工作副本移除此文档…')) + '<details><summary>' + tr('Open a built-in synthetic document', '打开内置合成文档') + '</summary><label>' + tr('Registered source', '登记来源') + '<select id="importid">' + corpus.documents.map(d => opt(d.id, d.id + ' · ' + loc(d.title), privacyDoc)).join('') + '</select></label>' + bt('import', '', tr('Open in working copy', '打开到工作副本')) + '</details>'; }
const writing = new Map();
function note() {
    const unit=seg(), n=state.notebook[unit.id] || {}, draft=writing.get(unit.id) || {};
    const fieldBox=(id,label,value,locked=false)=>'<label>'+label+'<textarea rows="2" data-notefield id="'+id+'" '+(locked?'readonly':'')+'>'+esc(draft[id] ?? value ?? '')+'</textarea></label>';
    const question=(en,zh)=>tr(en,zh);
    const scene=unit.id.startsWith('D01.') ? tr('The writing may be rehearsal for a spoken answer. What in the cards would distinguish rehearsal from difficulty?', '书写也许是在为口头回答做准备。卡片上什么样的内容能区分准备回答和理解困难？') : tr('What other account fits the same words? Which detail could distinguish the two?', '同一句话还容许哪种解释？什么细节能区分两种解释？');
    const step=(i,en,zh,inside)=>'<section class="note-step"><span class="stepnum">'+i+'</span><div><h2>'+tr(en,zh)+'</h2>'+inside+'</div></section>';
    const first=step('01','Notice','留意',fieldBox('noticed',question('What did someone do or say?','你观察到谁做了什么或说了什么？'),n.noticed,!!n.first))+
      step('02','Interpret','解释',fieldBox('personal',question('What did you initially think it meant?','你最初如何理解这一行为？'),n.first,!!n.first)+fieldBox('support',question('Which words support your interpretation?','哪些原文支持你的解释？'),n.support,!!n.first)+(!n.first?bt('notesave','',tr('Keep my first account','保存我的初次反思'),'primary'):''));
    const next=n.first ? step('03','Reconsider','重新审视',(!n.reveal?bt('notereveal','',tr('Read an alternative','查看一种替代解释')):'<aside class="pencil-note"><small>'+tr('Authored prompt · teacher learning','预写提示 · 教师学习')+'</small><p>'+scene+'</p></aside><label>'+tr('Your response to the alternative','你对替代解释的回应')+'<select data-notefield id="stance">'+[['','Choose a response','选择回应'],['retain','Retain my account','保留原解释'],['revise','Revise my account','修订解释'],['reject','Reject the alternative','拒绝替代解释'],['open','Keep both open','两种解释都保留']].map(([id,en,zh])=>opt(id,tr(en,zh),draft.stance??n.stance??'')).join('')+'</select></label>'+fieldBox('revised',question('What is your reading now, and why?','你现在如何理解？为什么？'),n.revised))) : '';
    const plan=n.reveal ? step('04','Plan','计划',fieldBox('actionplan',question('What will you change in the next lesson?','下次教学准备改变什么？'),n.action))+step('05','Observe','观察',fieldBox('observe',question('What will you collect, and when?','什么时候收集哪些证据？'),n.observe)+fieldBox('challenge',question('What finding would challenge your account?','发现什么会动摇你的解释？'),n.challenge)+bt('noteplan','',tr('File my observation plan','保存观察计划'),'primary')):'';
    const filed=n.action?'<section class="note-comparison"><h2>'+tr('My first and current accounts','我的初次与当前反思')+'</h2><div class="duo"><blockquote>'+esc(n.first)+'</blockquote><blockquote>'+esc(n.revised || n.first)+'</blockquote></div><p>'+esc(n.action)+' → '+esc(n.observe)+'</p><p>'+esc(n.challenge || '')+'</p>'+bt('notepreview','',tr('Preview my private note export','预览个人笔记导出'))+'</section>':'';
    return heading(['Teacher reflection / classroom inquiry','教师反思 / 课堂探究'],tr('From noticing to a next observation.','从留意课堂到下一次观察。'))+'<div class="notebook-grid"><aside class="notebook-source">'+pill('Synthetic classroom account','合成课堂札记')+'<h2>'+esc(loc(doc().title))+'</h2><blockquote>'+esc(loc(unit.text))+'</blockquote>'+listDoc()+'<label>'+tr('Passage','片段')+'<select id="note-unit">'+doc().segments.map(s=>opt(s.id,s.id,unit.id)).join('')+'</select></label></aside><div class="notebook-pages">'+first+next+plan+filed+'</div></div>';
}
function reviewBase() { const rows = state.records.filter(r => r.revealed); return heading(['Human–AI review / decision queue', '人机复核 / 判读队列'], tr('A disagreement worth examining', '值得细读的一处分歧'), tr('A matching label can still point to different evidence. Open a reading to compare the source, the suggested span and the researcher’s account.', '相同标签也可能指向不同证据。打开一项判读，对照原文、建议片段与研究者的解释。')) + '<div class="register">' + rows.map(r => bt('openrecord', r.id, '<small>' + r.segment + '</small><b>' + esc(r.initial.memo) + '</b><span>' + esc(issues(r)) + '</span><strong>↗</strong>')).join('') + '</div>' + (!rows.length ? '<p>' + tr('Your review queue is empty. File a reading to add the first comparison.', '队列尚无记录，保存初判后即可开始对照。') + '</p>' : '') + '<h2>' + tr('Examine a recorded model suggestion', '检查一条模型实录') + '</h2><div class="register">' + runs.filter(x => x.status === 'valid').slice(0, 5).map(r => bt('exam', r.segment, '<small>' + r.segment + '</small><b>' + esc(loc(all().find(s => s.id === r.segment)?.text || ['Edited unit', '已编辑单元'])) + '</b><span>' + tr('Read independently', '独立判读') + '</span><strong>↗</strong>')).join('') + '</div>'; }
function auditBase() {
    const rows = auditRows(state, runs).filter(x => x.book === book().version), active = state.records.find(r => r.id === compareId) || state.records.at(-1), row = rows.find(x => x.id === active?.id), b = state.books.find(b => b.version === active?.book) || book(), n = rows.filter(x => x.agreement), values = n.map(x => x.agreement.jaccard).filter(x => x != null);
    return heading(['Analysis / decision provenance', '分析 / 判读来源'], tr('Agreement & audit', '一致与审计'), tr('Inspect changes within one reading. Similar labels describe overlap; whether the evidence supports them still needs a reader.', '逐项检查一次判读中的变化。标签重叠可以计算，解释是否有据仍需读者判断。')) + '<div class="metrics">' + [[rows.length, tr('Filed reviews', '已复核')], [n.length, tr('Comparable model pairs', '可比模型配对')], [values.length ? (values.reduce((a, b) => a + b, 0) / values.length).toFixed(2) : '—', tr('Mean Jaccard', '平均 Jaccard') + ' · v' + book().version], [n.length ? n.filter(x => x.agreement.exact).length + ' / ' + n.length : '—', tr('Exact label sets', '标签集完全一致')]].map(x => '<div><strong>' + x[0] + '</strong><span>' + x[1] + '</span></div>').join('') + '</div>' +
        (active ? '<label>' + tr('Select a recorded reading', '选择判读记录') + '<select id="auditid">' + state.records.map(r => opt(r.id, r.segment + ' · ' + r.mode + ' · ' + r.id.slice(0, 6), active.id)).join('') + '</select></label><div class="tools">' + [['initial', 'Initial', '初判'], ['model', 'Model', '模型'], ['final', 'Reviewed', '复核后']].map(([v, e, z]) => bt('inspect', v, tr(e, z), inspect === v ? 'on' : '')).join('') + '</div><section class="paper">' + (inspect === 'model' ? modelCard(runs.find(x => x.id === active.run)) : active[inspect] ? '<h2>' + tags(active[inspect].codes, b) + '</h2><blockquote>' + esc(active[inspect].span.quote) + '</blockquote><p>' + esc(active[inspect].memo) + '</p>' : tr('This stage has no decision yet.', '该阶段尚无决定。')) + (row ? line(tr('Added / removed codes', '新增 / 移除标签'), row.revision.onlyB.join(', ') + ' / ' + row.revision.onlyA.join(', ')) + line(tr('Model to final · Jaccard', '模型至终判 · Jaccard'), String(row.agreement?.jaccard ?? '—')) : '') + '</section>' : '<div class="paper"><h2>' + tr('Your first comparison starts with a reading.', '先完成一次判读。') + '</h2>' + bt('nav', 'annotate', tr('Open a passage', '打开原文'), 'primary') + '</div>') +
        '<details><summary>' + tr('Metric definitions and event sequence', '指标定义和事件顺序') + '</summary><p>' + tr('Jaccard divides the number of shared labels by the size of the union. Empty unions are excluded from its mean. Exact agreement counts identical sets, including two empty sets. No coefficient of human inter-rater reliability is estimated.', 'Jaccard 为标签交集数量除以并集数量，并集为空时不计入平均。完全一致包含双方均为空集的情况。这里不估计人工编码者间信度。') + '</p><ol>' + state.events.map(e => '<li>' + esc(e.type) + ' · ' + esc(e.segment || e.record?.slice(0, 8) || '') + '</li>').join('') + '</ol></details>';
}
function exportObj() { const records = structuredClone(state.records); for (const r of records.filter(x => x.segment.startsWith('D04.'))) {
    for (const h of [r.initial, r.final, ...r.revisions].filter(Boolean)) {
        h.evidenceStatus = 'withheld_by_privacy_policy';
        h.memo = '[privacy exercise memo withheld]';
        h.span = { language: h.span.language, start: h.span.start, end: h.span.end, quote: '[privacy exercise quotation withheld]' };
    }
}
    const ids = new Set(records.map(r=>r.segment));
    const originalIDs = new Set(corpus.documents.flatMap(d=>d.segments.map(s=>s.id)));
    const segmentSources = all().filter(s=>ids.has(s.id) && !originalIDs.has(s.id) && !s.id.startsWith('D04.')).map(s=>({id:s.id,text:s.text}));
    return { schema: 'reflection-export/1', project: state.id, corpus: 'synthetic/1.0', records, segmentSources, books: state.books, events: state.events, analysis: auditRows(state, runs).map(row=>({...row,labelSpaces:pairedReadings(records.find(x=>x.id===row.id),runs.find(x=>x.id===records.find(r=>r.id===row.id).run),sharedCodes)})), runs: runs.filter(x => state.records.some(r => r.run === x.id)) }; }
function dataBase() { return heading(['Governance / reproducibility', '治理 / 可复现性'], tr('Follow the record.', '沿着记录追溯。'), tr('Inspect exactly which judgments and memos are in the export. A download includes your typed coding memos. Keep sensitive notes out of this demonstration.', '可检查导出所含的判读与备忘。下载文件含你输入的编码备忘，请勿在公开演示中输入敏感信息。')) + '<div class="duo"><section class="paper"><h2>' + tr('Data boundary', '数据边界') + '</h2>' + [['01', 'Synthetic files → browser', '合成文件 → 浏览器'], ['02', 'Browser memory → explicit local save', '浏览器内存 → 手动保存到本机'], ['03', 'Recorded suggestions → human review', '模型建议实录 → 人工复核'], ['04', 'Export preview → downloaded file', '导出预览 → 下载文件']].map(x => line(x[0], tr(x[1], x[2]))).join('') + '<p>' + tr('The research site has no model submission endpoint. Suggestions were computed offline on English synthetic excerpts. No personal notebook entries enter the analysis export.', '网站没有模型提交端点。建议由本机模型对英文合成片段计算。个人反思笔记不进入分析导出。') + '</p>' + bt('nav', 'privacy', tr('Inspect the data', '检查数据')) + '</section><section class="paper"><h2>' + tr('Reproducibility record', '复现记录') + '</h2>' + line(tr('Local model', '本机模型'), 'SmolLM2-135M-Instruct · Q4_K_M') + line(tr('Prompt / run count', '提示版本 / 运行数'), 'constrained-en-1 / ' + runs.length) + line(tr('Input / sampling', '输入 / 采样'), 'EN · seed 42 · T=0') + '<p>' + tr('The model selects from constrained evidence, label and explanation options. English outputs are retained verbatim across interface languages.', '模型从限定的证据、标签及解释选项中选择。切换语言时保留英文原始输出。') + '</p><a href="runs.json">' + tr('Inspect recorded outputs', '查看模型实录') + '</a> · <a href="corpus.csv" download>' + tr('Corpus CSV', '语料 CSV') + '</a> · <a href="reproduce-reading.zip" download>'+tr('Download example and verifier','下载示例与核查脚本')+'</a></section></div><div class="tools">' + bt('preview', 'json', tr('Preview JSON', '预览 JSON')) + bt('preview', 'csv', tr('Preview CSV', '预览 CSV')) + (!embed ? bt('save', '', tr('Save workspace on this device', '手动将工作区保存到本机')) : '') + bt('delete', '', tr('Clear workspace…', '清除工作区…')) + '</div>' + (preview ? '<pre>' + esc(preview) + '</pre>' + bt('download', '', tr('Download previewed file', '下载已预览文件'), 'primary') : ''); }
function render() {
    if(view==='annotate' && run() && (mode==='ai-first'||rec()?.revealed)){
        const seen=seenRuns.get(seg().id)||new Set();seen.add(pendingReading);seenRuns.set(seg().id,seen);
    }
    if(view==='annotate' && mode==='ai-first' && !rec() && run() && !state.events.some(e=>e.type==='ai_first_exposure'&&e.reading===pendingReading)){
        event(state,'ai_first_exposure',{reading:pendingReading,sessionID:visitID,segment:seg().id,book:book().version,run:run().id});
    }
    const opened = [...app.querySelectorAll('details[open]>summary')].map(x => x.textContent); document.documentElement.lang = lang ? 'zh-Hans' : 'en'; app.innerHTML = '<header class="head"><a class="brand" href="' + ('?' + new URLSearchParams([...(embed ? [['embed','1']] : []), ...(guidedEntry ? [['entry','guided-case']] : []), ...(guidedEntry && quickReveal ? [['quick','revealed']] : [])]).toString()) + '"><img src="mark.svg" alt="" width="33" height="33">Reflection <i>Studio</i></a><span class="headsub">' + tr('Qualitative research workspace', '质性研究工作台') + '</span><div class="right">' + tag(tr('Synthetic project', '合成项目')) + bt('language', '', lang ? 'English' : '简体中文') + '</div></header><div class="layout">' + (!embed ? '<nav aria-label="' + tr('Workspace', '工作区') + '">' + pill('Project workspace', '项目工作区') + Object.entries(pages).map(([k, v]) => bt('nav', k, icon(k) + esc(loc(v)), view === k ? 'current' : '', view === k ? 'aria-current="page"' : '')).join('') + '<div class="rail-progress"><small>' + tr('Reviewed units', '已复核单元') + '</small><progress max="' + all().length + '" value="' + new Set(state.records.filter(r => r.final).map(r => r.segment)).size + '"></progress><span>' + new Set(state.records.filter(r => r.final).map(r => r.segment)).size + ' / ' + all().length + '</span></div><a href="../../projects/teacher-reflection-llm.html">↙ ' + tr('Project case study', '作品集案例') + '</a></nav>' : '') + '<main id="main" tabindex="-1"><div class="crumb">' + tr('Fieldnotes collection', '课堂札记集') + ' <span>/</span> ' + esc(loc(pages[view] || pages.desk)) + '<div>' + bt('undo', '', tr('Undo', '撤销'), 'small', undo.length ? '' : 'disabled') + bt('redo', '', tr('Redo', '重做'), 'small', redo.length ? '' : 'disabled') + '</div></div>' + ({ desk, annotate: annotation, book: codebook, privacy: prep, review, audit, notebook: note, data }[view] || desk)() + '</main></div>'; document.body.classList.toggle('embedded', embed); for (const summary of app.querySelectorAll('details>summary'))
    if (opened.includes(summary.textContent))
        summary.parentNode.open = true; if (embed) {
    const r = rec() || state.records.at(-1), m = r?.revealed ? runs.find(x => x.id === r.run) : null;
    parent.postMessage({ type: 'reflection-decision', workspace: state.id, record: r?.id || null, caseCandidateAtFiling:r?.exposureContext?.quickCandidateShown || 'unknown', segment: r?.segment || seg().id, initial: r?.initial.codes ?? null, candidate: m ? [m.code] : null, reviewed: r?.final?.codes ?? null, revisionCount: r?.revisions?.length || 0 }, location.origin);
} }
function pstate() { return { terms: [...marks], confirmed }; }
function resetMarks(next, ok = false) { snapshot(); state.privacy[privacyDoc + ':' + lang] = { terms: next, confirmed: ok }; event(state, ok ? 'privacy_reviewed' : 'mask_changed', { document: privacyDoc, language: lang }); render(); }
function editUnits(action) { const d = state.documents.find(d => d.id === privacyDoc), i = d.segments.findIndex(s => s.id === $('#editunit').value), s = d.segments[i], next = d.segments[i + 1], inUse = x => state.records.some(r => r.segment === x.id) || state.notebook[x.id]; if (inUse(s) || (action === 'join' && (!next || inUse(next))))
    return message(tr('Choose uncoded adjoining units. Existing readings keep their original boundaries.', '请选择未编码的相邻单元。已有判读保留原边界。')); let units = []; if (action === 'split') {
    const cuts = [$('#cut0').valueAsNumber, $('#cut1').valueAsNumber];
    if (cuts.some((n, j) => !Number.isInteger(n) || n <= 0 || n >= [...s.text[j]].length))
        return message(tr('Enter an interior boundary for both languages.', '请分别输入位于文本内部的字符边界。'));
    units = [0, 1].map(side => s.text.map((t, j) => side ? [...t].slice(cuts[j]).join('') : [...t].slice(0, cuts[j]).join('')));
}
else
    units = [s.text.map((t, j) => t + ' ' + next.text[j])]; snapshot(); d.segments.splice(i, action === 'split' ? 1 : 2, ...units.map(text => ({ id: d.id + '.' + uid().slice(0, 8), doc: d.id, text }))); let starts = [0, 0]; d.segments.forEach(u => { u.bounds = u.text.map((t, j) => { const start = starts[j], end = start + [...t].length; starts[j] = end + 1; return [start, end]; }); }); delete state.privacy[d.id + ':0']; delete state.privacy[d.id + ':1']; event(state, 'boundaries_changed', { document: d.id, action }); render(); }
function restore(which) { let source = which === 'undo' ? undo : redo, dest = which === 'undo' ? redo : undo; if (!source.length)
    return; dest.push(JSON.stringify(state)); const seq = state.seq, events = state.events; state = JSON.parse(source.pop()); state.seq = seq; state.events = events; event(state, which); selectUnit(seg().id); preview = ''; render(); }
function field(id) { return $(id)?.value.trim() || ''; }
let format = 'json', guided = false, expanded = false, band = 'all', fixture = 0, axis = 'initial-model', scope = 'all', node = 'source';
app.addEventListener('input', e => { if(e.target.matches('[data-notefield]')) { const values=writing.get(seg().id)||{}; values[e.target.id]=e.target.value; writing.set(seg().id,values); } if (e.target.id === 'memo')
    memo = e.target.value; if (e.target.id === 'term') {
    term = e.target.value;
    render();
    $('#term').focus();
    $('#term').setSelectionRange(term.length, term.length);
} });
app.addEventListener('change', e => { const v = e.target.value; switch (e.target.id) {
    case 'note-unit': selectUnit(v);break;
    case 'doc':
        selectUnit(state.documents.find(x => x.id === v).segments[0].id);
        break;
    case 'privacyDoc':
        privacyDoc = v;
        break;
    case 'scope':
        scope = v;
        preview = '';
        break;
    case 'decision':
        decision = v;
        return;
    case 'auditid':
        compareId = v;
        break;
    default: return;
} render(); });
app.addEventListener('click', e => {
    const el = e.target.closest('button[data-a]');
    if (!el)
        return;
    const a = el.dataset.a, v = el.dataset.v, s = seg(), r = rec();
    if (a !== 'download')
        $('#status').textContent = '';
    switch (a) {
        case 'proposal': {
            const c = concepts.find(x => x.valid && x.id === v);
            if (c && state.draftBook) {
                $('#cname').value = c.output.concept;
                $('#cdef').focus();
            }
            return;
        }
        case 'demodesk': demonstration=true;view='audit';break;
        case 'demoread': demonstration=!demonstration;break;
        case 'teacherroute': selectUnit(all().find(u=>u.id==='D01.01')?.id || seg().id);go('notebook');return;
        case 'expandcodes':
            expanded = !expanded;
            break;
        case 'band':
            band = v;
            break;
        case 'recode': {
            const old = state.records.find(r => r.id === v);
            if (!old)
                return;
            mode = 'human-first';
            selectUnit(old.segment, false);
            event(state, 're_review_opened', { priorRecord: old.id, book: book().version, segment: old.segment });
            go('annotate');
            return;
        }
        case 'import': {
            const id = $('#importid').value, item = corpus.documents.find(d => d.id === id);
            if (!item)
                return;
            if (!state.documents.some(d => d.id === id)) {
                snapshot();
                state.documents.push(structuredClone(item));
            }
            event(state, 'synthetic_document_opened', { document: id });
            privacyDoc = id;
            break;
        }
        case 'fixture':
            fixture = Number(v);
            break;
        case 'axis':
            axis = v;
            break;
        case 'node':
            node = v;
            break;
        case 'scope':
            scope = v;
            break;
        case 'guide':
            guided = true;
            mode = 'human-first';
            selectUnit('D01.01', false);
            go('annotate');
            return;
        case 'endguide':
            guided = false;
            break;
        case 'nav':
            go(v);
            return;
        case 'language':
            lang = 1 - lang;
            render();
            return;
        case 'document':
            event(state, 'document_opened', { document: v });
            selectUnit(state.documents.find(d => d.id === v).segments[0].id);
            go('annotate');
            return;
        case 'unit':
            selectUnit(v);
            event(state, 'segment_selected', { segment: v });
            break;
        case 'context':
            document.body.classList.toggle('show-context');
            event(state, 'context_toggled', { segment: s.id });
            return;
        case 'exam':
        case 'calibrate':
            mode = 'human-first';
            selectUnit(a === 'exam' ? v : 'D01.01', false);
            go('annotate');
            return;
        case 'new':
            clearDraft();
            break;
        case 'mode':
            if (mode === v)
                return;
            mode = v;
            clearDraft();

            break;
        case 'quote':
        case 'selection': {
            let selection;
            if (a === 'quote')
                selection = span(loc(s.text), v);
            else {
                const sel = window.getSelection(), root = $('.passage.here p');
                if (sel?.rangeCount && root?.contains(sel.anchorNode) && root.contains(sel.focusNode)) {
                    const range = sel.getRangeAt(0), before = range.cloneRange();
                    before.selectNodeContents(root);
                    before.setEnd(range.startContainer, range.startOffset);
                    const q = range.toString(), start = [...before.toString()].length;
                    if (q.trim() && [...loc(s.text)].slice(start, start + [...q].length).join('') === q)
                        selection = { quote: q, start, end: start + [...q].length };
                }
            }
            if (!selection)
                return message(tr('Select text from the active passage.', '请从当前片段选取原文。'));
            evidence = { ...selection, language: lang ? 'zh-Hans' : 'en' };
            event(state, 'evidence_highlighted', { segment: s.id, language: evidence.language, start: evidence.start, end: evidence.end });
            break;
        }
        case 'code':
            selected = selected.includes(v) ? selected.filter(x => x !== v) : [...selected, v];
            break;
        case 'seal':
        case 'file':
            persistReading(a);
            return;
        case 'reveal':
            if (!r || r.revealed)
                return;
            snapshot();
            r.revealed = true;
            r.run = run()?.id || null;
            event(state, 'suggestion_revealed', { record: r.id, run: r.run });
            break;
        case 'openrecord': {
            const record = state.records.find(x => x.id === v);
            if (record.book !== book().version) {
                compareId = v;
                go('audit');
                return;
            }
            mode = record.mode;
            selectUnit(record.segment, false);
            activeId = v;
            const h = record.final || record.initial;
            evidence = h.span;
            selected = [...h.codes];
            memo = h.memo;
            decision = h.decision || 'retain';
            go('annotate');
            return;
        }
        case 'inspect':
            inspect = v;
            break;
        case 'choose':
            chosen = v;
            break;
        case 'draft':
            if (!state.draftBook) {
                snapshot();
                state.draftBook = structuredClone(book());
                state.draftBook.version = '1.' + state.books.length;
                event(state, 'codebook_draft', { version: state.draftBook.version });
            }
            break;
        case 'newcode':
        case 'rename':
        case 'retire':
        case 'merge': {
            const b = state.draftBook;
            if (!b)
                return;
            const c = b.codes.find(c => c.id === chosen), name = field('#cname'), definition = field('#cdef');
            if (a === 'newcode' && (!name || !definition))
                return message(tr('Supply a concept name and operational definition.', '请填写概念名称及操作定义。'));
            snapshot();
            if (a === 'newcode') {
                const id = 'C-' + uid().slice(0, 5);
                b.codes.push({ ...structuredClone(original.codes[0]), id, name: [name, name], definition: [definition, definition], parent: field('#cgroup') || 'Candidate', active: true, ...Object.fromEntries(['include', 'exclude', 'anchor', 'boundary', 'overlap'].map(k => [k, ['Pending calibration', '待校准']])) });
                chosen = id;
            }
            else if (a === 'rename') {
                if (name)
                    c.name[lang] = name;
                if (definition)
                    c.definition[lang] = definition;
                c.parent = field('#cgroup') || c.parent;
                for (const k of ['include', 'exclude', 'anchor', 'boundary', 'overlap'])
                    if (field('#book-' + k))
                        c[k][lang] = field('#book-' + k);
            }
            else {
                c.active = false;
                if (a === 'merge')
                    c.mergedInto = $('#merge').value;
            }
            event(state, 'codebook_' + a, { code: chosen, version: b.version });
            break;
        }
        case 'freeze':
            if (!state.draftBook)
                return;
            if (state.draftBook.codes.some(c => c.active && ['include', 'exclude', 'anchor', 'boundary', 'overlap'].some(k => c[k].every(v => ['Pending calibration', '待校准'].includes(v))))) {
                message(tr('Complete the inclusion, exclusion, example, counterexample and overlap fields of every active candidate before freezing.', '冻结之前请补齐启用候选编码的纳入、排除、正反例及重叠规则。'));
                return;
            }
            snapshot();
            state.books.push(state.draftBook);
            state.draftBook = null;
            event(state, 'codebook_frozen', { version: book().version });
            clearDraft();
            break;
        case 'mark': {
            const val = field('#manual');
            if (!val || !state.documents.find(d => d.id === privacyDoc).segments.some(s => loc(s.text).includes(val)))
                return message(tr('Enter a phrase present in the source.', '请输入原文中存在的短语。'));
            resetMarks([...new Set([...marks, val])]);
            return;
        }
        case 'unmark':
            resetMarks(marks.filter(x => x !== v));
            return;
        case 'confirmmask':
            resetMarks(marks, true);
            return;
        case 'split':
        case 'join':
            editUnits(a);
            return;
        case 'notepreview': {
            format = 'json';
            scope = 'all';
            go('data');
            preview = JSON.stringify({ schema: 'personal-reflection/1', segment: s.id, note: state.notebook[s.id] }, null, 2);
            render();
            return;
        }
        case 'notesave':
        case 'notereveal':
        case 'noteplan': {
            const n = state.notebook[s.id] || {};
            if (a === 'notesave' && ['#personal','#noticed','#support'].some(id=>!field(id)) || a === 'noteplan' && ['#stance','#revised','#actionplan','#observe','#challenge'].some(id=>!field(id)))
                { const missing=(a==='notesave'?['#noticed','#personal','#support']:['#stance','#revised','#actionplan','#observe','#challenge']).find(id=>!field(id));$(missing)?.focus();return message(tr('Complete the highlighted field to file this entry.','请填写当前聚焦的项目，再保存记录。')); }
            snapshot();
            if (a === 'notesave')
                Object.assign(n,{first:field('#personal'),noticed:field('#noticed'),support:field('#support')});
            if (a === 'notereveal')
                n.reveal = true;
            if (a === 'noteplan')
                Object.assign(n, { revised: field('#revised'), action: field('#actionplan'), observe: field('#observe'), stance: field('#stance'), why:n.why||'', challenge: field('#challenge') });
            state.notebook[s.id] = n; writing.delete(s.id);
            event(state, a, { segment: s.id });
            break;
        }
        case 'preview': {
            format = v;
            const exp = exportObj();
            if (scope !== 'all') {
                exp.records = exp.records.filter(r => r.id === scope);
                exp.segmentSources = exp.segmentSources.filter(s=>exp.records.some(r=>r.segment===s.id));
                exp.analysis = exp.analysis.filter(r => r.id === scope);
                exp.events = exp.events.filter(e => e.record === scope);
                exp.runs = exp.runs.filter(x => exp.records.some(r => r.run === x.id));
            }
            preview = v === 'json' ? JSON.stringify(exp, null, 2) : csv([['record', 'segment', 'book', 'order', 'initial', 'final', 'decision', 'jaccard', 'initial_quote', 'final_quote', 'final_memo','initial_model_full','initial_model_shared','initial_final_full','initial_final_shared','model_final_full','model_final_shared','previously_exposed','session_id','case_passage_presented','quick_candidate_shown','other_prior_exposure'], ...exp.analysis.map(x => { const r = exp.records.find(r => r.id === x.id); return [x.id, x.segment, x.book, x.mode, x.initial, x.final, x.decision, x.agreement?.jaccard, r.initial.span.quote, r.final.span.quote, r.final.memo,...x.labelSpaces.flatMap(pair=>[pair.full?.jaccard??'',pair.shared?.jaccard??'']),r.previouslyExposed,r.sessionID||'',r.exposureContext?.casePassagePresented||'unknown',r.exposureContext?.quickCandidateShown||'unknown','unknown']; })]);
            break;
        }
        case 'download':
            if (preview) {
                const url = URL.createObjectURL(new Blob([preview], { type: format === 'json' ? 'application/json' : 'text/csv;charset=utf-8' })), link = document.createElement('a');
                link.href = url;
                link.download = 'reflection-' + state.id.slice(0, 8) + '.' + format;
                link.click();
                setTimeout(() => URL.revokeObjectURL(url), 1000);
            }
            return;
        case 'save':
            if (embed)
                return;
            try {
                localStorage.setItem(key, JSON.stringify(state));
                message(tr('Saved on this browser. Later edits require another explicit save.', '已保存到此浏览器。后续修改需再次手动保存。'));
            }
            catch {
                message(tr('Local storage unavailable. Preview and download a copy.', '本地存储不可用，可预览并下载副本。'));
            }
            return;
        case 'removedoc': {
            const target = privacyDoc;
            if (state.documents.length < 2 || !confirm(tr('Remove the document and its associated judgments from this working copy?', '从工作副本移除此文档及其判读？')))
                return;
            const ids = state.documents.find(d => d.id === target).segments.map(x => x.id), rr = state.records.filter(r => ids.includes(r.segment)).map(r => r.id);
            state.documents = state.documents.filter(d => d.id !== target);
            state.records = state.records.filter(r => !ids.includes(r.segment));
            state.events = state.events.filter(e => !rr.includes(e.record) && !ids.includes(e.segment) && e.document !== target);
            ids.forEach(id => {delete state.notebook[id];writing.delete(id)});
            for (const k of Object.keys(state.privacy))
                if (k.startsWith(target + ':'))
                    delete state.privacy[k];
            undo = [];
            redo = [];
            preview = '';
            if (!embed)
                try {
                    localStorage.removeItem(key);
                }
                catch { }
            privacyDoc = state.documents[0].id;
            selectUnit(state.documents[0].segments[0].id);
            event(state, 'document_removed', { document: target });
            break;
        }
        case 'delete':
            if (!confirm(tr('Clear this workspace, including its saved copy and personal notes?', '清除此工作区、已保存副本和个人笔记？')))
                return;
            if (!embed)
                try {
                    localStorage.removeItem(key);
                }
                catch { }
            writing.clear(); seenRuns.clear(); demonstration=false;state = fresh(corpus.documents, original);
            undo = [];
            redo = [];
            clearDraft();
            preview = '';
            sid = 'D01.02';
            break;
        case 'undo':
        case 'redo':
            restore(a);
            return;
        default: return;
    }
    render();
    if (['quote', 'code', 'choose', 'inspect', 'mode', 'unit'].includes(a)) {
        const target = [...app.querySelectorAll('button[data-a]')].find(b => b.dataset.a === a && b.dataset.v === v);
        target?.focus({ preventScroll: true });
    }
});
function embeddedObserver() {
    if (embed) {
        new ResizeObserver(() => { const height = Math.ceil(app.getBoundingClientRect().height + $('#status').getBoundingClientRect().height + 8); if (height !== caseSize) {
            caseSize = height;
            parent.postMessage({ type: 'reflection-studio-height', height }, location.origin);
        } }).observe(app);
        window.addEventListener('message', e => { if (e.origin === location.origin && e.source === parent && e.data?.type === 'reflection-studio-language') {
            lang = e.data.lang === 'zh' ? 1 : 0;
            render();
        } });
    }
}
function editionHistory() { return '<section class="exercise"><h2>' + tr('Edition history', '版本历史') + '</h2>' + state.books.map((b, i) => { const prior = state.books[i - 1], changed = b.codes.filter(c => JSON.stringify(c) !== JSON.stringify(prior?.codes.find(x => x.id === c.id))).map(c => c.id), affected = prior ? state.records.filter(r => r.book === prior.version && [...r.initial.codes, ...(r.final?.codes || [])].some(c => changed.includes(c))) : []; return '<details><summary>v' + b.version + ' · ' + b.codes.length + ' ' + tr('definitions', '项定义') + '</summary><p>' + tr('New or changed definitions', '新增或修改定义') + ' · ' + esc(changed.join(', ') || '—') + '</p><p>' + tr('Earlier readings using changed codes', '使用变更编码的早期判读') + ' · ' + affected.length + '</p>' + affected.map(r => bt('recode', r.id, esc(r.segment) + ' · ' + tr('Review in current edition', '按当前版本复核'))).join('') + '</details>'; }).join('') + '</section>'; }
function codebook() { return bookForm() + editionHistory() + '<details class="exercise"><summary>'+tr('Inspect a recorded developer revision · OBS','查看一次真实开发修订 · OBS')+'</summary><div class="edition-line"><article><small>v1.0</small><p>'+esc(loc(editionExample.before.definition))+'</p></article><article><small>'+tr('Counterexample','边界反例')+'</small><p>'+esc(loc(editionExample.before.boundary))+'</p></article><article><small>v'+esc(editionExample.version)+' · EN</small><p>'+esc(editionExample.after.definition[0])+'</p></article></div><p>'+tr('The revision distinguishes a visible act from a claim about its cause. The earlier filed judgment retains its binding.','修订区分可见行为与因果判断。先前已归档的判读仍保留原绑定。')+' '+esc(editionExample.unit)+' · v'+esc(editionExample.recordVersion)+'</p></details>' + '<section class="exercise"><h2>' + tr('Open concepts from one calibration document', '校准文档的开放概念') + '</h2><p>' + tr('These unconstrained English proposals share the same small model. Exact quotation is checked before a proposal may enter a working copy. Researchers still have to write a usable definition.', '这些英文开放概念由同一本机小模型提出。引文核对通过后才能进入工作副本，研究者仍需撰写操作定义。') + '</p>' + concepts.map(x => '<details><summary>' + x.segment + ' · ' + (x.valid ? tr('Quotation verified', '引文已核对') : tr('Quarantined quotation', '引文已隔离')) + '</summary>' + line(tr('Proposed concept', '候选概念'), esc(x.output?.concept)) + line(tr('Submitted quote', '模型给出的引文'), esc(x.output?.quote)) + line(tr('Missing context (model)', '缺失语境（模型）'), esc(x.output?.missingContext)) + (x.valid && state.draftBook ? bt('proposal', x.id, tr('Use as a concept draft', '作为概念草稿')) : '') + '</details>').join('') + '</section>'; }
const examples = [
    ['D01.01', 'OBS', 'OBS', 'Same code, different reason', '同一编码，不同理由', 'The writing is visible.', '书写行为可见。', 'Silence proves engagement.', '沉默证明了投入。'],
    ['D01.03', 'OBS', 'INT', 'A missing neighbouring passage', '忽视了相邻的语境', 'The earlier cards show more than silence alone.', '此前的卡片提供了更多线索。', 'The class did not have an answer.', '全班都答不上来。'],
    ['D01.02', 'INT', 'OBS', 'An inference becomes a fact', '把推测当成事实', '“I took” marks an interpretation.', '“我当时以为”标出了推断。', 'The question was too hard.', '问题太难。'],
    ['D01.04', 'ALT', 'UNC', 'Two defensible readings', '两种可辩护的解释', 'The teacher offers competing accounts.', '教师给出了竞争性解释。', 'The writer leaves the cause open.', '作者没有确定原因。'],
    ['D02.01', 'OBS', 'OBS', 'The citation cannot be found', '引文无法定位', 'Verify the exact passage.', '核查逐字引文。', 'Every pupil answered aloud.', '每个学生都大声回答了。'],
    ['D06.05', 'NONE', 'NEW', 'The available codes do not fit', '既有编码无法覆盖', 'An administrative detail may be out of scope.', '行政细节可能超出范围。', 'A proposed logistics code needs a definition.', '建议的后勤编码需要定义。']
];
function issues(r) { const x = runs.find(m => m.id === r.run), out = []; if (!x)
    return tr('No compatible run', '没有兼容实录'); if (!compare(r.initial.codes, x.code === 'NONE' ? [] : [x.code]).exact)
    out.push(tr('different labels', '标签不同')); if (r.initial.span.language !== 'en')
    out.push(tr('different text language', '原文语言不同'));
else if (r.initial.span.quote !== x.quote)
    out.push(tr('different spans', '证据范围不同')); if (r.final?.decision === 'codebook' || r.final?.decision === 'unresolved')
    out.push(tr('review requested', '请求复核')); return out.join(' · ') || tr('Matching labels and spans; check reasons', '标签和引文相符，请核查理由'); }
function review() { const x = examples[fixture], s = all().find(s => s.id === x[0]), q = s ? loc(s.text) : tr('Removed from working copy', '已从工作副本移除'); return reviewBase() + '<section class="exercise"><div class="section-title"><h2>' + tr('Failure case files', '失败案例档案') + '</h2>' + tag(tr('Injected test fixtures', '人工构造的测试案例')) + '</div><div class="tools">' + examples.map((x, i) => bt('fixture', i, String(i + 1).padStart(2, '0'), i === fixture ? 'on' : '', 'aria-label="' + esc(tr(x[3], x[4])) + '"')).join('') + '</div><h3>' + tr(x[3], x[4]) + '</h3><blockquote>' + esc(q) + '</blockquote><div class="duo">' + [[x[1], x[5], x[6], 'Authored first reading', '预写初判'], [x[2], x[7], x[8], 'Injected candidate', '测试候选']].map(y => '<div class="paper">' + pill(y[3], y[4]) + '<h3>' + esc(codeName(y[0])) + '</h3><p>' + tr(y[1], y[2]) + '</p></div>').join('') + '</div>' + (s ? bt('exam', s.id, tr('Make my own reading →', '开始自己的判读 →')) : '') + '</section>'; }
function auditView() { const allRows = auditRows(state, runs); const rr = allRows.map(row => { const a = axis === 'model-final' ? row.candidate : row.initial, b = axis === 'initial-model' ? row.candidate : row.final; return { row, pair: a && b ? compare(a, b) : null }; }).filter(x => x.pair); return auditBase() + '<section class="exercise"><h2>' + tr('Follow a label set', '追踪标签集合') + '</h2><div class="tools">' + [['initial-model', 'Initial → model', '初判 → 模型'], ['initial-final', 'Initial → reviewed', '初判 → 终判'], ['model-final', 'Model → reviewed', '模型 → 终判']].map(x => bt('axis', x[0], tr(x[1], x[2]), axis === x[0] ? 'on' : '')).join('') + '</div><div class="register">' + rr.map(({ row, pair }) => bt('openrecord', row.id, '<small>' + row.segment + '</small><b>' + esc(pair.onlyA.join(' + ') || '∅') + ' → ' + esc(pair.intersection.join(' + ') || '∅') + ' → ' + esc(pair.onlyB.join(' + ') || '∅') + '</b><span>' + tr('Overlap', '重叠') + ' ' + pair.intersection.length + ' / ' + (pair.intersection.length + pair.onlyA.length + pair.onlyB.length) + '</span><strong>↗</strong>')).join('') + '</div><small>' + tr('Left only → shared → right only. Open a row to inspect its evidence.', '仅左侧 → 共有 → 仅右侧。打开一行可复核证据。') + ' · n = ' + rr.length + '</small></section>'; }
function dispositions() { const rows = auditRows(state, runs); return '<section class="exercise"><h2>' + tr('Review decisions', '复核决定') + '</h2><div class="tools">' + ['all', ...new Set(rows.map(r => r.decision))].map(k => bt('band', k, esc(k) + ' · ' + rows.filter(r => k === 'all' || r.decision === k).length, band === k ? 'on' : '')).join('') + '</div>' + rows.filter(r => band === 'all' || r.decision === band).map(r => bt('openrecord', r.id, r.segment + ' · v' + esc(r.book), 'small')).join(' ') + '</section>'; }
function audit() { const rows = auditRows(state, runs), versions = [...new Set(rows.map(r => r.book))]; const demo=developerReading.records[0],current=state.records.find(x=>x.id===compareId && x.final)||state.records.filter(x=>x.final).at(-1), chosen=demonstration?demo:current;
    const exhibit='<section class="exercise"><h2>'+tr('One reading, two label spaces','一次判读，两种标签空间')+'</h2>'+bt('demoread','',demonstration?tr('Return to my readings','返回我的判读'):tr('Load developer demonstration','载入开发演示'),'small','aria-pressed="'+demonstration+'"')+(chosen?readingExhibit(chosen,runs.find(m=>m.id===chosen.run),sharedCodes,(demonstration?original:state.books.find(b=>b.version===chosen.book)),lang,demonstration?tr('Developer demonstration · read-only','开发演示 · 只读'):tr('My workspace','我的工作区')):para(tr('File a review to compare your own judgments, or inspect the isolated developer example.','完成复核即可比较你的判读，也可以查看独立的开发演示。')))+'</section>';
    if (demonstration) {
        const unit = corpus.documents.flatMap(d=>d.segments).find(s=>s.id===demo.segment);
        return exhibit + '<details class="paper"><summary>'+tr('Read the complete synthetic passage','阅读完整的合成片段')+'</summary><p>'+esc(loc(unit.text))+'</p></details>';
    }
    return exhibit + auditView() + dispositions() + versions.map(ver => { const b = state.books.find(x => x.version === ver), subset = rows.filter(x => x.book === ver); const pairs = subset.map(x => [x, axis === 'model-final' ? x.candidate : x.initial, axis === 'initial-model' ? x.candidate : x.final]).filter(([, a, c]) => a && c); return '<section class="exercise"><h2>' + tr('Code overlap ledger', '编码重叠台账') + '</h2><p>' + tr('Count one appearance per reading on each side. Select a reading to inspect its quote.', '每次判读中的每个编码在每侧只计一次。可打开对应判读复核引文。') + ' · v' + ver + ' · n = ' + pairs.length + '</p><table><thead><tr><th>' + tr('Code', '编码') + '</th><th>' + tr('Left', '左侧') + '</th><th>' + tr('Shared', '共有') + '</th><th>' + tr('Right', '右侧') + '</th><th>' + tr('Readings', '判读') + '</th></tr></thead><tbody>' + b.codes.map(code => { const items = pairs.filter(([, a, c]) => a.includes(code.id) || c.includes(code.id)); if (!items.length)
    return ''; const counts = [items.filter(([, a]) => a.includes(code.id)).length, items.filter(([, a, c]) => a.includes(code.id) && c.includes(code.id)).length, items.filter(([, a, c]) => c.includes(code.id)).length]; return '<tr><th scope="row">' + esc(loc(code.name)) + '</th>' + counts.map(n => '<td><meter min="0" max="' + pairs.length + '" value="' + n + '"></meter> ' + n + '</td>').join('') + '<td>' + items.map(([r]) => bt('openrecord', r.id, esc(r.segment), 'small')).join(' ') + '</td></tr>'; }).join('') + '</tbody></table></section>'; }).join(''); }
function data() { const r = state.records.find(x => x.id === compareId) || state.records.at(-1), s = all().find(x => x.id === r?.segment) || seg(), x = runs.find(x => x.id === r?.run), nodes = [['source', 'Source', '原文', s.id + ' · ' + esc(loc(s.text))], ['mask', 'Privacy review', '脱敏复核', state.privacy[s.doc + ':' + lang]?.confirmed ? tr('Reviewed locally', '已在本地复核') : tr('No recorded review in this language', '此语言暂无复核记录')], ['model', 'Model output', '模型输出', x ? x.id + ' · ' + esc(x.quote) : tr('No revealed output for this decision', '此次判读没有揭示的输出')], ['human', 'Human review', '人工复核', r?.final ? esc(r.final.memo) : tr('No final memo filed', '尚未提交终判理由')], ['store', 'Storage', '存储', tr('In-memory editing. Explicit saves are unencrypted browser storage.', '内存编辑。手动保存使用未加密的浏览器存储。')], ['export', 'Export', '导出', tr('Preview selects an exact payload. Notebook entries are excluded.', '预览确定导出内容。个人反思笔记不参与导出。')]]; return dataBase() + '<div class="paper"><h2>' + tr('Trace a decision', '追踪一项判读') + '</h2><div class="tools">' + nodes.map(([id, en, zh]) => bt('node', id, tr(en, zh), node === id ? 'on' : '')).join('') + '</div><p>' + nodes.find(n => n[0] === node)[3] + '</p><label>' + tr('Export scope', '导出范围') + '<select id="scope">' + opt('all', tr('All readings', '全部判读'), scope) + state.records.map(r => opt(r.id, r.segment + ' · ' + r.id.slice(0, 8), scope)).join('') + '</select></label></div>'; }
if (!pages[view])
    view = 'desk';
selectUnit(seg().id);
render();
embeddedObserver();
