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
function route(initial=false){const hash=location.hash.slice(1);if(hash==='content')return;const id=known.has(hash)?hash:'home';if(id===active&&!initial)return;active=id;root.dataset.route=id;for(const p of pages)p.hidden=p.dataset.page!==id;for(const a of nav){if(a.dataset.nav===id)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current')}document.title=(id==='home'?'Make — Portfolio':id.charAt(0).toUpperCase()+id.slice(1)+' — Make');if(!initial){window.scrollTo({top:0,behavior:'instant'});document.querySelector('[data-page="'+id+'"] h1').focus({preventScroll:true})}requestAnimationFrame(updateMotion)}
window.addEventListener('hashchange',()=>route());
// Global GNB navigation follows the visible menu order, with wraparound.
document.addEventListener('keydown',event=>{
  if(event.defaultPrevented||event.isComposing||event.ctrlKey||event.metaKey||event.altKey||event.shiftKey)return;
  if(event.key!=='ArrowLeft'&&event.key!=='ArrowRight')return;
  if(event.target instanceof Element&&(event.target.isContentEditable||event.target.closest('input,textarea,select,[role="slider"],[role="textbox"]')))return;
  const routes=nav.map(link=>link.dataset.nav).filter(id=>known.has(id));
  const index=routes.indexOf(active);
  if(index<0||routes.length<2)return;
  event.preventDefault();
  if(event.repeat)return;
  const direction=event.key==='ArrowRight'?1:-1;
  location.hash=routes[(index+direction+routes.length)%routes.length];
});

for(const a of document.querySelectorAll('a[href^="#"]')){a.addEventListener('click',e=>{if(a.hash===location.hash&&known.has(a.hash.slice(1))){e.preventDefault();window.scrollTo({top:0,behavior:reduced.matches?'auto':'smooth'})}})}
const entries=[...document.querySelectorAll('.entry')];
const filters=[...document.querySelectorAll('[data-filter]')];
function filter(category){let count=0;for(const entry of entries){entry.hidden=category!=='all'&&entry.dataset.category!==category;if(!entry.hidden)count++;else entry.open=false}for(const button of filters){if(button.hasAttribute('aria-pressed'))button.setAttribute('aria-pressed',String(button.dataset.filter===category))}document.querySelector('.empty-state').hidden=count!==0}
for(const button of filters)button.addEventListener('click',()=>filter(button.dataset.filter));
// Works — wheel/touch/keyboard input starts or scrubs a continuously looping two-scene timeline.
const clamp=n=>Math.max(0,Math.min(1,n));
const worksSmooth=n=>{const t=clamp(n);return t*t*(3-2*t)};
const worksPage=document.querySelector('#works');
const worksStage=worksPage.querySelector('.works-stage');
const workScenes=[...worksStage.querySelectorAll('[data-work-scene]')].map(article=>{
  const svg=article.querySelector('svg');
  return {article,svg,steps:[...svg.querySelectorAll('[data-step]')],cards:[...svg.querySelectorAll('[data-card]')],signals:svg.querySelector('.motion-signals'),pointer:svg.querySelector('.motion-pointer')};
});
const workPlay=worksPage.querySelector('[data-work-action="play"]');
const workCounter=worksPage.querySelector('.works-counter');
const workBar=worksPage.querySelector('.works-timeline i');
const workRange=worksPage.querySelector('.works-timeline input');
const workHint=worksPage.querySelector('.works-hint');
const sceneDuration=8, dissolve=1.25, cycle=sceneDuration*workScenes.length;
const wrap=(n,m)=>((n%m)+m)%m;
let workTime=0,workTarget=0,workPlaying=false,workFrame=0,workPrevious=0,workRoute=false,workSelected=0;
let wheelReducedAt=-Infinity,touchY=null,workStarted=false;
function workPhase(time,index){
  const local=wrap(time-index*sceneDuration,cycle);
  if(local<sceneDuration)return {alpha:1-worksSmooth((local-(sceneDuration-dissolve))/dissolve),age:local+dissolve};
  if(local>=cycle-dissolve){const age=local-(cycle-dissolve);return {alpha:worksSmooth(age/dissolve),age};}
  return {alpha:0,age:0};
}
function paintWork(){
  let dominant=0,best=-1;
  const states=workScenes.map((scene,i)=>reduced.matches?{alpha:i===workSelected?1:0,age:9}:workPhase(workTime,i));
  states.forEach((state,i)=>{if(state.alpha>best){dominant=i;best=state.alpha}});
  workScenes.forEach((scene,i)=>{
    const {alpha,age}=states[i], shown=i===dominant;
    scene.article.style.opacity=String(alpha);
    scene.article.style.pointerEvents=shown?'auto':'none';
    scene.article.inert=!shown;
    scene.article.setAttribute('aria-hidden',String(!shown));
    const stageTimes=[[0,1.6],[1,1.55],[2.3,1.55],[3.85,1.15]];
    scene.steps.forEach(step=>{
      const index=Number(step.dataset.step),range=stageTimes[index];
      const progress=reduced.matches?1:worksSmooth((age-range[0])/range[1]);
      step.style.opacity=String(progress);
      step.style.setProperty('--draw-offset',String(1-progress));
      step.style.transform=reduced.matches?'none':index===3&&i===0?'translate('+(-42*(1-progress))+'px,'+(22*(1-progress))+'px)':'translateY('+((index===0||i===1&&index===2?0:16)*(1-progress))+'px)';
    });
    scene.cards.forEach((card,j)=>{
      const p=reduced.matches?1:worksSmooth((age-2.3-j*.18)/1.15);
      card.style.opacity=String(p);card.style.transform='translateY('+((1-p)*10)+'px)';
    });
    scene.svg.style.setProperty('--guide-opacity',String(i===0&&!reduced.matches?.4*worksSmooth(age/.6)*(1-worksSmooth((age-2.2)/1.3)):0));
    if(scene.pointer){const tap=!reduced.matches?Math.sin(Math.PI*clamp((age-5.2)/.35))*3:0;scene.pointer.style.transform='translate('+(-tap)+'px,'+(-tap)+'px)';}
    if(scene.signals){
      const signalAlpha=reduced.matches?0:worksSmooth((age-4.0)/.65);
      scene.signals.style.opacity=String(signalAlpha);
      if(typeof scene.svg.pauseAnimations==='function'){
        scene.svg.pauseAnimations();
        if(typeof scene.svg.setCurrentTime==='function')scene.svg.setCurrentTime(Math.max(0,age-4.0));
      }
    }
  });
  workCounter.textContent=String(dominant+1).padStart(2,'0')+' / '+String(workScenes.length).padStart(2,'0');
  const elapsed=reduced.matches?dominant*sceneDuration:wrap(workTime,cycle);
  workBar.style.transform='scaleX('+(elapsed/cycle)+')';
  workRange.value=String(elapsed);
  workRange.setAttribute('aria-valuetext',elapsed.toFixed(1)+'초 / '+cycle+'초');
}
function updateWorkControls(){
  workPlay.textContent=workPlaying?'Pause':'Play';
  workPlay.setAttribute('aria-label',workPlaying?'모션 일시 정지':'모션 재생');
  workPlay.setAttribute('aria-pressed',String(workPlaying));
  workPlay.disabled=reduced.matches;
  workRange.disabled=reduced.matches;
  workHint.textContent=reduced.matches?'Scroll to switch':workPlaying||workStarted?'Scroll to seek':'Scroll to play';
}
function tickWork(now){
  workFrame=0;
  if(active!=='works'||document.hidden||reduced.matches){workPrevious=0;return;}
  const dt=workPrevious?Math.min(.05,(now-workPrevious)/1000):0;
  workPrevious=now;
  if(workPlaying)workTarget+=dt;
  const diff=workTarget-workTime;
  workTime+=Math.abs(diff)<.0005?diff:diff*(1-Math.exp(-dt*13));
  paintWork();
  if(workPlaying||Math.abs(workTarget-workTime)>.001)workFrame=requestAnimationFrame(tickWork);
  else workPrevious=0;
}
function queueWork(){if(!workFrame&&active==='works'&&!document.hidden&&!reduced.matches){workPrevious=0;workFrame=requestAnimationFrame(tickWork);}}
function setWorkPlaying(value){
  workStarted=true;
  workPlaying=value&&!reduced.matches;
  if(!workPlaying){
    // Freeze the exact displayed frame, including any pending wheel seek.
    if(workFrame)cancelAnimationFrame(workFrame);
    workFrame=0;workPrevious=0;workTarget=workTime;
  }
  updateWorkControls();
  if(workPlaying)queueWork();
}
function seekWork(delta){
  if(reduced.matches){
    workSelected=wrap(workSelected+(delta>0?1:-1),workScenes.length);
    workTime=workTarget=workSelected*sceneDuration;paintWork();return;
  }
  // First wheel starts playback; later wheels respect an explicit Pause.
  if(!workStarted)setWorkPlaying(true);
  // Bound the accumulated seek so a fast wheel never skips the entire dissolve.
  workTarget=workTime+Math.max(-1.4,Math.min(1.4,workTarget-workTime+delta));
  queueWork();
}
worksPage.addEventListener('wheel',event=>{
  if(active!=='works'||event.ctrlKey||Math.abs(event.deltaY)<Math.abs(event.deltaX)||!event.deltaY)return;
  event.preventDefault();
  if(reduced.matches){
    const now=performance.now();if(now-wheelReducedAt<350)return;wheelReducedAt=now;
  }
  const pixels=event.deltaY*(event.deltaMode===1?16:event.deltaMode===2?window.innerHeight:1);
  seekWork(Math.max(-.65,Math.min(.65,pixels/460)));
},{passive:false});
worksStage.addEventListener('touchstart',event=>{touchY=event.touches.length===1?event.touches[0].clientY:null;},{passive:true});
worksStage.addEventListener('touchmove',event=>{
  if(touchY===null||event.touches.length!==1)return;
  const y=event.touches[0].clientY,delta=touchY-y;
  if(reduced.matches&&Math.abs(delta)<45)return;
  if(Math.abs(delta)>2){if(event.cancelable)event.preventDefault();seekWork(Math.max(-.65,Math.min(.65,delta/200)));touchY=y;}
},{passive:false});
for(const name of ['touchend','touchcancel'])worksStage.addEventListener(name,()=>{touchY=null;});
worksPage.addEventListener('keydown',event=>{
  if(event.target.closest('a,button,input')||event.ctrlKey||event.metaKey||event.altKey)return;
  if(['ArrowDown','PageDown','ArrowUp','PageUp'].includes(event.key)){
    event.preventDefault();seekWork(['ArrowDown','PageDown'].includes(event.key)?.55:-.55);
  }else if(event.code==='Space'&&!reduced.matches){event.preventDefault();setWorkPlaying(!workPlaying);}
});
workPlay.addEventListener('click',()=>setWorkPlaying(!workPlaying));
workRange.addEventListener('input',()=>{
  if(reduced.matches)return;
  workStarted=true;
  if(workFrame)cancelAnimationFrame(workFrame);
  workFrame=0;workPrevious=0;
  workTime=workTarget=Math.min(cycle-.001,Math.max(0,Number(workRange.value)));
  paintWork();updateWorkControls();
  if(workPlaying)queueWork();
});
function switchWork(direction){
  const current=reduced.matches?workSelected:Number(workCounter.textContent.slice(0,2))-1;
  const next=wrap(current+direction,workScenes.length);
  workSelected=next;
  if(reduced.matches){workTime=workTarget=next*sceneDuration;paintWork();return;}
  // Navigate to the selected scene itself, not to the outgoing scene.
  // Changing projects must not unexpectedly resume paused playback.
  workStarted=true;
  if(workFrame)cancelAnimationFrame(workFrame);
  workFrame=0;workPrevious=0;
  workTime=workTarget=next*sceneDuration;
  paintWork();updateWorkControls();
  if(workPlaying)queueWork();
}
worksPage.querySelector('[data-work-action="prev"]').addEventListener('click',()=>switchWork(-1));
worksPage.querySelector('[data-work-action="next"]').addEventListener('click',()=>switchWork(1));
function updateMotion(){
  const entered=active==='works';
  root.dataset.route=active;
  if(!entered){
    if(workFrame)cancelAnimationFrame(workFrame);
    workFrame=0;workPrevious=0;workRoute=false;workPlaying=false;workStarted=false;
    return;
  }
  if(!workRoute){
    workRoute=true;workTime=workTarget=0;workSelected=0;workPlaying=false;workStarted=false;
  }
  if(reduced.matches){workPlaying=false;if(workFrame)cancelAnimationFrame(workFrame);workFrame=0;workPrevious=0;}
  if(document.hidden){if(workFrame)cancelAnimationFrame(workFrame);workFrame=0;workPrevious=0;}
  paintWork();updateWorkControls();
  if(workPlaying)queueWork();
}
window.addEventListener('resize',updateMotion);
document.addEventListener('visibilitychange',updateMotion);
if(reduced.addEventListener)reduced.addEventListener('change',updateMotion);
theme(chosen || 'dark');
route(true);

// HOME: sample the text silhouette, then repel individual ASCII characters from the pointer.
const asciiSwitch=document.querySelector('.ascii-switch');
if(asciiSwitch){
  const word=asciiSwitch.querySelector('.ascii-word');
  const glyphs=asciiSwitch.querySelector('.ascii-glyphs');
  const prefix=word.querySelector('.ascii-prefix');
  const suffix=word.querySelector('.ascii-suffix');
  const snippets=[
    ['printf("','");'],
    ['print("','")'],
    ['console.log("','");'],
    ['println!("','");'],
    ['System.out.println("','");'],
    ['puts "','"' ],
    ['fmt.Println("','")'],
    ['echo "','"' ]
  ];
  let syntaxIndex=0;
  let syntaxAnimations=[];
  function fitSyntax(){
    const bounds=asciiSwitch.getBoundingClientRect();
    if(!bounds.width)return;
    for(const [part,leftSide] of [[prefix,true],[suffix,false]]){
      part.style.fontSize='';
      const box=part.getBoundingClientRect();
      const available=leftSide?box.right-bounds.left:bounds.right-box.left;
      if(box.width>available&&available>0){
        part.style.fontSize=(parseFloat(getComputedStyle(part).fontSize)*available/box.width*.97)+'px';
      }
    }
  }
  function rotateSyntax(){
    if(active!=='home'||document.hidden||reduced.matches||hovered||pinned||progress>0)return;
    syntaxIndex=(syntaxIndex+1)%snippets.length;
    prefix.textContent=snippets[syntaxIndex][0];
    suffix.textContent=snippets[syntaxIndex][1];
    fitSyntax();
    // Animate the text swap without overriding the interaction opacity transition.
    syntaxAnimations=[prefix,suffix].filter(part=>typeof part.animate==='function').map(part=>part.animate([{filter:'opacity(0)'},{filter:'opacity(1)'}],{duration:180,easing:'ease-out'}));
  }
  window.setInterval(rotateSyntax,2600);
  const ctx=glyphs.getContext('2d');
  const sampler=document.createElement('canvas');
  const sample=sampler.getContext('2d',{willReadFrequently:true});
  const symbols='.:+*#%@0369';
  const pointer={x:-9999,y:-9999};
  let particles=[],width=0,height=0,dpr=1,cellWidth=1,cellHeight=1,glyphFont='';
  let progress=0,target=0,frame=0,previous=0,hovered=false,pinned=false;
  let lastPointerMove=-Infinity,lastGlyphTick=-1;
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
    const lines=[...word.querySelectorAll('.ascii-line')];
    if(!lines.length)return;
    // Sample the same text and line rectangles used by the visible HTML greeting.
    const columns=Math.ceil(width/cellWidth);
    const rows=Math.ceil(height/cellHeight),scale=4;
    sampler.width=columns*scale;sampler.height=rows*scale;
    sample.setTransform(scale/cellWidth,0,0,scale/cellHeight,0,0);
    sample.font=font;sample.fillStyle='#fff';sample.textAlign='center';sample.textBaseline='alphabetic';
    for(const line of lines){
      const box=line.getBoundingClientRect();
      const metrics=sample.measureText(line.querySelector('.ascii-line-text').textContent);
      const ascent=metrics.actualBoundingBoxAscent||parseFloat(ws.fontSize)*.8;
      const descent=metrics.actualBoundingBoxDescent||0;
      const fontAscent=metrics.fontBoundingBoxAscent;
      const fontDescent=metrics.fontBoundingBoxDescent;
      const baseline=Number.isFinite(fontAscent)&&Number.isFinite(fontDescent)
        ?(fontAscent-fontDescent)/2:(ascent-descent)/2;
      sample.fillText(line.querySelector('.ascii-line-text').textContent,box.left-rect.left+box.width/2,box.top-rect.top+box.height/2+baseline);
    }
    const data=sample.getImageData(0,0,sampler.width,sampler.height).data;
    const left=0,top=0;
    particles=[];
    for(let y=0;y<rows;y++)for(let x=0;x<columns;x++){
      let sum=0;
      for(let dy=0;dy<scale;dy++)for(let dx=0;dx<scale;dx++)sum+=data[((y*scale+dy)*sampler.width+x*scale+dx)*4+3];
      const coverage=sum/(scale*scale*255);
      if(coverage<.14)continue;
      const bx=left+(x+.5)*cellWidth,by=top+(y+.5)*cellHeight;
      const index=Math.min(symbols.length-1,Math.round(coverage*(symbols.length-1)));
      particles.push({bx,by,x:bx,y:by,vx:0,vy:0,char:symbols[index],angle:seed(x+1,y+1)*Math.PI*2});
    }
    paint(0);
  }
  function paint(dt){
    asciiSwitch.style.setProperty('--morph',String(progress));
    if(!ctx||!width||!height)return false;
    ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,width,height);
    ctx.fillStyle=getComputedStyle(glyphs).color;
    ctx.font=glyphFont;ctx.textAlign='center';ctx.textBaseline='middle';
    // Reference-inspired impulse field: motion is integrated in grid units and rendered in whole cells.
    const radius=cellWidth*5;
    const now=performance.now();
    const movingPointer=hovered&&now-lastPointerMove<50;
    const tick=Math.floor(now/50);
    const shuffle=hovered&&!reduced.matches&&tick!==lastGlyphTick;
    if(shuffle)lastGlyphTick=tick;
    const steps=dt>0?Math.max(1,Math.ceil(dt/16.667)):0;
    const h=steps?dt/steps/16.667:0;
    let unsettled=false;
    for(const p of particles){
      if(shuffle)p.char=symbols[Math.floor(Math.random()*symbols.length)];
      if(reduced.matches){p.x=p.bx;p.y=p.by;p.vx=p.vy=0;}
      else for(let s=0;s<steps;s++){
        let ax=(p.bx-p.x)*.028,ay=(p.by-p.y)*.028;
        if(movingPointer){
          const dx=p.x-pointer.x,dy=p.y-pointer.y,d=Math.hypot(dx,dy);
          if(d<radius){
            const impulse=cellWidth*26*(1-d/radius)**2;
            ax+=impulse*(d>.01?dx/d:Math.cos(p.angle));
            ay+=impulse*(d>.01?dy/d:Math.sin(p.angle));
          }
        }
        const damping=Math.pow(.52,h);
        p.vx=(p.vx+ax*h)*damping;p.vy=(p.vy+ay*h)*damping;
        p.x+=p.vx*h;p.y+=p.vy*h;
      }
      if(Math.hypot(p.x-p.bx,p.y-p.by)>.08||Math.hypot(p.vx,p.vy)>.08)unsettled=true;
      else{p.x=p.bx;p.y=p.by;p.vx=p.vy=0;}
      if(progress>0){
        ctx.globalAlpha=1;
        const gx=p.bx+Math.round((p.x-p.bx)/cellWidth)*cellWidth;
        const gy=p.by+Math.round((p.y-p.by)/cellHeight)*cellHeight;
        ctx.fillText(p.char,gx,gy);
      }
    }
    ctx.globalAlpha=1;return unsettled;
  }
  function animate(now){
    const dt=previous?Math.min(40,now-previous):16;previous=now;
    progress+=(target-progress)*Math.min(1,dt/42);
    if(Math.abs(target-progress)<.008)progress=target;
    const moving=paint(dt);
    if(progress!==target||moving||(hovered&&!reduced.matches)){frame=requestAnimationFrame(animate)}
    else{frame=0;previous=0}
  }
  function scheduleAscii(){
    target=particles.length&&(hovered||pinned)?1:0;
    const nextState=String(Boolean(target));
    if(asciiSwitch.dataset.asciiActive!==nextState){
      // Cancel only language-swap animations, never the CSS fade transition.
      if(target){for(const animation of syntaxAnimations)animation.cancel();syntaxAnimations=[];}
      asciiSwitch.dataset.asciiActive=nextState;
    }
    if(reduced.matches){if(frame)cancelAnimationFrame(frame);frame=0;previous=0;progress=target;paint(1000);return}
    if(!frame){previous=0;frame=requestAnimationFrame(animate)}
  }
  function locate(event){
    const box=asciiSwitch.getBoundingClientRect();
    pointer.x=event.clientX-box.left;pointer.y=event.clientY-box.top;
    lastPointerMove=performance.now();
  }
  function reset(){
    hovered=false;pinned=false;pointer.x=pointer.y=-9999;lastPointerMove=-Infinity;
    asciiSwitch.setAttribute('aria-pressed','false');scheduleAscii();
  }
  function rebuild(){fitSyntax();buildMask();scheduleAscii()}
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
