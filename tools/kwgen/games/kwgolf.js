/* ======================================================================================================
   KWGolf: minigolf with mochi balls. Nine holes made from the match seed: a corridor carved on a grid,
   then bumpers, sand, slopes, a spinning candy cane and a sliding chocolate gate. Everyone plays the same
   hole at the same time; balls are ghosts and never touch each other. Each browser moves its own ball,
   the director moves the bots, records the strokes and opens the next hole when everyone is in.
   ====================================================================================================== */
const TS=40,GW=16,GH=10,WW=TS*GW,WH=TS*GH,BR=6,CUPR=10,HS=1/240,VMAX=560,HOLES=9,MAXS=8;
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* ---- hole generator ---- */
const CWC=8,CHC=5,DIR4=[[1,0],[0,1],[-1,0],[0,-1]];
function makeHole(seed,h){
  const R=rng(seed*31+h*7919+1);
  const want=Math.min(10,3+Math.floor(h*.7)+Math.floor(R()*2));
  let path=null;
  for(let tries=0;tries<400&&!path;tries++){
    const p=[[Math.floor(R()*CWC),Math.floor(R()*CHC)]],seen=new Set([p[0]+'']);
    while(p.length<want){const[cx,cy]=p[p.length-1];const opts=DIR4.map(([dx,dy])=>[cx+dx,cy+dy]).filter(([x,y])=>x>=0&&y>=0&&x<CWC&&y<CHC&&!seen.has(x+','+y)
        // no corridor touching itself sideways: a new cell may only touch the cell it comes from
        &&DIR4.every(([ex,ey])=>{const k=(x+ex)+','+(y+ey);return!seen.has(k)||(x+ex===cx&&y+ey===cy)}));
      if(!opts.length)break;const n=opts[Math.floor(R()*opts.length)];p.push(n);seen.add(n+'')}
    if(p.length>=want)path=p;
  }
  if(!path)path=[[1,2],[2,2],[3,2],[4,2]];
  const solid=new Uint8Array(GW*GH).fill(1),cellOf=(cx,cy)=>[cx*2,cy*2];
  for(const[cx,cy]of path){const[tx,ty]=cellOf(cx,cy);for(let y=ty;y<ty+2;y++)for(let x=tx;x<tx+2;x++)solid[y*GW+x]=0}
  const ctr=([cx,cy])=>[cx*2*TS+TS,cy*2*TS+TS];
  const tee=ctr(path[0]),cup=ctr(path[path.length-1]);
  // features on the cells in between
  const F={bump:[],sand:[],slope:[],bar:[],gate:[]};
  const kinds=['bump'];if(h>=1)kinds.push('sand');if(h>=2)kinds.push('slope');if(h>=3)kinds.push('bar');if(h>=4)kinds.push('gate');
  const mid=path.slice(1,-1).map((c,i)=>({c,i:i+1}));
  for(let i=mid.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[mid[i],mid[j]]=[mid[j],mid[i]]}
  const nf=Math.min(mid.length,1+Math.floor(h/2)+Math.floor(R()*2));
  for(let k=0;k<nf;k++){const{c,i}=mid[k],[x,y]=ctr(c),kind=kinds[Math.floor(R()*kinds.length)];
    const prev=path[i-1],next=path[i+1],dx=next[0]-prev[0],dy=next[1]-prev[1];const straight=dx===0||dy===0;
    if(kind==='bump'){const ox=(R()-.5)*20,oy=(R()-.5)*20;F.bump.push([x+ox,y+oy,13])}
    else if(kind==='sand')F.sand.push([x-TS,y-TS,TS*2,TS*2]);
    else if(kind==='slope'){// push sideways or against the way to the cup
      const fx=next[0]-c[0],fy=next[1]-c[1],side=R()<.5;const s=side?(R()<.5?1:-1):-1;
      const ax=side?-fy*s:fx*s,ay=side?fx*s:fy*s;F.slope.push([x-TS,y-TS,TS*2,TS*2,ax*150,ay*150])}
    else if(kind==='bar')F.bar.push([x,y,30,(R()<.5?-1:1)*(1.1+R()*.8),R()*6.28]);
    else if(kind==='gate'&&straight){// a block sliding across the corridor
      const fx=next[0]-prev[0],fy=next[1]-prev[1],across=fx!==0?[0,1]:[1,0];F.gate.push([x,y,across[0],across[1],1+R()*.7,R()*6.28])}
    else F.bump.push([x,y,12]);
  }
  // par from the path length and what is in the way
  const par=2+(path.length>=6?1:0)+(path.length>=9?1:0)+(nf>=3?1:0);
  let bx0=GW,by0=GH,bx1=0,by1=0;for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)if(!solid[y*GW+x]){bx0=Math.min(bx0,x);by0=Math.min(by0,y);bx1=Math.max(bx1,x+1);by1=Math.max(by1,y+1)}
  const bb=[Math.max(0,bx0-.6)*TS,Math.max(0,by0-.6)*TS,Math.min(GW,bx1+.6)*TS,Math.min(GH,by1+.6)*TS];
  const H={solid,tee,cup,F,par,path,bb};H.field=field(H);return H;
}
// distance to the cup over the floor, for the bots
function field(H){
  const D=new Float32Array(GW*GH).fill(1e9),q=[];const ci=Math.floor(H.cup[1]/TS)*GW+Math.floor(H.cup[0]/TS);D[ci]=0;q.push(ci);
  while(q.length){let bi=0;for(let i=1;i<q.length;i++)if(D[q[i]]<D[q[bi]])bi=i;const k=q.splice(bi,1)[0],x=k%GW,y=(k/GW)|0;
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){if(!dx&&!dy)continue;const nx=x+dx,ny=y+dy;if(nx<0||ny<0||nx>=GW||ny>=GH||H.solid[ny*GW+nx])continue;
      if(dx&&dy&&(H.solid[y*GW+nx]||H.solid[ny*GW+x]))continue;const nd=D[k]+(dx&&dy?1.414:1);if(nd<D[ny*GW+nx]){D[ny*GW+nx]=nd;q.push(ny*GW+nx)}}}
  return D;
}
function fieldAt(H,x,y){const tx=clamp(Math.floor(x/TS),0,GW-1),ty=clamp(Math.floor(y/TS),0,GH-1);const d=H.field[ty*GW+tx];
  if(d>1e8)return 1e6;return d*TS+(d<1.5?Math.hypot(x-H.cup[0],y-H.cup[1])*.5:0)}
