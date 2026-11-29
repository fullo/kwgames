/* ======================================================================================================
   KWLob: turn-based artillery with mochi squads on a candy island that you can blow holes into.
   The island comes from a seed; every explosion adds a crater [x,y,r] to the match state, so any
   browser rebuilds the same terrain from seed + craters. A shot is simulated with a fixed step by the
   one who fires it; online the host makes the result the match state and the others replay it.
   ====================================================================================================== */
const TW=1400,TH=640,WATER=TH-34,UR=10,GR=900,HS=1/120,PV=760,WINDA=150,TURN=30,WALK=62;
const WP=[{n:'Razzo',r:40,d:45,wind:1,fuse:0,bounce:0,g:.6},{n:'Granata',r:46,d:50,wind:0,fuse:3,bounce:.45,g:.7}];
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* ---- terrain: a byte per pixel, plus a canvas painted once and carved as craters happen ---- */
function genBits(seed){
  const R=rng(seed),bits=new Uint8Array(TW*TH),ph=[0,0,0,0].map(()=>R()*6.283),amp=[80,42,20,8],fr=[1.2,2.9,6.3,13.1],base=TH*.5+R()*50;
  for(let x=0;x<TW;x++){
    let h=base;for(let k=0;k<4;k++)h+=amp[k]*Math.sin(x/TW*fr[k]*6.283+ph[k]);
    const e=Math.min(x,TW-1-x);if(e<200)h+=((200-e)/200)**2*420;               // the island slopes down to the sea at both ends
    for(let y=Math.max(0,h|0);y<TH;y++)bits[y*TW+x]=1;
  }
  for(let k=0;k<2;k++){// two floating islands
    const cx=TW*(.28+.44*k)+(R()-.5)*160,cy=TH*.24+R()*50,rx=80+R()*50,ry=20+R()*10;
    for(let y=(cy-ry)|0;y<=cy+ry;y++)for(let x=(cx-rx)|0;x<=cx+rx;x++){const dx=(x-cx)/rx,dy=(y-cy)/ry;if(dx*dx+dy*dy*(dy<0?2.2:1)<1&&x>=0&&x<TW&&y>=0)bits[y*TW+x]=1}
  }
  return bits;
}
const T={seed:null,bits:null,cv:null,g:null,n:0};
function paintTerrain(){
  if(!T.cv){T.cv=document.createElement('canvas');T.cv.width=TW;T.cv.height=TH;T.g=T.cv.getContext('2d')}
  const img=T.g.createImageData(TW,TH),d=img.data,b=T.bits;
  for(let x=0;x<TW;x++){let run=0;const wob=Math.sin(x*.021)*7+Math.sin(x*.057)*3;for(let y=0;y<TH;y++){const i=y*TW+x;if(!b[i]){run=0;continue}run++;const o=i*4;
    let r,g_,bl;if(run<=5){r=255;g_=246;bl=251}else if(run<=8){r=232;g_=214;bl=255}
    else{const s=((y+wob)>>4)&1,hsh=(Math.imul(x>>2,73856093)^Math.imul(y>>2,19349663))>>>0;r=s?166:156;g_=s?120:110;bl=s?214:204;if(hsh%211===0){const c=hsh%3;r=c?255:124;g_=c===1?140:c===2?216:200;bl=c===1?192:c===2?74:255}if(run>60){r-=14;g_-=10;bl-=10}}
    d[o]=r;d[o+1]=g_;d[o+2]=bl;d[o+3]=255}}
  T.g.putImageData(img,0,0);
}
function carveBits(bits,cx,cy,r){
  for(let y=Math.max(0,(cy-r)|0);y<=Math.min(TH-1,cy+r);y++){const dy=y-cy,w=Math.sqrt(Math.max(0,r*r-dy*dy));for(let x=Math.max(0,Math.ceil(cx-w));x<=Math.min(TW-1,cx+w);x++)bits[y*TW+x]=0}
}
function carveCanvas(cx,cy,r){
  if(!T.g)return;const g=T.g;g.save();g.globalCompositeOperation='destination-out';g.beginPath();g.arc(cx,cy,r+.5,0,7);g.fill();
  g.globalCompositeOperation='source-atop';g.strokeStyle='#6b4aa3';g.lineWidth=5;g.beginPath();g.arc(cx,cy,r+2.5,0,7);g.stroke();g.restore();
}
function syncTerrain(lb,upto){
  if(T.seed!==lb.seed||T.n>upto){T.seed=lb.seed;T.bits=genBits(lb.seed);T.n=0;paintTerrain()}
  while(T.n<upto){const c=lb.cr[T.n];carveBits(T.bits,c[0],c[1],c[2]);carveCanvas(c[0],c[1],c[2]);T.n++}
}
const solidB=(b,x,y)=>{x=x|0;y=y|0;if(x<0||x>=TW||y<0)return false;if(y>=TH)return true;return b[y*TW+x]===1};
const CIR=[[0,1],[.7,.7],[1,0],[.7,-.7],[0,-1],[-.7,-.7],[-1,0],[-.7,.7]];
function hitC(b,x,y){for(const[a,c]of CIR)if(solidB(b,x+a*(UR-1),y+c*(UR-1)))return true;return false}
/* ---- units: x,y centre, falling, sliding, knocked about ---- */
function grounded(b,u){return hitC(b,u.x,u.y+1.5)}
function moveUnit(b,u,dt,S){
  if(!u.on)return;
  u.vy+=GR*dt;
  const ny=u.y+u.vy*dt;
  if(hitC(b,u.x,ny)){
    if(u.vy>0){const v=u.vy;if(S&&v>520){const dm=Math.round((v-520)/9);hurt(S,u,dm)}u.vx*=.45;if(Math.abs(u.vx)<25)u.vx=0;
      let k=0;while(!hitC(b,u.x,u.y+1)&&k<8){u.y+=1;k++}}
    u.vy=0;
  }else u.y=ny;
  if(u.vx){const nx=u.x+u.vx*dt;
    if(!hitC(b,nx,u.y))u.x=nx;
    else{let up=0;for(let s=1;s<=5;s++)if(!hitC(b,nx,u.y-s)){up=s;break}if(up){u.x=nx;u.y-=up}else u.vx=-u.vx*.25}}
  if(u.vx&&u.vy===0&&grounded(b,u)){u.vx*=Math.exp(-7*dt);if(Math.abs(u.vx)<6)u.vx=0}
  if(u.y>WATER+UR){u.on=false;u.hp=0;if(S)S.ev.push({k:'splash',x:u.x,y:WATER})}
}
function resting(b,u){return!u.on||(u.vx===0&&u.vy===0&&grounded(b,u))}
function hurt(S,u,dm){if(dm<=0||!u.on)return;u.hp=Math.max(0,u.hp-dm);S.ev.push({k:'dmg',x:u.x,y:u.y-UR*2,v:dm,tm:u.tm});if(u.hp<=0){u.on=false;S.ev.push({k:'pop',x:u.x,y:u.y,tm:u.tm})}}
/* ---- a shot ---- */
function simStart(lb,sh){
  const S={u:lb.u.map((a,i)=>({x:a[0],y:a[1],vx:0,vy:0,hp:a[2],tm:a[3],on:a[2]>0})),p:null,t:0,cr:[],ev:[],wind:lb.wind};
  const u=S.u[sh.cu];if(sh.x!=null){u.x=sh.x;u.y=sh.y}
  const W=WP[sh.wp],ca=Math.cos(sh.a),sa=Math.sin(sh.a);
  S.p={x:u.x+ca*(UR+5),y:u.y+sa*(UR+5),vx:ca*sh.p*PV,vy:sa*sh.p*PV,w:sh.wp,age:0};
  return S;
}
function boom(S,b,x,y,W,live){
  x=Math.round(x);y=Math.round(y);carveBits(b,x,y,W.r);S.cr.push([x,y,W.r]);if(live){carveCanvas(x,y,W.r);T.n++}
  S.ev.push({k:'boom',x,y,r:W.r});
  for(const u of S.u){if(!u.on)continue;const dx=u.x-x,dy=u.y-y,d=Math.hypot(dx,dy),R=W.r+UR*1.6;if(d>=R)continue;
    const k=1-d/R,dm=Math.max(4,Math.round(W.d*k));const nx=d>.1?dx/d:0,ny=d>.1?dy/d:-1;
    u.vx+=nx*420*k;u.vy+=ny*420*k-260*k;hurt(S,u,dm)}
  S.p=null;
}
function simStep(S,b,live){
  const p=S.p;
  if(p){const W=WP[p.w];p.age+=HS;p.vy+=GR*W.g*HS;if(W.wind)p.vx+=S.wind*WINDA*HS;
    const nx=p.x+p.vx*HS,ny=p.y+p.vy*HS;
    if(W.fuse){
      if(solidB(b,nx,ny)){const hx=solidB(b,nx,p.y),hy=solidB(b,p.x,ny);if(hx||!hy)p.vx=-p.vx*W.bounce;if(hy||!hx)p.vy=-p.vy*W.bounce;p.vx*=.9;if(Math.hypot(p.vx,p.vy)>60)S.ev.push({k:'bonk'})}
      else{p.x=nx;p.y=ny}
      if(p.age>=W.fuse)boom(S,b,p.x,p.y,W,live);
    }else{
      const hitU=p.age>.06&&S.u.some(u=>u.on&&(u.x-nx)**2+(u.y-ny)**2<(UR+3)**2);
      p.x=nx;p.y=ny;if(hitU||solidB(b,nx,ny))boom(S,b,nx,ny,W,live);
    }
    if(S.p&&(S.p.y>WATER||S.p.x<-400||S.p.x>TW+400)){if(S.p.y>WATER)S.ev.push({k:'splash',x:S.p.x,y:WATER});S.p=null}
  }
  for(const u of S.u)moveUnit(b,u,HS,S);
  S.t+=HS;
}
function simDone(S,b){return!S.p&&(S.t>14||S.u.every(u=>resting(b,u)))}
/* ---- turns ---- */
function aliveTeams(u){const s=new Set();for(const a of u)if(a[2]>0)s.add(a[3]);return s}
function nextTurn(lb){
  const al=aliveTeams(lb.u),n=lb.ns;
  if(al.size<=1){lb.w=al.size?[...al][0]:-2;return lb}
  let t=lb.t;for(let k=1;k<=n;k++){const c=(lb.t+k)%n;if(al.has(c)){t=c;break}}
  const mine=[];lb.u.forEach((a,i)=>{if(a[3]===t&&a[2]>0)mine.push(i)});
  const last=lb.ui[t];let pick=mine.find(i=>i>last);if(pick==null)pick=mine[0];
  lb.t=t;lb.ui[t]=pick;lb.cu=pick;lb.tl=TURN;lb.va=null;
  const R=rng(lb.seed+lb.n*7919);lb.wind=Math.round((R()*2-1)*10)/10;
  return lb;
}
function cloneLb(lb){return{...lb,u:lb.u.map(a=>a.slice()),cr:lb.cr.slice(),ui:lb.ui.slice()}}
function resultLb(lb,S){const nt=cloneLb(lb);nt.u=S.u.map(u=>[Math.round(u.x*10)/10,Math.floor(u.y*10)/10,u.on?Math.max(0,Math.round(u.hp)):0,u.tm]);nt.cr=lb.cr.concat(S.cr);nt.n=lb.n+1;nt.m=S.ev.some(e=>e.k==='pop')?'pop':'';return nextTurn(nt)}
function runFire(lb,sh){const b=new Uint8Array(T.bits),S=simStart(lb,sh);let k=0;while(!simDone(S,b)&&k<120*16){simStep(S,b,false);k++}return S}
function newLb(ns){
  const seed=(Math.random()*2**31)|0,bits=genBits(seed),R=rng(seed^0x5bd1e995),per=ns<=2?3:2,k=ns*per,u=[];
  const order=[];for(let i=0;i<k;i++)order.push(i%ns);
  const xs=[];for(let i=0;i<k;i++)xs.push(TW*(.1+.8*(i+.5)/k)+(R()-.5)*30);
  for(let i=xs.length-1;i>0;i--){const j=(R()*(i+1))|0;[xs[i],xs[j]]=[xs[j],xs[i]]}
  order.forEach((tm,i)=>{let x=xs[i],y=0;for(let tries=0;tries<40;tries++){y=0;while(y<TH&&!bits[(y|0)*TW+(x|0)])y++;if(y<WATER-30)break;x+=23;if(x>TW-60)x=60}u.push([Math.round(x),y-UR-1,100,tm])});
  const lb={seed,u,cr:[],ns,t:ns-1,ui:Array(ns).fill(-1),cu:0,n:0,wind:0,tl:TURN,w:-1,m:'',va:null};
  return nextTurn(lb);
}
/* ---- local state ---- */
let anim=null,lastShot=0,myShot=null,cur=null,botT=0,botPlan=null,bskill=.7,camX=TW/2,camT=null,dmgTxt=[];
const keys={L:0,R:0,U:0,D:0};
const aim={e:.6,f:1,wp:0,ch:false,p:0};
let V={s:1,ox:0,oy:0};
function lb_(){return M.lb}
function curId(){const l=lb_();return l?M.sl[l.t]:null}
function myTurn(){const l=lb_();if(!l||M.ph!=='run'||anim||l.w!==-1||myShot)return null;const id=M.sl[l.t];return localIds.includes(id)?id:null}
function ctrlHere(){const l=lb_();if(!l||l.w!==-1)return false;const id=M.sl[l.t];return localIds.includes(id)||(director()&&String(id).startsWith('bot'))}
function worldA(){return aim.f>0?-aim.e:Math.PI+aim.e}
// the unit that moves this turn, run by whoever controls it
function syncCur(){const l=lb_();if(!l)return null;if(!cur||cur.n!==l.n||cur.r!==M.rd){const a=l.u[l.cu];cur={n:l.n,r:M.rd,x:a[0],y:a[1],vx:0,vy:0,on:a[2]>0,hp:a[2],tm:a[3]};aim.f=a[0]<TW/2?1:-1;aim.ch=false;aim.p=0;botT=1.4;botPlan=null}return cur}
function unitsView(){
  const l=lb_();if(anim)return anim.S.u.map(u=>[u.x,u.y,u.on?u.hp:0,u.tm]);if(!l)return[];
  const u=l.u.map(a=>a.slice());if(cur&&cur.n===l.n&&ctrlHere()&&u[l.cu])u[l.cu]=[cur.x,cur.y,cur.on?u[l.cu][2]:0,u[l.cu][3]];return u;
}
function startAnim(sh,lbBefore){const S=simStart(lbBefore,sh);anim={S,acc:0,n:sh.n,crn:sh.crn,seen:0};lastShot=sh.n;sfx('fire',sh.wp)}
function fire(byBot){
  const l=lb_(),c=syncCur();if(!l||!c||anim)return;
  const sh={n:l.n+1,cu:l.cu,wp:aim.wp,a:worldA(),p:clamp(aim.p,.08,1),x:c.x,y:c.y,crn:l.cr.length};
  const before=cloneLb(l);before.u[l.cu]=[c.x,c.y,before.u[l.cu][2],before.u[l.cu][3]];
  const S=runFire(before,sh),nt=resultLb(before,S);aim.ch=false;aim.p=0;
  if(director()){M.shot={...sh,u0:before.u,wind:l.wind};M.lb=nt;startAnim(sh,before);publish(true)}
  else{myShot={k:'s',i:M.sl[l.t],r:M.rd,...sh,lb:nt};startAnim(sh,before);publish(true)}
}
function passTurn(){const l=lb_();if(!l||!director())return;const nt=cloneLb(l);if(cur&&cur.n===l.n&&ctrlHere())nt.u[l.cu]=[Math.round(cur.x),Math.round(cur.y),cur.on?nt.u[l.cu][2]:0,nt.u[l.cu][3]];nt.n=l.n+1;nt.m='time';M.lb=nextTurn(nt);M.shot=null;publish(true)}
/* ---- bot: try angles and powers on a light trace, aim where the enemies are, keep away from friends ---- */
function trace(b,x,y,a,p,wp,wind){
  const W=WP[wp];let vx=Math.cos(a)*p*PV,vy=Math.sin(a)*p*PV,age=0;x+=Math.cos(a)*(UR+5);y+=Math.sin(a)*(UR+5);
  for(let k=0;k<120*5;k++){age+=HS;vy+=GR*W.g*HS;if(W.wind)vx+=wind*WINDA*HS;const nx=x+vx*HS,ny=y+vy*HS;
    if(W.fuse){if(solidB(b,nx,ny)){const hx=solidB(b,nx,y),hy=solidB(b,x,ny);if(hx||!hy)vx=-vx*W.bounce;if(hy||!hx)vy=-vy*W.bounce;vx*=.9}else{x=nx;y=ny}if(age>=W.fuse)return[x,y]}
    else{x=nx;y=ny;if(solidB(b,x,y))return[x,y]}
    if(y>WATER||x<-300||x>TW+300)return null}
  return W.fuse?[x,y]:null;
}
function planBot(){
  const l=lb_(),c=cur,b=T.bits,foes=[],pals=[];
  l.u.forEach((a,i)=>{if(a[2]<=0||i===l.cu)return;(a[3]===c.tm?pals:foes).push(a)});
  let best=null;
  for(let wp=0;wp<2;wp++)for(let side=-1;side<=1;side+=2)for(let e=-.3;e<=1.4;e+=.06)for(let p=.3;p<=1.001;p+=.05){
    const a=side>0?-e:Math.PI+e,h=trace(b,c.x,c.y,a,p,wp,l.wind);if(!h)continue;const R=WP[wp].r+UR*1.6;
    let sc=0;for(const f of foes){const d=Math.hypot(f[0]-h[0],f[1]-h[1]);if(d<R)sc+=(1-d/R)*100+(f[2]<40?30:0);else sc-=Math.min(d,600)/60}
    sc=sc/Math.max(1,foes.length);
    if(Math.hypot(c.x-h[0],c.y-h[1])<R+6)sc-=150;for(const f of pals)if(Math.hypot(f[0]-h[0],f[1]-h[1])<R)sc-=80;
    if(wp===1)sc-=6;
    if(!best||sc>best.sc)best={wp,f:side,e,p,sc}}
  const err=(1-bskill);return best?{...best,e:best.e+(Math.random()-.5)*err*.4,p:clamp(best.p*(1+(Math.random()-.5)*err*.3),.15,1)}:{wp:0,f:1,e:.7,p:.6};
}
const MSG={pop:'Un mochi è scoppiato!',time:'Tempo scaduto'};
function who(id){const n=nameOf(id);return n==='Tu'||(mode!=='local'&&localIds.includes(id))?'te':n}
const GAME={dbg:{get anim(){return anim},get cur(){return cur},aim,fire,passTurn,planBot,trace,runFire,newLb,T,syncCur,resultLb,syncTerrain,set skill(v){bskill=v},hitC,genBits},
  max:4,goal:1,bots:true,local:true,localBots:false,countMs:1500,endMs:2800,pubMs:90,noRoundScore:false,
  fill(){return mode==='local'?2:Math.max(2,M.sl.length)},minNet:2,
  blurb:'Squadre di mochi su un\'isola di zucchero. A turno, prendi la mira e lancia razzi e granate: ogni esplosione scava un buco. Vince l\'ultima squadra ancora in piedi.',
  soloLabel:'Sfida un bot',hint:'Invio per giocare · ← → cammina · ↑ ↓ mira · tieni premuto spazio e lascia per tirare',
  pauseText:'I mochi trattengono il respiro.',
  mInit(){return{lb:null,shot:null}},
  reset(){anim=null;lastShot=0;myShot=null;cur=null;dmgTxt=[]},
  roundInit(){bskill=.5+Math.random()*.3;M.lb=newLb(M.sl.length);M.shot=null},
  onRound(){anim=null;lastShot=M.shot?M.shot.n:0;myShot=null;cur=null;dmgTxt=[];aim.wp=0;aim.e=.6},
  director(){const l=lb_();if(l&&l.w!==-1&&!anim)return{win:l.w>=0?M.sl[l.w]:null};if(mode==='net'&&!M.sl.some(id=>present(id)&&!id.startsWith('bot')))return{win:null,final:true,champ:'none'};return null},
  update(dt,run){
    const l=lb_();
    for(let i=dmgTxt.length-1;i>=0;i--){dmgTxt[i].t+=dt;if(dmgTxt[i].t>1.6)dmgTxt.splice(i,1)}
    if(anim){anim.acc+=Math.min(dt,.05);let k=0;while(anim.acc>=HS&&k<120&&!simDone(anim.S,T.bits)){simStep(anim.S,T.bits,true);anim.acc-=HS;k++}
      for(const e of anim.S.ev.slice(anim.seen)){const sx=(e.x-camX)*V.s+V.ox,sy=e.y*V.s+V.oy;
        if(e.k==='boom'){sfx('boom');burst(sx,sy,'#ffd84a',20,320);burst(sx,sy,'#ff8cc0',10,220)}
        else if(e.k==='dmg')dmgTxt.push({x:e.x,y:e.y,v:e.v,tm:e.tm,t:0});
        else if(e.k==='pop'){sfx('pop');burst(sx,sy,PAL[e.tm].b,16,260)}
        else if(e.k==='splash'){sfx('splash');burst(sx,sy,'#7cc8ff',12,200)}
        else if(e.k==='bonk')sfx('bonk')}
      anim.seen=anim.S.ev.length;
      if(simDone(anim.S,T.bits)){
        // the carved craters must be the ones the match state lists, or the terrain is rebuilt
        const L=lb_(),want=L?L.cr.slice(anim.crn,anim.crn+anim.S.cr.length):[];
        if(!L||JSON.stringify(want)!==JSON.stringify(anim.S.cr)||T.n!==anim.crn+anim.S.cr.length)T.seed=null;
        anim=null;myShot=null;const L2=lb_();if(L2&&L2.m&&MSG[L2.m])note2(MSG[L2.m])}
    }
    if(!l)return;
    if(!anim){const pend=M.shot&&M.shot.n>lastShot;syncTerrain(l,pend?Math.min(M.shot.crn,l.cr.length):l.cr.length)}
    if(!run)return;
    // replay a shot fired by someone else
    if(M.shot&&M.shot.n>lastShot&&!anim){const sh=M.shot;startAnim(sh,{...l,u:sh.u0,wind:sh.wind})}
    if(anim||l.w!==-1)return;
    const c=syncCur();
    if(ctrlHere()&&c&&c.on){
      const mine=!!myTurn();
      if(mine){
        if(keys.L||keys.R){const dir=keys.R?1:-1;aim.f=dir;if(grounded(T.bits,c)&&c.vy===0){const nx=c.x+dir*WALK*dt;for(let s=0;s<=6;s++)if(!hitC(T.bits,nx,c.y-s)){c.x=nx;c.y-=s;break}}}
        if(keys.U)aim.e=clamp(aim.e+dt*1.3,-1.45,1.45);if(keys.D)aim.e=clamp(aim.e-dt*1.3,-1.45,1.45);
        if(aim.ch){aim.p+=dt/1.15;if(aim.p>=1){aim.p=1;fire()}}
      }else if(director()){// a bot
        botT-=dt;if(!botPlan&&botT<1){botPlan=planBot();aim.wp=botPlan.wp;aim.f=botPlan.f;aim.e=botPlan.e}
        if(botPlan&&botT<=0){aim.p=botPlan.p;fire(true)}
      }
      if(cur){moveUnit(T.bits,c,dt,null);if(!c.on&&director())passTurn()}
    }
    if(director()&&!anim&&lb_()&&lb_().w===-1){const L=lb_();L.tl-=dt;if(L.tl<=0)passTurn()}
  },
  draw(g,t){drawWorld(g,t)},
  mine(){const l=lb_();if(myShot)return[myShot];if(l&&cur&&myTurn())return[{k:'w',i:M.sl[l.t],r:M.rd,n:l.n,x:Math.round(cur.x*10)/10,y:Math.round(cur.y*10)/10,on:cur.on?1:0,a:Math.round(worldA()*100)/100,wp:aim.wp,p:aim.ch?Math.round(aim.p*100)/100:0}];return[]},
  apply(e,pid){
    if(!director()||mode!=='net'||e.r!==M.rd)return;const l=lb_();if(!l||l.w!==-1||anim)return;
    if(e.i!==M.sl[l.t]||e.i!==pid)return;
    if(e.k==='w'&&e.n===l.n){const u=l.u[l.cu];u[0]=num(e.x,-60,TW+60,u[0]);u[1]=num(e.y,-200,TH+60,u[1]);l.va=[num(e.a,-10,10,0),e.wp?1:0,num(e.p,0,1,0)];if(!e.on){u[2]=0;passTurn()}}
    else if(e.k==='s'&&e.n===l.n+1){const nt=validLb(e.lb);if(!nt||nt.n!==l.n+1||nt.seed!==l.seed)return;
      const before=cloneLb(l),x=num(e.x,-60,TW+60,l.u[l.cu][0]),y=num(e.y,-200,TH+60,l.u[l.cu][1]);before.u[l.cu]=[x,y,l.u[l.cu][2],l.u[l.cu][3]];
      M.shot={n:nt.n,cu:l.cu,wp:e.wp?1:0,a:num(e.a,-10,10,0),p:num(e.p,0,1,.5),x,y,crn:l.cr.length,u0:before.u,wind:l.wind};M.lb=nt;publish(true)}
  },
  adopt(m,old){
    const nt=validLb(m.lb);M.lb=nt||(old&&old.lb)||null;
    const sh=m.shot;M.shot=null;
    if(sh&&typeof sh==='object'&&Array.isArray(sh.u0)){const u0=validU(sh.u0);if(u0)M.shot={n:num(sh.n,0,1e6,0)|0,cu:num(sh.cu,0,15,0)|0,wp:sh.wp?1:0,a:num(sh.a,-10,10,0),p:num(sh.p,0,1,.5),x:num(sh.x,-60,TW+60,0),y:num(sh.y,-200,TH+60,0),crn:num(sh.crn,0,5000,0)|0,u0,wind:num(sh.wind,-1,1,0)}}
    if(M.shot&&anim&&anim.n===M.shot.n)lastShot=M.shot.n;
    if(M.shot&&myShot&&M.shot.n>=myShot.n){lastShot=Math.max(lastShot,M.shot.n)}
    if(myShot&&M.lb&&M.lb.n>=myShot.n)myShot=null;
  },
  scoreText(id){const l=lb_(),s=M.sl.indexOf(id);if(!l||s<0)return'';let hp=0,n=0;for(const a of l.u)if(a[3]===s&&a[2]>0){hp+=a[2];n++}return n?n+' · '+hp+' ♥':'fuori'},
  out(id){const l=lb_(),s=M.sl.indexOf(id);return!!l&&s>=0&&!l.u.some(a=>a[3]===s&&a[2]>0)},
  roundLine(){const l=lb_();if(!l||!M.sl.length)return'L\'ultima squadra in piedi vince.';return l.w!==-1?'':'Tocca a '+who(M.sl[l.t])},
  key(e,down){
    const map={ArrowLeft:'L',KeyA:'L',ArrowRight:'R',KeyD:'R',ArrowUp:'U',KeyW:'U',ArrowDown:'D',KeyS:'D'};const k=map[e.code];
    if(k){keys[k]=down?1:0;return true}
    if(e.code==='Space'){if(down&&!e.repeat&&myTurn()&&cur&&cur.on){aim.ch=true;aim.p=0}else if(!down&&aim.ch&&myTurn())fire();return true}
    if((e.code==='Enter'||e.code==='KeyJ')&&down&&!e.repeat){jump();return true}
    if((e.code==='KeyQ'||e.code==='Tab')&&down){if(myTurn()&&!aim.ch)aim.wp=1-aim.wp;e.preventDefault();return true}
    if((e.code==='Digit1'||e.code==='Digit2')&&down){if(myTurn()&&!aim.ch)aim.wp=e.code==='Digit1'?0:1;return true}
    return false;
  },
  blur(){for(const k in keys)keys[k]=0;if(aim.ch){aim.ch=false;aim.p=0}},
  pad(a,down){if(a==='J'){if(down)jump()}else if(a==='Q'){if(down&&myTurn()&&!aim.ch)aim.wp=1-aim.wp}else if(a==='F'){if(down&&myTurn()&&cur&&cur.on){aim.ch=true;aim.p=0}else if(!down&&aim.ch&&myTurn())fire()}else keys[a]=down?1:0},
  pointer(type,x,y){
    if(!myTurn()||!cur)return;const wx=(x-V.ox)/V.s+camX,wy=(y-V.oy)/V.s;
    const point=()=>{const dx=wx-cur.x,dy=wy-cur.y;aim.f=dx>=0?1:-1;aim.e=clamp(Math.atan2(-dy,Math.abs(dx)),-1.45,1.45)};
    if(type==='pointerdown'){point();aim.ch=true;aim.p=0}
    else if(type==='pointermove'){if(aim.ch||!coarse)point()}
    else if(type==='pointerup'){if(aim.ch)fire()}
    else{aim.ch=false;aim.p=0}
  },
  sfx(k,a){
    if(k==='fire')tone(a?300:220,.18,a?'triangle':'sawtooth',.06,0,.5);
    else if(k==='boom'){noise(.45,.22,900);tone(80,.4,'sine',.14,0,.4)}
    else if(k==='pop')[880,660,990].forEach((f,i)=>tone(f,.1,'triangle',.05,i*.05));
    else if(k==='splash')noise(.35,.08,2400);
    else if(k==='bonk')tone(520,.05,'square',.025);
    else if(k==='jump')tone(440,.1,'triangle',.05,0,1.6);
  }
};
function jump(){if(!myTurn()||!cur||!cur.on||aim.ch)return;if(grounded(T.bits,cur)&&cur.vy===0){cur.vy=-330;cur.vx=aim.f*150;sfx('jump')}}
function noise(d,v,f){if(!ac||muted)return;try{const t=ac.currentTime,n=Math.floor(ac.sampleRate*d),buf=ac.createBuffer(1,n,ac.sampleRate),ch=buf.getChannelData(0);for(let i=0;i<n;i++)ch[i]=(Math.random()*2-1)*(1-i/n);
  const s=ac.createBufferSource(),fl=ac.createBiquadFilter(),gn=ac.createGain();s.buffer=buf;fl.type='lowpass';fl.frequency.value=f;gn.gain.value=v;s.connect(fl).connect(gn).connect(ac.destination);s.start(t)}catch(e){}}
