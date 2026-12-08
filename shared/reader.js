/* Preserve interactive DOM nodes and restore their original English exactly. */
(() => {
 const main=document.querySelector('main');
 if(!main || typeof portfolioChinese==='undefined')return;
 const originals=new WeakMap(),attributes=new WeakMap();
 function translate(value,prior){
   const source=prior?.translated===value?prior.source:value;
   const key=source.trim(),zh=portfolioChinese[key];
   return {source,translated:document.documentElement.lang.startsWith('zh')&&zh?source.replace(key,zh):source};
 }
 function update(){
   if(!document.body.classList.contains('pf-essay')){
     const walker=document.createTreeWalker(main,NodeFilter.SHOW_TEXT);
     while(walker.nextNode()){
       const n=walker.currentNode;
       if(!n.nodeValue.trim()||n.parentElement.closest('script,style,.lang-ja,[data-en],[data-zh],code,textarea'))continue;
       const record=translate(n.nodeValue,originals.get(n));
       originals.set(n,record);if(record.translated!==n.nodeValue)n.nodeValue=record.translated;
     }
   }
   for(const el of main.querySelectorAll('[alt],[aria-label]')){
     if(el.hasAttribute('data-label-zh'))continue;
     const records=attributes.get(el)||{};
     for(const name of ['alt','aria-label']){
       if(!el.hasAttribute(name))continue;
       const value=el.getAttribute(name);records[name]=translate(value,records[name]);
       if(value!==records[name].translated)el.setAttribute(name,records[name].translated);
     }
     attributes.set(el,records);
   }
 }
 window.addEventListener('portfolio-language',update);
 if(!document.body.classList.contains('pf-essay')){
   const observer=new MutationObserver(update);
   observer.observe(main,{subtree:true,childList:true,attributes:true,attributeFilter:['alt','aria-label']});
 }
 update();
})();
