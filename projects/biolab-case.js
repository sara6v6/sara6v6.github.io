/* All essay specimens live in this closure; the studio owns its own fieldbook. */
(() => {
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const tr=(en,zh)=>document.documentElement.lang.startsWith('zh')?zh:en;
const cap=(x,a,b)=>Math.max(a,Math.min(b,x)), dir='../experiences/biolab/studio/';
const state={tilt:-12,version:0,angle:0,portion:0,concept:0,x:235,y:191,paused:false,journey:1,edition:0,route:0,module:0};
let pin=0,lastInput="—",lastXY=null,reading=null,saveStatus="";
let grip=null,frame=0,previousAnimation=null;
function point(event,svg){return new DOMPoint(event.clientX,event.clientY).matrixTransform(svg.getScreenCTM().inverse())}
function pressed(group,n){all('[data-'+group+']').forEach((btn,i)=>btn.setAttribute('aria-pressed',i===n))}
function tray(){
 const a=state.tilt;
 $('#tray').innerHTML=Art.definitions+'<path d="M0 201L600 154v131H0" fill="#bca17b"/><g stroke="#8f8569" fill="none"><path d="M0 242l600-48M310 176l86 110"/></g>'+
 [155,423].map((x,i)=>'<ellipse cx="'+x+'" cy="224" rx="90" ry="12" fill="#8f8e77"/><g transform="translate('+x+' 220) rotate('+a+') scale(1.29)">'+Art.jar(1,!!i,i?0:-a)+'</g><text x="'+x+'" y="265" text-anchor="middle">'+(i?tr('Set yogurt','凝固型酸奶'):tr('Milk','牛奶'))+'</text>').join('');
 $('#degrees').textContent=a+'°';$('#tilt').value=a
}
$('#tilt').oninput=e=>{state.tilt=BioModel.tilt(+e.target.value);tray()};
function drag(svg,start,move,end){
 let id=null;
 svg.addEventListener('pointerdown',e=>{if(id!==null||e.button!==0)return;if(start(point(e,svg),e)===false)return;id=e.pointerId;svg.setPointerCapture(id)});
 svg.addEventListener('pointermove',e=>{if(e.pointerId===id)move(point(e,svg),e)});
 function stop(e){if(id!==e.pointerId)return;id=null;end(e.type==='pointercancel'||e.type==='lostpointercapture')}
 ['pointerup','pointercancel','lostpointercapture'].forEach(ev=>svg.addEventListener(ev,stop))
}
let initial;
drag($('#tray'),p=>{initial=[p.x,state.tilt]},p=>{state.tilt=BioModel.tilt(initial[1]+(p.x-initial[0])*.24);tray()},()=>{});
function pour(){
 const a=state.angle,f=state.portion,g=grip;
 $('#alternative').hidden=!state.version;
 $('[data-do=hold]').textContent=g?.keyboard?tr('Release bottle','松开瓶子'):tr('Hold at angle','按此角度持瓶');
 $('[data-do=hold]').setAttribute('aria-pressed',!!g?.keyboard);
 $('[data-do=hold]').disabled=f>=1;

 const pose=g?.dock?'translate(359 86) rotate('+(40+a*1.4)+') translate(0 95) scale(.7)':g?'translate('+g.x+' '+g.y+') scale(.82)':'translate(111 202) scale(.82)';
 $('#pour').innerHTML='<path d="M0 182l560-30v118H0" fill="#bdac89"/><ellipse cx="378" cy="220" rx="82" ry="13" fill="#9c9682"/><g transform="translate(378 220)">'+Art.jar(1).replace('class="fluid" transform="rotate(0 0 -66)"','class="fluid" transform="scale(1 '+f+')"')+'</g>'+
 (g?.dock&&a>32&&f<1?'<path d="M359 86q16 35 17 '+(130-f*61)+'" stroke="#fff8db" stroke-width="5" fill="none"/>':'')+
 '<g transform="'+pose+'">'+Art.bottle+'</g><text x="25" y="251">'+(g?.dock?tr('At the rim','已对准杯口'):tr('Milk bottle','牛奶瓶'))+'</text><text x="378" y="252" text-anchor="middle">'+tr('Receiving vessel','接收容器')+'</text>';
 $('#miniPour').innerHTML=$('#pour').innerHTML;
 const miniHold=$('[data-mini=hold]');miniHold.textContent=grip?.keyboard?tr('Release to pause','松手暂停'):tr('Hold at angle','按此角度持瓶');miniHold.setAttribute('aria-pressed',!!grip?.keyboard);miniHold.disabled=f>=1;
 showTrace();
 $('#angle').textContent=Math.round(a)+'°';$('#fill').textContent=Math.round(f*100)+'%';$('#volume').value=f;
 const gripLabel=f>=1?tr('Transfer complete','转移完成'):g?.dock?tr('Bottle at the rim','牛奶瓶已对准杯口'):f?tr('Partial transfer saved','已保留部分转移'):tr('Pick up the bottle','拿起牛奶瓶');
 if($('#gripName').textContent!==gripLabel)$('#gripName').textContent=gripLabel;
 $('#gripHelp').textContent=state.version?tr('Drag the bottle to the rim, then move right to tip. Release to pause. Pick it up again to resume.','将瓶子拖到杯口，再向右移动使其倾斜。松手暂停，再次拿起可继续。'):tr('Drag the bottle to the rim and release. Placement commits the whole transfer.','将瓶子拖到杯口并松手，放置成功即完成整次转移。');
 $('[data-do=manual]').textContent=state.version?tr('Transfer one quarter','转移四分之一'):tr('Place bottle','放置牛奶瓶')
}
function endPour(cancel){
 const auto=grip?.dock&&!cancel&&!state.version;
 if(grip){if(cancel)state.portion=grip.before;else if(grip.dock&&!state.version)state.portion=1}
 cancelAnimationFrame(frame);grip=null;state.angle=0;pour();if(auto)autoFinish()
}
function autoFinish(){
 const glass=$('#pour .fluid');
 if(matchMedia('(prefers-reduced-motion: reduce)').matches||!glass?.animate)return;
 previousAnimation=glass.animate([{transform:'scaleY(0)'},{transform:'scaleY(1)'}],{duration:850,easing:'ease-out'});
}
function tick(t){
 if(!grip||!state.version)return;
 state.portion=BioModel.transfer(state.portion,state.angle,t-(grip.time||t));grip.time=t;
 if(state.portion>=1){endPour(false);return}pour();frame=requestAnimationFrame(tick)
}
function bindPour(svg,mini){drag(svg,p=>{if(grip||state.portion>=1||p.x<50||p.x>170||p.y<72||p.y>218)return false;if(mini){state.version=1;pressed('version',1)}grip={x:p.x,y:p.y,before:state.portion};if(state.version)frame=requestAnimationFrame(tick);pour()},p=>{if(!grip)return;grip.x=p.x;grip.y=p.y+32;
 if(!grip.dock&&p.x>308&&p.x<440&&p.y>58&&p.y<195){grip.dock=true;grip.anchor=p.x}
 if(!state.version)grip.dock=p.x>308&&p.x<440&&p.y>58&&p.y<195;
 if(grip.dock)state.angle=state.version?cap((p.x-grip.anchor)*1.7,0,82):0;pour()},endPour)}
bindPour($('#pour'),false);bindPour($('#miniPour'),true);
window.addEventListener('blur',()=>{if(grip)endPour(false)});
$('#pourAngle').addEventListener('input',e=>{if(grip?.keyboard){state.angle=+e.target.value;pour()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&grip)endPour(false)});
function optical(){
 const {x,y,concept,paused}=state,hit=Math.abs(x-230)<75&&y>145&&y<239;
 const sample={step:concept?2:1,phase:concept>=3?2:0,condition:'warm'};
 $('#micro').innerHTML='<defs><clipPath id="localDisc"><circle r="54"/></clipPath></defs><path d="M0 202l480-28v106H0" fill="#baa180"/><g transform="translate(230 237) scale(1.36)">'+Art.jar(1,concept>=3)+'</g><g transform="translate('+x+' '+y+')"><path d="M34 35l48 41" stroke="#526c68" stroke-width="15" stroke-linecap="round"/><g clip-path="url(#localDisc)" class="'+(paused?'':'drift')+'">'+(hit?Art.micro(sample,.86):'<circle r="54" fill="#b2d0c3" fill-opacity=".62"/><path d="M-35 -46l42 95" stroke="#e0eee2" stroke-width="5"/>')+'</g><circle r="55" fill="none" stroke="url(#brass)" stroke-width="7"/></g>';
 $('#scopeStatus').textContent=hit?tr('Inside the sample','样本内部')+' · '+$('[data-concept="'+concept+'"] '+tr('[data-en]','[data-zh]')).textContent:tr('Glass wall · move into the liquid','杯壁 · 移动至液体');
 $('[data-do=pause]').textContent=paused?tr('Resume motion','继续运动'):tr('Pause motion','暂停运动');$('[data-do=pause]').setAttribute('aria-pressed',paused)
}
function locate(x,y){state.x=cap(x,60,389);state.y=cap(y,57,223);optical()}
drag($('#micro'),p=>locate(p.x,p.y),p=>locate(p.x,p.y),()=>{});
$('#micro').setAttribute('tabindex',0);$('#micro').onkeydown=e=>{const d={ArrowLeft:[-12,0],ArrowRight:[12,0],ArrowUp:[0,-12],ArrowDown:[0,12]}[e.key];if(d){e.preventDefault();locate(state.x+d[0],state.y+d[1])}};
let manualUntil=0;
function concept(i){state.concept=i;pressed('concept',i);optical();
 $('#mobileExplanation').textContent=$('[data-stop="'+i+'"] p '+tr('[data-en]','[data-zh]')).textContent;
 $('[data-do=priorConcept]').disabled=i===0;$('[data-do=nextConcept]').disabled=i===4
}
if('IntersectionObserver' in window){const observer=new IntersectionObserver(entries=>{if(innerWidth<=760||performance.now()<manualUntil)return;const v=entries.find(e=>e.isIntersecting);if(v)concept(+v.target.dataset.stop)},{rootMargin:'-30% 0px -53% 0px'});all('[data-stop]').forEach(n=>observer.observe(n))}
const journey=[
 ['desktop-prediction','Tilt the two specimens.','倾斜两份标本。','Begin with a visible difference in texture.','从可见的质地差异开始。'],
 ['desktop-pour','Stop pouring halfway.','在中途停止倾倒。','Make partial progress visible and reversible.','让部分进度可见、可恢复。'],
 ['desktop-lens','Move the lens into the sample.','将观察镜移入样本。','Connect the vessel to an explanatory protein model.','将容器与蛋白质概念模型联系起来。'],
 ['desktop-compare','File a second condition.','记录第二种条件。','Preserve each observation while changing one condition.','改变一项条件，同时保留各次观察。'],
 ['desktop-journal','Review the saved specimens.','回顾已保存的样本。','Use the observation sheet to revisit a prediction.','借助观察记录重新审视预测。']
];
function journeyView(){const [pic,en,zh,d,c]=journey[state.journey];$('#journeyPic').src=dir+pic+tr('','-zh')+'.png';$('#journeyPic').alt=tr(en,zh);$('#purpose').textContent=tr(d,c);$('#journeyTask').textContent=tr('Studio capture · ','实验室运行截图 · ')+tr(en,zh);pressed('journey',state.journey)}
function editions(){let modern=state.edition===0;const pic=$('#editionPic');pic.parentElement.hidden=!modern;$('#editionArchive').hidden=modern;if(modern)pic.src=dir+'bench-detail.png';$('#editionCaption').textContent=pic.alt=modern?tr('2026 browser workbench','2026 网页实验台'):tr('Editorial description of the 2024 task sequence','2024 年任务顺序的文字说明');$('#editionCopy').textContent=modern?tr('Tilt changes how much milk enters the vessel. The saved specimen keeps its preparation conditions.','倾角改变进入容器的奶量，保存后的样本保留制备条件。'):tr('The team paired a micro-lesson with a CodeMao experiment. Choosing the materials brought up feedback before the next step.','团队将微课与编程猫实验结合，选择器材后先获得反馈，再继续操作。');pressed('edition',state.edition);annotations()}
const examples=[["app.js", "function coords(e,svg){\n  const pt=new DOMPoint(e.clientX,e.clientY);\n  return pt.matrixTransform(svg.getScreenCTM().inverse())\n}", "Screen coordinates are transformed into the instrument’s coordinate system.", "屏幕坐标转换为器材坐标。"], ["gestures.js", "  const dt=Math.min(45,t-(g.last||t));g.last=t;\n  if(g.angle>32){\n    s.portion=BioModel.transfer(s.portion,g.angle,dt);\n    paintProgress();poseTool(g);\n    if(s.portion>=1){commitTool(g.name);return}\n    …\n  }", "Angle and elapsed input update the portion. The next paint uses that same value.", "角度和输入持续时间更新液量，随后据此绘制液面。"], ["gestures.js", "  const g=gesture;if(!g)return;\n  gesture=null; cancelAnimationFrame(frame);frame=0;\n  if(cancel && g.kind==='tool')s.portion=g.before;\n  if(g.svg.hasPointerCapture(g.id))g.svg.releasePointerCapture(g.id);", "Cancelling restores the pickup value. Releasing normally retains partial progress.", "取消会恢复抓取前的液量，正常松手则保留进度。"]];
function trace(){const [file,code,en,zh]=examples[state.module];pressed("module",state.module);$("#moduleText").textContent=tr(en,zh);$("#snippet").textContent=code;$("#fileName").textContent=file}
document.addEventListener('click',e=>{
 const b=e.target.closest('button');if(!b)return;const d=b.dataset;
 if(d.version!==undefined){state.version=+d.version;endPour(true);state.portion=0;pressed('version',state.version);pour()}
 if(d.mini){state.version=1;pressed('version',1);lastInput=e.detail?'click':'activate';lastXY=null;if(d.mini==='hold')$('[data-do=hold]').click();else $('[data-do=clear]').click();return}
 if(d.do==='hold'&&state.version){if(grip)endPour(false);else if(state.portion<1){grip={keyboard:true,dock:true,before:state.portion};state.angle=+$('#pourAngle').value;frame=requestAnimationFrame(tick);pour()}}
 if(d.do==='manual'){if(grip)endPour(false);state.portion=state.version?Math.min(1,state.portion+.25):1;pour();if(!state.version)autoFinish()}
 if(d.do==='clear'){endPour(true);state.portion=0;pour()}
 if(d.do==='pause'){state.paused=!state.paused;optical()}
 if(d.do==='priorConcept'||d.do==='nextConcept'){manualUntil=performance.now()+1300;concept(cap(state.concept+(d.do==='nextConcept'?1:-1),0,4))}
 if(d.do==='centre')locate(235,191);if(d.do==='wall')locate(102,110);
 if(d.concept!==undefined){manualUntil=performance.now()+1300;concept(+d.concept);if(innerWidth<=760)$('#scopeStatus').textContent+=' · '+$('[data-stop="'+d.concept+'"] p').innerText}
 if(d.journey!==undefined){state.journey=+d.journey;journeyView()}
 if(d.edition!==undefined){state.edition=+d.edition;pin=0;editions()}
 
 if(d.module!==undefined){state.module=+d.module;trace();$('[data-module="'+state.module+'"]').focus({preventScroll:true})}
});
const notes=[
 [22,63,'Grip the bottle','拿起奶瓶','A valid drop positions the bottle. Holding and tilting controls transfer.','放置成功后奶瓶对准杯口。继续按住并倾斜才能倒入。'],
 [56,51,'Read the surface','观察液面','Fill height responds to accumulated movement. Release leaves a partial specimen.','液位反映累计操作进度，松手可保留部分样本。'],
 [87,76,'Change a condition','切换条件','The brass dial changes one condition while keeping the preparation available.','黄铜旋钮改变一个环境条件，保留样本准备过程。'],
 [52,70,'File a specimen','记录样本','After the later observation, file the specimen. Its condition stays with its journal entry.','在稍后观察阶段保存样本，其条件将随观察记录保留。']
];
function annotations(){
 const layer=$('#pinLayer'),note=$('#pinNote');
 const panel=$('.filingControl');panel.hidden=state.edition!==0;
 const en=tr(true,false),four=panel.querySelector('button');four.style.left=(en?34.78:25.74)+'%';four.style.top=(en?45.64:41.41)+'%';four.setAttribute('aria-label',tr('File observation','保存观察'));four.setAttribute('aria-pressed',pin===3);$('#filePhoto').src='../assets/biolab-films/sample-ready-'+(en?'en':'zh')+'.png';$('#filePhoto').alt=tr('Sample ready, with File observation in the instruction panel','样本可观察，指导面板中显示保存观察');
 if(state.edition!==0){layer.replaceChildren();note.textContent='';return}
 layer.innerHTML=notes.slice(0,3).map(([x,y,en,zh],i)=>'<button style="left:'+x+'%;top:'+y+'%" data-pin="'+i+'" aria-label="'+tr(en,zh)+'" aria-pressed="'+(pin===i)+'">'+(i+1)+'</button>').join('');
 note.textContent=tr(notes[pin][2],notes[pin][3])+' · '+tr(notes[pin][4],notes[pin][5])
}
function showTrace(){
 const live=$('#telemetry');if(!live)return;
 const phase=grip?(grip.dock?tr('at rim','位于杯口'):tr('moving','移动中')):state.portion>=1?tr('complete','已完成'):state.portion?tr('released','已松手'):tr('at rest','静置');

 const items=[[tr('Input','输入'),lastInput],[tr('SVG coordinates','SVG 坐标'),lastXY?lastXY.join(', '):'—'],[tr('Grip','手势'),phase],[tr('Angle','倾角'),Math.round(state.angle)+'°'],[tr('Sample','样本'),Math.round(state.portion*100)+'%']];
 live.innerHTML=items.map(([key,v])=>'<span>'+key+'<b>'+v+'</b></span>').join('');
 $('[data-trace-action=capture]').disabled=!state.portion;
 $('[data-trace-action=export]').disabled=!reading;
 $('#traceSaved').textContent=reading?tr('Captured reading','已记录读数')+' · '+Math.round(reading.portion*100)+'% · '+(saveStatus==='stored'?tr('saved to this tab','已保存在此标签页'):tr('in memory','保存在内存')):tr('Live article demonstration. Capture a reading to keep the current state in this tab.','文章演示实时读数。保存读数可在本标签页保留当前状态。');
}
for(const surface of [$('#pour'),$('#miniPour')]){
for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])surface.addEventListener(type,e=>{
 if(type==='pointermove'&&!grip)return;
 lastInput=type;const pt=point(e,surface);lastXY=[Math.round(pt.x),Math.round(pt.y)];showTrace()
},true);}
document.addEventListener('click',e=>{
 const key=e.target.closest('[data-do],[data-pin],[data-trace-action]');if(!key)return;
 if(key.hasAttribute('data-pin')){pin=Number(key.dataset.pin);annotations();$('[data-pin="'+pin+'"]').focus({preventScroll:true})}
 if(['hold','manual','clear'].includes(key.dataset.do)){lastInput=e.detail?'click':'activate';lastXY=null;showTrace()}
 if(key.dataset.traceAction==='capture'&&state.portion){reading=Object.freeze({source:'article demonstration',portion:state.portion,angle:state.angle,event:lastInput,at:new Date().toISOString()});try{sessionStorage.setItem('biolab-essay-reading',JSON.stringify(reading));saveStatus='stored'}catch{saveStatus='memory'}showTrace()}
 if(key.dataset.traceAction==='export'&&reading){const a=document.createElement('a');const u=URL.createObjectURL(new Blob([JSON.stringify(reading,null,2)],{type:'application/json'}));a.href=u;a.download='biolab-essay-reading.json';a.click();setTimeout(()=>URL.revokeObjectURL(u),1000)}
});
try{const saved=JSON.parse(sessionStorage.getItem('biolab-essay-reading'));if(saved?.source==='article demonstration'&&Number.isFinite(saved.portion)&&saved.portion>0&&saved.portion<=1){reading=saved;saveStatus='stored'}}catch{}
function render(){tray();pour();concept(state.concept);journeyView();editions();trace()}
window.addEventListener('portfolio-language',render);render()
})();
