// English is the public language while Japanese case content is updated.
const header = document.querySelector('.site-header');
const navToggle = document.querySelector('.nav-toggle');
const navLinks = document.querySelector('.nav-links');
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const year = document.getElementById('year');
if (year) year.textContent = new Date().getFullYear();
navToggle?.addEventListener('click', () => {
  const open = navToggle.getAttribute('aria-expanded') === 'true';
  navToggle.setAttribute('aria-expanded', String(!open));
  navLinks?.classList.toggle('open', !open);
});
navLinks?.querySelectorAll('a').forEach(link => link.addEventListener('click', () => {
  navToggle?.setAttribute('aria-expanded', 'false'); navLinks.classList.remove('open');
}));
document.querySelector('.back-to-top')?.addEventListener('click', () => window.scrollTo({top:0,behavior:reduceMotion?'instant':'smooth'}));
function updateHeader(){header?.classList.toggle('scrolled', scrollY > 12)}
addEventListener('scroll',updateHeader,{passive:true}); updateHeader();
if ('IntersectionObserver' in window && !reduceMotion) {
  const observer = new IntersectionObserver((entries, obs) => entries.forEach(entry => {
    if (entry.isIntersecting) { entry.target.classList.add('visible'); obs.unobserve(entry.target); }
  }), {threshold:.08});
  document.querySelectorAll('.reveal').forEach(el => observer.observe(el));
} else document.querySelectorAll('.reveal').forEach(el => el.classList.add('visible'));
document.querySelectorAll('.project-visual img').forEach(img => {
  const update = () => img.classList.toggle('loaded', img.naturalWidth > 0);
  img.addEventListener('load',update); img.addEventListener('error',update);
  if(img.complete) update();
});

// English lesson gallery: every slide remains available as an image and PDF without hover.
document.querySelectorAll('[data-slide-gallery]').forEach(async gallery => {
  const select=gallery.querySelector('.gallery-select'), image=gallery.querySelector('.gallery-main img'), main=gallery.querySelector('.gallery-main'), caption=gallery.querySelector('.gallery-caption'), count=gallery.querySelector('.gallery-count'), thumbs=gallery.querySelector('.gallery-thumbnails');
  const dialog=document.querySelector('.slide-lightbox'), large=dialog?.querySelector('img');
  let decks=[];let deck=0,slide=0;
  try { const response=await fetch(gallery.dataset.manifest); if(!response.ok)throw new Error('Lesson manifest unavailable'); decks=await response.json(); }
  catch(err) { gallery.querySelector('.gallery-controls')?.remove(); return; }
  function show(){ const current=decks[deck].slides[slide];image.src=current.image;image.alt=`${decks[deck].label}: ${current.title} (English adaptation)`;caption.textContent=`${current.title} · English adaptation, December 2026`;count.textContent=`${slide+1} / ${decks[deck].slides.length}`;thumbs.replaceChildren();decks[deck].slides.forEach((s,i)=>{const b=document.createElement('button');b.type='button';b.setAttribute('aria-label',`Go to slide ${i+1}: ${s.title}`);if(i===slide)b.setAttribute('aria-current','true');const im=document.createElement('img');im.src=s.image;im.alt='';im.loading='lazy';const label=document.createElement('span');label.textContent=String(i+1).padStart(2,'0');b.append(im,label);b.addEventListener('click',()=>{slide=i;show();thumbs.children[i]?.focus()});thumbs.append(b)}) }
  function move(delta){slide=(slide+delta+decks[deck].slides.length)%decks[deck].slides.length;show()}
  select.addEventListener('change',()=>{deck=Number(select.value);slide=0;show()});gallery.querySelector('.gallery-prev').addEventListener('click',()=>move(-1));gallery.querySelector('.gallery-next').addEventListener('click',()=>move(1));main.addEventListener('click',()=>{if(!dialog?.showModal)return;large.src=image.src;large.alt=image.alt;dialog.showModal()});dialog?.querySelector('.lightbox-close')?.addEventListener('click',()=>dialog.close());dialog?.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});gallery.addEventListener('keydown',e=>{if(['INPUT','SELECT','BUTTON'].includes(document.activeElement?.tagName)&&document.activeElement!==main)return;if(e.key==='ArrowRight'){e.preventDefault();move(1)}if(e.key==='ArrowLeft'){e.preventDefault();move(-1)}});show();
});

document.querySelectorAll('[data-interaction-annotator]').forEach(area=>{const image=area.querySelector('.annotator-stage img'),caption=area.querySelector('.annotator-caption');area.querySelectorAll('.annotator-controls button').forEach(button=>button.addEventListener('click',()=>{area.querySelectorAll('.annotator-controls button').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));image.src=button.dataset.image;image.alt=button.dataset.alt;caption.textContent=button.dataset.caption}))});
