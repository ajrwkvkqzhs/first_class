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

// HOME: only the characters under and near the mouse react.
// Keep the original glyph grid and restore it when the pointer leaves.
const ascii=document.querySelector('.ascii-art pre');
if(ascii){
  const original=ascii.textContent;
  const lines=original.split('\n');
  const ramp=' .:-=+*#%@';
  const pointer={x:0,y:0,inside:false};
  let frame=0,last=0,bounds=null;
  function locate(event){
    bounds=ascii.getBoundingClientRect();
    const columns=Math.max(...lines.map(line=>line.length));
    pointer.x=(event.clientX-bounds.left)/Math.max(bounds.width,1)*columns;
    pointer.y=(event.clientY-bounds.top)/Math.max(bounds.height,1)*lines.length;
  }
  function animateAscii(now){
    if(!pointer.inside||reduced.matches){frame=0;return}
    if(now-last>=32){
      last=now;
      const phase=now/170;
      ascii.textContent=lines.map((line,y)=>Array.from(line,(ch,x)=>{
        if(ch===' ')return ch;
        const d=Math.hypot(x-pointer.x,(y-pointer.y)*1.65);
        const influence=Math.max(0,1-d/12);
        if(!influence)return ch;
        const index=ramp.indexOf(ch);
        if(index<0)return ch;
        const ripple=Math.sin(d*.8-phase)*influence;
        const value=Math.max(1,Math.min(ramp.length-1,index+Math.round(ripple*3)));
        return ramp[value];
      }).join('')).join('\n');
    }
    frame=requestAnimationFrame(animateAscii);
  }
  function resetAscii(){
    pointer.inside=false;
    if(frame)cancelAnimationFrame(frame);
    frame=0;
    ascii.textContent=original;
    ascii.style.removeProperty('--tilt-x');
    ascii.style.removeProperty('--tilt-y');
  }
  function moveAscii(event){
    if(event.pointerType!=='mouse'||reduced.matches)return;
    locate(event);
    const nx=(event.clientX-bounds.left)/Math.max(bounds.width,1)*2-1;
    const ny=(event.clientY-bounds.top)/Math.max(bounds.height,1)*2-1;
    ascii.style.setProperty('--tilt-x',(-ny*5)+'deg');
    ascii.style.setProperty('--tilt-y',(nx*7)+'deg');
  }
  ascii.addEventListener('pointerenter',event=>{
    if(event.pointerType!=='mouse'||reduced.matches)return;
    pointer.inside=true;
    moveAscii(event);
    if(!frame)frame=requestAnimationFrame(animateAscii);
  });
  ascii.addEventListener('pointermove',moveAscii);
  ascii.addEventListener('pointerleave',resetAscii);
  ascii.addEventListener('pointercancel',resetAscii);
  window.addEventListener('blur',resetAscii);
  window.addEventListener('hashchange',resetAscii);
  if(reduced.addEventListener)reduced.addEventListener('change',resetAscii);
}
