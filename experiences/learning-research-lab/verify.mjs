// Node 18+; no packages, model, server or network connection required.
import {readFileSync} from 'node:fs';
import {measure,devices,links,scenarios,version,rubric,initial,installFault} from './engine.mjs';
import assert from 'node:assert/strict';
import {progress,currentTest,same} from './rules.mjs';
const known=devices.map(d=>d[0]);
function configuration(s){
 assert(s&&Object.hasOwn(scenarios,s.scene),'Unknown scene');assert(Array.isArray(s.nodes)&&Array.isArray(s.edges),'Missing topology');
 assert.equal(new Set(s.nodes).size,s.nodes.length,'Duplicate device');assert.equal(new Set(s.edges).size,s.edges.length,'Duplicate link');
 for(const n of s.nodes)assert(known.includes(n),'Unknown device');
 for(const i of s.edges)assert(Number.isInteger(i)&&links[i]&&s.nodes.includes(links[i][0])&&s.nodes.includes(links[i][2]),'Invalid edge');
 for(const n of ['video','audio','cap','condition','budget','fps','res'])assert(Number.isFinite(s[n])&&s[n]>0,'Invalid '+n);
 for(const n of ['pro','encoder','decoder'])assert.equal(typeof s[n],'boolean','Invalid '+n);
}
export function verify(r){
 const modern=r.schema_version==='learning-lab/2';
 assert((modern||r.schema_version==='learning-lab/1')&&r.simulation_version===version,'Unsupported record version');
 assert(['developer_demonstration','local_practice'].includes(r.source),'Unknown record source');
 assert(typeof r.session_id==='string'&&r.session_id.length>0&&Array.isArray(r.events)&&r.events.length,'Missing session');
 if(modern)checkNew(r);
 const ids=new Set(),finished=new Set();let last=-1,previous=null,tests=0,hints=0,support=0;
 for(const [i,e] of r.events.entries()){
  assert.equal(e.session,r.session_id,'Mixed sessions');assert.equal(e.sequence,i+1,'Sequence gap');assert(typeof e.id==='string'&&!ids.has(e.id),'Duplicate ID');ids.add(e.id);
  assert(Number.isFinite(e.elapsed_ms)&&e.elapsed_ms>=last,'Time order');last=e.elapsed_ms;configuration(e.before);configuration(e.after);
  if(previous)assert.deepEqual(previous,e.before,'Discontinuous configuration');previous=e.after;
  assert.equal(e.scenario,e.after.scene);assert(Number.isInteger(e.task)&&e.task>=1&&e.task<=9);
  if(e.action==='system_tested'||e.action==='trial_saved'){const m=measure(e.after);assert.equal(e.detail.state,m.state);assert.equal(e.detail.meets,m.meets);assert.equal(e.detail.headroom,+m.headroom.toFixed(3));assert.equal(e.detail.price,m.price);if(e.action==='system_tested')tests++}
  if(e.action==='task_started')finished.delete(e.attempt);
  if(e.action==='task_completed'){assert(!finished.has(e.attempt),'Repeated completion');finished.add(e.attempt)}
  if(JSON.stringify(e.before)!==JSON.stringify(e.after))finished.delete(e.attempt);
  if(e.support==='task_hint'){assert.equal(e.action,'hint_requested');hints++}
  if(e.support==='accessibility'){assert.equal(e.action,'accessibility_changed');support++}
 }
 assert.deepEqual(r.s,previous,'Final state mismatch');
 for(const [k,row] of Object.entries(r.scores)){const [a,b]=k.split('-').map(Number);assert(Number.isInteger(row.score)&&row.score>=0&&row.score<=rubric[a][1][b][1]&&row.reason.trim());configuration(row.configuration)}
 return {session:r.session_id,source:r.source,events:ids.size,tests,taskHintRequests:hints,accessibilityActions:support,filedRatings:modern?r.assessments.reduce((n,a)=>n+Object.keys(a.scores).length,0):Object.keys(r.scores).length};
}
function checkNew(r){
 const attempts=new Map(),assessments=new Map(),snapshots=new Set();
 const limits={video:[1,1.5,2,3,4,5,7],audio:[.064,.128,.256],cap:[2,2.4,2.5,4,6,8],condition:[.5,.75,1],fps:[24,30,60],res:[480,720,1080],budget:[90,94,100,120,125,150]};
 assert.equal(r.events[0].action,'session_started');assert.equal(r.events[0].sequence,1);
 assert(Array.isArray(r.assessments));assert.deepEqual(r.scores,{},'Legacy totals in current session');
 for(const e of r.events){
  assert(typeof e.attempt==='string'&&e.attempt&&e.detail&&typeof e.detail==='object');configuration(e.before);configuration(e.after);
  for(const state of [e.before,e.after])for(const [k,values] of Object.entries(limits))assert(values.includes(state[k]),'Unsupported setting: '+k);
  if(!attempts.has(e.attempt)){assert(['session_started','task_started'].includes(e.action),'Attempt missing start');attempts.set(e.attempt,[])}
  const events=attempts.get(e.attempt),d=e.detail,previous=events.at(-1);assert(!previous||previous.task===e.task,'Wrong activity');
  if(e.action==='task_started')assert(!events.length,'Repeated attempt start');
  if(e.action==='fault_loaded'||(e.action==='task_started'&&e.task===8)){
   const index=e.action==='fault_loaded'?d.case-1:d.fault;
   assert(Number.isInteger(index)&&index>=0&&index<5&&(!(e.task===8)||[2,4].includes(index)),'Unknown fault case');
   const expected=initial(e.after.scene);installFault(expected,index);assert(same(expected,e.after),'Fault label disagrees with initial configuration');
  }
  if(e.action==='system_tested'){assert.equal(d.predictionID,events.findLast(x=>x.action==='prediction_recorded')?.id??null)}
  if(e.action==='prediction_recorded'){assert(d.text.trim());assert.equal(d.exposure,'system_state_already_visible');assert.equal(d.timing,events.some(x=>x.action==='system_tested')?'after_test':'before_test')}
  if(['explanation_submitted','trial_saved'].includes(e.action)){const test=currentTest(events,e.after);assert(test&&d.testID===test.id,'Test attribution mismatch');if(e.action==='explanation_submitted')assert(d.text.trim()&&d.timing==='retrospective');else assert([0,1].includes(d.slot))}
  if(e.action==='task_completed'){const status=progress(events,e.attempt,e.after);assert(status.ready,'Activity requirements not met');assert.equal(d.testID,status.test.id);assert.equal(d.explanationID,status.why.id);assert.deepEqual(d.comparisonCases,status.cases.map(c=>c.id));assert.equal(d.transferEvent,status.transfer?.id??null);assert.equal(d.taskHintRequests,events.filter(x=>x.action==='hint_requested').length);assert.equal(d.review,'awaiting_human_review')}
  if(e.action==='assessment_created'){assert(d.assessmentID&&d.snapshotID&&!assessments.has(d.assessmentID)&&!snapshots.has(d.snapshotID));snapshots.add(d.snapshotID);assert.deepEqual(d.testIDs,events.filter(x=>x.action==='system_tested'&&same(x.after,e.after)).map(x=>x.id));assessments.set(d.assessmentID,{id:d.assessmentID,snapshotID:d.snapshotID,attempt:e.attempt,task:e.task,rubricVersion:'thesis-table-2/2025',configuration:e.after,testIDs:d.testIDs,scores:{},revisions:[]})}
  if(e.action==='rubric_reviewed'){const obj=assessments.get(d.assessmentID);assert(obj&&obj.snapshotID===d.snapshotID,'Wrong artefact');const [a,b]=d.criterion.split('-').map(Number);const max=rubric[a]?.[1]?.[b]?.[1];assert(Number.isInteger(d.score)&&d.score>=0&&d.score<=max&&d.reason.trim());obj.scores[d.criterion]={score:d.score,reason:d.reason};obj.revisions.push(e.id)}
  events.push(e);
 }
 assert.deepEqual(r.assessments,[...assessments.values()],'Frozen review record differs from events');
 const lastAttempt=attempts.get(r.attempt);assert(lastAttempt?.length&&lastAttempt[0].task===r.task+1);
 for(const [i,trial] of r.trials.entries()){const ev=lastAttempt.findLast(e=>e.action==='trial_saved'&&e.detail.slot===i);if(trial)assert(ev&&same(ev.after,trial));else assert(!ev)}
}
try{const filename=process.argv[2]||'developer-demonstration.json';console.log(JSON.stringify(verify(JSON.parse(readFileSync(filename,'utf8'))),null,2))}catch(error){console.error('Verification failed:',error.message);process.exitCode=2}

