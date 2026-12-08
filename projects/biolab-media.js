(() => {
 const zh=()=>document.documentElement.lang.startsWith('zh');
 const $=s=>document.querySelector(s);
 document.querySelectorAll('video[id^="film-"]').forEach(video=>{
   const out=document.querySelector('[data-duration="'+video.id.slice(5)+'"]');
   function duration(){if(out && Number.isFinite(video.duration))out.textContent=Math.floor(video.duration/60)+':'+String(Math.round(video.duration)%60).padStart(2,'0')}
   video.addEventListener('loadedmetadata',duration);duration();
 });
 document.querySelector('.chapters')?.addEventListener('click',e=>{
   const b=e.target.closest('[data-seek]');if(!b)return;const v=$('#film-full');
   const seek=()=>{v.currentTime=Number(b.dataset.seek);v.play().catch(()=>{})};
   if(v.readyState)seek();else{v.addEventListener('loadedmetadata',seek,{once:true});v.load()}
 });
})();

document.querySelectorAll('.film-pair > details').forEach(panel=>{
  panel.addEventListener('toggle',()=>{if(!panel.open)panel.querySelector('video')?.pause()});
});