/* ---- moving things at time t ---- */
function barSeg(b,t){const a=b[4]+b[3]*t,c=Math.cos(a)*b[2],s=Math.sin(a)*b[2];return[b[0]-c,b[1]-s,b[0]+c,b[1]+s,a]}
function gatePos(g,t){const o=Math.sin(g[5]+g[4]*t)*26;return[g[0]+g[2]*o,g[1]+g[3]*o,Math.cos(g[5]+g[4]*t)*26*g[4]]}
/* ---- ball physics, one fixed step; returns an event or '' ---- */
function stepBall(H,b){
  const ev=[];b.t+=HS;
  let fr=150,drag=.85;for(const s of H.F.sand)if(b.x>s[0]&&b.x<s[0]+s[2]&&b.y>s[1]&&b.y<s[1]+s[3]){fr=420;drag=2.2}
  for(const s of H.F.slope)if(b.x>s[0]&&b.x<s[0]+s[2]&&b.y>s[1]&&b.y<s[1]+s[3]){b.vx+=s[4]*HS;b.vy+=s[5]*HS}
  let v=Math.hypot(b.vx,b.vy);
  if(v>0){const nv=Math.max(0,v-(fr+drag*v)*HS);b.vx*=nv/v;b.vy*=nv/v;v=nv}
  b.x+=b.vx*HS;b.y+=b.vy*HS;
  // walls: tiles
  const x0=Math.floor((b.x-BR)/TS),x1=Math.floor((b.x+BR)/TS),y0=Math.floor((b.y-BR)/TS),y1=Math.floor((b.y+BR)/TS);
  for(let ty=y0;ty<=y1;ty++)for(let tx=x0;tx<=x1;tx++){const sol=tx<0||ty<0||tx>=GW||ty>=GH||H.solid[ty*GW+tx];if(!sol)continue;
    const nx=clamp(b.x,tx*TS,tx*TS+TS),ny=clamp(b.y,ty*TS,ty*TS+TS),dx=b.x-nx,dy=b.y-ny,d=Math.hypot(dx,dy);
    if(d<BR&&d>0){const ux=dx/d,uy=dy/d;b.x=nx+ux*BR;b.y=ny+uy*BR;const vn=b.vx*ux+b.vy*uy;if(vn<0){b.vx-=1.72*vn*ux;b.vy-=1.72*vn*uy;if(vn<-40)ev.push('wall')}}}
  for(const m of H.F.bump){const dx=b.x-m[0],dy=b.y-m[1],d=Math.hypot(dx,dy);if(d<m[2]+BR&&d>0){const ux=dx/d,uy=dy/d;b.x=m[0]+ux*(m[2]+BR);b.y=m[1]+uy*(m[2]+BR);
      const vn=b.vx*ux+b.vy*uy;if(vn<0){b.vx-=2.1*vn*ux;b.vy-=2.1*vn*uy;ev.push('bump')}}}
  for(const br of H.F.bar){const[ax,ay,bx,by,a]=barSeg(br,b.t),ex=bx-ax,ey=by-ay,l2=ex*ex+ey*ey,u=clamp(((b.x-ax)*ex+(b.y-ay)*ey)/l2,0,1),px=ax+ex*u,py=ay+ey*u,dx=b.x-px,dy=b.y-py,d=Math.hypot(dx,dy);
    if(d<BR+4&&d>0){const ux=dx/d,uy=dy/d;b.x=px+ux*(BR+4);b.y=py+uy*(BR+4);const rx=px-br[0],ry=py-br[1],wvx=-br[3]*ry,wvy=br[3]*rx;
      const rvn=(b.vx-wvx)*ux+(b.vy-wvy)*uy;if(rvn<0){b.vx-=1.8*rvn*ux;b.vy-=1.8*rvn*uy;ev.push('bar')}}}
  for(const g of H.F.gate){const[gx,gy,gv]=gatePos(g,b.t),hw=g[2]?14:22,hh=g[2]?22:14,nx=clamp(b.x,gx-hw,gx+hw),ny=clamp(b.y,gy-hh,gy+hh),dx=b.x-nx,dy=b.y-ny,d=Math.hypot(dx,dy);
    if(d<BR){const ux=d>0?dx/d:(g[2]?Math.sign(b.x-gx)||1:0),uy=d>0?dy/d:(g[3]?Math.sign(b.y-gy)||1:0);b.x=nx+ux*BR;b.y=ny+uy*BR;const wvx=g[2]*gv,wvy=g[3]*gv;
      const rvn=(b.vx-wvx)*ux+(b.vy-wvy)*uy;if(rvn<0){b.vx-=1.7*rvn*ux;b.vy-=1.7*rvn*uy;ev.push('gate')}}}
  v=Math.hypot(b.vx,b.vy);if(v>VMAX){b.vx*=VMAX/v;b.vy*=VMAX/v;v=VMAX}
  // the cup: slow enough and over it, it drops in; a bit fast, it lips out a little
  const cd=Math.hypot(b.x-H.cup[0],b.y-H.cup[1]);
  if(cd<CUPR-2&&v<330){b.in=1;b.vx=b.vy=0;b.x=H.cup[0];b.y=H.cup[1];ev.push('cup')}
  else if(cd<CUPR&&v>=330){b.vx+=(H.cup[0]-b.x)*2;b.vy+=(H.cup[1]-b.y)*2}
  const onSlope=H.F.slope.some(s=>b.x>s[0]&&b.x<s[0]+s[2]&&b.y>s[1]&&b.y<s[1]+s[3]);
  if(!b.in&&v<(onSlope?2:7)){b.vx=b.vy=0;if(!onSlope)b.m=0}
  if(!b.in&&b.t-b.t0>12){b.vx=b.vy=0;b.m=0}
  if(b.in)b.m=0;
  return ev;
}
function shootBall(b,a,p,t){b.vx=Math.cos(a)*p*VMAX;b.vy=Math.sin(a)*p*VMAX;b.m=1;b.t=t;b.t0=t;b.lx=b.x;b.ly=b.y}
function simShot(H,x,y,a,p,t){const b={x,y,vx:0,vy:0,m:0,in:0,t:0,t0:0};shootBall(b,a,p,t);let k=0;while(b.m&&k<240*12){stepBall(H,b);k++}return b}
/* ---- state ---- */
let HOLE=null,holeIdx=-1,holeSeed=0,holeT0=0,B=new Map(),aim=[{a:0,p:.5,ch:0},{a:0,p:.5,ch:0}],drag=null,V={s:1,ox:0,oy:0},pops=[],best=null;
const keys=[{L:0,R:0,U:0,D:0,slow:0},{L:0,R:0,U:0,D:0,slow:0}];
function holeTime(){return M.ht||0}
function ensureHole(){
  if(!M.seed)return null;
  if(holeIdx!==M.h||holeSeed!==M.seed){holeIdx=M.h;holeSeed=M.seed;HOLE=makeHole(M.seed,Math.min(M.h,HOLES-1));
    for(const[id,b]of B)resetBall(b);
    localIds.forEach((id,k)=>{const b=B.get(id);if(b)aim[k].a=Math.atan2(HOLE.cup[1]-b.y,HOLE.cup[0]-b.x)})}
  return HOLE;
}
function resetBall(b){const H=HOLE;if(!H)return;const k=M.sl.indexOf(b.id);b.x=H.tee[0]+(k%2?6:-6)*(k>1?1:0);b.y=H.tee[1];b.vx=b.vy=0;b.m=0;b.in=0;b.s=0;b.done=0;b.h=M.h;b.think=1+Math.random()*.8;b.trail=[]}
function newBall(id){const b={id,kind:kindOf(id),x:0,y:0,vx:0,vy:0,m:0,in:0,s:0,done:0,h:-1,t:0,t0:0,skill:.05+Math.random()*.4,think:1.2,trail:[]};if(HOLE)resetBall(b);return b}
function canShoot(b){return b&&!b.m&&!b.done&&M.ph==='run'&&live()&&b.h===M.h}
function shoot(id,a,p){
  const b=B.get(id);if(!canShoot(b))return;p=clamp(p,.04,1);shootBall(b,a,p,holeTime());b.s++;sfx('putt',p);publish(true);
}
// bot: coarse search on the light simulation, keep the shot that ends nearest along the course
function botAim(b,H=HOLE,t=holeTime()){
  let best=null;
  for(let i=0;i<48;i++){const a=i/48*6.283;for(let p=.14;p<=1.001;p+=.086){const r=simShot(H,b.x,b.y,a,p,t);const sc=r.in?-1e4:fieldAt(H,r.x,r.y);if(!best||sc<best.sc)best={a,p,sc}}}
  // refine around the best one
  for(let k=0;k<24;k++){const a=best.a+(Math.random()-.5)*.14,p=clamp(best.p+(Math.random()-.5)*.1,.08,1),r=simShot(H,b.x,b.y,a,p,t),sc=r.in?-1e4:fieldAt(H,r.x,r.y);if(sc<best.sc)best={a,p,sc}}
  const e=1-b.skill;return{a:best.a+(Math.random()-.5)*e*.12,p:clamp(best.p*(1+(Math.random()-.5)*e*.25),.05,1)};
}
function totals(id){const st=M.st&&M.st[id];let s=0,p=0;if(st)st.forEach((v,i)=>{if(v>0){s+=v;p+=makeParCache(i)}});return{s,p}}
const parCache={};function makeParCache(i){const k=M.seed+':'+i;if(parCache[k]==null)parCache[k]=makeHole(M.seed,i).par;return parCache[k]}
function rel(n){return n===0?'pari':n>0?'+'+n:String(n)}
const GAME={dbg:{get B(){return B},get H(){return HOLE},makeHole,simShot,botAim,fieldAt,shoot,totals,aim},
  max:4,goal:1,bots:true,local:true,localBots:false,countMs:2200,endMs:3000,pubMs:70,noRoundScore:true,
  fill(){return mode==='solo'?2:mode==='local'?2:Math.max(2,M.sl.length)},minNet:2,
  blurb:'Minigolf con le palline mochi: nove buche sempre nuove, tutti tirano insieme. Vince chi fa meno colpi.',
  soloLabel:'Sfida un bot',hint:'Invio per giocare · trascina indietro dalla pallina, come una fionda, e lascia',
  pauseText:'Le palline aspettano sul green.',
  mInit(){return{seed:0,h:0,ht:0,st:{},wait:0,fin:0}},
  reset(){B.clear();holeIdx=-1;pops=[]},
  roundInit(){M.seed=1+rnd(2147483646);M.h=0;M.ht=0;M.wait=0;M.fin=0;M.st={};M.sl.forEach(id=>M.st[id]=[])},
  onRound(){B.clear();holeIdx=-1;M.sl.forEach(id=>B.set(id,newBall(id)));ensureHole();for(const b of B.values())resetBall(b)},
  director(){
    if(M.fin){let bestId=null,bs=1e9,tie=false;for(const id of M.sl){if(mode==='net'&&!present(id))continue;const s=totals(id).s;if(s<bs){bs=s;bestId=id;tie=false}else if(s===bs)tie=true}
      return{win:tie?null:bestId,final:true,champ:tie?'none':bestId}}
    if(mode==='net'&&!M.sl.some(id=>present(id)&&!id.startsWith('bot')))return{win:null,final:true,champ:'none'};
    return null},
  update(dt,run){
    const H=ensureHole();if(!H)return;
    if(run)M.ht+=dt;   // clients run the clock too, the host corrects it
    // balls moved here
    for(const b of B.values()){
      if(b.kind==='remote'){if(b.m){b.x+=b.vx*dt*.5;b.y+=b.vy*dt*.5}continue}
      if(b.h!==M.h)resetBall(b);
      if(b.m){let acc=Math.min(dt,.05),n=0;b.acc=(b.acc||0)+acc;while(b.acc>=HS&&n<60&&b.m){b.acc-=HS;n++;const ev=stepBall(H,b);for(const e of ev){if(b.kind==='me'||(mode!=='net'&&b.kind==='bot'))sfx(e);if(e==='cup')holeIn(b)}}
        if(!b.m)b.acc=0;b.trail.push([b.x,b.y]);if(b.trail.length>16)b.trail.shift();
        if(!b.m&&!b.in&&b.s>=MAXS){b.done=1;publish(true)}
        if(!b.m)publish(true)}
      else if(b.kind==='bot'&&run&&canShoot(b)){b.think-=dt;if(b.think<=0){const s=botAim(b);b.aimA=s.a;shoot(b.id,s.a,s.p);b.think=1.1+Math.random()*.9}else if(b.aimA==null||b.think>.9)b.aimA=Math.atan2(H.cup[1]-b.y,H.cup[0]-b.x)}
    }
    // my aim with the keys
    localIds.forEach((id,k)=>{const I=mode==='local'?keys[k]:keys[0],A=aim[k],r=(I.slow?.4:1.7)*dt;if(I.L)A.a-=r;if(I.R)A.a+=r;if(I.U)A.p=clamp(A.p+dt*.7,.04,1);if(I.D)A.p=clamp(A.p-dt*.7,.04,1)});
    // director: everyone in, then the next hole
    if(director()&&run&&!M.fin){
      const all=M.sl.every(id=>{const b=B.get(id);return!b||(mode==='net'&&!present(id))||(b.h===M.h&&b.done&&!b.m)});
      if(all){if(!M.wait){M.wait=2.4;for(const id of M.sl){const b=B.get(id);if(!M.st[id])M.st[id]=[];M.st[id][M.h]=b&&b.h===M.h?Math.max(1,b.s):MAXS}publish(true)}
        M.wait-=dt;if(M.wait<=0){M.wait=0;if(M.h>=HOLES-1){M.fin=1;if(mode==='solo'){const t=totals(localIds[0]);const d=t.s-t.p;if(best==null||d<best){best=d;store.set('kwgolf-best',best)}}}else{M.h++;M.ht=0}publish(true)}}
    }
    for(let i=pops.length-1;i>=0;i--){pops[i].t+=dt;if(pops[i].t>1.6)pops.splice(i,1)}
  },
  draw(g,t){drawCourse(g,t)},
  mine(){return[...B.values()].filter(b=>b.kind!=='remote').map(b=>({i:b.id,r:M.rd,h:b.h,x:Math.round(b.x*10)/10,y:Math.round(b.y*10)/10,vx:Math.round(b.vx),vy:Math.round(b.vy),m:b.m?1:0,n:b.in?1:0,s:b.s,d:b.done?1:0,k:Math.round(b.skill*100)}))},
  apply(e){const b=B.get(e.i);if(!b||b.kind!=='remote'||e.r!==M.rd)return;
    const h=num(e.h,-1,HOLES,-1)|0;if(h!==M.h)return;
    const wasIn=b.in;b.h=h;b.x=num(e.x,0,WW,b.x);b.y=num(e.y,0,WH,b.y);b.vx=num(e.vx,-VMAX,VMAX,0);b.vy=num(e.vy,-VMAX,VMAX,0);b.m=e.m?1:0;b.in=e.n?1:0;b.s=num(e.s,0,99,0)|0;b.done=e.d?1:0;b.skill=num(e.k,0,100,60)/100;
    if(b.in&&!wasIn)holeIn(b,true)},
  adopt(m,old){M.seed=num(m.seed,0,2147483647,0)|0;M.h=num(m.h,0,HOLES-1,0)|0;{const ht=num(m.ht,0,1e5,0);if(M.h!==holeIdx||Math.abs(ht-(old&&old.ht||0))>.25)M.ht=ht;else M.ht=old.ht}M.wait=num(m.wait,0,5,0);M.fin=m.fin?1:0;
    M.st={};if(m.st&&typeof m.st==='object')for(const id of M.sl){const a=m.st[id];M.st[id]=Array.isArray(a)?a.slice(0,HOLES).map(v=>num(v,0,99,0)|0):[]}},
  hostChange(h){for(const b of B.values())if(String(b.id).startsWith('bot')){b.kind=kindOf(b.id);if(b.kind==='bot'){b.think=.8;b.acc=0;if(b.m){b.m=0;b.vx=b.vy=0}}}},
  scoreText(id){if(!M.seed)return'';const t=totals(id),b=B.get(id),cur=b&&b.h===M.h&&b.s?' ('+b.s+')':'';return(t.p?rel(t.s-t.p):'—')+cur},
  roundLine(){if(!M.seed)return'Nove buche, meno colpi vince.';return'Buca '+(M.h+1)+' di '+HOLES+' · par '+(HOLE?HOLE.par:'')+(mode==='solo'&&best!=null?' · record '+rel(best):'')},
  overText(){if(!M.seed)return null;const rows=M.sl.map(id=>{const t=totals(id);return nameOf(id)+' '+t.s+' ('+rel(t.s-t.p)+')'}).join(' · ');
    const w=M.champ&&M.champ!=='none'?M.champ:null;return[w?(localIds.includes(w)?(mode==='local'?'Vince '+nameOf(w)+'!':'Hai vinto!'):'Vince '+nameOf(w)):'Pareggio',rows]},
  endText(){const w=M.win;return w?(localIds.includes(w)&&mode!=='local'?'Hai vinto!':nameOf(w)+' vince!'):'Pareggio!'},
  key(e,down){
    const L=mode==='local';
    const map=L?{KeyA:[0,'L'],KeyD:[0,'R'],KeyW:[0,'U'],KeyS:[0,'D'],ShiftLeft:[0,'slow'],Space:[0,'G'],ArrowLeft:[1,'L'],ArrowRight:[1,'R'],ArrowUp:[1,'U'],ArrowDown:[1,'D'],ShiftRight:[1,'slow'],Enter:[1,'G']}
               :{ArrowLeft:[0,'L'],KeyA:[0,'L'],ArrowRight:[0,'R'],KeyD:[0,'R'],ArrowUp:[0,'U'],KeyW:[0,'U'],ArrowDown:[0,'D'],KeyS:[0,'D'],ShiftLeft:[0,'slow'],ShiftRight:[0,'slow'],Space:[0,'G'],Enter:[0,'G']};
    const k=map[e.code];if(!k)return false;const I=L?keys[k[0]]:keys[0];
    if(k[1]==='G'){if(down&&!e.repeat){const id=localIds[k[0]];if(id){const A=aim[k[0]];shoot(id,A.a,A.p)}}}else I[k[1]]=down?1:0;
    return true;
  },
  blur(){for(const I of keys)for(const k in I)I[k]=0;drag=null},
  pad(a,down){if(a==='G'){if(down&&localIds[0]){const A=aim[0];shoot(localIds[0],A.a,A.p)}}else keys[0][a]=down?1:0},
  pointer(type,x,y){
    const id=localIds[0],b=B.get(id);if(!b||!HOLE)return;const wx=(x-V.ox)/V.s,wy=(y-V.oy)/V.s;
    if(type==='pointerdown'){if(!canShoot(b))return;drag={x,y}}
    else if(type==='pointermove'){if(drag){const dx=drag.x-x,dy=drag.y-y,l=Math.hypot(dx,dy);if(l>8){aim[0].a=Math.atan2(dy,dx);aim[0].p=clamp(l/(170*Math.max(.6,V.s)),.04,1)}}
      else if(!coarse&&canShoot(b)&&!aim[0].lock)aim[0].a=Math.atan2(wy-b.y,wx-b.x)}
    else if(type==='pointerup'){if(drag){const dx=drag.x-x,dy=drag.y-y;if(Math.hypot(dx,dy)>14)shoot(id,aim[0].a,aim[0].p)}drag=null}
    else drag=null;
  },
  sfx(k,a){
    if(k==='putt')tone(300+(a||.5)*260,.07,'triangle',.07,0,.6);
    else if(k==='wall')tone(700+Math.random()*120,.03,'square',.02);
    else if(k==='bump')tone(520,.12,'sine',.07,0,1.8);
    else if(k==='bar'||k==='gate')tone(260,.06,'triangle',.05);
    else if(k==='cup')[660,880,1320].forEach((f,i)=>tone(f,.12,'triangle',.06,i*.07));
  }
};
best=store.get('kwgolf-best',null);if(typeof best!=='number')best=null;
function holeIn(b,remote){const H=HOLE;b.done=1;const d=b.s-H.par;
  const words={'-3':'Albatros!','-2':'Aquila!','-1':'Birdie!','0':'Par','1':'Bogey','2':'Doppio bogey'};
  const w=b.s===1?'Buca in uno!':words[String(d)]||('+'+d);pops.push({x:H.cup[0],y:H.cup[1]-20,txt:w,col:PAL[Math.max(0,M.sl.indexOf(b.id))%4].b,t:0});
  if(!remote&&b.kind==='me')burst(V.ox+H.cup[0]*V.s,V.oy+H.cup[1]*V.s,'#ffd84a',18,260);
  if(!remote)publish(true);
}
/* ---- drawing ---- */
function drawCourse(g,t){
  const HL=HOLE||makeHole(7,2),top=34,Hc=H;
  // the camera frames the course, not the whole grid
  const[bx0,by0,bx1,by1]=HL.bb,bw=bx1-bx0,bh=by1-by0;
  const S_=Math.min((W-20)/bw,(Hc-top-14)/bh,2.4),ox=(W-bw*S_)/2-bx0*S_,oy=top+(Hc-top-bh*S_)/2-by0*S_;V={s:S_,ox,oy};
  const X=x=>ox+x*S_,Y=y=>oy+y*S_;
  // walls and floor
  for(let ty=0;ty<GH;ty++)for(let tx=0;tx<GW;tx++){const px=X(tx*TS),py=Y(ty*TS),w=TS*S_+.6;
    if(HL.solid[ty*GW+tx]){}else{g.fillStyle=(tx+ty)&1?'#6fe0b0':'#79e6b8';g.fillRect(px,py,w,w)}}
  // candy wall edges: a rim where floor meets wall
  g.lineWidth=Math.max(2,5*S_);g.lineCap='round';
  for(let ty=0;ty<GH;ty++)for(let tx=0;tx<GW;tx++){if(HL.solid[ty*GW+tx])continue;
    for(const[dx,dy]of DIR4){const nx=tx+dx,ny=ty+dy,sol=nx<0||ny<0||nx>=GW||ny>=GH||HL.solid[ny*GW+nx];if(!sol)continue;
      const x0=dx===1?tx+1:dx===-1?tx:tx,y0=dy===1?ty+1:dy===-1?ty:ty,x1=dy?x0+1:x0,y1=dx?y0+1:y0;
      for(let k=0;k<4;k++){g.strokeStyle=(k+tx+ty)&1?'#ff8cc0':'#fff6fb';g.beginPath();g.moveTo(X((x0+(x1-x0)*k/4)*TS),Y((y0+(y1-y0)*k/4)*TS));g.lineTo(X((x0+(x1-x0)*(k+1)/4)*TS),Y((y0+(y1-y0)*(k+1)/4)*TS));g.stroke()}}}
  g.lineCap='butt';
  // sand and slopes
  for(const sd of HL.F.sand){rr(g,X(sd[0]+4),Y(sd[1]+4),(sd[2]-8)*S_,(sd[3]-8)*S_,10*S_);g.fillStyle='#ffe9a8';g.fill();g.fillStyle='#e8c36a';for(let i=0;i<14;i++){const px=sd[0]+8+((i*37)%(sd[2]-16)),py=sd[1]+8+((i*53)%(sd[3]-16));g.beginPath();g.arc(X(px),Y(py),1.6*S_+.5,0,7);g.fill()}}
  for(const sl of HL.F.slope){rr(g,X(sl[0]+3),Y(sl[1]+3),(sl[2]-6)*S_,(sl[3]-6)*S_,10*S_);g.fillStyle='rgba(124,200,255,.35)';g.fill();
    const a=Math.atan2(sl[5],sl[4]),ph=(t*.8)%1;g.save();g.beginPath();g.rect(X(sl[0]+3),Y(sl[1]+3),(sl[2]-6)*S_,(sl[3]-6)*S_);g.clip();
    for(let i=-1;i<3;i++){const cx=sl[0]+sl[2]/2+Math.cos(a)*(i-1+ph)*30,cy=sl[1]+sl[3]/2+Math.sin(a)*(i-1+ph)*30;g.save();g.translate(X(cx),Y(cy));g.rotate(a);g.strokeStyle='rgba(255,246,251,.85)';g.lineWidth=3*S_+1;g.beginPath();g.moveTo(-6*S_,-9*S_);g.lineTo(4*S_,0);g.lineTo(-6*S_,9*S_);g.stroke();g.restore()}g.restore()}
  // cup and flag
  const[cx,cy]=HL.cup;g.fillStyle='#2b1846';g.beginPath();g.ellipse(X(cx),Y(cy),CUPR*S_,CUPR*S_*.85,0,0,7);g.fill();g.strokeStyle='#fff6fb';g.lineWidth=2;g.stroke();
  g.strokeStyle='#fff6fb';g.lineWidth=Math.max(1.5,2*S_);g.beginPath();g.moveTo(X(cx+2),Y(cy));g.lineTo(X(cx+2),Y(cy-46));g.stroke();
  const wv=Math.sin(t*4)*3;g.fillStyle='#ff8cc0';g.beginPath();g.moveTo(X(cx+2),Y(cy-46));g.quadraticCurveTo(X(cx+16),Y(cy-42+wv),X(cx+30),Y(cy-40));g.lineTo(X(cx+2),Y(cy-30));g.closePath();g.fill();
  g.fillStyle='#fff6fb';heart(g,X(cx+13),Y(cy-38),4*S_+1);
  // tee
  g.fillStyle='rgba(255,246,251,.45)';rr(g,X(HL.tee[0]-16),Y(HL.tee[1]-10),32*S_,20*S_,8*S_);g.fill();
  // bumpers, bars, gates (at the hole time)
  const ht=holeTime();
  for(const m of HL.F.bump){const sq=1+Math.sin(t*3+m[0])*.04;g.fillStyle='#ffd6ea';g.beginPath();g.ellipse(X(m[0]),Y(m[1]),m[2]*S_*sq,m[2]*S_/sq,0,0,7);g.fill();g.strokeStyle='#d1609a';g.lineWidth=2.5;g.stroke();face(g,X(m[0]),Y(m[1]+1),m[2]*S_*.6,0)}
  for(const br of HL.F.bar){const[ax,ay,bx,by,a]=barSeg(br,ht);g.lineCap='round';g.strokeStyle='#fff6fb';g.lineWidth=9*S_;g.beginPath();g.moveTo(X(ax),Y(ay));g.lineTo(X(bx),Y(by));g.stroke();
    g.strokeStyle='#ff5c9a';g.lineWidth=9*S_;g.setLineDash([6*S_,6*S_]);g.beginPath();g.moveTo(X(ax),Y(ay));g.lineTo(X(bx),Y(by));g.stroke();g.setLineDash([]);g.lineCap='butt';
    g.fillStyle='#cfc3e6';g.beginPath();g.arc(X(br[0]),Y(br[1]),5*S_,0,7);g.fill()}
  for(const gt of HL.F.gate){const[gx,gy]=gatePos(gt,ht),hw=gt[2]?14:22,hh=gt[2]?22:14;rr(g,X(gx-hw),Y(gy-hh),hw*2*S_,hh*2*S_,5*S_);g.fillStyle='#8a5a3c';g.fill();g.strokeStyle='#5e3a24';g.lineWidth=2;g.stroke();
    g.strokeStyle='rgba(255,246,251,.35)';g.lineWidth=1.5;for(let i=1;i<3;i++){if(gt[2]){g.beginPath();g.moveTo(X(gx-hw),Y(gy-hh+i*hh*2/3));g.lineTo(X(gx+hw),Y(gy-hh+i*hh*2/3));g.stroke()}else{g.beginPath();g.moveTo(X(gx-hw+i*hw*2/3),Y(gy-hh));g.lineTo(X(gx-hw+i*hw*2/3),Y(gy+hh));g.stroke()}}}
  // aim lines for my balls
  localIds.forEach((id,k)=>{const b=B.get(id);if(!canShoot(b))return;const A=aim[k],C=PAL[M.sl.indexOf(id)%4];const L=30+A.p*150;
    g.setLineDash([4,5]);g.strokeStyle=C.b;g.lineWidth=2.5;g.beginPath();g.moveTo(X(b.x),Y(b.y));g.lineTo(X(b.x+Math.cos(A.a)*L),Y(b.y+Math.sin(A.a)*L));g.stroke();g.setLineDash([]);
    g.fillStyle=C.b;g.beginPath();g.arc(X(b.x+Math.cos(A.a)*L),Y(b.y+Math.sin(A.a)*L),3.5,0,7);g.fill();
    // power under the ball
    const bw=30*S_+10;rr(g,X(b.x)-bw/2,Y(b.y)+BR*S_+8,bw,5,3);g.fillStyle='rgba(43,24,70,.55)';g.fill();rr(g,X(b.x)-bw/2,Y(b.y)+BR*S_+8,bw*A.p,5,3);g.fillStyle=A.p>.8?'#ff8cc0':'#ffd84a';g.fill()});
  // balls: the others are ghosts
  const order=[...B.values()].sort((a,b)=>(localIds.includes(a.id)?1:0)-(localIds.includes(b.id)?1:0));
  for(const b of order){if(b.h!==M.h||b.in)continue;const k=Math.max(0,M.sl.indexOf(b.id)),C=PAL[k%4],mine=localIds.includes(b.id);
    g.globalAlpha=mine?1:.6;
    if(b.m&&b.trail.length>1){g.strokeStyle=C.b;g.lineWidth=2;g.globalAlpha*=.5;g.beginPath();b.trail.forEach(([x,y],i)=>i?g.lineTo(X(x),Y(y)):g.moveTo(X(x),Y(y)));g.stroke();g.globalAlpha=mine?1:.6}
    const r=Math.max(5,BR*S_*1.3);g.fillStyle='rgba(43,24,70,.3)';g.beginPath();g.ellipse(X(b.x)+1.5,Y(b.y)+2.5,r,r*.8,0,0,7);g.fill();
    g.fillStyle='#fff6fb';g.beginPath();g.arc(X(b.x),Y(b.y),r,0,7);g.fill();g.strokeStyle=C.b;g.lineWidth=2.5;g.stroke();
    if(r>6)face(g,X(b.x),Y(b.y)+r*.1,r*.62,b.m?1:0);
    g.globalAlpha=1}
  for(const p of pops){g.globalAlpha=Math.max(0,1-p.t/1.6);bigText(g,p.txt,X(p.x),Y(p.y)-p.t*24,Math.max(14,20*S_),p.col);g.globalAlpha=1}
  // header: hole, par, strokes
  if(HOLE&&M.seed){g.textBaseline='middle';g.font='700 16px Fredoka,sans-serif';g.textAlign='left';g.fillStyle='#fff6fb';g.fillText('Buca '+(M.h+1)+'/'+HOLES+' · par '+HL.par,14,18);
    const me=B.get(localIds[0]);g.textAlign='right';g.fillStyle='#ffd84a';
    const txt=localIds.map(id=>{const b=B.get(id);return(mode==='local'?nameOf(id)+' ':'')+'colpi '+(b?b.s:0)}).join(' · ');g.fillText(txt,W-14,18);
    if(M.wait>0&&!M.fin)bigText(g,M.h>=HOLES-1?'Ultima buca finita':'Prossima buca…',W/2,Hc/2,Math.min(30,W/18),'#fff6fb');
    else if(me&&me.done&&!me.m&&!M.fin&&mode!=='local')bigText(g,'Aspetta gli altri',W/2,Hc-22,Math.min(18,W/30),'#fff6fb')}
}
