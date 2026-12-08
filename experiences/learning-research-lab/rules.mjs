import {measure,scenarios} from './engine.mjs';

export function differences(a,b){
 if(!a||!b)return [];
 return Object.keys(a).filter(k=>{
  const normalize=x=>Array.isArray(x)?[...x].sort():x;
  return JSON.stringify(normalize(a[k]))!==JSON.stringify(normalize(b[k]));
 });
}
export function same(a,b){return !!a&&!!b&&differences(a,b).length===0}
export function currentTest(events,s){
 const test=events.findLast(e=>e.action==='system_tested');
 if(!test||!same(test.after,s))return null;
 return events.some(e=>e.sequence>test.sequence&&(!same(e.before,e.after)||e.action==='fault_loaded'))?null:test;
}
export function compareTrials(events){
 const slots=[0,1].map(slot=>events.findLast(e=>e.action==='trial_saved'&&e.detail.slot===slot));
 const tests=slots.map(e=>e&&events.find(t=>t.action==='system_tested'&&t.id===e.detail.testID&&t.sequence<e.sequence&&same(t.after,e.after)));
 const [a,b]=tests;const changes=a&&b?differences(a.after,b.after):[];
 return {tests,changes,ordered:!!(a&&b&&a.sequence<b.sequence&&slots[0].sequence<slots[1].sequence),single:changes.length===1?changes[0]:null};
}
export function episodes(events){
 const result=[];let chunk;
 for(const e of events){
  if(e.action==='task_started'||e.action==='fault_loaded'){chunk={id:e.id,fault:e.detail.fault??(e.detail.case-1),initial:e.after,entries:[]};result.push(chunk)}
  if(chunk)chunk.entries.push(e);
 }
 return result.map(c=>{
  const probe=c.entries.find(e=>e.action==='fault_inspected'&&measure(e.after).state==='offline');
  const hyp=c.entries.find(e=>e.action==='hypothesis_recorded'&&probe&&e.sequence>probe.sequence&&e.detail.text.trim());
  const repair=c.entries.find(e=>hyp&&e.sequence>hyp.sequence&&!same(e.before,e.after)&&measure(e.after).meets);
  const test=c.entries.findLast(e=>repair&&e.sequence>repair.sequence&&e.action==='system_tested'&&same(e.after,repair.after)&&e.detail.meets);
  return {...c,probe,hyp,repair,test,complete:!!(test&&measure(c.initial).state==='offline')};
 });
}
export function progress(all,attempt,s){
 const events=all.filter(e=>e.attempt===attempt),start=events.find(e=>e.action==='task_started');
 const test=currentTest(events,s),why=test&&events.findLast(e=>e.action==='explanation_submitted'&&e.detail.testID===test.id&&e.sequence>test.sequence&&e.detail.text?.trim());
 const has=name=>events.some(e=>e.action===name);
 const probes=events.filter(e=>e.action==='fault_inspected').map(e=>e.detail.device);
 const m=measure(s),pair=compareTrials(events),[a,b]=pair.tests;
 const prediction=events.find(e=>e.action==='prediction_recorded'&&e.detail.text?.trim()&&a&&e.sequence<a.sequence);
 const cases=episodes(events).filter(e=>e.complete);
 const transfer=events.find(e=>e.action==='scenario_changed'&&e.before.scene==='assembly'&&e.after.scene===s.scene);
 const tasks=[
  probes.join(',').includes('cam,enc,tv'),probes.includes('sw')&&probes.includes('rt'),
  has('connection_created'),m.price<=100&&!s.pro&&s.budget===100,
  pair.ordered&&['fps','res'].includes(pair.single)&&same(b.after,s)&&measure(a.after).meets&&measure(a.after).raw!==m.raw,
  probes.includes('tv')&&events.some(e=>e.action==='parameter_changed'&&e.detail.field==='decoder'&&e.detail.value===true),
  pair.ordered&&pair.single==='video'&&a.after.video>b.after.video&&measure(a.after).state==='limited'&&same(b.after,s)&&prediction,
  [2,4].every(f=>cases.some(c=>c.fault===f))&&cases.some(c=>test&&c.test.id===test.id),
  !!transfer&&s.scene!=='assembly'&&s.cap===scenarios[s.scene][1]&&s.budget===scenarios[s.scene][0]&&events.some(e=>e.sequence>transfer.sequence&&e.action==='parameter_changed'&&!same(e.before,e.after))
 ];
 const actions=!!(start&&test&&m.meets&&tasks[start.task-1]);
 return {actions,explained:!!why,ready:actions&&!!why,test,why,pair,cases,transfer,prediction};
}
export function summary(scores,rubric){
 return Object.entries(scores).reduce((r,[key,entry])=>{const [a,b]=key.split('-').map(Number);r.points+=entry.score;r.maximum+=rubric[a][1][b][1];r.count++;return r},{points:0,maximum:0,count:0});
}
