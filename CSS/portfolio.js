'use strict';
// A hash route keeps all five views available on static hosting and preserves browser history.
const root=document.documentElement;
const pages=[...document.querySelectorAll('[data-page]')];
const nav=[...document.querySelectorAll('[data-nav]')];
const toggle=document.querySelector('.theme-toggle');
const reduced=window.matchMedia('(prefers-reduced-motion: reduce)');
const known=new Set(pages.map(p=>p.dataset.page));
let chosen=null;
try{const saved=localStorage.getItem('ckh-theme');if(saved==='dark'||saved==='light')chosen=saved}catch(e){}
function theme(value){root.dataset.theme=value;toggle.setAttribute('aria-label',value==='dark'?'밝은 테마로 전환':'어두운 테마로 전환');toggle.setAttribute('aria-pressed',String(value==='dark'))}
toggle.addEventListener('click',()=>{chosen=root.dataset.theme==='dark'?'light':'dark';theme(chosen);try{localStorage.setItem('ckh-theme',chosen)}catch(e){}});
let active='';
function route(initial=false){const hash=location.hash.slice(1);if(hash==='content')return;const id=known.has(hash)?hash:'home';if(id===active&&!initial)return;active=id;for(const p of pages)p.hidden=p.dataset.page!==id;for(const a of nav){if(a.dataset.nav===id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}document.title=(id==='home'?'CKH. — Portfolio':id.charAt(0).toUpperCase()+id.slice(1)+' — CKH.');if(!initial){window.scrollTo({top:0,behavior:'instant'});document.querySelector('[data-page="'+id+'"] h1').focus({preventScroll:true})}requestAnimationFrame(updateMotion)}
window.addEventListener('hashchange',()=>route());
for(const a of document.querySelectorAll('a[href^="#"]')){a.addEventListener('click',e=>{if(a.hash===location.hash&&known.has(a.hash.slice(1))){e.preventDefault();window.scrollTo({top:0,behavior:reduced.matches?'auto':'smooth'})}})}
const entries=[...document.querySelectorAll('.entry')];
const filters=[...document.querySelectorAll('[data-filter]')];
function filter(category){let count=0;for(const entry of entries){entry.hidden=category!=='all'&&entry.dataset.category!==category;if(!entry.hidden)count++;else entry.open=false}for(const button of filters){if(button.hasAttribute('aria-pressed'))button.setAttribute('aria-pressed',String(button.dataset.filter===category))}document.querySelector('.empty-state').hidden=count!==0}
for(const button of filters)button.addEventListener('click',()=>filter(button.dataset.filter));
// Each pictogram uses the same four stages as the Figma storyboard.
let queued=false;
const clamp=n=>Math.max(0,Math.min(1,n));
function updateMotion(){queued=false;if(active!=='works')return;for(const graphic of document.querySelectorAll('.motion-graphic')){const box=graphic.getBoundingClientRect();const viewport=window.innerHeight;const progress=reduced.matches?1:clamp((viewport-box.top)/(viewport*.75));for(const step of graphic.querySelectorAll('[data-step]')){const i=Number(step.dataset.step);const t=clamp((progress-i*.22)/.34);const ease=t*t*(3-2*t);step.style.opacity=String(ease);step.style.transform='translateY('+((1-ease)*9)+'px)'}}}
function schedule(){if(!queued){queued=true;requestAnimationFrame(updateMotion)}}
window.addEventListener('scroll',schedule,{passive:true});window.addEventListener('resize',schedule);if(reduced.addEventListener)reduced.addEventListener('change',schedule);
theme(chosen || 'dark');
route(true);

// HOME: readable CKH. becomes the original ASCII sphere through a glyph reveal.
const asciiSwitch=document.querySelector('.ascii-switch');
if(asciiSwitch){
  const glyphs=asciiSwitch.querySelector('.ascii-glyphs');
  const original=glyphs.textContent;
  const lines=original.split('\n');
  const symbols='.:+-=*#%@';
  let progress=0,target=0,frame=0,previous=0,hovered=false,pinned=false;
  const seed=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
  function draw(now){
    asciiSwitch.style.setProperty('--morph',String(progress));
    if(progress<=0||progress>=1){glyphs.textContent=original;return}
    const tick=Math.floor(now/55);
    glyphs.textContent=lines.map((line,y)=>Array.from(line,(ch,x)=>{
      if(ch===' ')return ' ';
      const delay=seed(x,y)*.78;
      if(progress<delay)return ' ';
      if(progress<delay+.16)return symbols[Math.floor(seed(x+tick,y)*symbols.length)];
      return ch;
    }).join('')).join('\n');
  }
  function animate(now){
    const dt=previous?Math.min(40,now-previous):16;
    previous=now;
    const difference=target-progress;
    progress+=difference*Math.min(1,dt/115);
    if(Math.abs(target-progress)<.008)progress=target;
    draw(now);
    if(progress!==target)frame=requestAnimationFrame(animate);
    else{frame=0;previous=0}
  }
  function setTarget(){
    target=hovered||pinned?1:0;
    if(reduced.matches){if(frame)cancelAnimationFrame(frame);frame=0;previous=0;progress=target;draw(0);return}
    if(!frame){previous=0;frame=requestAnimationFrame(animate)}
  }
  function reset(){
    hovered=false;pinned=false;
    asciiSwitch.setAttribute('aria-pressed','false');
    setTarget();
  }
  asciiSwitch.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'){hovered=true;setTarget()}});
  asciiSwitch.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse'){hovered=false;setTarget()}});
  asciiSwitch.addEventListener('click',event=>{
    if(event.pointerType==='mouse'||(event.detail>0&&hovered))return;
    pinned=!pinned;asciiSwitch.setAttribute('aria-pressed',String(pinned));setTarget();
  });
  asciiSwitch.addEventListener('blur',reset);
  asciiSwitch.addEventListener('pointercancel',reset);
  window.addEventListener('blur',reset);
  window.addEventListener('hashchange',reset);
  if(reduced.addEventListener)reduced.addEventListener('change',setTarget);
}
