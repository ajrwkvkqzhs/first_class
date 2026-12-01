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
    const C=174,R=56,cw=6,ch=10,chars=' .:-=+*#%@';
    const depth=new Float32Array(C*R),glyph=new Uint8Array(C*R);
    let rx=0,ry=0,rz=0,scale=33,lastFrame=-1,lastTheme='';
    const colors=Array.from({length:10},(_,g)=>'rgb('+Math.min(255,55+g*22)+','+Math.min(255,55+g*22)+','+Math.min(255,55+g*22)+')');
    const lightColors=Array.from({length:10},(_,g)=>'rgb('+Math.max(15,216-g*22)+','+Math.max(15,216-g*22)+','+Math.max(15,216-g*22)+')');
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
    // Physical silhouette follows the Pi 4B: 85:56 board, GPIO, three tall I/O housings,
    // four mounting holes, USB-C, dual micro-HDMI and audio along the long edge.
    function panel(points,tone,edge=0){
      const p=points.map(project);
      for(let i=1;i<p.length-1;i++)tri(p[0],p[i],p[i+1],tone);
      if(edge)for(let i=0;i<p.length;i++)line(p[i],p[(i+1)%p.length],edge);
    }
    function circle(x,y,z,r,tone,edge){
      const pts=Array.from({length:24},(_,i)=>[x+r*Math.cos(i*Math.PI/12),y+r*Math.sin(i*Math.PI/12),z]);
      panel(pts,tone,edge);
    }
    function socket(x,y,z,w,h,lan){
      // Open connector mouths on the right-facing plane; contrasting interior.
      const a=x+.035;
      panel([[a,y-w/2,z-h/2],[a,y+w/2,z-h/2],[a,y+w/2,z+h/2],[a,y-w/2,z+h/2]],9,9);
      const b=a+.018;
      panel([[b,y-w/2+.13,z-h/2+.13],[b,y+w/2-.13,z-h/2+.13],[b,y+w/2-.13,z+h/2-.13],[b,y-w/2+.13,z+h/2-.13]],0,4);
      if(lan){for(let j=0;j<8;j++)trace([[b+.02,y-w*.33+j*w*.093,z+h*.25],[b+.02,y-w*.33+j*w*.093,z+h*.42]],7)}
      else {panel([[b+.02,y-w*.40,z-.085],[b+.02,y+w*.40,z-.085],[b+.02,y+w*.40,z+.085],[b+.02,y-w*.40,z+.085]],5);}
    }
    function bottomSocket(x,w,z,h){
      const y=4.67;
      panel([[x-w/2,y,z-h/2],[x+w/2,y,z-h/2],[x+w/2,y,z+h/2],[x-w/2,y,z+h/2]],9,9);
      panel([[x-w*.40,y+.02,z-h*.28],[x+w*.40,y+.02,z-h*.28],[x+w*.40,y+.02,z+h*.28],[x-w*.40,y+.02,z+h*.28]],0,5);
    }
    function board(age){
      const p=smooth(age/2.6),spread=(1-p)*1.25;
      // Hold a readable three-quarter view, with a small rotation rather than turning edge-on.
      rx=.43+.09*Math.sin(age*.67);ry=-.42+.10*Math.sin(age*.58);rz=-.12;scale=49;
      box(0,0,-.22,13.8,9.09,.32,1,8);
      // Rounded mounting-hole rings, inset into the four mounting positions.
      for(const x of [-6.30,3.11])for(const y of [-3.98,3.98]){
        circle(x,y,-.044,.36,7,8);circle(x,y,-.021,.21,0,4);
      }
      const lift=spread*.32;
      // CPU metal heat spreader and adjacent RAM, dark separation on the PCB.
      box(-1.62,-.03,.17+spread,2.55,2.55,.38,3,8);
      box(-1.62,-.03,.405+spread,2.22,2.22,.09,6,8);
      box(.95,-.03,.16+lift,2.05,1.85,.33,2,6);
      for(let i=0;i<8;i++){const a=-2.60+i*.28;box(a,-1.42,.07+lift,.13,.32,.12,6,0);box(a,1.37,.07+lift,.13,.32,.12,6,0)}
      // GPIO two rows of twenty raised pins on the upper long edge.
      box(-.94,-3.76,.16+lift,8.32,.9,.35,2,6);
      for(let i=0;i<20;i++){const x=-4.88+i*.415;for(const y of [-3.97,-3.55])box(x,y,.50+lift,.14,.14,.52,7,9)}
      // Two double USB-A stacks and one RJ45 housing on the short edge.
      const portLift=spread*.52;
      for(const y of [-2.85,.04]){
        box(5.79,y,1.16+portLift,2.68,2.32,2.36,5,8);
        socket(7.13,y,.62+portLift,1.97,.83,false);
        socket(7.13,y,1.72+portLift,1.97,.83,false);
        trace([[7.15,y-1.12,1.17+portLift],[7.15,y+1.12,1.17+portLift]],8);
      }
      box(5.66,3.08,1.18+portLift,2.94,2.54,2.40,5,8);
      socket(7.13,3.08,1.16+portLift,2.13,1.87,true);
      // Power and display connectors on the front long edge.
      for(const [x,w,h] of [[-4.77,1.38,.58],[-2.91,1.05,.49],[-1.27,1.05,.49]]){
        box(x,4.02,h/2+lift,w,1.27,h,5,8);bottomSocket(x,w,h/2+lift,h);
      }
      box(.66,3.93,.43+lift,1.35,1.45,.9,3,7);bottomSocket(.66,1.22,.43+lift,.8);
      // CSI and DSI ribbon connectors, wireless shield and USB controller.
      box(-5.85,-.7,.14+lift,.49,2.8,.32,5,7);
      box(2.45,1.67,.14+lift,.48,2.30,.32,5,7);
      box(-4.56,-2.19,.14+lift,1.30,1.21,.32,6,8);
      box(3.35,-.48,.14+lift,1.16,1.16,.32,3,6);
      for(const [x,y] of [[-3.8,1.5],[-3.5,2.2],[-.2,2.5],[1.5,-2.2],[2.7,-1.9],[-4.6,2.9],[-3.8,-2.4]])box(x,y,.04,.30,.42,.14,4,6);
      // Quiet PCB traces with a bright moving signal, never competing with the silhouette.
      routes.forEach((pts,i)=>{trace(pts,3);if(age>2.6){const t=((age-2.6)*.64+i*.27)%1*(pts.length-1),k=Math.min(pts.length-2,Math.floor(t)),f=t-k,q=pts[k].map((v,j)=>lerp(v,pts[k+1][j],f));q[2]+=.12;const a=project(q);dot(a[0],a[1],a[2]+.08,9);dot(a[0]+1,a[1],a[2]+.08,8)}});
    }
    return (age,still)=>{
      const theme=document.documentElement.dataset.theme,frame=Math.floor((still?5:age)*30);
      if(frame===lastFrame&&theme===lastTheme)return;
      lastFrame=frame;lastTheme=theme;
      depth.fill(-1e9);glyph.fill(0);board(frame/30);
      ctx.clearRect(0,0,canvas.width,canvas.height);ctx.font='10px monospace';ctx.textBaseline='middle';ctx.textAlign='center';
      const palette=theme==='light'?lightColors:colors;
      for(let y=0;y<R;y++)for(let x=0;x<C;x++){const g=glyph[y*C+x];if(!g)continue;ctx.fillStyle=palette[g];ctx.fillText(chars[g],x*cw+cw/2,y*ch+ch/2)}
    };
  }
  return {website,circuit};
})();
