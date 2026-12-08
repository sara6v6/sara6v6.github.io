/* One captured pointer owns the instrument. Only progress belongs to the saved fieldbook. */
let gesture = null, frame = 0, suppressUntil = 0;
const bound = (n, a, b) => Math.max(a, Math.min(b, n));
function preparation(){return {step:s.step, phase:s.phase, condition:s.condition, portion:s.portion}}
function commitTool(name){
  if(tools[s.step]!==name || s.portion<1) return;
  s.history.push({...preparation(),portion:0});
  s.history=s.history.slice(-24); s.step++; s.portion=0; selected=''; hint=0;
  log('use_tool',name); finishGrip(false); message=null; render();
}
function keyboardPortion(){
  if(!selected || selected!==tools[s.step]){say(...steps[s.step]);return}
  s.portion=Math.min(1,s.portion+.25);
  if(s.portion===1){commitTool(selected);return}
  persist(); render(); say('Partial action retained. Activate again to continue.','已保留操作进度。再次激活以继续。');
}
function finishGrip(cancel){
  const g=gesture;if(!g)return;
  gesture=null; cancelAnimationFrame(frame);frame=0;
  if(cancel && g.kind==='tool')s.portion=g.before;
  if(g.svg.hasPointerCapture(g.id))g.svg.releasePointerCapture(g.id);
  if(g.kind==='tool'){g.node.removeAttribute('transform');g.node.style.opacity='';$('.target')?.classList.remove('targeting');if($('#fx'))$('#fx').replaceChildren()}
  if(g.kind==='dial' && !cancel && g.moved) changeClimate(g.preview);
  persist();
}
function changeClimate(index){
  if(index===ci())return;
  remember();s.condition=conditions[index];s.phase=0;log('condition',s.condition)
}
function paintProgress(){
  const liquid=$('.target .fluid');if(liquid&&s.step===0){liquid.style.transformOrigin='0px 0px';liquid.style.transform='scaleY('+s.portion+')'}
  const meter=$('#handProgress');if(meter)meter.value=s.portion;
  const mark=$('#ingredient');if(mark)mark.setAttribute('opacity',String(s.step===1?s.portion:s.step===2?1-s.portion:0))
}
function poseTool(g){
  const fx=$('#fx');if(!fx)return;
  const art=[Art.bottle,Art.culture,Art.spoon][s.step];
  let shape='',trace='';
  if(s.step===2){
    shape='<g transform="translate('+g.x+' '+(g.y+16)+')">'+art+'</g>';
    trace='<ellipse cx="448" cy="207" rx="'+(10+27*s.portion)+'" ry="5" fill="none" stroke="#bc9c70" stroke-dasharray="38 12" transform="rotate('+Math.sin(g.bearing||0)*5+' 448 207)"/>';
  }else{
    const lip=s.step===0?136:79;
    shape='<g transform="translate(442 132) rotate('+(38+g.angle*1.4)+') translate(0 '+lip+')">'+art+'</g>';
    if(g.angle>32)trace=s.step===0?'<path d="M442 132q5 19 5 '+(126-55*s.portion)+'" fill="none" stroke="#fff5d5" stroke-linecap="round" stroke-width="'+(2+g.angle/17)+'"/>':'<path d="M442 133q8 26 6 69" fill="none" stroke="#d8a866" stroke-width="5" stroke-dasharray="3 8"/>';
  }
  const hintText=s.step===2?L('Circle around the surface','沿液面画圈'):g.angle<33?L('Keep holding → slide right','保持按住 → 向右滑动'):L('Release to pause','松手暂停');
  const cue=s.mode==='guided'?'<g transform="translate(390 65)"><rect width="175" height="25" fill="#294c4c"/><text x="87" y="17" text-anchor="middle" font-size="13" fill="#fff6df">'+hintText+'</text></g>':'';
  fx.innerHTML=trace+shape+cue;paintProgress()
}
function tick(t){
  const g=gesture;if(!g||!g.docked||s.step>=2)return;
  const dt=Math.min(45,t-(g.last||t));g.last=t;
  if(g.angle>32){
    s.portion=BioModel.transfer(s.portion,g.angle,dt);
    paintProgress();poseTool(g);
    if(s.portion>=1){commitTool(g.name);return}
    if(t-(g.saved||0)>200){persist();g.saved=t}
  }
  frame=requestAnimationFrame(tick)
}
function tiltSpecimens(value){
  s.tiltAngle=BioModel.tilt(value);
  const angle=s.tiltAngle;
  $('#milkTray')?.setAttribute('transform','translate(156 235) rotate('+angle+') scale(1.55)');
  $('#gelTray')?.setAttribute('transform','translate(399 230) rotate('+angle+') scale(1.5)');
  $('#milkTray .fluid')?.setAttribute('transform','rotate('+(-angle)+' 0 -66)');
  if($('#trayAngle'))$('#trayAngle').value=angle;
}
document.addEventListener('pointerdown',e=>{
  const node=e.target.closest('.tool,.dial,.specimen svg');if(!node||gesture||e.button!==0)return;
  const svg=node.closest('svg.stage'),p=coords(e,svg);
  const kind=node.classList.contains('tool')?'tool':node.classList.contains('dial')?'dial':'tray';
  gesture={kind,node,svg,id:e.pointerId,start:p,x:p.x,y:p.y,before:s.portion,angle:0,name:node.dataset.object,preview:ci(),tilt:s.tiltAngle,moved:false};
  svg.setPointerCapture(e.pointerId)
});
document.addEventListener('pointermove',e=>{
  const g=gesture;if(!g||e.pointerId!==g.id)return;
  const p=coords(e,g.svg),dx=p.x-g.start.x,dy=p.y-g.start.y;
  if(!g.moved&&Math.hypot(dx,dy)<3)return;g.moved=true;
  if(g.kind==='tray'){tiltSpecimens(g.tilt+dx*.22);return}
  if(g.kind==='dial'){
    const cx=narrow.matches?574:744;
    const a=bound(Math.atan2(p.x-cx,Math.max(2,337-p.y))*180/Math.PI,-65,65);
    g.preview=a<-24?0:a>24?2:1;
    $('#needle').setAttribute('transform','rotate('+a+')');$('#dialText').textContent=T(climate[g.preview]);return
  }
  if(!g.docked){
    g.node.setAttribute('transform','translate('+dx+' '+dy+')');
    if(p.x<381||p.x>512||p.y<130||p.y>269)return;
    if(g.name!==tools[s.step]){say(...steps[s.step]);return}
    g.docked=true;g.anchor=p.x;g.node.style.opacity='.18';$('.target').classList.add('targeting');
    if(s.step<2){frame=requestAnimationFrame(tick);say('Move right to tip, left to stop. Release to rest.','向右移动倾斜，向左停止，松手放回。')}
  }
  g.x=bound(p.x,405,491);g.y=bound(p.y,183,235);
  g.angle=bound((p.x-g.anchor)*1.7,0,82);
  if(s.step===2){
    const vx=(p.x-448)/45,vy=(p.y-208)/23,r=Math.hypot(vx,vy);
    if(r>.28&&r<1.55){const a=Math.atan2(vy,vx);if(Number.isFinite(g.bearing)){const delta=Math.atan2(Math.sin(a-g.bearing),Math.cos(a-g.bearing));if(Math.abs(delta)<1.05)s.portion=Math.min(1,s.portion+Math.abs(delta)/(Math.PI*3))}g.bearing=a}else g.bearing=null;
    if(s.portion>=1){commitTool(g.name);return}
  }
  poseTool(g)
});
function endGrip(e,cancel){
  const g=gesture;if(!g||g.id!==e.pointerId)return;
  finishGrip(cancel);suppressUntil=performance.now()+80;
  if(!cancel&&!g.moved&&g.kind==='tool'){pick(g.name);return}
  if(!cancel&&!g.moved&&g.kind==='dial')changeClimate((ci()+1)%3);
  if(cancel&&g.kind==='tray')s.tiltAngle=g.tilt;
  render();persist()
}
document.addEventListener('pointerup',e=>endGrip(e,false));
document.addEventListener('pointercancel',e=>endGrip(e,true));
window.addEventListener('blur',()=>{if(gesture){finishGrip(false);render()}});
window.addEventListener('pagehide',()=>finishGrip(false));
document.addEventListener('visibilitychange',()=>{if(document.hidden&&gesture){finishGrip(false);render()}});
document.addEventListener('click',e=>{if(performance.now()<suppressUntil&&e.detail){e.stopImmediatePropagation();return}if(gesture){finishGrip(false)}},true);
document.addEventListener('input',e=>{if(e.target.id==='trayAngle'){tiltSpecimens(+e.target.value);persist()}});

