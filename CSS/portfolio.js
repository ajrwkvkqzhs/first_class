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
  const pointer={x:-9999,y:-9999,vx:0,vy:0,time:0};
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
      particles.push({bx,by,x:bx,y:by,vx:0,vy:0,delay:seed(x,y)*.65,char:symbols[index],angle:seed(x+1,y+1)*Math.PI*2});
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
    // Both fields persist at rest. Moving the pointer adds a short directional kick.
    const radius=Math.max(44,Math.min(attract?156:135,width*(attract?.145:.125)));
    const innerRadius=radius*.57;
    const now=performance.now();
    const tick=Math.floor(now/50);
    const shuffle=hovered&&!reduced.matches&&tick!==lastGlyphTick;
    if(shuffle)lastGlyphTick=tick;
    const speedFade=Math.exp(-Math.max(0,now-pointer.time)/95);
    const driftX=pointer.vx*speedFade,driftY=pointer.vy*speedFade;
    const steps=dt>0?Math.max(1,Math.ceil(dt/8)):0;
    const h=steps?dt/steps/16.667:0;
    const occupied=new Set();
    // A half-cell lattice allows light-mode compression without spreading the cluster back out.
    const grid=attract?cellWidth/2:cellWidth;
    const origin=cellWidth/2;
    const denseFont=Math.max(3,Math.round(cellWidth*.72))+'px '+getComputedStyle(glyphs).fontFamily;
    let unsettled=false;
    for(const p of particles){
      let tx=p.bx,ty=p.by;
      if(shuffle)p.char=symbols[Math.floor(Math.random()*symbols.length)];
      if(hovered&&!reduced.matches){
        const dx=p.bx-pointer.x,dy=p.by-pointer.y,d=Math.hypot(dx,dy);
        if(d<radius){
          const t=d/radius;
          // Light gathers a readable cluster, rather than collapsing everything into one point.
          const mapped=attract?d*(.20+.80*t*t*t):innerRadius+(radius-innerRadius)*t;
          const ux=d>.01?dx/d:Math.cos(p.angle);
          const uy=d>.01?dy/d:Math.sin(p.angle);
          const influence=(1-t)*(1-t);
          const drag=attract?15:23;
          tx=pointer.x+ux*mapped+driftX*drag*influence;
          ty=pointer.y+uy*mapped+driftY*drag*influence;
        }
      }
      // Damped spring: fast sweeps leave a brief trail and a restrained overshoot.
      if(reduced.matches){p.x=tx;p.y=ty;p.vx=p.vy=0;}
      else for(let s=0;s<steps;s++){
        const k=attract?.135:.16;
        const damping=Math.pow(attract?.80:.82,h);
        p.vx=(p.vx+(tx-p.x)*k*h)*damping;
        p.vy=(p.vy+(ty-p.y)*k*h)*damping;
        p.x+=p.vx*h;p.y+=p.vy*h;
      }
      if(Math.hypot(tx-p.x,ty-p.y)>.15||Math.hypot(p.vx,p.vy)>.15)unsettled=true;
      else{p.x=tx;p.y=ty;p.vx=p.vy=0;}
      if(progress<=p.delay)continue;
      const dense=attract&&hovered&&!reduced.matches&&Math.hypot(p.bx-pointer.x,p.by-pointer.y)<radius;
      let ix=Math.round((p.x-origin)/grid);
      let iy=Math.round((p.y-origin)/grid);
      if(attract&&!dense){ix=Math.round(ix/2)*2;iy=Math.round(iy/2)*2;}
      const key=(x,y)=>x+':'+y;
      // Avoid drawing several characters on the same grid cell. Use nearby free cells
      // for the compact cluster; discard only visual overlaps, never the particle itself.
      if(occupied.has(key(ix,iy))){
        let found=false;
        for(let ring=1;ring<=2&&!found;ring++){
          const candidates=[];
          for(let y=-ring;y<=ring;y++)for(let x=-ring;x<=ring;x++){
            if(Math.max(Math.abs(x),Math.abs(y))!==ring)continue;
            const cx=ix+x,cy=iy+y;
            if(occupied.has(key(cx,cy)))continue;
            const px=origin+cx*grid,py=origin+cy*grid;
            if(px<0||px>width||py<0||py>height)continue;
            // Preserve the dark cursor hole when redistributing crowded cells.
            if(hovered&&!attract&&!reduced.matches&&Math.hypot(px-pointer.x,py-pointer.y)<innerRadius-cellWidth)continue;
            candidates.push({cx,cy,d:(px-p.x)**2+(py-p.y)**2});
          }
          if(candidates.length){
            candidates.sort((a,b)=>a.d-b.d);
            ix=candidates[0].cx;iy=candidates[0].cy;found=true;
          }
        }
        if(!found)continue;
      }
      occupied.add(key(ix,iy));
      ctx.globalAlpha=Math.min(1,(progress-p.delay)/.24);
      ctx.font=dense?denseFont:glyphFont;
      ctx.fillText(p.char,origin+ix*grid,origin+iy*grid);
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
    const x=event.clientX-box.left,y=event.clientY-box.top;
    const now=performance.now(),dt=Math.max(8,now-pointer.time);
    if(pointer.time&&dt<180&&pointer.x>-999){
      pointer.vx=Math.max(-2.4,Math.min(2.4,(x-pointer.x)/dt));
      pointer.vy=Math.max(-2.4,Math.min(2.4,(y-pointer.y)/dt));
    }else{pointer.vx=pointer.vy=0;}
    pointer.x=x;pointer.y=y;pointer.time=now;
  }
  function reset(){
    hovered=false;pinned=false;pointer.x=pointer.y=-9999;pointer.vx=pointer.vy=0;pointer.time=0;
    asciiSwitch.setAttribute('aria-pressed','false');scheduleAscii();
  }
  function rebuild(){buildMask();scheduleAscii()}
  asciiSwitch.addEventListener('pointerenter',event=>{if(event.pointerType==='mouse'){if(!particles.length)buildMask();hovered=true;locate(event);scheduleAscii()}});
  asciiSwitch.addEventListener('pointermove',event=>{if(event.pointerType==='mouse'&&hovered){locate(event);scheduleAscii()}});
  asciiSwitch.addEventListener('pointerleave',event=>{if(event.pointerType==='mouse'){hovered=false;pointer.x=pointer.y=-9999;pointer.vx=pointer.vy=0;pointer.time=0;scheduleAscii()}});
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
