/* Works visual studies, rendered from the shared timeline rather than independent clocks. */
window.PortfolioWorksMotion=(()=>{
  const clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x));
  const smooth=x=>{x=clamp(x);return x*x*(3-2*x)};
  const lerp=(a,b,t)=>a+(b-a)*t;
  function website(svg){
    const get=s=>svg.querySelector(s), guides=get('.wm-guides'),frame=get('.wm-frame'),header=get('.wm-header'),hero=get('.wm-hero-art'),copy=get('.wm-copy'),content=get('.wm-content'),cards=[...svg.querySelectorAll('.wm-card')],cursor=get('.wm-cursor'),spark=get('.wm-spark'),scan=get('.wm-scan');
    const opacity=(e,v)=>e.style.opacity=String(v);
    const move=(e,x,y)=>e.setAttribute('transform','translate('+x+' '+y+')');
    const between=(p,a,b)=>smooth((p-a)/(b-a));
    return (age,still)=>{
      // The approved twelve-second 2D storyboard, excluding its standalone fade.
      const p=still?.43:clamp(age/12);
      const f=between(p,0,.24),h=between(p,.13,.25),c=between(p,.24,.38);
      opacity(guides,.8*between(p,.05,.12)*(1-between(p,.25,.37)));
      opacity(frame,between(p,0,.05));frame.style.strokeDashoffset=String(1-f);
      opacity(header,h);move(header,0,-6*(1-h));
      opacity(hero,between(p,.18,.36));opacity(copy,c);move(copy,-12*(1-c),0);
      const scroll=274*between(p,.47,.61)+256*between(p,.74,.86);
      move(content,0,-scroll);
      cards.forEach((card,i)=>{const k=between(p,.49+i*.012,.63+i*.012);opacity(card,k);move(card,0,14*(1-k));});
      const cur=between(p,.34,.42)*(1-between(p,.50,.53));
      opacity(cursor,cur);const tap=Math.sin(Math.PI*clamp((p-.47)/.025))*2;
      move(cursor,-45*(1-cur)-tap,38*(1-cur)-tap);
      const phase=(age%0.9)/.9;opacity(spark,still?.65:.2+.8*Math.sin(Math.PI*phase));move(spark,0,still?0:lerp(-5,10,phase));
      opacity(scan,still?0:.7*between(p,.18,.20)*(1-between(p,.36,.37)));move(scan,0,300*clamp((p-.18)/.18));
    };
  }
  function circuit(canvas){
    const ctx=canvas.getContext('2d');
    if(!ctx)return ()=>{};
    const C=116,R=40,cw=9,ch=14,chars=' .:-=+*#%@';
    const depth=new Float32Array(C*R),glyph=new Uint8Array(C*R);
    let rx=0,ry=0,rz=0,scale=33,lastFrame=-1,lastTheme='';
    const colors=Array.from({length:10},(_,g)=>'rgb('+Math.min(255,90+g*18)+','+Math.min(255,90+g*18)+','+Math.min(255,90+g*18)+')');
    const lightColors=Array.from({length:10},(_,g)=>'rgb('+Math.max(15,190-g*19)+','+Math.max(15,190-g*19)+','+Math.max(15,190-g*19)+')');
    function project(v){
      let [x,y,z]=v,a=Math.cos(rx),b=Math.sin(rx);
      [y,z]=[y*a-z*b,y*b+z*a];a=Math.cos(ry);b=Math.sin(ry);
      [x,z]=[x*a+z*b,-x*b+z*a];a=Math.cos(rz);b=Math.sin(rz);
      [x,y]=[x*a-y*b,x*b+y*a];const k=scale/(1-z*.035);
      return [C/2+x*k/cw,R/2+y*k/ch,z];
    }
    function dot(x,y,z,g){x=Math.round(x);y=Math.round(y);if(x<0||x>=C||y<0||y>=R)return;const p=y*C+x;if(z>=depth[p]-.012){depth[p]=z;glyph[p]=g}}
    function tri(a,b,c,tone){
      const minX=Math.max(0,Math.floor(Math.min(a[0],b[0],c[0]))),maxX=Math.min(C-1,Math.ceil(Math.max(a[0],b[0],c[0])));
      const minY=Math.max(0,Math.floor(Math.min(a[1],b[1],c[1]))),maxY=Math.min(R-1,Math.ceil(Math.max(a[1],b[1],c[1])));
      const d=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1]);if(Math.abs(d)<.0001)return;
      for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
        const u=((b[1]-c[1])*(x-c[0])+(c[0]-b[0])*(y-c[1]))/d;
        const v=((c[1]-a[1])*(x-c[0])+(a[0]-c[0])*(y-c[1]))/d,w=1-u-v;
        if(u>=-.001&&v>=-.001&&w>=-.001)dot(x,y,u*a[2]+v*b[2]+w*c[2],tone);
      }
    }
    function line(a,b,g){const n=Math.max(1,Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])*2));for(let j=0;j<=n;j++){const t=j/n;dot(lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)+.015,g)}}
    const corners=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]],faces=[[0,1,2,3],[4,5,6,7],[0,4,7,3],[1,5,6,2],[0,1,5,4],[3,2,6,7]],edges=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7]];
    function box(x,y,z,w,h,d,tone,edge=7){
      const p=corners.map(v=>project([x+v[0]*w/2,y+v[1]*h/2,z+v[2]*d/2]));
      faces.forEach((f,i)=>{const g=clamp(tone+[0,0,1,-1,2,-1][i],0,9);tri(p[f[0]],p[f[1]],p[f[2]],g);tri(p[f[0]],p[f[2]],p[f[3]],g)});
      if(edge>0)for(const [a,b] of edges)line(p[a],p[b],edge);
    }
    function trace(points,tone=6){for(let i=1;i<points.length;i++)line(project(points[i-1]),project(points[i]),tone)}
    const routes=[
      [[-2.7,-.4,0],[-3.6,-.4,0],[-3.6,-2.3,0],[-5.9,-2.3,0]],
      [[-2.7,.8,0],[-4.1,.8,0],[-4.1,2.15,0],[-5.8,2.15,0]],
      [[.8,-.5,0],[1.5,-.5,0],[1.5,-2.3,0],[4.6,-2.3,0]],
      [[.8,1.1,0],[1.6,1.1,0],[1.6,2.9,0],[4.6,2.9,0]],
      [[-1.1,-1.7,0],[-1.1,-2.65,0],[.6,-2.65,0],[.6,-3.1,0]]
    ];
    function board(age){
      const p=smooth(age/3.8),spread=(1-p)*3.6;
      rx=-.68+.31*Math.sin(age*.56);ry=.48*Math.sin(age*.47+.7);rz=-.13;scale=33;
      box(0,0,-.3,13.8,9,.27,2,6);
      box(-.95,.15,.35+spread,3.25,3.25,.45,5,8);box(-.95,.15,.65+spread,2.58,2.58,.12,7,8);
      for(let i=0;i<9;i++){const a=-2.25+i*.325;box(a,-1.63,.20+spread*.4,.13,.53,.10,7,0);box(a,1.93,.20+spread*.4,.13,.53,.10,7,0);box(-2.76,a+1.1,.20+spread*.4,.52,.13,.10,7,0);box(.86,a+1.1,.20+spread*.4,.52,.13,.10,7,0)}
      box(2.65,.2,.3+spread*.7,2.1,2.5,.42,4,7);
      for(let i=0;i<2;i++){box(5.7,-1.72+i*3.1,.60+spread*.5,2.25,2.60,1.5,6,8);box(6.84,-1.72+i*3.1,.62+spread*.5,.08,1.85,.95,1,7)}
      box(-.1,-3.60,.35+spread*.55,9.4,.90,.43,3,6);
      for(let i=0;i<20;i++){box(-4.35+i*.45,-3.79,.68+spread*.55,.14,.14,.24,8,0);box(-4.35+i*.45,-3.37,.68+spread*.55,.14,.14,.24,8,0)}
      for(let i=0;i<3;i++)box(-4.7+i*1.2,2.95,.27+spread*.38,.83,1.14,.30,5,6);
      routes.forEach((pts,i)=>{trace(pts,5);if(age>3.1){const t=((age-3.1)*.64+i*.27)%1*(pts.length-1),k=Math.min(pts.length-2,Math.floor(t)),f=t-k,q=pts[k].map((v,j)=>lerp(v,pts[k+1][j],f));q[2]+=.12;const a=project(q);dot(a[0],a[1],a[2]+.08,9);dot(a[0]+1,a[1],a[2]+.08,8)}});
    }
    return (age,still)=>{
      const theme=document.documentElement.dataset.theme,frame=Math.floor((still?5:age)*30);
      if(frame===lastFrame&&theme===lastTheme)return;
      lastFrame=frame;lastTheme=theme;
      depth.fill(-1e9);glyph.fill(0);board(frame/30);
      ctx.clearRect(0,0,canvas.width,canvas.height);ctx.font='14px monospace';ctx.textBaseline='middle';ctx.textAlign='center';
      const palette=theme==='light'?lightColors:colors;
      for(let y=0;y<R;y++)for(let x=0;x<C;x++){const g=glyph[y*C+x];if(!g)continue;ctx.fillStyle=palette[g];ctx.fillText(chars[g],x*cw+cw/2,y*ch+ch/2)}
    };
  }
  return {website,circuit};
})();
