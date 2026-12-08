import {stages,activities} from './content.mjs';
const route=[
 ['Relate functions|联系设备功能','Device names acquire meaning along the signal path.|通过信号路径理解设备名称的含义。','Trace a picture from capture to a viewer.|从采集开始追踪画面直到观看端。'],
 ['Organise the unit|整合单元','Equipment, setup and optimisation become related questions.|将设备、平台与优化联系成一系列问题。','Connect a topology diagram to a practical build.|将拓扑图用于实际组网。'],
 ['Set constraints|设定约束','A budget makes different design choices consequential.|通过预算赋予不同选择实际后果。','Plan a school livestream with finite equipment.|在有限设备条件下规划校园直播。'],
 ['Elicit reasoning|引出推理','Vary one condition to examine a possible cause.|通过改变一个条件检验可能原因。','Annotate flow, test configurations and troubleshoot.|标注信号流，比较配置，排查故障。'],
 ['Choose evidence|选择评价依据','An explanation can distinguish prediction from a lucky repair.|借助解释区分预判与偶然修复。','Combine knowledge questions with project criteria.|将知识问题与项目量规结合。'],
 ['Revisit a decision|重新审视决策','Comparing solutions creates a reason to revise a design.|通过比较方案重新审视原有设计。','Present work and reconsider choices after feedback.|展示作品，依据反馈重新考虑技术选择。']];
const glyphs=['<circle cx="12" cy="25" r="6"/><circle cx="39" cy="11" r="5"/><circle cx="43" cy="37" r="5"/><path d="m18 23 16-10m-16 14 20 8"/>','<path d="M5 10h18l15 15h15M5 25h48M5 40h18l15-15"/>','<path d="M6 39V12h40v27zM13 33l10-10 9 5 8-13"/><path d="M13 7v9m25-9v9"/>','<path d="M4 30h10l5-17 9 27 7-23 5 9h12"/>','<path d="M7 12h30m-30 13h22M7 38h17m7-9 6 7 14-19"/>','<path d="M9 13h27l9 10M45 23V11m0 12H33M46 37H19L9 27m0 0v12m0-12h13"/>'];
export function stageAtlas(t,selected,attr){
 const a=activities[stages[selected][3]],r=route[selected],st=stages[selected];
 return `<figure class="atlas"><figcaption>${t('Network communication · six decisions in instructional design|网络通信 · 教学设计的六个决策')}</figcaption><div class="atlas-rail">${stages.map(([n],i)=>`<button type="button" ${attr(i)} aria-pressed="${selected===i}"><svg aria-hidden="true" viewBox="0 0 56 49">${glyphs[i]}</svg><small>0${i+1}</small>${t(n)}</button>`).join('')}</div><div class="atlas-detail"><div><small>2025 · ${t('Classroom decision|课堂设计决策')}</small><h3>${t(st[1])}</h3><p>${t(r[2])}</p></div><div><small>${t('Intended learning function|预期学习功能')}</small><h3>${t(r[0])}</h3><p>${t(r[1])}</p></div><div><small>2026 · ${t('Teaching task|教学任务')}</small><h3>${t(a[0])}</h3><p>${t(st[2])}</p><p>${t(a[5])}</p></div></div><p class="fine">${t('2026 explanatory reconstruction of Table 1. The sequence describes the designer’s work.|据论文表1所作的2026年说明性重绘，序列描述教学设计者的工作。')}</p></figure>`;
}
export function relationSketch(t,level){
 const terms=['Screen size|显示尺寸','Capacity|可用容量','Video + audio|视频与音频','Demand|传输需求','New venue|新场地'];
 const list=[[0],[1],[1,2,3],[2,3,1],[2,3,1,4]][level];
 return `<div class="relations" aria-label="${t('Concepts in this example|示例中的概念关系')}">${list.map((n,i)=>`${i?'<span aria-hidden="true">'+(level<3?'·':i===1?'→':i===2?'⇄':'↗')+'</span>':''}<b>${t(terms[n])}</b>`).join('')}</div>`;
}
export function ecd(t,a,obs){
 return `<div class="claim-map"><header><small>${t('Student model · proposed capability|学生模型 · 能力主张')}</small><h3>${t(a[1])}</h3></header><div><b>${t('Task model|任务模型')}</b><p>${t(a[4])}</p></div><div><b>${t('Evidence model|证据模型')}</b><p>${t(obs)}</p></div><footer><b>${t('Reviewer’s question|评阅时提问')}</b>　${t(a[5])}</footer></div>`;
}
