// Fictional teaching model. All rates use decimal megabits per second.
export const version="broadcast/1";
export const devices=[
 ["cam","Camera","摄像机",16],["mic","Microphone","麦克风",6],["enc","Encoder","编码器",30],["sw","Switch","交换机",12],["rt","Router","路由器",18],["pub","Platform","发布平台",0],["tv","Receiver","观看终端",12]
];
export const links=[
 ["cam","video","enc","video"],["mic","audio","enc","audio"],["enc","lan","sw","in"],["sw","out","rt","lan"],["rt","wan","pub","ingest"],["pub","stream","tv","decode"]
];
export const scenarios={assembly:[120,6,720,24],sports:[125,4,720,30],remote:[94,2.4,480,24]};
export function initial(scene="assembly"){
 const [budget,cap,,fps]=scenarios[scene];return {scene,budget,cap,fps,res:720,video:3,audio:.128,condition:1,encoder:true,decoder:true,pro:false,nodes:devices.map(d=>d[0]),edges:links.map((_,i)=>i)};
}
export function measure(s){
 const needed=(s.video+s.audio)*1.1, capacity=s.cap*s.condition;
 const price=devices.reduce((v,[id,,,cost])=>v+(s.nodes.includes(id)?cost:0),0)+(s.pro&&s.nodes.includes('enc')?20:0);
 const effective=links.map(([a,,b],i)=>s.nodes.includes(a)&&s.nodes.includes(b)&&s.edges.includes(i));
 const flow=[];let live=true;
 for(let i=0;i<6;i++){
  if(i===1){flow.push(effective[i]);continue}
  if(i===2)live=live&&s.encoder&&(s.pro||s.res<=720);
  live=live&&effective[i];flow.push(live)
 }
 const path=effective[0]&&effective.slice(2).every(Boolean);
 const quality=s.video*1e6/((s.res===1080?1920:s.res===720?1280:854)*s.res*s.fps);
 const state=!path||!s.encoder||(!s.pro&&s.res>720)||!s.decoder?'offline':needed>capacity?'limited':!effective[1]?'silent':'live';
 const [,,minRes,minFps]=scenarios[s.scene];
 return {needed,capacity,headroom:capacity-needed,price,quality,flow,state,meets:state==='live'&&price<=s.budget&&s.res>=minRes&&s.fps>=minFps,raw:24*(s.res===1080?1920:s.res===720?1280:854)*s.res*s.fps/1e6};
}
export function installFault(s,i){
 Object.assign(s,initial(s.scene));
 if(i===0)s.edges=s.edges.filter(x=>x!==0);
 if(i===1)s.encoder=false;
 if(i===2)s.edges=s.edges.filter(x=>x!==3);
 if(i===3)s.video=7;
 if(i===4)s.decoder=false;
}
export function connect(s,a,b){
 const i=links.findIndex(([x,p,y,q])=>a===x+'.'+p&&b===y+'.'+q);
 if(i<0||!s.nodes.includes(links[i][0])||!s.nodes.includes(links[i][2]))return 'invalid';
 if(s.edges.includes(i))return 'exists';s.edges.push(i);s.edges.sort((a,b)=>a-b);return 'ok';
}
export function removeDevice(s,id){
 s.nodes=s.nodes.filter(n=>n!==id);s.edges=s.edges.filter(i=>links[i][0]!==id&&links[i][2]!==id);
}
export const rubric=[
 ["Theoretical knowledge|理论知识",[["System components|系统组成",3],["Communication principles|通信原理",4],["Device operating principles|设备工作原理",3]]],
 ["Equipment selection|设备选择",[["Specifications meet requirements|规格符合需求",5],["Appropriateness of selection|选型适切性",5]]],
 ["Network connection|网络连接",[["Topology|拓扑结构",2],["Feasibility of connection method|连接方式可行性",3],["Parameter configuration|参数配置",3]]],
 ["Performance optimization|性能优化",[["Interface aesthetics and usability|界面美观与易用性",3],["Comprehensiveness of functional testing|功能测试全面性",7]]],
 ["Innovation and application|创新与应用",[["Novelty and practicality|新颖性与实用性",4],["Problem solving|问题解决",4],["Applied value|应用价值",4]]]
];
export function csv(events){const keys=['id','sequence','session','attempt','task','scenario','action','support','elapsed_ms','detail','before','after'];const quote=v=>'"'+String(typeof v==='object'?JSON.stringify(v):v??'').replaceAll('"','""')+'"';return [keys,...events.map(e=>keys.map(k=>e[k]))].map(row=>row.map(quote).join(',')).join('\r\n')}

