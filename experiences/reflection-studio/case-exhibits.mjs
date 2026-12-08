import { escapeText as e, choiceSpace, readingExhibit } from './interpretation.mjs';
const $=selector=>document.querySelector(selector), zh=()=>document.documentElement.lang.startsWith('zh'), t=(en,cn)=>zh()?cn:en;
const asset=new URL('./',import.meta.url);
const files=['corpus','runs','concepts','codebook','developer-reading','developer-edition','receipts/D01.01'];
const [corpus,runs,concepts,book,demo,edition,receipt]=await Promise.all(files.map(async f=>(await fetch(new URL(f+'.json',asset))).json()));
const units=corpus.documents[0].segments, r=runs.find(x=>x.id==='SM2-D01.01'), modelSpace=choiceSpace(receipt);
let lens='OBS', route='quick', timing='human', failure=0, boundary=0, space='full', initial='', exposed=false, choice='', revised='', indirect=false;
const button=(attr,value,label,on=false)=>'<button type="button" data-'+attr+'="'+value+'" aria-pressed="'+on+'">'+label+'</button>';
const pressed=(attr,value)=>document.querySelectorAll('[data-'+attr+']').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset[attr]===value)));
const pair=(en,cn)=>[en,cn];
const nodes=[
 [pair('Browser memory','浏览器内存'), 'state.documents / state.records',pair('The bundled synthetic passage and your current work live in this page. Refreshing drops unsaved work.','本页内存保存内置合成片段和当前操作。刷新将丢弃未保存的工作。')],
 [pair('Explicit local save','主动本地保存'),'reflection-studio:synthetic:1',pair('Save writes the working copy, including personal notes, to ordinary origin-local storage. Clear workspace removes this key. The case exercise cannot save here.','主动保存会将工作副本和个人笔记写入同源的普通浏览器存储。清除工作区会移除该键。案例练习不能写入此处。')],
 [pair('Offline inference','独立离线推理'),'requestUTF8 → responseUTF8',pair('A separate developer process submitted synthetic English to a loopback model. D04 was excluded. The public interface has no model submission endpoint.','独立开发进程将合成英文送往回环模型。D04 整篇排除。公开界面没有模型提交端点。')],
 [pair('Recorded candidates','模型候选实录'),'receipts/*.json · runs.json',pair('Static request and response receipts are served with the project. Clearing the working copy cannot remove these public synthetic files.','请求和响应随项目静态提供。清除工作副本不会移除公开合成文件。')],
 [pair('Human judgments','人工判读'),'records[].initial / final / revisions',pair('Filing captures your quote, code and rationale within this workspace. Only an explicit save or download persists it beyond this page.','提交保存本次工作区内的引文、标签与理由。只有主动本地保存或下载才会在离开本页后保留。')],
 [pair('Private notebook','个人反思笔记'),'notebook[segment] · personal-reflection/1',pair('Teacher entries have a separate export. Research exports omit their text. On a shared device, clear any explicitly saved copy.','教师笔记单独导出，研究导出不含笔记正文。在共享设备上应清除主动保存的副本。')],
 [pair('Exported files','导出文件'),'reflection-export/1 · JSON / CSV',pair('Preview before download. Research memos travel in the research export. Previously downloaded files must be deleted separately.','下载前可预览。研究导出包含编码备忘。已下载的文件需另行删除。')]
];
let quickRevealRecorded=false;
function markCaseReveal(){
  quickRevealRecorded=true;
  document.querySelectorAll('a[href*="entry=guided-case"]').forEach(a=>{
    const url=new URL(a.href); url.searchParams.set('quick','revealed');a.href=url.href;
  });
  sendCaseContext();
}
function sendCaseContext(){
  if(quickRevealRecorded) $('#practice')?.contentWindow?.postMessage({type:'case-quick-reveal',segment:'D01.01'},location.origin);
}
$('#practice').addEventListener('load',sendCaseContext);
function quick(){
  const options=[['OBS','Reported observation','报告的观察'],['INT','Pedagogical interpretation','教学解释']];
  const sourceOk=[...units[0].text[0]].slice(...r.span).join('')===r.quote;
  const codeOk=book.version===r.book&&book.codes.some(c=>c.id===r.code)&&modelSpace.includes(r.code);
  const decisions=[['retain','Keep my reading','保留初判'],['modify','Revise my reading','修订判读'],['reject','Reject the rationale','拒绝模型理由'],['unresolved','Leave unresolved','暂不解决']];
  $('#quick').innerHTML='<small>D01.01 · '+t('Synthetic passage / quick reading','合成片段 / 快速判读')+'</small><blockquote>“'+e(units[0].text[zh()?1:0])+'”</blockquote>'+
  (!exposed?'<p>'+t('What does the first sentence support? Choose a reading, then uncover the recorded alternative.','第一句能支持哪种判断？先选择，再揭示模型实录。')+'</p><div class="switches">'+options.map(([v,en,cn])=>button('initial',v,t(en,cn),v===initial)).join('')+'</div><button type="button" data-uncover '+(!initial?'disabled':'')+'>'+t('Reveal recorded reading','揭示模型实录')+'</button>':
  '<div class="reading-triptych"><article><small>'+t('Your first reading','你的初判')+'</small><h3>'+e(initial)+'</h3><p>'+e(t(...options.find(x=>x[0]===initial).slice(1)))+'</p></article><article><small>'+e(r.id)+'</small><h3>'+t(...book.codes.find(c=>c.id===r.code).name)+' ('+e(r.code)+')</h3><q lang="en">'+e(r.quote)+'</q><p lang="en">'+e(r.rationale)+'</p></article></div><dl class="checks"><dt>'+t('Source validity','来源有效性')+'</dt><dd>'+t(sourceOk?'Exact quote verified':'Quote failed',sourceOk?'已核对精确引文':'引文不匹配')+' · ['+r.span.join(', ')+')</dd><dt>'+t('Codebook validity','编码本有效性')+'</dt><dd>'+e(r.code)+' · v'+e(r.book)+' · '+(codeOk?t('eligible','可选'):t('incompatible','不兼容'))+'</dd><dt>'+t('Interpretive coherence','解释的连贯性')+'</dt><dd>'+t('The label denotes observation. The selected reason proposes an explanation. Does this sentence support both? Human review required.','标签指向观察，所选理由指向解释。这句话能同时支持二者吗？需要人工复核。')+'</dd></dl><div class="switches">'+decisions.map(([v,en,cn])=>button('quickdecision',v,t(en,cn),choice===v)).join('')+'</div>'+(choice==='modify'?'<div class="switches"><span>'+t('Reviewed code','复核编码')+'</span>'+options.map(([v,en,cn])=>button('revised',v,t(en,cn),v===revised)).join('')+'</div>':'')+(choice&& (choice!=='modify'||revised)?'<p role="status">'+t('Quick decision','快速决定')+' · '+e(initial)+' → '+e(r.code)+' → '+e(t(...decisions.find(x=>x[0]===choice).slice(1)))+(choice==='modify'?' · '+e(revised):'')+'</p>':'')+button('restart','yes',t('Read again','重新体验')))+
  '<p class="footnote">'+t('This short exercise stays in this page. Use Full research review to file evidence and a written rationale.','快速体验仅在本页保留。完整研究复核可归档证据和书面理由。')+'</p>';
}
function draw(){
  const n=zh()?1:0;pressed('lens',lens);pressed('route',route);pressed('timing',timing);pressed('failure',String(failure));
  $('#hero-quote').textContent=units[lens==='OBS'?0:1].text[n];$('#lens-reading').textContent=lens==='OBS'?t('Silence and writing can both be observed. Neither tells us why no one spoke.','安静和书写都可观察，两者都不能说明为何无人发言。'):t('“Too hard” names the teacher’s interpretation. The cards had not yet been read.','“太难”是教师的解释，当时还没有读过卡片。');
  $('#quick').hidden=route!=='quick';$('#full-review').hidden=route!=='full';quick();
  const steps=timing==='human'?[t('First judgment before in-task reveal','任务内揭示前的初判'),t('Reveal candidate','揭示候选'),t('Final reviewed judgment','人工终判')]:[t('Show candidate first','先显示候选'),t('File an exposed first judgment','提交已接触建议的初判'),t('Final reviewed judgment','人工终判')];
  $('#sequence').innerHTML=steps.map(s=>'<li>'+s+'</li>').join('');
  const item=concepts[failure],src=units.find(x=>x.id===item.segment).text[0],q=item.output.quote;
  $('#failure-body').innerHTML='<small>'+e(item.id)+' · '+t('Quarantined open proposal','已隔离的开放提议')+'</small><blockquote lang="en">'+e(q)+'</blockquote><p lang="en">'+e(src)+'</p><p>'+(src.toLowerCase().includes(q.toLowerCase())?t('Changing case locates the words. Literal validation correctly refused the altered quotation; there is no basis here for calling the content invented.','忽略大小写后可定位原词。精确验证拒绝了字形变动的引文，没有依据称其内容是凭空编造。'):t('The wording is different from the source. Keep the raw proposal; ask a reader whether its interpretation has support.','措辞与原文不同。保留原始提议，由读者判断解释是否有依据。'))+'</p>';
  pressed('space',space);
  $('#case-metrics').innerHTML=readingExhibit(demo.records[0],runs.find(x=>x.id===demo.records[0].run),modelSpace,book,zh(),t('Recorded developer demonstration','开发者演示实录'),space);
  const edge=(from,to,en,cn)=>'<li>'+button('edge',from,t(...nodes[from][0]),boundary===from)+'<span class="edge-label">'+t(en,cn)+' <b aria-hidden="true">→</b></span>'+button('edge',to,t(...nodes[to][0]),boundary===to)+'</li>';
  $('#boundary-map').innerHTML='<ol class="data-edges">'+[
    edge(2,3,'writes synthetic results','写出合成数据结果'),edge(3,0,'loads static files','加载静态文件'),
    edge(0,4,'files a decision','归档研究判读'),edge(0,5,'keeps teacher entries','保留个人反思'),
    edge(0,1,'only on Save','仅在主动保存时'),edge(4,6,'research export','研究记录导出'),edge(5,6,'separate notebook export','笔记单独导出')
  ].join('')+'</ol>';
  const [nm,key,desc]=nodes[boundary];
  $('#flowtext').innerHTML='<h3>'+t(...nm)+'</h3><code>'+e(key)+'</code><p>'+t(...desc)+'</p>';
  const document4=corpus.documents.find(d=>d.id==='D04');const direct=document4.segments[3].text[n],clue=document4.segments[4].text[n];
  const terms=n?['罗文','灯湾学校','STUDENT-DEMO-407','rowan@example.invalid','米拉示例','+1 202-555-0143']:['Rowan Vale','Lantern Quay School','STUDENT-DEMO-407','rowan@example.invalid','Mira Demo','+1 202-555-0143'];
  const masked=terms.reduce((v,k)=>v.replaceAll(k,'[…]'),direct), phrase=n?'周三广播节目的唯一学生编辑':'only pupil who edits the Wednesday radio programme';
  $('#mask-exhibit').innerHTML='<details open><summary>'+t('D04 · compare the two kinds of identifier','D04 · 比较两类标识')+'</summary><div class="reading-triptych"><article><small>'+t('Direct identifiers · preset masks','直接标识 · 预设遮盖')+'</small><p>'+e(masked)+'</p></article><article><small>'+t('Indirect clue · human inspection','间接线索 · 人工检查')+'</small><p>'+e(clue).replace(phrase,indirect?'[…]':'<mark>'+phrase+'</mark>')+'</p>'+button('maskdemo','yes',indirect?t('Restore indirect clue','恢复间接线索'):t('Mask the identifying role','遮盖可识别身份的角色'),indirect)+'</article></div><p>'+t('Actual model input for D04: none. This whole document was excluded before offline inference.','D04 实际模型输入为空。离线推理前已排除整份文档。')+'</p></details>';
  $('#edition-exhibit').innerHTML='<div class="edition-line"><article><small>OBS · 1.0</small><p>'+e(edition.before.definition[n])+'</p></article><article><small>'+t('Boundary example','边界反例')+'</small><blockquote>'+e(edition.before.boundary[n])+'</blockquote></article><article><small>OBS · '+e(edition.version)+'</small><p lang="en">'+e(edition.after.definition[0]).replace(/(A claim about .*?evidence\.)$/, '<mark>$1</mark>')+'</p></article></div><p>'+t('This English definition was revised in a developer session to distinguish a perceived event from its cause. The earlier record still cites','此次开发操作修订了英文定义，区分可感知事件与其成因。先前记录仍绑定')+' '+e(edition.unit)+' · v'+e(edition.recordVersion)+'.</p><a href="../experiences/reflection-studio/developer-edition-reading.json">'+t('Inspect the original v1.0 judgment (JSON)','检查原先的 v1.0 判读（JSON）')+'</a>';
}
document.addEventListener('click',ev=>{
 const el=ev.target.closest('button');if(!el)return;const d=el.dataset;const edgeIndex=d.edge!==undefined?[...document.querySelectorAll('[data-edge]')].indexOf(el):-1;
 if(d.lens)lens=d.lens;else if(d.route)route=d.route;else if(d.timing)timing=d.timing;else if(d.failure!==undefined)failure=Number(d.failure);else if(d.edge!==undefined)boundary=Number(d.edge);else if(['full','shared'].includes(d.space))space=d.space;else if(d.initial&&!exposed)initial=d.initial;else if('uncover' in d&&initial){exposed=true;markCaseReveal();}else if(d.quickdecision&&exposed){choice=d.quickdecision;revised='';}else if(d.revised&&exposed&&choice==='modify')revised=d.revised;else if(d.maskdemo)indirect=!indirect;else if(d.restart){initial='';exposed=false;choice='';revised='';}else return;
 draw();if(edgeIndex>=0)document.querySelectorAll('[data-edge]')[edgeIndex]?.focus({preventScroll:true});else if(d.initial||d.quickdecision||d.revised||d.maskdemo){const k=Object.keys(d)[0];document.querySelector('[data-'+k+'="'+d[k]+'"]')?.focus({preventScroll:true})}else if('uncover' in d)document.querySelector('[data-quickdecision]')?.focus({preventScroll:true});else if(d.restart)document.querySelector('[data-initial]')?.focus({preventScroll:true});
});
window.addEventListener('portfolio-language',draw);draw();
