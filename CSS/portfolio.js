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
function route(initial=false){const hash=location.hash.slice(1);if(hash==='content')return;const id=known.has(hash)?hash:'home';if(id===active&&!initial)return;active=id;for(const p of pages)p.hidden=p.dataset.page!==id;for(const a of nav){if(a.dataset.nav===id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}theme(chosen||(['home','works'].includes(id)?'dark':'light'));document.title=(id==='home'?'CKH. — Portfolio':id.charAt(0).toUpperCase()+id.slice(1)+' — CKH.');if(!initial){window.scrollTo({top:0,behavior:'instant'});document.querySelector('[data-page="'+id+'"] h1').focus({preventScroll:true})}requestAnimationFrame(updateMotion)}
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
route(true);
