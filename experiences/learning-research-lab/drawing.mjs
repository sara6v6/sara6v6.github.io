import {devices,links,measure} from './engine.mjs';
const glyphs={
cam:'<path d="M-27 -5l28 -11 22 9 -28 12z" fill="#b8dee1"/><path d="M-27 -5v20l22 10V5z" fill="#709bb0"/><path d="M-5 5l28 -12v20L-5 25z" fill="#305975"/><path d="M20 -2l13 -5v17l-13 4z" fill="#54aeba"/><path d="M-8 23v7m-1 -1l-12 5m12 -5l11 5"/>',
mic:'<rect x="-9" y="-20" width="18" height="32" rx="9" fill="#a6d1d8"/><path d="M-14 1v5a14 14 0 0 0 28 0V1m-14 20v10m-11 1h22m-28 -42h11m-11 6h11"/>',
enc:'<path d="M-29 -10l36 -8 19 10 -36 9z" fill="#c1d8e1"/><path d="M-29 -10V7l19 12V1z" fill="#7594a7"/><path d="M-10 1l36 -9V9l-36 10z" fill="#426681"/><path d="M-21 3l6 3M-3 7l15 -4" stroke="#e2eff0"/>',
sw:'<path d="M-33 -5l44 -10 21 10 -44 11z" fill="#bfdae0"/><path d="M-33 -5v10l21 12V6z" fill="#7397ab"/><path d="M-12 6l44 -11v11l-44 11z" fill="#365a72"/><path d="M-6 9l4 -1m3 -1l4 -1m4 -1l4 -1m4 -1l4 -1" stroke="#91d8ce"/>',
rt:'<path d="M-29 -2l34 -10 22 8L-9 7z" fill="#afd8dc"/><path d="M-29 -2v11l20 10V7z" fill="#7395a4"/><path d="M-9 7l36 -11V8L-9 19z" fill="#40697c"/><path d="M-21 0v-19m39 14v-20" stroke-width="4"/>',
pub:'<path d="M-23 -13l28 -8 18 9 -28 9z" fill="#cee1df"/><path d="M-23 -13v34l18 10V-3z" fill="#86abae"/><path d="M-5 -3l28 -9v34l-28 9z" fill="#447481"/><path d="M0 4l18 -5M0 13l18 -5M0 22l18 -5" stroke="#d5efed"/>',
tv:'<path d="M-26 -13l48 -9v35l-48 9z" fill="#486e84"/><path d="M-22 -9l40 -8v26l-40 8z" fill="#c8e8e6"/><path d="M-3 19v8m-13 4l26 -5"/>'
};
export function drawing(s,zh=false,narrow=false,selected=''){
 const mm=measure(s), pos=narrow?[[48,45],[48,141],[157,96],[268,96],[268,209],[157,209],[48,209]]:[[63,73],[63,200],[207,136],[346,136],[490,136],[627,136],[768,136]];
 const width=narrow?318:836,height=narrow?270:270;
 const route=i=>{let [a,,b]=links[i],p=pos[devices.findIndex(d=>d[0]===a)],t=pos[devices.findIndex(d=>d[0]===b)];
 if(narrow&&i===3)return `M${p[0]} ${p[1]+52} V${t[1]-32}`;
 if(narrow&&i>=4)return `M${p[0]-34} ${p[1]} H${t[0]+34}`;
 return `M${p[0]+35} ${p[1]} H${t[0]-58} V${t[1]} H${t[0]-36}`};
 return `<svg class="topology" viewBox="0 0 ${width} ${height}" role="img" aria-label="${zh?'校园直播拓扑，文字状态见图下方':'School broadcast topology. Text status follows the diagram.'}"><defs><marker id="port-tip" markerWidth="4" markerHeight="4" refX="3" refY="2" orient="auto"><path d="M0 0L4 2L0 4z" fill="#a3c1c6"/></marker><pattern id="dots" width="13" height="13" patternUnits="userSpaceOnUse"><circle cx="1" cy="1" r=".85" fill="#4b6678"/></pattern></defs><rect width="100%" height="100%" fill="#142b3c"/><rect width="100%" height="100%" fill="url(#dots)"/>${links.map((_,i)=>`<path marker-end="url(#port-tip)" d="${route(i)}" class="wire ${s.edges.includes(i)?'':'missing'}"/>${mm.flow[i]?`<path d="${route(i)}" class="signal ${mm.state==='limited'&&i>=4?'limited':''}"/>`:''}`).join('')}${devices.map(([id,en,cn],i)=>`<g transform="translate(${pos[i]})" opacity="${s.nodes.includes(id)?1:.43}"><g fill="none" stroke="#d6e8ea" stroke-width="1.6" stroke-linejoin="round">${glyphs[id]}</g><text y="48" text-anchor="middle" fill="${selected===id?'#f8c585':'#fff'}" font-family="system-ui" font-size="14">${zh?cn:en}</text></g>`).join('')}</svg>`;
}

