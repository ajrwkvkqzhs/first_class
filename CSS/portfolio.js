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

// HOME: sample the text silhouette, then repel individual ASCII characters from the pointer.
const asciiSwitch=document.querySelector('.ascii-switch');
if(asciiSwitch){
  const word=asciiSwitch.querySelector('.ascii-word');
  const glyphs=asciiSwitch.querySelector('.ascii-glyphs');
  const ctx=glyphs.getContext('2d');
  const sampler=document.createElement('canvas');
  const sample=sampler.getContext('2d',{willReadFrequently:true});
  const symbols='.:+*#%@0369';
  const pointer={x:-9999,y:-9999};
  let particles=[],width=0,height=0,dpr=1,cellWidth=1,cellHeight=1,glyphFont='';
  let progress=0,target=0,frame=0,previous=0,hovered=false,pinned=false;
  let lastGlyphTick=-1;
  const seed=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
  function buildMask(){
    if(!ctx||!sample)return;
    const rect=asciiSwitch.getBoundingClientRect();
    const wr=word.getBoundingClientRect();
    if(!rect.width||!rect.height||!wr.width)return;
    width=rect.width;height=rect.height;dpr=Math.min(window.devicePixelRatio||1,2);
    glyphs.width=Math.round(width*dpr);glyphs.height=Math.round(height*dpr);
    const ws=getComputedStyle(word),gs=getComputedStyle(glyphs);
    const font=ws.fontWeight+' '+ws.fontSize+' '+ws.fontFamily;
    // Use square cells: characters occupy discrete positions, not subpixel coordinates.
    const step=width<600?4:8;
    glyphFont=(step-1)+'px '+gs.fontFamily;
    cellWidth=cellHeight=step;
    lastGlyphTick=-1;
    sample.font=font;
    const metrics=sample.measureText(word.textContent);
    const ascent=metrics.actualBoundingBoxAscent||parseFloat(ws.fontSize)*.8;
    const descent=metrics.actualBoundingBoxDescent||0;
    const columns=Math.ceil(Math.max(metrics.width,wr.width)/cellWidth)+2;
    const rows=Math.ceil(wr.height/cellHeight)+2,scale=4;
    sampler.width=columns*scale;sampler.height=rows*scale;
    sample.setTransform(scale/cellWidth,0,0,scale/cellHeight,0,0);
    sample.font=font;sample.fillStyle='#fff';sample.textAlign='center';sample.textBaseline='alphabetic';
    sample.fillText(word.textContent,columns*cellWidth/2,(rows*cellHeight+ascent-descent)/2);
    const data=sample.getImageData(0,0,sampler.width,sampler.height).data;
    const left=Math.round((wr.left-rect.left+wr.width/2-columns*cellWidth/2)/cellWidth)*cellWidth;
    const top=Math.round((wr.top-rect.top+wr.height/2-rows*cellHeight/2)/cellHeight)*cellHeight;
    particles=[];
    for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
      let sum=0;
      for(let dy=0;dy<scale;dy++)for(let dx=0;dx<scale;dx++)sum+=data[((y*scale+dy)*sampler.width+x*scale+dx)*4+3];
      const coverage=sum/(scale*scale*255);
      if(coverage<.14)continue;
      const bx=left+(x+.5)*cellWidth,by=top+(y+.5)*cellHeight;
      const index=Math.min(symbols.length-1,Math.round(coverage*(symbols.length-1)));
      particles.push({bx,by,x:bx,y:by,delay:seed(x,y)*.65,char:symbols[index],angle:seed(x+1,y+1)*Math.PI*2});
    }
    paint(0);
  }
  function paint(dt){
    asciiSwitch.style.setProperty('--morph',String(progress));
    if(!ctx||!width||!height)return false;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
    ctx.fillStyle=getComputedStyle(glyphs).color;
    ctx.font=glyphFont;ctx.textAlign='center';ctx.textBaseline='middle';
    const attract=root.dataset.theme==='light';
    const radius=Math.max(38,Math.min(105,width*.105));
    // Dark: an exclusion field. Light: a gathering field.
    const innerRadius=radius*.58;
    const now=performance.now();
    const tick=Math.floor(now/50);
    const shuffle=hovered&&!reduced.matches&&tick!==lastGlyphTick;
    if(shuffle)lastGlyphTick=tick;
    const ease=reduced.matches?1:1-Math.exp(-Math.max(dt,1)/82);
    let unsettled=false;
    for(const p of particles){
      let tx=p.bx,ty=p.by;
      if(shuffle)p.char=symbols[Math.floor(Math.random()*symbols.length)];
      if(hovered&&!reduced.matches){
        const dx=p.bx-pointer.x,dy=p.by-pointer.y,d=Math.hypot(dx,dy);
        if(d<radius){
          // Compress the inner distances in light mode, keeping the field boundary continuous.
          // Dark mode retains the existing persistent exclusion zone.
          const fraction=d/radius;
          const mapped=attract?d*(.18+.82*fraction*fraction):innerRadius+(radius-innerRadius)*fraction;
          const ux=d>.01?dx/d:Math.cos(p.angle);
          const uy=d>.01?dy/d:Math.sin(p.angle);
          tx=pointer.x+ux*mapped;
          ty=pointer.y+uy*mapped;
        }
      }
      p.x+=(tx-p.x)*ease;p.y+=(ty-p.y)*ease;
      if(Math.hypot(tx-p.x,ty-p.y)>.08)unsettled=true;
      else{p.x=tx;p.y=ty}
      if(progress>p.delay){
        ctx.globalAlpha=Math.min(1,(progress-p.delay)/.24);
        const gx=p.bx+Math.round((p.x-p.bx)/cellWidth)*cellWidth;
        const gy=p.by+Math.round((p.y-p.by)/cellHeight)*cellHeight;
        ctx.fillText(p.char,gx,gy);
      }
    }
    ctx.globalAlpha=1;return unsettled;
  }
  function animate(now){
    const dt=previous?Math.min(40,now-previous):16;previous=now;
    progress+=(target-progress)*Math.min(1,dt/105);
    if(Math.abs(target-progress)<.008)progress=target;
    const moving=paint(dt);
    if(progress!==target||moving||(hovered&&!reduced.matches)){frame=requestAnimationFrame(animate)}
    else{frame=0;previous=0}
  }
  function scheduleAscii(){
    target=particles.length&&(hovered||pinned)?1:0;
    if(reduced.matches){if(frame)cancelAnimationFrame(frame);frame=0;previous=0;progress=target;paint(1000);return}
    if(!frame){previous=0;frame=requestAnimationFrame(animate)}
  }
  function locate(event){
    const box=asciiSwitch.getBoundingClientRect();
    pointer.x=event.clientX-box.left;pointer.y=event.clientY-box.top;
    
  }
  function reset(){
    hovered=false;pinned=false;pointer.x=pointer.y=-9999;
    asciiSwitch.setAttribute('aria-pressed','false');scheduleAscii();
  }
  function rebuild(){buildMask();scheduleAscii()}
  asciiSwitch.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'){if(!particles.length)buildMask();hovered=true;locate(event);scheduleAscii()}});
  asciiSwitch.addEventListener('pointermove',event=>{if(event.pointerType==='mouse'&&hovered){locate(event);scheduleAscii()}});
  asciiSwitch.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse'){hovered=false;pointer.x=pointer.y=-9999;scheduleAscii()}});
  asciiSwitch.addEventListener('click',event=>{
    if(event.pointerType==='mouse'||(event.detail>0&&hovered))return;
    pinned=!pinned;asciiSwitch.setAttribute('aria-pressed',String(pinned));scheduleAscii();
  });
  asciiSwitch.addEventListener('blur',reset);
  asciiSwitch.addEventListener('pointercancel',reset);
  window.addEventListener('blur',reset);
  window.addEventListener('resize',rebuild);
  window.addEventListener('hashchange',()=>{reset();if(active==='home')requestAnimationFrame(rebuild)});
  toggle.addEventListener('click',scheduleAscii);
  if(reduced.addEventListener)reduced.addEventListener('change',scheduleAscii);
  rebuild();
  if(document.fonts)document.fonts.ready.then(rebuild);
}