function validU(u){if(!Array.isArray(u)||u.length<2||u.length>16)return null;return u.map(a=>Array.isArray(a)?[num(a[0],-400,TW+400,0),num(a[1],-400,TH+400,0),num(a[2],0,100,0)|0,num(a[3],0,3,0)|0]:[0,0,0,0])}
function validLb(x){
  if(!x||typeof x!=='object')return null;const u=validU(x.u);if(!u)return null;
  const cr=Array.isArray(x.cr)?x.cr.slice(0,4000).map(c=>Array.isArray(c)?[num(c[0],-100,TW+100,0)|0,num(c[1],-100,TH+100,0)|0,num(c[2],1,80,40)|0]:[0,0,1]):[];
  const ns=num(x.ns,2,4,2)|0,ui=Array.isArray(x.ui)?x.ui.slice(0,4).map(v=>num(v,-1,15,-1)|0):[];while(ui.length<ns)ui.push(-1);
  const va=Array.isArray(x.va)?[num(x.va[0],-10,10,0),x.va[1]?1:0,num(x.va[2],0,1,0)]:null;
  return{seed:num(x.seed,0,2**31,0)|0,u,cr,ns,t:num(x.t,0,ns-1,0)|0,ui,cu:num(x.cu,0,u.length-1,0)|0,n:num(x.n,0,1e6,0)|0,wind:num(x.wind,-1,1,0),tl:num(x.tl,-5,TURN,TURN),w:x.w===-2?-2:num(x.w,-1,3,-1)|0,m:typeof x.m==='string'&&(MSG[x.m]||x.m==='')?x.m:'',va};
}
let noteMsg='',noteT=0;function note2(s){noteMsg=s;noteT=performance.now()}
/* ---- drawing ---- */
function drawMochi(g,x,y,r,tm,hp,isCur,t,f){
  const C=PAL[tm];
  if(hp<=0){// a little candy tombstone
    rr(g,x-r*.75,y-r*1.1,r*1.5,r*1.9,r*.7);g.fillStyle='#cfc3e6';g.fill();g.strokeStyle='#6b4aa3';g.lineWidth=Math.max(1,r*.15);g.stroke();
    g.strokeStyle=C.b;g.lineWidth=Math.max(1.5,r*.22);g.beginPath();g.moveTo(x,y-r*.75);g.lineTo(x,y+.1*r);g.moveTo(x-r*.35,y-r*.45);g.lineTo(x+r*.35,y-r*.45);g.stroke();return}
  const sq=1+Math.sin(t*5+x)*.04;
  g.fillStyle='rgba(43,24,70,.25)';g.beginPath();g.ellipse(x,y+r*.95,r*.9,r*.25,0,0,7);g.fill();
  g.save();g.translate(x,y+r);g.scale(1/sq,sq);
  const gr=g.createRadialGradient(-r*.35,-r*1.35,r*.1,0,-r,r*1.15);gr.addColorStop(0,'#fff6fb');gr.addColorStop(.5,C.b);gr.addColorStop(1,C.d||C.b);
  g.fillStyle=gr;g.beginPath();g.ellipse(0,-r,r*1.1,r,0,0,7);g.fill();g.strokeStyle='rgba(43,24,70,.55)';g.lineWidth=Math.max(1,r*.12);g.stroke();g.restore();
  face(g,x+f*r*.18,y+r*.05,r*.7,hp<35?2:0,f*.5);
  if(isCur){const by=y-r*2.9+Math.sin(t*6)*3;g.fillStyle='#ffd84a';g.beginPath();g.moveTo(x-r*.55,by-r*.6);g.lineTo(x+r*.55,by-r*.6);g.lineTo(x,by+r*.2);g.closePath();g.fill();g.strokeStyle='#2b1846';g.lineWidth=1.5;g.stroke()}
  g.font=`700 ${Math.max(10,r*1.05)}px Fredoka,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.lineWidth=3;g.strokeStyle='#2b1846';g.strokeText(hp,x,y-r*1.75);g.fillStyle=C.b;g.fillText(hp,x,y-r*1.75);
}
function drawWorld(g,t){
  const l=lb_();
  const s=Math.min(H/TH,W/480),ox=0,oy=H-TH*s;V={s,ox,oy};
  // focus: the shot in flight, else the unit that moves
  let fx=TW/2;const us=unitsView();
  if(anim&&anim.S.p)fx=anim.S.p.x;else if(l&&us[l.cu])fx=us[l.cu][0];
  const vw=W/s,tx=vw>=TW?(TW-vw)/2:clamp(fx-vw/2,-40,TW+40-vw);camX+=(tx-camX)*Math.min(1,(anim&&anim.S.p?6:3)*(1/60));if(Math.abs(camX-tx)>vw)camX=tx;
  const X=x=>(x-camX)*s+ox,Y=y=>y*s+oy;
  // sky
  const sk=g.createLinearGradient(0,0,0,H);sk.addColorStop(0,'#2b1846');sk.addColorStop(1,'#5a3c8c');g.fillStyle=sk;g.fillRect(0,0,W,H);
  g.fillStyle='rgba(255,246,251,.5)';for(let i=0;i<40;i++){const sx=((i*137.5-camX*s*.2)%(W+40)+W+40)%(W+40)-20,sy=(i*71)%(H*.5);g.beginPath();g.arc(sx,sy,1+(i%3)*.5,0,7);g.fill()}
  g.fillStyle='rgba(185,160,255,.18)';for(let i=0;i<6;i++){const hx=((i*260-camX*s*.4)%(W+300)+W+300)%(W+300)-150;g.beginPath();g.ellipse(hx,Y(TH*.62),170,90,0,Math.PI,0);g.fill()}
  // wind clouds
  const wind=anim?anim.S.wind:l?l.wind:0;g.fillStyle='rgba(255,246,251,.12)';for(let i=0;i<4;i++){const cx_=((i*330+t*wind*60*s-camX*s*.6)%(W+300)+W+300)%(W+300)-150,cy_=40+i*28;g.beginPath();g.ellipse(cx_,cy_,60,16,0,0,7);g.ellipse(cx_+30,cy_-8,40,14,0,0,7);g.fill()}
  // terrain
  if(T.cv&&l&&T.seed===l.seed){g.imageSmoothingEnabled=true;g.drawImage(T.cv,X(0),Y(0),TW*s,TH*s)}
  // projectile
  if(anim&&anim.S.p){const p=anim.S.p,px=X(p.x),py=Y(p.y);
    if(p.w===0){g.save();g.translate(px,py);g.rotate(Math.atan2(p.vy,p.vx));rr(g,-9*s,-4*s,18*s,8*s,4*s);g.fillStyle='#ff8cc0';g.fill();g.fillStyle='#ffd84a';g.beginPath();g.moveTo(-9*s,0);g.lineTo(-15*s-Math.random()*5*s,0);g.lineTo(-9*s,-3*s);g.fill();g.restore()}
    else{g.fillStyle='#4fcf9a';g.beginPath();g.arc(px,py,6*s,0,7);g.fill();g.strokeStyle='#2b1846';g.lineWidth=1.5;g.stroke();bigText(g,String(Math.max(1,Math.ceil(WP[1].fuse-p.age))),px,py-14*s,12,'#fff6fb')}}
  // units
  const ci=l&&l.w===-1&&!anim?l.cu:-1;
  us.forEach((a,i)=>{const f=i===ci?(ctrlHere()?aim.f:(l.va?(Math.cos(l.va[0])>=0?1:-1):1)):(a[0]<TW/2?1:-1);drawMochi(g,X(a[0]),Y(a[1]),UR*s*1.05,a[3],a[2],i===ci,t,f)});
  // aim of the unit that moves
  if(ci>=0&&us[ci]&&us[ci][2]>0){let A=null,wp=0,P=0;if(ctrlHere()){A=worldA();wp=aim.wp;P=aim.ch?aim.p:0}else if(l.va){A=l.va[0];wp=l.va[1];P=l.va[2]}
    if(A!=null&&(myTurn()||!ctrlHere()||botPlan)){const ux=X(us[ci][0]),uy=Y(us[ci][1]),R=46*s;
      g.strokeStyle='rgba(255,246,251,.85)';g.lineWidth=2;g.beginPath();g.arc(ux+Math.cos(A)*R,uy+Math.sin(A)*R,7,0,7);g.moveTo(ux+Math.cos(A)*R-11,uy+Math.sin(A)*R);g.lineTo(ux+Math.cos(A)*R+11,uy+Math.sin(A)*R);g.moveTo(ux+Math.cos(A)*R,uy+Math.sin(A)*R-11);g.lineTo(ux+Math.cos(A)*R,uy+Math.sin(A)*R+11);g.stroke();
      if(P>0){for(let k=0;k<8;k++){const q=(k+1)/8;if(q>P+.01)break;const d=(14+q*50)*s;g.fillStyle=q>.75?'#ff8cc0':'#ffd84a';g.beginPath();g.arc(ux+Math.cos(A)*d,uy+Math.sin(A)*d,(2+q*4)*s,0,7);g.fill()}}}}
  // water
  const wy=Y(WATER);g.fillStyle='rgba(124,200,255,.55)';g.beginPath();g.moveTo(0,H);for(let x=0;x<=W;x+=12)g.lineTo(x,wy+Math.sin(x*.03+t*2)*3);g.lineTo(W,H);g.fill();
  g.strokeStyle='rgba(255,246,251,.6)';g.lineWidth=2;g.beginPath();for(let x=0;x<=W;x+=12){const yy=wy+Math.sin(x*.03+t*2)*3;x?g.lineTo(x,yy):g.moveTo(x,yy)}g.stroke();
  // damage numbers
  for(const d of dmgTxt){g.globalAlpha=Math.max(0,1-d.t/1.6);bigText(g,'-'+d.v,X(d.x),Y(d.y)-d.t*30,16,PAL[d.tm].b);g.globalAlpha=1}
  // hud: wind, timer, weapon
  if(l&&M.ph==='run'){
    const cx0=W/2,cy0=22;rr(g,cx0-70,cy0-10,140,20,10);g.fillStyle='rgba(43,24,70,.6)';g.fill();
    g.fillStyle=wind>0?'#7cc8ff':'#ff8cc0';const ww=Math.abs(wind)*64;if(wind>0)rr(g,cx0,cy0-6,ww,12,6);else rr(g,cx0-ww,cy0-6,ww,12,6);g.fill();
    g.fillStyle='#fff6fb';g.fillRect(cx0-1,cy0-9,2,18);g.font='600 11px Fredoka,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText('vento',cx0,cy0+20);
    if(l.w===-1&&!anim){const tl=Math.max(0,Math.ceil(l.tl));g.fillStyle=tl<=5?'#ff8cc0':'#fff6fb';g.beginPath();g.arc(30,28,19,0,7);g.fill();g.fillStyle='#2b1846';g.font='700 17px Fredoka,sans-serif';g.fillText(tl,30,29);
      const nm=M.sl[l.t];bigText(g,'Tocca a '+who(nm),W/2,58,Math.min(20,W/26),PAL[l.t].b);
      if(myTurn()){g.font='700 14px Fredoka,sans-serif';g.textAlign='right';const label='Arma: '+WP[aim.wp].n+' (Q)';g.lineWidth=4;g.strokeStyle='#2b1846';g.strokeText(label,W-14,28);g.fillStyle='#ffd84a';g.fillText(label,W-14,28)}}
  }
  if(noteMsg&&performance.now()-noteT<1800){g.globalAlpha=1-(performance.now()-noteT)/1800;bigText(g,noteMsg,W/2,H*.32,Math.min(30,W/18),'#ffd84a');g.globalAlpha=1}
}
