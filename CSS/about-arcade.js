'use strict';
// A small hidden arcade. All drawing uses glyphs, all input uses the mouse.
(() => {
  const canvas=document.querySelector('.ascii-arcade');
  if(!canvas)return;
  const ctx=canvas.getContext('2d');
  if(!ctx)return;
  const W=240,H=160,C=8,cols=30,rows=20;
  const page=canvas.closest('[data-page]');
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  const rand=(a,b)=>a+Math.random()*(b-a);
  const names=['Breakout','Snake','Space Invaders','Pong','Dinosaur'];
  let pointer={x:W/2,y:H/2},drag=null,game=null,kind=-1,lastKind=-1,inside=false;
  let blend=0,frame=0,last=0,clock=0,color='#ddd';
  let dpr=1,bursts=[];
  // Entry stays small. During play, measure the exit circle in actual CSS pixels.
  // Enclose every corner of the displayed game, then add a forgiving 64px buffer.
  const orbRadius=73,exitPadding=64;
  function resize(){
    dpr=Math.min(devicePixelRatio||1,2);
    canvas.width=W*dpr;canvas.height=H*dpr;
    ctx.setTransform(dpr,0,0,dpr,0,0);
  }
  function glyph(x,y,char,size=10,alpha=1){
    const old=ctx.globalAlpha;
    ctx.globalAlpha=old*alpha;
    ctx.font=size+"px 'Roboto Mono','Courier New',monospace";
    ctx.fillText(char,x,y);
    ctx.globalAlpha=old;
  }
  function runText(x,y,text,step=7,size=10){
    for(let i=0;i<text.length;i++)glyph(x+i*step,y,text[i],size);
  }
  function bar(x,y,w,char='='){
    const n=Math.max(1,Math.round(w/6));
    runText(x-(n-1)*3,y,char.repeat(n),6,11);
  }
  function burst(x,y){
    for(let i=0;i<7;i++)bursts.push({x,y,vx:rand(-48,48),vy:rand(-55,35),life:rand(.18,.4),char:'.+*#'[i%4]});
  }
  function wave(t){
    const chars='.:+*#%@';
    const phase=reduced.matches?0:t;
    for(let y=-9;y<=9;y++)for(let x=-9;x<=9;x++){
      const nx=x/9,ny=y/9,r2=nx*nx+ny*ny;
      if(r2>1)continue;
      const z=Math.sqrt(1-r2);
      const ripple=Math.sin(5*nx+4*ny+phase*2.8+Math.sin(phase+ny*3));
      const ripple2=Math.sin(9*r2-phase*3);
      const shade=clamp(.38+.27*z+.22*ripple+.10*ripple2+.12*(-nx-ny),0,1);
      const index=Math.min(chars.length-1,Math.floor(shade*chars.length));
      const px=W/2+x*7.5+Math.sin(ny*4+phase*2)*z*1.7;
      const py=H/2+y*7.5+Math.sin(nx*4+phase*2.4)*z*2;
      glyph(px,py,chars[index],10,.2+shade*.8);
    }
  }
  function foodFor(snake){
    const free=[];
    for(let y=2;y<19;y++)for(let x=1;x<29;x++)if(!snake.some(p=>p.x===x&&p.y===y))free.push({x,y});
    return free.length?free[Math.floor(Math.random()*free.length)]:null;
  }
  function reset(k){
    kind=k;bursts=[];drag=null;
    const g={score:0,over:false,won:false,age:0};
    if(k===0){
      Object.assign(g,{px:clamp(pointer.x,22,W-22),x:W/2,y:111,vx:70,vy:-96,bricks:[]});
      for(let r=0;r<4;r++)for(let c=0;c<8;c++)g.bricks.push({x:15+c*30,y:28+r*13,alive:true});
    }else if(k===1){
      Object.assign(g,{snake:[{x:12,y:10},{x:11,y:10},{x:10,y:10},{x:9,y:10}],dir:{x:1,y:0},next:{x:1,y:0},acc:0});
      g.food=foodFor(g.snake);
    }else if(k===2){
      Object.assign(g,{px:clamp(pointer.x,10,W-10),enemies:[],offset:0,drop:0,direction:1,bullets:[],enemyBullets:[],fire:0,enemyFire:.9});
      for(let r=0;r<3;r++)for(let c=0;c<7;c++)g.enemies.push({x:28+c*29,y:29+r*17,alive:true});
    }else if(k===3){
      Object.assign(g,{py:clamp(pointer.y,31,H-21),ai:H/2,x:W/2,y:H/2,vx:-100,vy:rand(-48,48),opponent:0});
    }else{
      Object.assign(g,{y:0,vy:0,obstacles:[],spawn:1.4,distance:0,speed:78});
    }
    game=g;
  }
  function start(){
    if(inside)return;
    inside=true;
    const choices=names.map((_,i)=>i).filter(i=>i!==lastKind);
    lastKind=choices[Math.floor(Math.random()*choices.length)];
    reset(lastKind);
  }
  function stop(){inside=false;drag=null}
  function update(g,dt){
    if(!g||g.over||g.won)return;
    g.age+=dt;
    if(kind===0){
      g.px=clamp(pointer.x,22,W-22);
      const oldY=g.y;
      g.x+=g.vx*dt;g.y+=g.vy*dt;
      if(g.x<5||g.x>W-5){g.x=clamp(g.x,5,W-5);g.vx*=-1}
      if(g.y<19){g.y=19;g.vy=Math.abs(g.vy)}
      if(g.vy>0&&oldY<=141&&g.y>=141&&Math.abs(g.x-g.px)<26){
        const angle=clamp((g.x-g.px)/24,-1,1)*1.04;
        const speed=Math.min(190,Math.hypot(g.vx,g.vy)+5);
        g.x=clamp(g.x,5,W-5);g.y=140;g.vx=Math.sin(angle)*speed;g.vy=-Math.cos(angle)*speed;
      }
      for(const b of g.bricks)if(b.alive&&Math.abs(g.x-b.x)<15&&Math.abs(g.y-b.y)<7){
        b.alive=false;g.score++;g.vy*=-1;burst(b.x,b.y);break;
      }
      if(g.y>H+4)g.over=true;
      if(g.bricks.every(b=>!b.alive))g.won=true;
    }else if(kind===1){
      g.acc+=dt;
      if(g.acc>=Math.max(.075,.155-g.score*.004)){
        g.acc=0;g.dir=g.next;
        const p={x:g.snake[0].x+g.dir.x,y:g.snake[0].y+g.dir.y};
        // Wrap around the edges; only self-collisions end this mini demo.
        p.x=(p.x+cols)%cols;p.y=2+((p.y-2+17)%17);
        const eat=g.food&&p.x===g.food.x&&p.y===g.food.y;
        const body=eat?g.snake:g.snake.slice(0,-1);
        if(body.some(s=>s.x===p.x&&s.y===p.y)){g.over=true;return}
        g.snake=[p,...body];
        if(eat){g.score++;burst(p.x*C+4,p.y*C+4);g.food=foodFor(g.snake);if(!g.food)g.won=true}
      }
    }else if(kind===2){
      g.px=clamp(pointer.x,10,W-10);
      const live=g.enemies.filter(e=>e.alive);
      if(!live.length){g.won=true;return}
      // Classic invader pressure: modest early acceleration, rapid final survivors.
      const progress=(g.enemies.length-live.length)/(g.enemies.length-1);
      const speed=20+40*progress+120*Math.pow(progress,4);
      g.offset+=g.direction*speed*dt;
      if(live.some(e=>e.x+g.offset<12||e.x+g.offset>W-12)){
        const low=Math.min(...live.map(e=>e.x)),high=Math.max(...live.map(e=>e.x));
        g.offset=clamp(g.offset,12-low,W-12-high);g.direction*=-1;g.drop+=7;
      }
      g.fire-=dt;
      if(g.fire<=0){g.bullets.push({x:g.px,y:139});g.fire=.28}
      g.enemyFire-=dt;
      if(g.enemyFire<=0){
        const e=live[Math.floor(Math.random()*live.length)];
        g.enemyBullets.push({x:e.x+g.offset,y:e.y+g.drop+6});g.enemyFire=rand(.6,1.15);
      }
      for(const b of g.bullets){
        b.y-=170*dt;
        for(const e of live)if(e.alive&&Math.abs(b.x-e.x-g.offset)<11&&Math.abs(b.y-e.y-g.drop)<7){
          e.alive=false;b.y=-20;g.score++;burst(e.x+g.offset,e.y+g.drop);break;
        }
      }
      for(const b of g.enemyBullets){b.y+=70*dt;if(Math.abs(b.x-g.px)<10&&Math.abs(b.y-146)<8)g.over=true}
      g.bullets=g.bullets.filter(b=>b.y>16);
      g.enemyBullets=g.enemyBullets.filter(b=>b.y<H+5);
      if(live.some(e=>e.y+g.drop>=133))g.over=true;
    }else if(kind===3){
      g.py=clamp(pointer.y,32,H-20);
      g.ai=clamp(g.ai+clamp(g.y-g.ai,-63*dt,63*dt),32,H-20);
      g.x+=g.vx*dt;g.y+=g.vy*dt;
      if(g.y<20||g.y>H-5){g.y=clamp(g.y,20,H-5);g.vy*=-1}
      if(g.vx<0&&g.x<=10&&g.x>0&&Math.abs(g.y-g.py)<23){
        g.x=10;g.vx=Math.min(185,Math.abs(g.vx)+5);g.vy=clamp((g.y-g.py)*4,-95,95);
      }
      if(g.vx>0&&g.x>=W-10&&g.x<W&&Math.abs(g.y-g.ai)<23){
        g.x=W-10;g.vx=-Math.min(185,Math.abs(g.vx)+5);g.vy=clamp((g.y-g.ai)*4,-95,95);
      }
      if(g.x<0||g.x>W){
        if(g.x>W){g.score++;burst(W-8,g.y)}else g.opponent++;
        if(g.score>=5)g.won=true;if(g.opponent>=5)g.over=true;
        g.x=W/2;g.y=H/2;g.vx=g.vx<0?-100:100;g.vy=rand(-55,55);
      }
    }else{
      const ground=135;
      g.distance+=g.speed*dt;g.speed=Math.min(135,78+g.distance/75);
      g.vy-=260*dt;g.y+=g.vy*dt;
      if(g.y<=0){g.y=0;g.vy=0}
      g.spawn-=dt;
      if(g.spawn<=0){g.obstacles.push({x:W+10,h:Math.random()<.35?25:17});g.spawn=rand(1.55,2.25)}
      for(const o of g.obstacles){
        o.x-=g.speed*dt;
        // Inset hitboxes follow the visible ASCII strokes rather than a center-point radius.
        const cactus={left:o.x-3,right:o.x+3,top:ground-o.h+3,bottom:ground+3};
        const dino=[
          {left:23,right:37,top:ground-g.y-17,bottom:ground-g.y-8},
          {left:20,right:31,top:ground-g.y-7,bottom:ground-g.y+5}
        ];
        const hit=dino.some(b=>b.left<cactus.right&&b.right>cactus.left&&b.top<cactus.bottom&&b.bottom>cactus.top);
        if(hit){g.over=true;break}
        if(!o.passed&&cactus.right<20){o.passed=true;g.score++}
      }
      g.obstacles=g.obstacles.filter(o=>o.x>-15);
    }
  }
  function drawGame(g){
    if(!g)return;
    // Score and tiny controls are visible only once the easter egg is found.
    glyph(W/2,8,kind===3?g.score+' : '+g.opponent:String(g.score).padStart(2,'0'),9,.55);
    if(kind===0){
      for(const b of g.bricks)if(b.alive)runText(b.x-8,b.y,'###',8,10);
      glyph(g.x,g.y,'*',12);bar(g.px,146,42);
    }else if(kind===1){
      if(g.food)glyph(g.food.x*C+4,g.food.y*C+4,'*',12);
      for(let i=g.snake.length-1;i>=0;i--){
        const p=g.snake[i];glyph(p.x*C+4,p.y*C+4,i?'#':'@',11,i?Math.max(.45,1-i*.025):1);
      }
      if(g.age<2.3)glyph(W/2,H-4,'DRAG',8,.42);
    }else if(kind===2){
      for(const e of g.enemies)if(e.alive)runText(e.x+g.offset-6,e.y+g.drop,'[+]',6,10);
      for(const b of g.bullets)glyph(b.x,b.y,'|',10);
      for(const b of g.enemyBullets)glyph(b.x,b.y,':',11,.65);
      runText(g.px-6,146,'/^\\',6,10);
    }else if(kind===3){
      for(let y=23;y<H-2;y+=11)glyph(W/2,y,':',9,.18);
      for(let i=-2;i<=2;i++){glyph(7,g.py+i*8,'|',12);glyph(W-7,g.ai+i*8,'|',12)}
      glyph(g.x,g.y,'*',12);
    }else{
      const y=135-g.y;
      runText(26,y-22,'__',6,10);runText(20,y-13,'/o_)',6,10);
      runText(20,y-4,'/|_',6,10);runText(22,y+4,'/\\',6,10);
      for(const o of g.obstacles){
        glyph(o.x,135-o.h+4,'Y',12);
        for(let h=0;h<o.h-5;h+=8)glyph(o.x,135-h,'|',10);
      }
      for(let x=3;x<W;x+=7)glyph(x,145,'_',10,.5);
      if(g.age<2)glyph(W/2,22,'CLICK TO JUMP',8,.4);
    }
    if(g.over||g.won){
      // Small transparent overlay; retry requires a mouse click.
      const old=ctx.globalAlpha;ctx.globalAlpha=old*.88;ctx.fillStyle=getComputedStyle(document.documentElement).getPropertyValue('--bg').trim();
      ctx.fillRect(38,61,164,39);ctx.fillStyle=color;ctx.globalAlpha=old;
      glyph(W/2,74,g.won?'CLEAR':'GAME OVER',12);
      glyph(W/2,89,'CLICK TO RETRY',9,.65);
    }
  }
  function locate(e){
    const r=canvas.getBoundingClientRect();
    if(!r.width||!r.height)return;
    pointer.x=clamp((e.clientX-r.left)*W/r.width,0,W);
    pointer.y=clamp((e.clientY-r.top)*H/r.height,0,H);
  }
  function enterIfCircle(){
    if(!inside&&Math.hypot(pointer.x-W/2,pointer.y-H/2)<=orbRadius)start();
  }
  canvas.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'){locate(e);enterIfCircle()}});
  function beyondOrb(e){
    const r=canvas.getBoundingClientRect();
    if(!r.width||!r.height)return true;
    const x=e.clientX-r.left-r.width/2;
    const y=e.clientY-r.top-r.height/2;
    const exitRadius=Math.hypot(r.width/2,r.height/2)+exitPadding;
    return Math.hypot(x,y)>=exitRadius;
  }
  document.addEventListener('pointermove',e=>{
    if(e.pointerType!=='mouse')return;
    if(!inside){if(e.target===canvas){locate(e);enterIfCircle()}return}
    if(beyondOrb(e)){stop();return}
    locate(e);
    if(inside&&kind===1&&game&&drag&&(e.buttons&1)){
      const dx=pointer.x-drag.x,dy=pointer.y-drag.y;
      if(Math.max(Math.abs(dx),Math.abs(dy))>=10){
        const next=Math.abs(dx)>Math.abs(dy)?{x:Math.sign(dx),y:0}:{x:0,y:Math.sign(dy)};
        if(next.x!==-game.dir.x||next.y!==-game.dir.y)game.next=next;
        drag={...pointer};
      }
    }
  });
  canvas.addEventListener('pointerdown',e=>{
    if(e.pointerType!=='mouse'||e.button!==0)return;
    locate(e);enterIfCircle();if(!inside||!game)return;
    e.preventDefault();
    if(game.over||game.won){reset(kind);return}
    if(kind===1)drag={...pointer};
    if(kind===4&&game.y<=0)game.vy=132;
  });
  document.addEventListener('pointerup',()=>{drag=null});
  canvas.addEventListener('pointerleave',e=>{if(inside&&e.pointerType==='mouse'&&beyondOrb(e))stop()});
  document.addEventListener('pointerout',e=>{if(inside&&e.pointerType==='mouse'&&!e.relatedTarget)stop()});
  canvas.addEventListener('pointercancel',stop);
  window.addEventListener('blur',stop);
  function draw(now){
    frame=0;
    if(page.hidden||document.hidden){stop();blend=0;game=null;last=0;return}
    const dt=last?Math.min(.035,(now-last)/1000):0;last=now;clock+=dt;
    blend=clamp(blend+(inside?1:-1)*dt*3.2,0,1);
    if(reduced.matches)blend=inside?1:0;
    if(inside&&blend>.8)update(game,dt);
    const style=getComputedStyle(document.documentElement);color=style.getPropertyValue('--art').trim()||'#ddd';
    ctx.clearRect(0,0,W,H);ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;
    ctx.globalAlpha=(1-blend)*.20;wave(clock);
    if(blend>0){
      ctx.globalAlpha=blend;drawGame(game);
      for(const p of bursts){glyph(p.x,p.y,p.char,9,clamp(p.life*3,0,1));p.x+=p.vx*dt;p.y+=p.vy*dt;p.life-=dt}
      bursts=bursts.filter(p=>p.life>0);
    }else if(!inside){game=null;bursts=[]}
    ctx.globalAlpha=1;frame=requestAnimationFrame(draw);
  }
  function wake(){if(!page.hidden&&!document.hidden&&!frame){last=0;frame=requestAnimationFrame(draw)}}
  resize();wake();
  window.addEventListener('resize',()=>{resize();wake()});
  window.addEventListener('hashchange',wake);
  document.addEventListener('visibilitychange',wake);
  new MutationObserver(wake).observe(page,{attributes:true,attributeFilter:['hidden']});
})();
