(() => {
 const key='portfolio-language';
 function set(code,save){
   document.documentElement.lang=code==='zh'?'zh-Hans':'en';
   document.querySelectorAll('[data-label-zh]').forEach(el=>{
     if(!el.dataset.labelEn)el.dataset.labelEn=el.getAttribute('aria-label')||'';
     el.setAttribute('aria-label',code==='zh'?el.dataset.labelZh:el.dataset.labelEn)
   });
   if(save)try{localStorage.setItem(key,code)}catch{}
   window.dispatchEvent(new CustomEvent('portfolio-language',{detail:code}));
 }
 let code='en';try{if(localStorage.getItem(key)==='zh')code='zh'}catch{}set(code,false);
 document.querySelector('.pf-language')?.addEventListener('click',()=>{
   const anchor=document.elementFromPoint(innerWidth/2,innerHeight*.35)?.closest('section,article');
   const before=anchor?.getBoundingClientRect().top;
   set(document.documentElement.lang==='en'?'zh':'en',true);
   if(anchor&&before<0)window.scrollBy(0,anchor.getBoundingClientRect().top-before)
 });
})();

/* Installed by the shared portfolio masthead, including future case studies. */
(() => {
  const header = document.querySelector('.pf-head');
  if (!header) return;
  const button = document.createElement('button');
  button.type = 'button';
  button.className = 'pf-to-top';
  button.hidden = true;
  button.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 19V5m-7 7 7-7 7 7" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  document.body.append(button);
  const label = () => {
    const text = document.documentElement.lang.startsWith('zh') ? '返回顶部' : 'Back to top';
    button.title = text;
    button.setAttribute('aria-label', text);
  };
  label();
  window.addEventListener('portfolio-language', label);
  const protectedArea = 'video,canvas,svg:not(.pf-to-top svg),iframe,input,textarea,select,button,summary,a,[role="slider"],[role="button"]';
  function update() {
    pending = 0;
    button.hidden = scrollY <= innerHeight || !!document.fullscreenElement || !!document.webkitFullscreenElement;
    if (button.hidden) return;
    const rect = button.getBoundingClientRect();
    const prior = Number(button.dataset.lift || 0);
    const bottom = rect.bottom + prior;
    // Keep the control against the right edge; move above interactive content when needed.
    let lift = 0;
    while (bottom - lift > rect.height) {
      const top = bottom - lift - rect.height;
      const obstacles = [[4,4],[rect.width-4,4],[4,rect.height-4],[rect.width-4,rect.height-4],[rect.width/2,rect.height/2]]
        .flatMap(([x,y]) => document.elementsFromPoint(rect.left+x, top+y))
        .map(el => el.closest(protectedArea))
        .filter(el => el && el !== button && !button.contains(el));
      if (!obstacles.length) break;
      const next = bottom - Math.min(...obstacles.map(el => el.getBoundingClientRect().top)) + 5;
      if (next <= lift || next > bottom - rect.height - 5) break;
      lift = next;
    }
    button.dataset.lift = String(lift);
    button.style.transform = 'translateY(-' + lift + 'px)';
  }
  let pending = 0;
  function schedule() { if (!pending) pending = requestAnimationFrame(update); }
  for (const event of ['scroll','resize','pageshow']) window.addEventListener(event,schedule,{passive:true});
  document.addEventListener('fullscreenchange',schedule);
  document.addEventListener('toggle',schedule,true);
  button.addEventListener('click', () => {
    header.setAttribute('tabindex','-1');
    header.focus({preventScroll:true});
    window.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
  });
  update();
})();
