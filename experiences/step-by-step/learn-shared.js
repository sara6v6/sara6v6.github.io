'use strict';
const areas = {
 foundation:['Digital foundations','数字基础'],health:['Healthcare','医疗'],safety:['Digital safety','数字安全'],travel:['Transportation','出行'],shop:['Shopping','购物'],meal:['Food and dining','餐饮'],living:['Home services','居家服务'],study:['Digital learning','数字学习']
};
const areaPath = k => k==='health'?'index.html?lesson=health':'course.html?domain='+k;
const drawing = {
 foundation:'<rect x="91" y="9" width="66" height="81" rx="8" fill="#315c7a"/><rect x="96" y="17" width="56" height="59" fill="#fff"/><path d="M103 24h17v15h-17zm24 0h17v15h-17zm-24 23h17v15h-17zm24 0h17v15h-17z" fill="#7ca59b"/><circle cx="124" cy="82" r="3" fill="white"/>',
 health:'<path d="M60 30h90v53H60z" fill="#fff" stroke="#426582" stroke-width="3"/><path d="M59 30h92v13H59z" fill="#578f8a"/><path d="M75 55h51m-51 13h35" stroke="#718da2" stroke-width="4"/><path d="M157 39h33v33h-33z" fill="#dae8e2"/><path d="M174 46v19m-10-10h20" stroke="#3c7160" stroke-width="5"/>',
 safety:'<path d="M36 29h79v53H36z" fill="#efc997" stroke="#846347" stroke-width="2"/><path d="m38 32 37 27 38-27" fill="none" stroke="#845c38" stroke-width="3"/><path d="M134 21h72v62h-72z" fill="#fff" stroke="#537a8e" stroke-width="3"/><path d="M148 38h42m-42 13h29m-29 13h37" stroke="#53857e" stroke-width="4"/>',
 travel:'<path d="M25 72h62l42-44h85" fill="none" stroke="#286c87" stroke-width="7"/><path d="M25 72h125l64-44" fill="none" stroke="#b9793a" stroke-width="5"/>'+[[25,72],[87,72],[129,28],[150,72],[214,28]].map(([x,y])=>'<circle cx="'+x+'" cy="'+y+'" r="6" fill="white" stroke="#29465a" stroke-width="3"/>').join(''),
 shop:'<path d="M51 38h58l5 46H46z" fill="#dbb77c"/><path d="M63 40v-9a15 15 0 0 1 30 0v9" fill="none" stroke="#5e6f76" stroke-width="4"/><path d="M133 26h57v61l-8-4-8 4-8-4-8 4-7-4-10 4z" fill="#fff" stroke="#849995"/><path d="M142 42h36m-36 11h22m-22 15h35" stroke="#58807c" stroke-width="4"/>',
 meal:'<ellipse cx="99" cy="58" rx="56" ry="24" fill="#bacfce"/><ellipse cx="99" cy="55" rx="45" ry="17" fill="#fffcf3"/><path d="M67 49q18 23 33 2t31-1" fill="none" stroke="#c39a55" stroke-width="5"/><path d="m156 21 31 58m-21-62 32 57" stroke="#956f53" stroke-width="4"/>',
 living:'<path d="m35 48 43-31 42 31-8 2v33H47V50z" fill="#80a99e"/><rect x="68" y="58" width="18" height="25" fill="#faf7ee"/><path d="M138 23h63v61h-63z" fill="white" stroke="#62828c"/><path d="M147 38h43m-43 14h26m-26 15h39" stroke="#678798" stroke-width="4"/>',
 study:'<path d="M42 25q41-13 77 4 36-17 77-4v56q-37-12-77 4-39-16-77-4z" fill="white" stroke="#41677d" stroke-width="3"/><path d="M119 29v55" stroke="#41677d"/><path d="M158 22h17v34l-9-6-8 6z" fill="#d1a35e"/><path d="M53 43h46m-46 12h34" stroke="#7c9caa" stroke-width="3"/>'
};
function art(k){return '<svg aria-hidden="true" viewBox="0 0 245 100"><rect width="245" height="100" fill="#e7efee"/><path d="M18 86h207" stroke="#c0d1d1"/>'+drawing[k]+'</svg>'}
function getLocal(k,f){try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}}
function setLocal(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch{return false}}
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
