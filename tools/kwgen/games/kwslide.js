/* ======================================================================================================
   KWSlide: a 6x6 candy parking lot. Long sweets slide only along their own axis; free the pink mochi car
   through the exit on the right. Endless levels from a seed, harder and harder (optimal moves from ~4 to 30+).
   Every level comes from the full state graph of its lot: the par is the true optimum, the hint and the bots
   follow it. Online and in local play everyone gets the same seed and the same levels: it is a race.
   ====================================================================================================== */

/* ---- level generator ----
   A lot: pc=[{h,len,f}] (h horizontal, f its fixed row or column), wall=[cell] fixed sweets, st=[pos] start.
   Piece 0 is the car, horizontal on row EXR, solved when it reaches column 4 (then it drives out).
   A move is one piece slid any distance. graph() walks every state reachable from st, then a BFS from all
   solved states gives each state its optimal number of moves. In a connected graph those distances take every
   value from 0 to the max, so a lot whose max reaches the band always has a start inside the band.
   The search is a small seeded hill climb over lots (drop, add or move a piece, restart from the hardest
   state). Keys are mixed radix (7-len per piece) and fit an int32. Only try counts, never the clock, decide
   the result, so every browser builds the same level from the same seed. */
const EXR=2,CAP=16000,HSZ=1<<16,HM=HSZ-1,MAXP=13;
function mulb(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const cellOf=(q,a,k)=>q.h?q.f*6+a+k:(a+k)*6+q.f;
function radix(pc){const m=[];let v=1;for(const q of pc){m.push(v);v*=7-q.len}return v<2147483647?m:null}
const HK=new Int32Array(HSZ),HV=new Int32Array(HSZ),SB=new Int8Array(CAP*MAXP),SK=new Int32Array(CAP),SO=new Int32Array(CAP+1),SD=new Int16Array(CAP),SQ=new Int32Array(CAP),GR=new Uint8Array(36);
let SE=new Int32Array(CAP*12);
const PH=new Uint8Array(MAXP),PL=new Uint8Array(MAXP),PF=new Uint8Array(MAXP),PM=new Int32Array(MAXP),PP=new Int8Array(MAXP);
function graph(L,cap){
  const n=L.pc.length,mr=L.mr||(L.mr=radix(L.pc));if(!mr||n>MAXP)return null;
  for(let i=0;i<n;i++){const q=L.pc[i];PH[i]=q.h;PL[i]=q.len;PF[i]=q.f;PM[i]=mr[i]}
  HK.fill(-1);
  let ne=0,cnt=1,k0=0;for(let i=0;i<n;i++){k0+=L.st[i]*mr[i];SB[i]=L.st[i]}
  {const h=Math.imul(k0,0x9E3779B1)>>>16;HK[h]=k0;HV[h]=0}SK[0]=k0;
  for(let s=0;s<cnt;s++){
    SO[s]=ne;const base=s*n,kh=SK[s];GR.fill(0);for(const w of L.wall)GR[w]=255;
    for(let i=0;i<n;i++){const a=SB[base+i];PP[i]=a;if(PH[i]){const r=PF[i]*6+a;for(let k=0;k<PL[i];k++)GR[r+k]=1}else{const c=PF[i];for(let k=0;k<PL[i];k++)GR[(a+k)*6+c]=1}}
    for(let i=0;i<n;i++){const a=PP[i],len=PL[i],m=PM[i];
      for(let dir=-1;dir<=1;dir+=2)for(let st=1;;st++){
        const x=a+dir*st;if(x<0||x+len>6)break;
        const cell=dir<0?x:x+len-1,cc=PH[i]?PF[i]*6+cell:cell*6+PF[i];if(GR[cc])break;
        const k=kh+dir*st*m;let h=Math.imul(k,0x9E3779B1)>>>16,j=-1;
        while(HK[h]!==-1){if(HK[h]===k){j=HV[h];break}h=(h+1)&HM}
        if(j<0){if(cnt>=cap)return null;HK[h]=k;HV[h]=cnt;j=cnt;const b2=cnt*n;for(let t=0;t<n;t++)SB[b2+t]=PP[t];SB[b2+i]=x;SK[cnt]=k;cnt++}
        if(ne>=SE.length){const e2=new Int32Array(SE.length*2);e2.set(SE);SE=e2}SE[ne++]=j;
      }
    }
  }
  SO[cnt]=ne;
  SD.fill(-1,0,cnt);let qh=0,qt=0,mx=-1;
  for(let s=0;s<cnt;s++)if(SB[s*n]===4){SD[s]=0;SQ[qt++]=s}
  while(qh<qt){const s=SQ[qh++],d=SD[s]+1;mx=d-1;for(let e=SO[s];e<SO[s+1];e++){const j=SE[e];if(SD[j]<0){SD[j]=d;SQ[qt++]=j}}}
  return{n,cnt,buf:SB,keys:SK,off:SO,ed:SE,dist:SD,mr,ne,mx};
}
function own(G){return{n:G.n,cnt:G.cnt,buf:G.buf.slice(0,G.cnt*G.n),keys:G.keys.slice(0,G.cnt),off:G.off.slice(0,G.cnt+1),ed:G.ed.slice(0,G.ne),dist:G.dist.slice(0,G.cnt),mr:G.mr,mx:G.mx,ix:null}}
const stateAt=(G,h)=>Array.from(G.buf.subarray(h*G.n,h*G.n+G.n));
function occOf(L){const g=new Uint8Array(36);for(const w of L.wall)g[w]=1;L.pc.forEach((q,i)=>{for(let k=0;k<q.len;k++)g[cellOf(q,L.st[i],k)]=1});return g}
function addPiece(L,g,r){
  for(let t=0;t<40;t++){const h=r()<.5?1:0,len=r()<.3?3:2,f=Math.floor(r()*6),a=Math.floor(r()*(7-len));
    if(h&&f===EXR)continue;const q={h,len,f};let ok=true;for(let k=0;k<len;k++)if(g[cellOf(q,a,k)]){ok=false;break}
    if(!ok)continue;for(let k=0;k<len;k++)g[cellOf(q,a,k)]=1;L.pc.push(q);L.st.push(a);return true}
  return false;
}
function randLot(r,np,nw){
  const L={pc:[{h:1,len:2,f:EXR}],st:[Math.floor(r()*3)],wall:[]},g=new Uint8Array(36);g[EXR*6+L.st[0]]=g[EXR*6+L.st[0]+1]=1;
  for(let t=0;t<60&&L.wall.length<nw;t++){const c=Math.floor(r()*36),x=c%6,y=(c/6)|0;if(!g[c]&&y!==EXR&&x>0&&x<5){g[c]=1;L.wall.push(c)}}
  while(L.pc.length<np+1&&addPiece(L,g,r));
  return L;
}
function mutate(b,r){
  const L={pc:b.pc.slice(),st:b.st.slice(),wall:b.wall},m=r();
  const drop=()=>{const i=1+Math.floor(r()*(L.pc.length-1));L.pc.splice(i,1);L.st.splice(i,1)};
  if(m<.3&&L.pc.length>3)drop();
  else if(m<.75&&L.pc.length>3){drop();addPiece(L,occOf(L),r)}
  else{addPiece(L,occOf(L),r);if(L.pc.length>MAXP)drop()}
  return L;
}
/* target band of optimal moves for difficulty step d = 1,2,3...: 4-5 moves at first, 27 by step 22,
   then it keeps moving between 26 and 31 (bands reach 35) */
function band(d){const lo=d<=22?4+Math.round((d-1)*1.1):26+((d*5)%6);return[lo,lo+1+Math.floor(lo/9)]}
/* generator function: yields every few tries so it can run in idle slices; the same seed gives the same level */
function* genIter(seed,d){
  const r=mulb((Math.imul(seed|0,7919)+Math.imul(d,104729)+13)>>>0),[lo,hi]=band(d);
  const np=d<4?5+Math.floor(r()*3):d<10?7+Math.floor(r()*3):9+Math.floor(r()*3),nw=d>=12&&r()<.6?1+Math.floor(r()*2):0;
  const budget=d<8?300:2500;
  let best=null,bestD=-1,cur=null,curD=-1,tries=0,stale=0;
  for(;tries<budget;tries++){
    const L=cur&&stale<120?mutate(cur,r):randLot(r,np+Math.floor(r()*2),nw);
    if(!cur||stale>=120){stale=0;curD=-1}
    const G=graph(L,CAP);stale++;
    if(G&&G.mx>=0){
      if(G.mx>=lo)return pickIn(L,G,lo,hi,r,tries,d);
      if(G.mx>=curD){let mh=0;for(let h=0;h<G.cnt;h++)if(G.dist[h]===G.mx){mh=h;break}
        if(G.mx>curD)stale=0;curD=G.mx;cur={pc:L.pc,st:stateAt(G,mh),wall:L.wall};
        if(G.mx>bestD){bestD=G.mx;best=cur}}
    }
    if(tries%4===3)yield tries;
  }
  /* out of budget: the hardest lot found (it happens only on the hardest steps, see the tests) */
  return pickIn(best,graph(best,CAP),0,99,r,tries,d);
}
/* the start: a state at the highest distance inside the band */
function pickIn(L,G,lo,hi,r,tries,d){
  const t=Math.min(hi,G.mx),c=[];for(let h=0;h<G.cnt;h++)if(G.dist[h]===t)c.push(h);
  const h=c[Math.floor(r()*c.length)];
  return{pc:L.pc,wall:L.wall,st:stateAt(G,h),par:t,G:own(G),tries,d,mr:L.mr};
}
function genLevel(seed,d){const it=genIter(seed,d);let s;do s=it.next();while(!s.done);return s.value}
/* an independent plain BFS from the start (string keys), used only by the tests to check the par */
function solveCheck(L){
  const n=L.pc.length,key=p=>p.join(','),seen=new Set([key(L.st)]);let fr=[L.st.slice()],d=0;
  while(fr.length){const nx=[];
    for(const p of fr){if(p[0]===4)return d;const g=occOf({pc:L.pc,st:p,wall:L.wall});
      for(let i=0;i<n;i++){const q=L.pc[i];for(const dir of[-1,1])for(let a=p[i]+dir;a>=0&&a+q.len<=6;a+=dir){const c=cellOf(q,dir<0?a:a+q.len-1,0);if(g[c])break;const np_=p.slice();np_[i]=a;const k=key(np_);if(!seen.has(k)){seen.add(k);nx.push(np_)}}}}
    fr=nx;d++}
  return-1;
}

/* ---- level cache and idle-time generation ---- */
const LV=new Map(),JOBS=new Map();let jobCur=null;
const lkey=(s,d)=>s+':'+d;
function lvReady(s,d){return LV.get(lkey(s,d))||null}
/* solo keeps its current and next lot in store, so coming back to a hard level needs one graph, not a search */
const LOTK='kwslide-lots';
function fromStore(s,d){
  try{const o=store.get(LOTK,null),e=o&&o[lkey(s,d)];if(!e||!Array.isArray(e.pc)||e.pc.length<2||e.pc.length>MAXP)return null;
    const pc=e.pc.map(q=>({h:q.h?1:0,len:q.len===3?3:2,f:num(q.f,0,5,0)|0})),L={pc,wall:(e.wall||[]).slice(0,4).map(w=>num(w,0,35,0)|0),st:e.st.map(v=>num(v,0,4,0)|0)};
    if(pc[0].h!==1||pc[0].len!==2||pc[0].f!==EXR||L.st.length!==pc.length)return null;
    const G=graph(L,CAP);if(!G||G.dist[0]!==e.par)return null;
    return{pc,wall:L.wall,st:L.st,par:e.par,G:own(G),tries:0,d,mr:L.mr};
  }catch(err){return null}
}
function toStore(k,L){const o={};const cur=store.get(LOTK,null);if(cur&&typeof cur==='object')for(const x in cur)if(solo&&x.startsWith(solo.seed+':')&&+x.split(':')[1]>solo.lv)o[x]=cur[x];
  o[k]={pc:L.pc.map(q=>({h:q.h,len:q.len,f:q.f})),wall:L.wall,st:L.st,par:L.par};store.set(LOTK,o)}
function want(s,d,pri){const k=lkey(s,d);if(LV.has(k))return;if(mode==='solo'&&solo&&s===solo.seed){const L=fromStore(s,d);if(L){LV.set(k,L);return}}const j=JOBS.get(k);if(j){j.pri=Math.max(j.pri,pri);return}JOBS.set(k,{k,s,d,pri,it:null})}
function pump(ms){
  const t0=performance.now();
  while(performance.now()-t0<ms){
    if(!jobCur||!JOBS.has(jobCur.k)){jobCur=null;let b=null;for(const j of JOBS.values())if(!b||j.pri>b.pri||(j.pri===b.pri&&j.d<b.d))b=j;if(!b)return;jobCur=b}
    const j=jobCur;if(!j.it)j.it=genIter(j.s,j.d);
    const r=j.it.next();
    if(r.done){LV.set(j.k,r.value);if(mode==='solo'&&solo&&j.s===solo.seed)toStore(j.k,r.value);JOBS.delete(j.k);jobCur=null;if(LV.size>40){const k0=LV.keys().next().value;LV.delete(k0)}}
  }
}

/* ---- players ---- */
const RACE_D=[2,4,7,10,13,15,17,19],SOLOK='kwslide-solo',BESTK='kwslide-best';
const COLS=['#6fe0b0','#ffd84a','#7cc8ff','#cfc3e6','#ffb38a','#a8e6ff','#f7b2ff','#c8f08f'];
const B=new Map();          // id -> player
let best=store.get(BESTK,0)|0,solo=null;
const raceD=k=>RACE_D[Math.min(RACE_D.length-1,k-1)];
function soloProg(){const s=store.get(SOLOK,null);return s&&typeof s==='object'?{seed:num(s.seed,1,2147483646,1)|0,lv:num(s.lv,0,9999,0)|0,st:num(s.st,0,1e6,0)|0}:{seed:1+rnd(2147483646),lv:0,st:0}}
function mkP(id,i){
  const p={id,slot:i,kind:kindOf(id),lv:0,d:1,seed:M.seed,L:null,pos:null,dp:null,hist:[],mv:0,tm:0,st:0,hints:0,sel:0,kc:-1,
    exitT:-1,stars:0,hintMv:null,hcd:0,bump:null,think:0,wait:0,fin:0,lastT:0};
  if(mode==='solo'){solo=soloProg();p.seed=solo.seed;p.lv=solo.lv;p.st=solo.st;p.d=p.lv+1}
  else p.d=raceD(1);
  return p;
}
function seedOf(p){return mode==='solo'?p.seed:M.seed}
function done(p){return mode!=='solo'&&p.lv>=M.N}
function loadLevel(p){
  const L=lvReady(seedOf(p),p.d);
  if(!L){p.L=null;want(seedOf(p),p.d,p.kind==='remote'?1:3);return false}
  p.L=L;p.pos=L.st.slice();p.dp=L.st.slice();p.hist=[];p.mv=0;p.hints=0;p.sel=0;p.kc=-1;p.exitT=-1;p.hintMv=null;p.bump=null;
  p.think=1.4+Math.min(4,L.par*.14)+Math.random()*.8;
  // prepare the next one while this one is played
  if(mode==='solo')want(p.seed,p.d+1,2);else if(p.lv+1<M.N)want(M.seed,raceD(p.lv+2),2);
  return true;
}
function gridOf(p,skip=-1){const L=p.L,g=new Int8Array(36).fill(-1);for(const w of L.wall)g[w]=99;L.pc.forEach((q,i)=>{if(i===skip)return;for(let k=0;k<q.len;k++)g[cellOf(q,p.pos[i],k)]=i});return g}
function range(p,i){const q=p.L.pc[i],g=gridOf(p,i);let a=p.pos[i],b=p.pos[i];
  while(a>0&&g[cellOf(q,a-1,0)]<0)a--;while(b+q.len<6&&g[cellOf(q,b+q.len,0)]<0)b++;return[a,b]}
function canAct(p){return p.L&&p.exitT<0&&!done(p)&&live()}
function setPos(p,i,x,chain){
  if(x===p.pos[i])return;
  if(!(chain&&p.kc===i)){p.hist.push(p.pos.slice());p.kc=chain?i:-1}
  p.pos[i]=x;
  if(chain&&p.hist.length&&p.hist[p.hist.length-1].every((v,k)=>v===p.pos[k])){p.hist.pop();p.kc=-1}
  p.mv=p.hist.length;p.hintMv=null;
  if(p.kind==='me')sfx('slide',x);
  if(p.pos[0]===4)solved(p);
}
function solved(p){
  const L=p.L,extra=Math.max(2,Math.ceil(L.par*.35));
  let s=p.mv<=L.par?3:p.mv<=L.par+extra?2:1;if(mode==='solo')s=Math.max(1,s-p.hints);
  p.stars=s;p.exitT=0;p.st+=s;p.tm+=p.mv;p.lv++;p.kc=-1;if(done(p))p.fin=Math.round(performance.now()-runAt);
  if(p.kind==='me'){sfx('solve',s);if(p._v)burst(p._v.x+p._v.cs*6.2,p._v.y+p._v.cs*2.5,'#ff8cc0',18,240)}
  if(mode==='solo'){solo={seed:p.seed,lv:p.lv,st:p.st};store.set(SOLOK,solo);if(p.lv>best){best=p.lv;store.set(BESTK,best)}}
  if(mode==='net')publish(true);
}
function undo(p){if(!canAct(p)||!p.hist.length)return;p.pos=p.hist.pop();p.mv=p.hist.length;p.kc=-1;p.hintMv=null;if(p.kind==='me')sfx('undo')}
function restart(p){if(!canAct(p)||!p.hist.length)return;p.pos=p.L.st.slice();p.hist=[];p.mv=0;p.kc=-1;p.hintMv=null;if(p.kind==='me')sfx('undo')}
/* the optimal next move from the current state: [piece,pos] */
function bestMove(p){
  const G=p.L.G;if(!G.ix){G.ix=new Map();for(let h=0;h<G.cnt;h++)G.ix.set(G.keys[h],h)}
  let k=0;for(let i=0;i<p.pos.length;i++)k+=p.pos[i]*G.mr[i];
  const h=G.ix.get(k);if(h==null)return null;const d=G.dist[h];if(d<=0)return null;
  const opts=[];for(let e=G.off[h];e<G.off[h+1];e++){const j=G.ed[e];if(G.dist[j]===d-1){for(let i=0;i<G.n;i++)if(G.buf[j*G.n+i]!==p.pos[i]){opts.push([i,G.buf[j*G.n+i]]);break}}}
  return opts.length?opts[0]:null;
}
function distNow(p){const G=p.L.G;if(!G.ix)bestMove(p);let k=0;for(let i=0;i<p.pos.length;i++)k+=p.pos[i]*G.mr[i];const h=G.ix.get(k);return h==null?-1:G.dist[h]}
function hint(p){
  if(!canAct(p)||p.hintMv)return;
  if(mode!=='solo'&&p.hcd>0){if(p.kind==='me')sfx('bump');return}
  const m=bestMove(p);if(!m)return;
  p.hintMv={i:m[0],x:m[1],t:0};p.sel=m[0];p.kc=-1;
  if(mode==='solo')p.hints++;else p.hcd=12;
  if(p.kind==='me')sfx('hint');
}
/* keyboard: an arrow along the selected sweet slides it one cell, across it selects the nearest sweet that way */
function center(p,i){const q=p.L.pc[i],a=p.pos[i];return q.h?[a+q.len/2,q.f+.5]:[q.f+.5,a+q.len/2]}
function arrow(p,dx,dy){
  if(!canAct(p))return;const i=p.sel,q=p.L.pc[i];
  if((q.h&&dy===0)||(!q.h&&dx===0)){
    const dir=q.h?dx:dy,[a,b]=range(p,i),x=p.pos[i]+dir;
    if(x<a||x>b){p.bump={i,dir,t:.18};if(p.kind==='me')sfx('bump');return}
    setPos(p,i,x,true);
  }else{
    const[cx0,cy0]=center(p,i);let bj=-1,bs=1e9;
    for(let j=0;j<p.L.pc.length;j++){if(j===i)continue;const[cx1,cy1]=center(p,j),al=(cx1-cx0)*dx+(cy1-cy0)*dy,pe=Math.abs((cx1-cx0)*dy)+Math.abs((cy1-cy0)*dx);
      if(al>.4){const s=al+pe*2.2;if(s<bs){bs=s;bj=j}}}
    if(bj>=0){p.sel=bj;p.kc=-1;if(p.kind==='me')sfx('sel')}
  }
}
function cycle(p,k){if(!canAct(p))return;const n=p.L.pc.length,o=[...Array(n).keys()].sort((a,b)=>{const A=center(p,a),Bc=center(p,b);return(A[1]-Bc[1])||(A[0]-Bc[0])});
  const at=o.indexOf(p.sel);p.sel=o[(at+k+n)%n];p.kc=-1;if(p.kind==='me')sfx('sel')}
/* bot: reads the lot, then plays the optimal line at a human pace, with a wrong move now and then */
function botStep(p,dt){
  if(!canAct(p))return;
  p.think-=dt;if(p.think>0)return;
  const dn=distNow(p);let m=null;
  if(dn>2&&Math.random()<.13){const opts=[];for(let i=1;i<p.L.pc.length;i++){const[a,b]=range(p,i);for(let x=a;x<=b;x++)if(x!==p.pos[i])opts.push([i,x])}if(opts.length)m=opts[Math.floor(Math.random()*opts.length)]}
  if(!m)m=bestMove(p);
  if(m){p.sel=m[0];setPos(p,m[0],m[1],false)}
  p.think=.9+Math.random()*1.4+(Math.random()<.15?1.8:0);
}

/* ---- layout: one board per player; online yours is big and the others small ---- */
function fitBoard(ax,ay,aw,ah,mini){
  const fz=mini?0:clamp(Math.min(ah*.042,aw*.05),15,23),hud=mini?18:fz*2.25+6,foot=mini?0:(coarse&&mode!=='solo'?fz*1.1:fz*1.25);
  const cs=Math.max(6,Math.min((aw-8)/6.95,(ah-hud-foot-8)/6.5));
  const bw=cs*6.95,bh=cs*6.5+hud+foot;
  return{x:ax+(aw-bw)/2+cs*.22,y:ay+(ah-bh)/2+hud+cs*.22,cs,hud,foot,mini,fz};
}
function layout(){
  const ps=M.sl.map(id=>B.get(id)).filter(Boolean);if(!ps.length)return[];
  const me=localIds.filter(id=>B.has(id)).map(id=>B.get(id)),land=W>=H*1.05,pad=10,top=mode==='solo'?pad:28;
  if(mode==='net'&&me.length===1&&ps.length>1){
    const o=ps.filter(p=>p!==me[0]),n=o.length,out=[];
    if(land){const mw=W*.68;out.push([me[0],fitBoard(pad,top,mw-pad*2,H-top-pad,false)]);const hh=(H-top-pad)/n;o.forEach((p,k)=>out.push([p,fitBoard(mw,top+k*hh,W-mw-pad,hh,true)]))}
    else{const mh=H*.72;out.push([me[0],fitBoard(pad,top,W-pad*2,mh-top,false)]);const ww=(W-pad*2)/n;o.forEach((p,k)=>out.push([p,fitBoard(pad+k*ww,mh,ww,H-mh-pad,true)]))}
    return out;
  }
  const n=ps.length,cols=n===1?1:n===2?(land?2:1):2,rows=Math.ceil(n/cols),cw=(W-pad*2)/cols,ch=(H-top-pad)/rows;
  return ps.map((p,k)=>[p,fitBoard(pad+(k%cols)*cw,top+Math.floor(k/cols)*ch,cw,ch,n>2)]);
}

/* ---- input state ---- */
const drags=new Map();   // pointerId -> {p,i,a,b,x0,y0,s}
function boardAt(x,y){for(const[p,v]of layout())if(p.kind==='me'&&x>=v.x-v.cs*.3&&x<=v.x+v.cs*6.6&&y>=v.y-v.cs*.3&&y<=v.y+v.cs*6.3)return[p,v];return null}

const GAME={
  max:4,goal:1,bots:true,local:true,localBots:false,minNet:2,countMs:2500,endMs:2600,noRoundScore:true,pubMs:90,
  fill(){return mode==='net'?4:mode==='local'?2:1},
  blurb:'Fai scorrere i dolcetti nel parcheggio e porta fuori la macchinina rosa dall\'uscita a destra. Ogni livello è un po\' più difficile.',
  soloLabel:'Gioca da solo',localLabel:'Gara in due sullo stesso PC',netLabel:'Gara in rete',
  hint:'Invio per giocare · trascina i dolcetti con il mouse o con il dito',
  pauseText:'Il parcheggio è chiuso per una pausa. I dolcetti non si muovono.',
  mInit(){return{seed:1,N:5,tl:300000}},
  reset(){B.clear();drags.clear()},
  roundInit(){M.seed=1+rnd(2147483646);M.N=5;M.tl=300000},
  onRound(){B.clear();drags.clear();M.sl.forEach((id,i)=>B.set(id,mkP(id,i)));
    if(mode!=='solo')for(let k=1;k<=M.N;k++)want(M.seed,raceD(k),k===1?3:1);
    for(const p of B.values())loadLevel(p)},
  director(now){
    if(mode==='solo')return null;
    const ps=M.sl.map(id=>B.get(id)).filter(p=>p&&present(p.id));
    const rank=ps.slice().sort((a,b)=>(b.lv-a.lv)||(a.tm-b.tm));
    const fin=ps.filter(p=>p.lv>=M.N).sort((a,b)=>(a.fin-b.fin)||(a.tm-b.tm));
    if(fin.length)return{win:fin[0].id,final:true,champ:fin[0].id};
    if(mode==='net'&&ps.filter(p=>!p.id.startsWith('bot')).length<1)return{win:null,final:true,champ:'none'};
    if(mode==='net'&&ps.length<2&&M.sl.length>1)return ps[0]?{win:ps[0].id,final:true,champ:ps[0].id}:{win:null,final:true,champ:'none'};
    if(now-runAt>=M.tl){const a=rank[0],b=rank[1];if(!a)return{win:null,final:true,champ:'none'};
      if(b&&b.lv===a.lv&&b.tm===a.tm)return{win:null,final:true,champ:'none'};return{win:a.id,final:true,champ:a.id}}
    return null;
  },
  update(dt,run){
    let waiting=false;for(const p of B.values())if(!p.L||(p.exitT>=1.4&&!done(p)))waiting=true;
    pump(waiting?28:6);
    for(const p of B.values()){
      if(!p.L){loadLevel(p);continue}
      if(p.hcd>0)p.hcd=Math.max(0,p.hcd-dt);
      if(p.bump){p.bump.t-=dt;if(p.bump.t<=0)p.bump=null}
      if(p.hintMv)p.hintMv.t+=dt;
      // displayed positions glide to the real ones; the car drives out when solved
      for(let i=0;i<p.dp.length;i++){if(drags.size&&[...drags.values()].some(d=>d.p===p&&d.i===i))continue;p.dp[i]+=(p.pos[i]-p.dp[i])*Math.min(1,dt*16)}
      if(p.exitT>=0){p.exitT+=dt;p.dp[0]=4+Math.max(0,p.exitT-.15)**2*9;
        if(p.exitT>=1.4&&!done(p)&&p.kind!=='remote'){const lv=p.lv;p.d=mode==='solo'?lv+1:raceD(lv+1);if(!loadLevel(p))p.exitT=1.4}}
      if(p.kind==='bot'&&run)botStep(p,dt);
    }
  },
  draw(g,t){
    g.fillStyle='#2b1846';g.fillRect(0,0,W,H);
    const lay=layout();
    if(!lay.length){drawDemo(g,t);return}
    for(const[p,v]of lay){p._v=v;drawBoard(g,p,v,t)}
    if(mode!=='solo'&&(M.ph==='run'||M.ph==='count')){const left=Math.max(0,M.tl-(performance.now()-runAt));const s=Math.ceil(left/1000);
      g.font='700 16px Fredoka,sans-serif';g.textAlign='center';g.textBaseline='top';g.fillStyle=left<30000?'#ff8cc0':'#cfc3e6';g.fillText('Primo a '+M.N+' livelli · '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0'),W/2,6)}
  },
  mine(){return[...B.values()].filter(p=>p.kind!=='remote').map(p=>({i:p.id,r:M.rd,l:p.lv,p:p.L&&p.exitT<0?p.pos.slice():null,m:p.mv,t:p.tm,s:p.st,f:p.fin}))},
  apply(e,peer,fromHost){
    const p=B.get(e.i);if(!p||p.kind!=='remote'||e.r!==M.rd)return;
    if(e.i!==peer&&!(fromHost&&String(e.i).startsWith('bot')))return;
    p.lastT=performance.now();
    const lv=num(e.l,0,M.N,0)|0;
    p.tm=num(e.t,0,1e6,0)|0;p.st=num(e.s,0,1e6,0)|0;p.mv=num(e.m,0,9999,0)|0;p.fin=num(e.f,0,1e9,0);
    if(lv>p.lv){p.lv=lv;if(p.L){p.exitT=0;p.pos[0]=4}if(lv>=M.N&&!p.fin)p.fin=performance.now()-runAt}
    const d=raceD(Math.min(M.N,p.lv)+1);
    if(!done(p)&&(p.d!==d||!p.L)&&(p.exitT<0||p.exitT>1.2)){p.d=d;loadLevel(p)}
    if(p.L&&p.exitT<0&&Array.isArray(e.p)&&e.p.length===p.L.pc.length){
      const q=e.p.map((v,i)=>num(v,0,6-p.L.pc[i].len,-1)|0);
      if(q.every(v=>v>=0)){const g=new Uint8Array(36);let ok=true;for(const w of p.L.wall)g[w]=1;
        p.L.pc.forEach((pc,i)=>{for(let k=0;k<pc.len;k++){const c=cellOf(pc,q[i],k);if(g[c])ok=false;g[c]=1}});
        if(ok)p.pos=q}}
  },
  /* host hand-over: the new host takes the bots over from what the old host published (level, positions,
     counters) and keeps playing them; a former host stops driving them and shows them as remote */
  hostChange(h){
    for(const p of B.values()){if(!String(p.id).startsWith('bot'))continue;
      if(h&&p.kind==='remote'){p.kind='bot';p.think=.8+Math.random()*.8;p.hintMv=null;
        if(p.L&&p.pos)p.hist=Array.from({length:p.mv},()=>p.pos.slice());if(!p.L&&!done(p))loadLevel(p)}
      else if(!h&&p.kind==='bot'){p.kind='remote'}}
  },
  adopt(m){M.seed=num(m.seed,1,2147483647,1)|0;M.N=num(m.N,1,8,5)|0;M.tl=num(m.tl,30000,1800000,300000)},
  scoreText(id){const p=B.get(id);if(!p)return'';return mode==='solo'?'liv. '+(p.lv+1)+' · ★'+p.st:p.lv+'/'+M.N},
  out(){return false},
  roundLine(){
    if(mode==='solo')return'Record: '+best+' livelli risolti. I progressi restano salvati.';
    const left=Math.max(0,M.tl-(performance.now()-runAt)),s=Math.ceil(left/1000);
    return'Primo a '+M.N+' livelli. Tempo: '+(M.ph==='run'?Math.floor(s/60)+':'+String(s%60).padStart(2,'0'):'5:00')+'.';
  },
  endText(){const w=M.win;if(!w)return'Tempo scaduto, pareggio!';return localIds.includes(w)&&mode==='net'?'Hai vinto!':nameOf(w)+' vince!'},
  overText(){
    if(mode==='solo')return null;
    const ps=M.sl.map(id=>B.get(id)).filter(Boolean).sort((a,b)=>(b.lv-a.lv)||(a.tm-b.tm));
    const w=M.champ&&M.champ!=='none'?M.champ:null;
    const t=w?(localIds.includes(w)?(mode==='local'?'Vince '+nameOf(w)+'!':'Hai vinto!'):'Vince '+nameOf(w)):'Pareggio';
    return[t,ps.map(p=>nameOf(p.id)+': '+p.lv+(p.lv===1?' livello, ':' livelli, ')+p.tm+(p.tm===1?' mossa':' mosse')).join(' · ')];
  },
  key(e,down){
    if(!down)return['Tab','KeyQ','KeyE','KeyZ','KeyR','KeyH','KeyF','Space','Backspace','Delete','Enter','Slash','ArrowLeft','ArrowRight','ArrowUp','ArrowDown','KeyW','KeyA','KeyS','KeyD'].includes(e.code);
    const L=mode==='local',P1=B.get(localIds[0]),P2=L?B.get(localIds[1]):null;
    const D={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1],KeyA:[-1,0],KeyD:[1,0],KeyW:[0,-1],KeyS:[0,1]};
    const c=e.code;let p=P1;
    if(L&&(c.startsWith('Arrow')||c==='Enter'||c==='Backspace'||c==='Delete'||c==='Slash'||c==='ShiftRight'))p=P2;
    if(!p)return false;
    if(D[c]){arrow(p,D[c][0],D[c][1]);return true}
    if(c==='Tab'){cycle(p,e.shiftKey?-1:1);return true}
    if(c==='KeyE'||c==='Space'||c==='Enter'){cycle(p,1);return true}
    if(c==='KeyQ'||c==='ShiftRight'){cycle(p,-1);return true}
    if(c==='KeyZ'||c==='Backspace'){if(!e.repeat||c==='KeyZ')undo(p);return true}
    if(c==='KeyR'||c==='Delete'){if(!e.repeat)restart(p);return true}
    if(c==='KeyH'||c==='KeyF'||c==='Slash'){if(!e.repeat)hint(p);return true}
    return false;
  },
  blur(){drags.clear()},
  pad(a,down){if(!down)return;const p=B.get(localIds[0]);if(!p)return;if(a==='U')undo(p);else if(a==='R')restart(p);else if(a==='H')hint(p);else if(a==='N')cycle(p,1)},
  pointer(type,x,y,e){
    const id=e&&e.pointerId!=null?e.pointerId:0;
    if(type==='pointerdown'){
      const hit=boardAt(x,y);if(!hit)return;const[p,v]=hit;if(!canAct(p))return;
      const cx=Math.floor((x-v.x)/v.cs),cy=Math.floor((y-v.y)/v.cs);if(cx<0||cy<0||cx>5||cy>5)return;
      const i=gridOf(p)[cy*6+cx];if(i<0||i===99)return;
      p.sel=i;p.kc=-1;const[a,b]=range(p,i);drags.set(id,{p,i,a,b,x0:x,y0:y,s:p.pos[i],cs:v.cs,mv:false});if(p.kind==='me')sfx('sel');
    }else if(type==='pointermove'){
      const d=drags.get(id);if(!d)return;if(!canAct(d.p)){drags.delete(id);return}
      const q=d.p.L.pc[d.i],delta=(q.h?x-d.x0:y-d.y0)/d.cs;if(Math.abs(delta)>.15)d.mv=true;
      d.p.dp[d.i]=clamp(d.s+delta,d.a,d.b);
    }else{
      const d=drags.get(id);if(!d)return;drags.delete(id);if(!canAct(d.p))return;
      const x2=clamp(Math.round(d.p.dp[d.i]),d.a,d.b);setPos(d.p,d.i,x2,false);
    }
  },
  sfx(k,a){
    if(k==='slide')tone(420+(a|0)*40,.07,'triangle',.04,0,1.25);
    else if(k==='bump')tone(150,.08,'sine',.07,0,.7);
    else if(k==='sel')tone(880,.03,'triangle',.025);
    else if(k==='undo')tone(600,.07,'triangle',.035,0,.7);
    else if(k==='hint')[988,1319].forEach((f,i)=>tone(f,.09,'sine',.04,i*.06));
    else if(k==='solve'){[523,659,784,1047].forEach((f,i)=>tone(f,.12,'triangle',.05,i*.07));for(let i=0;i<(a|0);i++)tone(1319+i*200,.12,'sine',.035,.35+i*.12)}
  },
  dbg:{
    get B(){return B},LV,band,genLevel,solveCheck,raceD,
    /* generator over many seeds: [{seed,d,par,lo,hi,ok,check,ms,tries,pieces,walls}] */
    bench(seeds,ds){const out=[];for(const d of ds)for(const s of seeds){const t0=performance.now(),L=genLevel(s,d),ms=performance.now()-t0,[lo,hi]=band(d);
      out.push({seed:s,d,par:L.par,lo,hi,ok:L.par>=lo&&L.par<=hi,check:solveCheck(L),ms:Math.round(ms),tries:L.tries,pieces:L.pc.length,walls:L.wall.length})}return out},
    /* plays the optimal line for a local player right away (tests) */
    solve(id){const p=B.get(id||localIds[0]);if(!p||!canAct(p))return-1;let n=0;while(canAct(p)&&n<99){const m=bestMove(p);if(!m)break;setPos(p,m[0],m[1],false);n++}return n},
    state(){return[...B.values()].map(p=>({id:p.id,kind:p.kind,lv:p.lv,d:p.d,mv:p.mv,tm:p.tm,st:p.st,par:p.L?p.L.par:null,pos:p.pos&&p.pos.join(''),exit:p.exitT>=0}))},
    hint(id){const p=B.get(id||localIds[0]);hint(p);return p.hintMv},
    arrow(id,dx,dy){arrow(B.get(id||localIds[0]),dx,dy)}
  }
};

/* ---- drawing ---- */
function shade(hex,f){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const m=f<0?0:255,k=Math.abs(f);r=Math.round(r+(m-r)*k);g=Math.round(g+(m-g)*k);b=Math.round(b+(m-b)*k);return'rgb('+r+','+g+','+b+')'}
function drawBoard(g,p,v,t){
  const{x,y,cs,mini}=v,L=p.L,P=PAL[p.slot%4],fr=cs*.22,S=cs*6;
  g.save();
  // header
  const me=p.kind==='me',demo=p.kind==='demo',nm=mode==='solo'||demo?'':nameOf(p.id)+(me&&mode==='net'?' (tu)':'');
  g.textBaseline='bottom';
  if(demo){}
  else if(mini){g.font=`700 ${Math.max(12,Math.min(15,cs*.5))}px Fredoka,sans-serif`;g.textAlign='left';g.fillStyle=P.b;g.fillText(nm,x-fr,y-fr-3);
    g.textAlign='right';g.fillStyle='#ffd84a';g.fillText(done(p)?'arrivato':p.lv+'/'+M.N,x+S+fr,y-fr-3)}
  else{
    /* two lines: name or level with the stars, then level and moves against par */
    const fz=v.fz,wd=S+fr*2,x0=x-fr,y2=y-fr-5,y1=y2-fz*1.12;
    const lvTxt=mode==='solo'?'Livello '+p.d:(done(p)?'Arrivato!':'Livello '+(p.lv+1)+' di '+M.N);
    const fit=(txt,w,sz,wt)=>{g.font=`${wt} ${sz}px Fredoka,sans-serif`;const m=g.measureText(txt).width;if(m>w){sz*=w/m;g.font=`${wt} ${sz}px Fredoka,sans-serif`}return sz};
    g.textAlign='left';fit(nm||lvTxt,wd*.62,fz*1.05,700);g.fillStyle=nm?P.b:'#fff6fb';g.fillText(nm||lvTxt,x0,y1);
    if(L){
      if(p.exitT<0&&!done(p)){const extra=Math.max(2,Math.ceil(L.par*.35));let s=p.mv<=L.par?3:p.mv<=L.par+extra?2:1;if(mode==='solo')s=Math.max(1,s-p.hints);
        g.font=`700 ${fz}px Fredoka,sans-serif`;g.textAlign='right';g.fillStyle='rgba(207,195,230,.35)';g.fillText('★'.repeat(3-s),x0+wd,y1);g.fillStyle='#ffd84a';g.fillText('★'.repeat(s),x0+wd-g.measureText('★'.repeat(3-s)).width,y1)}
      const mvT='Mosse '+p.mv+' · par '+L.par,left=nm?lvTxt:'';
      g.font=`600 ${fz*.85}px Fredoka,sans-serif`;const wl=left?g.measureText(left).width:0,wm=g.measureText(mvT).width,k=Math.min(1,(wd-10)/(wl+wm+10));
      g.font=`600 ${fz*.85*k}px Fredoka,sans-serif`;if(left){g.textAlign='left';g.fillStyle='#fff6fb';g.fillText(left,x0,y2)}
      g.textAlign='right';g.fillStyle='#cfc3e6';g.fillText(mvT,x0+wd,y2)}
  }
  // frame and floor
  g.fillStyle='rgba(0,0,0,.25)';rr(g,x-fr,y-fr+cs*.12,S+fr*2,S+fr*2,cs*.45);g.fill();
  g.fillStyle=me||mode!=='net'?'#cfc3e6':'#9d8fc0';rr(g,x-fr,y-fr,S+fr*2,S+fr*2,cs*.45);g.fill();
  g.fillStyle='#3d2563';rr(g,x,y,S,S,cs*.28);g.fill();
  for(let r=0;r<6;r++)for(let c=0;c<6;c++){g.fillStyle=(r+c)&1?'#46306e':'#4d3578';rr(g,x+c*cs+cs*.05,y+r*cs+cs*.05,cs*.9,cs*.9,cs*.18);g.fill()}
  // exit lane: a gap in the frame with chevrons
  const ey=y+EXR*cs;g.fillStyle='#3d2563';g.fillRect(x+S-2,ey+cs*.06,fr+4,cs*.88);
  g.fillStyle='#ff8cc0';rr(g,x+S+fr-cs*.06,ey-cs*.08,cs*.14,cs*.16,cs*.05);g.fill();rr(g,x+S+fr-cs*.06,ey+cs*.92,cs*.14,cs*.16,cs*.05);g.fill();
  if(!mini){g.strokeStyle='#ffd84a';g.lineWidth=Math.max(2,cs*.07);g.lineCap='round';g.lineJoin='round';
    for(let k=0;k<2;k++){const ax=x+S+fr+cs*(.18+k*.22)+Math.sin(t*4)*cs*.04;g.globalAlpha=.55+.45*k;g.beginPath();g.moveTo(ax,ey+cs*.32);g.lineTo(ax+cs*.14,ey+cs*.5);g.lineTo(ax,ey+cs*.68);g.stroke()}g.globalAlpha=1}
  if(!L){bigText(g,'Preparo il livello…',x+S/2,y+S/2,Math.max(13,cs*.42),'#e8d8ff');g.restore();return}
  // fixed sweets
  for(const w of L.wall){const wx=x+(w%6)*cs,wy=y+Math.floor(w/6)*cs;drawPost(g,wx+cs/2,wy+cs/2,cs)}
  // hint ghost
  if(p.hintMv&&p.exitT<0&&!mini){const q=L.pc[p.hintMv.i],gx=q.h?p.hintMv.x:q.f,gy=q.h?q.f:p.hintMv.x,w=q.h?q.len:1,h=q.h?1:q.len;
    g.globalAlpha=.55+.3*Math.sin(t*6);g.strokeStyle='#fff6fb';g.lineWidth=Math.max(2,cs*.07);g.setLineDash([cs*.16,cs*.12]);rr(g,x+gx*cs+cs*.1,y+gy*cs+cs*.1,w*cs-cs*.2,h*cs-cs*.2,cs*.3);g.stroke();g.setLineDash([]);g.globalAlpha=1}
  // pieces
  g.save();g.beginPath();g.rect(x-fr,y-fr,S+fr*2+(p.exitT>=0?W:0),S+fr*2);g.clip();
  for(let i=L.pc.length-1;i>=0;i--){const q=L.pc[i];let a=p.dp[i];if(p.bump&&p.bump.i===i)a+=p.bump.dir*Math.sin(p.bump.t/.18*Math.PI)*.08;
    const px=x+(q.h?a:q.f)*cs,py=y+(q.h?q.f:a)*cs,w=(q.h?q.len:1)*cs,h=(q.h?1:q.len)*cs;
    if(i===0&&p.exitT>=0)g.globalAlpha=Math.max(0,1-(p.exitT-.4)*1.6);
    drawPiece(g,i,q,px,py,w,h,cs,t,p);g.globalAlpha=1;
    if(me&&i===p.sel&&p.exitT<0&&live()){g.strokeStyle='#ffd84a';g.lineWidth=Math.max(2.5,cs*.09);rr(g,px+cs*.03,py+cs*.03,w-cs*.06,h-cs*.06,cs*.32);g.stroke()}}
  g.restore();
  if(p.hintMv&&p.exitT<0&&!mini){const q=L.pc[p.hintMv.i],dir=Math.sign(p.hintMv.x-p.pos[p.hintMv.i]),[cx0,cy0]=center(p,p.hintMv.i);const ax=x+cx0*cs,ay=y+cy0*cs;
    g.fillStyle='#fff6fb';g.save();g.translate(ax,ay);g.rotate(q.h?(dir>0?0:Math.PI):(dir>0?Math.PI/2:-Math.PI/2));g.beginPath();g.moveTo(cs*.22,0);g.lineTo(-cs*.08,-cs*.18);g.lineTo(-cs*.08,cs*.18);g.closePath();g.fill();g.restore()}
  // footer and banners
  if(!mini){
    const fz=Math.max(11,v.fz*.7);g.font=`500 ${fz}px Fredoka,sans-serif`;g.textAlign='center';g.textBaseline='top';g.fillStyle='#cfc3e6';
    let ft='';
    if(me){if(mode!=='solo'&&p.hcd>0)ft='Aiuto di nuovo tra '+Math.ceil(p.hcd)+' s';else if(p.hintMv)ft=mode==='solo'?'Aiuto: ogni aiuto toglie una stella':'Aiuto: segui la freccia';
      else if(coarse)ft='';
      else if(mode==='local')ft=p===B.get(localIds[0])?'WASD · Q E scegli · Z annulla · R da capo · F aiuto':'frecce · Invio scegli · ⌫ annulla · Canc da capo · - aiuto';
      else if(!coarse)ft='frecce o WASD · Tab, Q, E scegli · Z annulla · R da capo · H aiuto'}
    else if(p.kind==='bot')ft='il bot ci pensa…';
    if(ft)g.fillText(ft,x+S/2,y+S+fr+5);
  }
  if(p.exitT>=.35&&p.exitT<1.5&&!done(p)){const k=Math.min(1,(p.exitT-.35)*4);bigText(g,'★'.repeat(p.stars)+'☆'.repeat(3-p.stars),x+S/2,y+S*.42,cs*(mini?.9:1.1)*k,'#ffd84a');
    if(!mini)bigText(g,p.mv+' mosse',x+S/2,y+S*.62,cs*.45*k,'#fff6fb')}
  if(done(p)){g.fillStyle='rgba(43,24,70,.55)';rr(g,x,y,S,S,cs*.28);g.fill();bigText(g,'Arrivato!',x+S/2,y+S*.45,Math.max(14,cs*(mini?.7:.9)),P.b)}
  else if(p.exitT>=1.4&&!p.L)bigText(g,'Preparo il livello…',x+S/2,y+S/2,cs*.42,'#e8d8ff');
  g.restore();
}
function drawPost(g,cx,cy,cs){
  g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(cx,cy+cs*.3,cs*.32,cs*.1,0,0,7);g.fill();
  const gr=g.createLinearGradient(cx-cs*.3,0,cx+cs*.3,0);gr.addColorStop(0,'#fff6fb');gr.addColorStop(1,'#d9c8ff');
  g.fillStyle=gr;rr(g,cx-cs*.22,cy-cs*.3,cs*.44,cs*.6,cs*.2);g.fill();
  g.strokeStyle='#ff8cc0';g.lineWidth=cs*.08;for(let k=0;k<3;k++){g.beginPath();g.moveTo(cx-cs*.2,cy-cs*.14+k*cs*.17);g.lineTo(cx+cs*.2,cy-cs*.24+k*cs*.17);g.stroke()}
  g.strokeStyle='rgba(43,24,70,.5)';g.lineWidth=Math.max(1,cs*.04);rr(g,cx-cs*.22,cy-cs*.3,cs*.44,cs*.6,cs*.2);g.stroke();
}
function drawPiece(g,i,q,px,py,w,h,cs,t,p){
  const m=cs*.07,x=px+m,y=py+m,ww=w-m*2,hh=h-m*2,r=cs*.3;
  const col=i===0?'#ff8cc0':COLS[(i*3+q.len)%COLS.length];
  g.fillStyle='rgba(0,0,0,.28)';rr(g,x,y+cs*.07,ww,hh,r);g.fill();
  const gr=q.h?g.createLinearGradient(0,y,0,y+hh):g.createLinearGradient(x,0,x+ww,0);gr.addColorStop(0,shade(col,.35));gr.addColorStop(.55,col);gr.addColorStop(1,shade(col,-.15));
  g.fillStyle=gr;rr(g,x,y,ww,hh,r);g.fill();
  g.save();rr(g,x,y,ww,hh,r);g.clip();
  if(i===0){
    // the mochi car: windows on top, wheels peeking at the sides, face looking at the exit
    g.fillStyle='rgba(255,255,255,.45)';rr(g,x+ww*.12,y+hh*.12,ww*.3,hh*.26,hh*.1);g.fill();
    g.fillStyle='#2b1846';for(const k of[.25,.75]){rr(g,x+ww*k-cs*.16,y-cs*.04,cs*.32,cs*.12,cs*.05);g.fill();rr(g,x+ww*k-cs*.16,y+hh-cs*.08,cs*.32,cs*.12,cs*.05);g.fill()}
  }else if(q.len===3){
    g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=cs*.1;
    for(let k=-1;k<=q.len*2;k++){const o=k*cs*.5;g.beginPath();if(q.h){g.moveTo(x+o,y+hh);g.lineTo(x+o+cs*.35,y)}else{g.moveTo(x,y+o+cs*.35);g.lineTo(x+ww,y+o)}g.stroke()}
  }else{
    g.fillStyle='rgba(255,255,255,.55)';const sp=[[.2,.3],[.7,.25],[.45,.7],[.85,.75],[.15,.8]];
    for(const[a,b]of sp){const sx=x+(q.h?a*ww:b*ww),sy=y+(q.h?b*hh:a*hh);rr(g,sx-cs*.05,sy-cs*.02,cs*.1,cs*.04,cs*.02);g.fill()}
  }
  g.restore();
  g.strokeStyle='rgba(43,24,70,.55)';g.lineWidth=Math.max(1,cs*.045);rr(g,x,y,ww,hh,r);g.stroke();
  // faces: the car is awake and looks to the exit, the sweets doze until you pick them
  const fr_=cs*.34,blink=((t+i*.61)%4.3)<.12;
  if(i===0)face(g,x+ww*.68,y+hh*.55,fr_*1.05,blink||(p&&p.exitT>=0)?1:0,1);
  else{const awake=p&&p.sel===i&&p.kind==='me';face(g,q.h?x+ww*.5:x+ww*.5,q.h?y+hh*.55:y+hh*.5,fr_*.85,awake&&!blink?0:1,0)}
}
let demoT=null;
function drawDemo(g,t){
  if(!demoT){const L=genLevel(4242,6);demoT={id:'demo',slot:0,kind:'demo',L,pos:L.st.slice(),dp:L.st.slice(),sel:-1,exitT:-1,lv:0,d:6,mv:0,hist:[],hints:0,hcd:0}}
  const v=fitBoard(10,10,W-20,H-20,true);drawBoard(g,demoT,v,t);
}
