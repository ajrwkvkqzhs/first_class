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

// HOME: rasterize the actual text into a monospace character mask.
// While hovering, animate the characters near the pointer without losing the word silhouette.
const asciiSwitch=document.querySelector('.ascii-switch');
if(asciiSwitch){
  const word=asciiSwitch.querySelector('.ascii-word');
  const glyphs=asciiSwitch.querySelector('.ascii-glyphs');
  const canvas=document.createElement('canvas');
  const ctx=canvas.getContext('2d',{willReadFrequently:true});
  const symbols='.:+-=*#%@';
  const pointer={x:-999,y:-999};
  let mask=[],columns=0,rows=0,cellWidth=1,cellHeight=1;
  let progress=0,target=0,frame=0,previous=0,lastDraw=0,hovered=false,pinned=false;
  const seed=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
  function buildMask(){
    if(!ctx||!word.getBoundingClientRect().width)return;
    const ws=getComputedStyle(word),gs=getComputedStyle(glyphs);
    const font=ws.fontWeight+' '+ws.fontSize+' '+ws.fontFamily;
    ctx.font=gs.fontSize+' '+gs.fontFamily;
    cellWidth=ctx.measureText('M').width;
    cellHeight=parseFloat(gs.lineHeight)||parseFloat(gs.fontSize)*1.05;
    ctx.font=font;
    const metrics=ctx.measureText(word.textContent);
    const ascent=metrics.actualBoundingBoxAscent||parseFloat(ws.fontSize)*.8;
    const descent=metrics.actualBoundingBoxDescent||0;
    const boxWidth=Math.max(metrics.width,word.getBoundingClientRect().width);
    const boxHeight=word.getBoundingClientRect().height;
    if(!cellWidth||!boxHeight)return;
    columns=Math.ceil(boxWidth/cellWidth)+2;
    rows=Math.ceil(boxHeight/cellHeight)+2;
    const scale=4;
    canvas.width=columns*scale;
    canvas.height=rows*scale;
    ctx.setTransform(scale/cellWidth,0,0,scale/cellHeight,0,0);
    ctx.font=font;
    ctx.fillStyle='#fff';
    ctx.textAlign='center';
    ctx.textBaseline='alphabetic';
    ctx.fillText(word.textContent,columns*cellWidth/2,(rows*cellHeight+ascent-descent)/2);
    const data=ctx.getImageData(0,0,canvas.width,canvas.height).data;
    mask=Array.from({length:rows},(_,y)=>Array.from({length:columns},(_,x)=>{
      let sum=0;for(let dy=0;dy<scale;dy++)for(let dx=0;dx<scale;dx++)sum+=data[((y*scale+dy)*canvas.width+x*scale+dx)*4+3];
      return sum/(scale*scale*255);
    }));
    draw(performance.now());
  }
  function draw(now){
    asciiSwitch.style.setProperty('--morph',String(progress));
    if(!mask.length)return;
    const tick=Math.floor(now/65);
    glyphs.textContent=mask.map((line,y)=>line.map((coverage,x)=>{
      if(coverage<.14)return ' ';
      const delay=seed(x,y)*.7;
      if(progress<delay)return ' ';
      let index=Math.max(0,Math.min(symbols.length-1,Math.round(coverage*(symbols.length-1))));
      if(progress<delay+.19)return symbols[Math.floor(seed(x+tick,y)*symbols.length)];
      if(hovered&&!reduced.matches){
        const d=Math.hypot(x-pointer.x,(y-pointer.y)*1.5);
        const influence=Math.max(0,1-d/15);
        if(influence>0){
          const wave=Math.sin(d*.65-now/145)*influence;
          index=Math.max(0,Math.min(symbols.length-1,index+Math.round(wave*4)));
          if(seed(x+tick,y)<influence*.38)index=Math.floor(seed(x,y+tick)*symbols.length);
        }
      }
      return symbols[index];
    }).join('')).join('\n');
  }
  function animate(now){
    const dt=previous?Math.min(40,now-previous):16;previous=now;
    progress+=(target-progress)*Math.min(1,dt/105);
    if(Math.abs(target-progress)<.008)progress=target;
    if(now-lastDraw>=30||progress!==target){lastDraw=now;draw(now)}
    if(progress!==target||hovered){frame=requestAnimationFrame(animate)}
    else{frame=0;previous=0;draw(now)}
  }
  function setTarget(){
    target=mask.length&&(hovered||pinned)?1:0;
    if(reduced.matches){if(frame)cancelAnimationFrame(frame);frame=0;previous=0;progress=target;draw(0);return}
    if(!frame&&(progress!==target||hovered)){previous=0;frame=requestAnimationFrame(animate)}
  }
  function locate(event){
    const box=glyphs.getBoundingClientRect();
    pointer.x=(event.clientX-box.left)/cellWidth;
    pointer.y=(event.clientY-box.top)/cellHeight;
  }
  function reset(){
    hovered=false;pinned=false;pointer.x=pointer.y=-999;
    asciiSwitch.setAttribute('aria-pressed','false');setTarget();
  }
  function rebuild(){buildMask();setTarget()}
  asciiSwitch.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'){if(!mask.length)buildMask();hovered=true;locate(event);setTarget()}});
  asciiSwitch.addEventListener('pointermove',event=>{if(event.pointerType==='mouse')locate(event)});
  asciiSwitch.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse'){hovered=false;pointer.x=pointer.y=-999;setTarget()}});
  asciiSwitch.addEventListener('click',event=>{
    if(event.pointerType==='mouse'||(event.detail>0&&hovered))return;
    pinned=!pinned;asciiSwitch.setAttribute('aria-pressed',String(pinned));setTarget();
  });
  asciiSwitch.addEventListener('blur',reset);
  asciiSwitch.addEventListener('pointercancel',reset);
  window.addEventListener('blur',reset);
  window.addEventListener('resize',rebuild);
  window.addEventListener('hashchange',()=>{reset();if(active==='home')requestAnimationFrame(rebuild)});
  if(reduced.addEventListener)reduced.addEventListener('change',setTarget);
  rebuild();
  if(document.fonts)document.fonts.ready.then(rebuild);
}
