/* ======================================================================================================
   KWSoko: a little mochi pushes jelly boxes onto heart spots in a pastel warehouse. One box at a time, never pull.
   Levels come from the match seed and the level number (same sequence for everybody):
   1. a room is carved from a grid (a few overlapping rectangles plus pillars, always connected);
   2. the boxes start on the hearts and are scattered with reverse "pull" moves (so the level is solvable);
   3. an A* solver on box positions (cost = moves, dead squares and 2x2 freezes pruned) checks it within a node
      budget and gives the par; levels with too few pushes are thrown away.
   Solo is endless with a record; two players and online play are a race on the same levels.
   ====================================================================================================== */
const DCH='urdl',RACE_N=5,RACE_MS=360000,BUDGET=12000;
function mul(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hsh(a,b){let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+0x632be5ab,0xc2b2ae35);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;h=Math.imul(h,0x297a2d39);h^=h>>>15;return h>>>0}
const ri=(R,n)=>Math.floor(R()*n);
/* difficulty by level number (0 based): boxes 1 -> 5, then the room grows and the pushes needed go up */
function diffOf(li){
  const nb=li<2?1:li<5?2:li<9?3:li<14?4:5,k=li-[0,0,2,5,9,14][nb],late=Math.max(0,li-14);
  const iw=[0,5,6,6,7,7][nb]+(nb<5?Math.min(1,k>>1):Math.min(2,late/5|0)),ih=[0,4,5,6,6,7][nb]+(nb<5?0:Math.min(1,late/8|0));
  const minP=[0,4,8,12,15,19][nb]+(nb<5?k:Math.min(12,late*.6|0));
  return{nb,iw,ih,minP,steps:40+nb*30};
}
/* ---------- grid helpers ---------- */
function connected(f,W){let s=-1,n=0;for(let i=0;i<f.length;i++)if(f[i]){n++;if(s<0)s=i}if(s<0)return false;
  const seen=new Uint8Array(f.length),st=[s];seen[s]=1;let c=1;
  while(st.length){const x=st.pop();for(const o of[-W,1,W,-1]){const y=x+o;if(f[y]&&!seen[y]){seen[y]=1;c++;st.push(y)}}}return c===n}
function makeRoom(R,iw,ih){
  const W=iw+2,H=ih+2,f=new Uint8Array(W*H);
  const carve=(x,y,w,h)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)f[j*W+i]=1};
  const over=(x,y,w,h)=>{for(let j=y;j<y+h;j++)for(let i=x;i<x+w;i++)if(f[j*W+i])return true;return false};
  const mw=Math.max(3,Math.round(iw*(.5+R()*.4))),mh=Math.max(3,Math.round(ih*(.5+R()*.4)));
  carve(1+ri(R,iw-mw+1),1+ri(R,ih-mh+1),mw,mh);
  const nr=2+ri(R,3);
  for(let k=0,p=0;k<30&&p<nr;k++){const w=2+ri(R,iw-2),h=2+ri(R,ih-2),x=1+ri(R,iw-w+1),y=1+ri(R,ih-h+1);if(over(x,y,w,h)){carve(x,y,w,h);p++}}
  let fl=0;for(const v of f)fl+=v;
  const np=Math.round(fl*(.05+R()*.08));
  for(let k=0,p=0;k<np*8&&p<np;k++){const c=W+1+ri(R,W*H-2*W-2);if(!f[c])continue;f[c]=0;if(connected(f,W))p++;else f[c]=1}
  return{W,H,f};
}
function mkLv(W,H,f,goals){
  const N=W*H,gm=new Uint8Array(N),dg=new Int16Array(N).fill(-1),OFF=[-W,1,W,-1];
  for(const c of goals){gm[c]=1;dg[c]=0}
  // push distance to the nearest heart, ignoring other boxes; -1 = dead square (a box there can never reach a heart)
  const q=goals.slice();
  for(let h=0;h<q.length;h++){const x=q[h];for(const o of OFF){const y=x+o;if(f[y]&&f[y+o]&&dg[y]<0){dg[y]=dg[x]+1;q.push(y)}}}
  const dgi=goals.map(gc=>{const t=new Int16Array(N).fill(-1),q=[gc];t[gc]=0;for(let h=0;h<q.length;h++){const x=q[h];for(const o of OFF){const y=x+o;if(f[y]&&f[y+o]&&t[y]<0){t[y]=t[x]+1;q.push(y)}}}return t});
  return{W,H,f,g:goals,gm,dg,dgi,OFF,nb:goals.length};
}
function bfs(lv,occ,p){
  const N=lv.W*lv.H,d=new Int16Array(N).fill(-1),pv=new Int8Array(N),q=new Int16Array(N),f=lv.f,O=lv.OFF;let h=0,t=0;d[p]=0;q[t++]=p;
  while(h<t){const x=q[h++];for(let k=0;k<4;k++){const y=x+O[k];if(f[y]&&!occ[y]&&d[y]<0){d[y]=d[x]+1;pv[y]=k;q[t++]=y}}}
  return{d,pv};
}
function occOf(lv,bx){const o=new Uint8Array(lv.W*lv.H);for(const b of bx)o[b]=1;return o}
function pathTo(lv,bx,from,to){const{d,pv}=bfs(lv,occOf(lv,bx),from);if(d[to]<0)return null;let s='';for(let x=to;x!==from;x-=lv.OFF[pv[x]])s=DCH[pv[x]]+s;return s}
/* reverse play: from the solved state the mochi PULLS boxes (player beside a box steps away, the box follows).
   Every state reached this way can be solved by pushing back. Keeps the most scattered state seen. */
function scatter(R,lv,steps){
  const N=lv.W*lv.H,occ=occOf(lv,lv.g),bx=lv.g.slice(),fl=[];
  for(let i=0;i<N;i++)if(lv.f[i]&&!occ[i])fl.push(i);
  if(!fl.length)return null;
  let p=fl[ri(R,fl.length)],lb=-1,ld=-1,best=null,bs=0;const hist=[];
  for(let s=0;s<steps;s++){
    const{d}=bfs(lv,occ,p),opts=[];
    for(let i=0;i<bx.length;i++)for(let k=0;k<4;k++){const o=lv.OFF[k],a=bx[i]+o,b=a+o;if(d[a]>=0&&lv.f[b]&&!occ[b])opts.push(i*4+k)}
    if(!opts.length)break;
    let c=opts[ri(R,opts.length)];
    const far=opts.filter(c=>{const i=c>>2,o=lv.OFF[c&3];return lv.dg[bx[i]+o]>lv.dg[bx[i]]});
    if(far.length&&R()<.6)c=far[ri(R,far.length)];
    if(lb>=0&&opts.includes(lb*4+ld)&&R()<.5)c=lb*4+ld;
    const i=c>>2,k=c&3,o=lv.OFF[k];occ[bx[i]]=0;bx[i]+=o;occ[bx[i]]=1;p=bx[i]+o;lb=i;ld=k;hist.push(c);
    let sc=0;for(const b of bx)sc+=lv.dg[b]+(lv.gm[b]?0:3);
    if(sc>bs){bs=sc;best={bx:bx.slice(),p,n:hist.length}}
  }
  if(best)best.hist=hist.slice(0,best.n);
  return best;
}
/* the pulls played backwards are pushes: a (longer) solution that always exists */
function walkSol(lv,sc,p0){
  const cur=sc.bx.slice();let p=p0,s='';
  for(let j=sc.hist.length-1;j>=0;j--){const i=sc.hist[j]>>2,k=sc.hist[j]&3,o=lv.OFF[k],c1=cur[i],w=pathTo(lv,cur,p,c1+o);if(w==null)return null;s+=w+DCH[(k+2)%4];cur[i]=c1-o;p=c1}
  return s;
}
/* forward solver: A* on pushes over (box set, player area), h = cheapest box-to-heart matching (exact per-heart push
   distances; no matching = deadlock). Dead squares and 2x2 freezes are pruned. Among equal pushes it keeps the line
   with fewer moves. Returns the move string (u r d l), or null past the node budget. */
function solve(lv,bx0,p0,budget){
  const W=lv.W,N=W*lv.H,f=lv.f,dg=lv.dg,gm=lv.gm,O=lv.OFF,nb=bx0.length,occ=new Uint8Array(N),D=lv.dgi,FULL=(1<<nb)-1;
  const NB=[],NP=[],NG=[],NV=[],NA=[],NM=[],NK=[],hp=[],hk=[],closed=new Map();
  const dp=new Float64Array(1<<nb),pc=new Uint8Array(1<<nb);for(let m=1;m<=FULL;m++)pc[m]=pc[m>>1]+(m&1);
  const hOf=b=>{dp.fill(1e9);dp[0]=0;for(let m=0;m<FULL;m++){const v=dp[m];if(v>=1e9)continue;const c0=b[pc[m]];for(let j=0;j<nb;j++){if(m>>j&1)continue;const c=D[j][c0];if(c<0)continue;const n=m|1<<j;if(v+c<dp[n])dp[n]=v+c}}return dp[FULL]};
  const st=new Int32Array(N),qq=new Int16Array(N);let stamp=0;
  const norm=p=>{stamp++;let h=0,t=0,mn=p;st[p]=stamp;qq[t++]=p;while(h<t){const x=qq[h++];if(x<mn)mn=x;for(let k=0;k<4;k++){const y=x+O[k];if(f[y]&&!occ[y]&&st[y]!==stamp){st[y]=stamp;qq[t++]=y}}}return mn};
  const key=(b,p)=>String.fromCharCode.apply(null,b)+String.fromCharCode(p);
  const push=(id,pr)=>{let i=hp.length;hp.push(pr);hk.push(id);while(i){const j=(i-1)>>1;if(hp[j]<=pr)break;hp[i]=hp[j];hk[i]=hk[j];i=j}hp[i]=pr;hk[i]=id};
  const pop=()=>{const top=hk[0],lp=hp.pop(),lk=hk.pop();if(hp.length){let i=0;const n=hp.length;for(;;){let c=2*i+1;if(c>=n)break;if(c+1<n&&hp[c+1]<hp[c])c++;if(hp[c]>=lp)break;hp[i]=hp[c];hk[i]=hk[c];i=c}hp[i]=lp;hk[i]=lk}return top};
  const frozen=c=>{for(const t of[c,c-1,c-W,c-W-1]){let all=true,bad=false;for(const x of[t,t+1,t+W,t+W+1]){if(!f[x])continue;if(occ[x]){if(!gm[x])bad=true}else{all=false;break}}if(all&&bad)return true}return false};
  const pri=(g,h,mv)=>(g+h)*1e7-g*1e4+Math.min(mv,9999);
  const b0=bx0.slice().sort((a,b)=>a-b);for(const c of b0)occ[c]=1;const k0=key(b0,norm(p0));for(const c of b0)occ[c]=0;
  const h0=hOf(b0);if(h0>=1e9)return null;
  NB.push(b0);NP.push(p0);NG.push(0);NV.push(0);NA.push(-1);NM.push(-1);NK.push(k0);closed.set(k0,[0,0]);push(0,pri(0,h0,0));
  let exp=0;solve.exp=0;
  while(hk.length){
    const id=pop(),b=NB[id],g=NG[id],cl=closed.get(NK[id]);
    if(cl[0]<g||(cl[0]===g&&cl[1]<NV[id]))continue;
    let done=true;for(const c of b)if(!gm[c]){done=false;break}
    if(done){
      const ch=[];for(let x=id;NA[x]>=0;x=NA[x])ch.push(NM[x]);ch.reverse();
      const cur=bx0.slice();let p=p0,s='';
      for(const m of ch){const bc=m>>2,k=m&3,i=cur.indexOf(bc);s+=pathTo(lv,cur,p,bc-O[k])+DCH[k];cur[i]=bc+O[k];p=bc}
      solve.exp=exp;return{sol:s,pushes:ch.length,exp};
    }
    if(++exp>budget){solve.exp=exp;return null}
    for(const c of b)occ[c]=1;
    const{d}=bfs(lv,occ,NP[id]);
    for(let i=0;i<nb;i++){const bc=b[i];
      for(let k=0;k<4;k++){const o=O[k],pp=bc-o,nc=bc+o;
        if(d[pp]<0||!f[nc]||occ[nc]||dg[nc]<0)continue;
        occ[bc]=0;occ[nc]=1;
        if(frozen(nc)){occ[nc]=0;occ[bc]=1;continue}
        const b2=b.slice();b2[i]=nc;b2.sort((x,y)=>x-y);
        const k2=key(b2,norm(bc));occ[nc]=0;occ[bc]=1;
        const g2=g+1,mv=NV[id]+d[pp]+1,old=closed.get(k2);
        if(old&&(old[0]<g2||(old[0]===g2&&old[1]<=mv)))continue;
        const h2=hOf(b2);if(h2>=1e9)continue;
        closed.set(k2,[g2,mv]);
        const nid=NB.length;NB.push(b2);NP.push(bc);NG.push(g2);NV.push(mv);NA.push(id);NM.push(bc*4+k);NK.push(k2);
        push(nid,pri(g2,h2,mv));
      }}
    for(const c of b)occ[c]=0;
  }
  return null;
}
function genLevel(seed,li){
  const D=diffOf(li);let fb=null,wfb=null,left=20000;
  for(let tr=0;tr<30;tr++){
    if(left<=0&&(fb||wfb))break;
    const R=mul(hsh(seed,li*1009+tr)|0),rm=makeRoom(R,D.iw,D.ih),fl=[];
    for(let i=0;i<rm.f.length;i++)if(rm.f[i])fl.push(i);
    if(fl.length<D.nb*3+6)continue;
    const goals=[];while(goals.length<D.nb){const c=fl[ri(R,fl.length)];if(!goals.includes(c))goals.push(c)}
    const lv=mkLv(rm.W,rm.H,rm.f,goals);
    // three reverse walks on the same room; keep the one whose solution needs the most pushes
    let bs=null;
    for(let w=0;w<3;w++){
      const sc=scatter(R,lv,D.steps);if(!sc)continue;
      let on=0;for(const b of sc.bx)if(lv.gm[b])on++;
      if(on>(D.nb>=4?1:0))continue;
      const{d}=bfs(lv,occOf(lv,sc.bx),sc.p),pa=[];for(let i=0;i<d.length;i++)if(d[i]>=0)pa.push(i);
      const p0=pa[ri(R,pa.length)];
      if(left>0){const r=solve(lv,sc.bx,p0,Math.min(BUDGET,left));left-=solve.exp;
        if(r){if(r.pushes>0&&(!bs||r.pushes>bs.pushes||(r.pushes===bs.pushes&&r.sol.length>bs.sol.length)))bs={b0:sc.bx,p0,sol:r.sol,pushes:r.pushes,exp:r.exp};if(bs&&bs.pushes>=D.minP+3)break;continue}}
      // the solver gave up (a hard one) or the budget is spent: keep the walk's own solution as a last resort
      if(!wfb||sc.hist.length>wfb.pushes){const ws=walkSol(lv,sc,p0);if(ws)wfb=Object.assign(mkLv(lv.W,lv.H,lv.f,lv.g),{b0:sc.bx,p0,sol:ws,par:ws.length,pushes:sc.hist.length,exp:-1,li,tries:tr,th:hsh(seed,li)%THEMES.length})}
    }
    if(!bs)continue;const s=bs;
    Object.assign(lv,{b0:s.b0,p0:s.p0,sol:s.sol,par:s.sol.length,pushes:s.pushes,exp:s.exp,li,tries:tr,th:hsh(seed,li)%THEMES.length});
    if(s.pushes>=D.minP)return lv;
    if(!fb||s.pushes>fb.pushes)fb=lv;
  }
  if(!fb&&wfb)return wfb;
  if(fb)return fb;
  // never seen in tests: a one-box corridor that is solvable by construction
  const f=new Uint8Array(21);for(let i=8;i<13;i++)f[i]=1;
  return Object.assign(mkLv(7,3,f,[11]),{b0:[9],p0:8,sol:'rr',par:2,pushes:2,exp:0,li,tries:-1,th:0});
}
const LV=new Map();
function getLevel(li){const k=(M.seed|0)+':'+li;let l=LV.get(k);if(!l){if(LV.size>80)LV.clear();l=genLevel(M.seed|0,li);LV.set(k,l)}return l}
function pregen(li){const sd=M.seed;setTimeout(()=>{if(M&&M.sl.length&&M.seed===sd)getLevel(li)},400)}
/* ---------- look ---------- */
const THEMES=[['#ffb3d1','#ffd6ea','#e58ab0'],['#a6e8ca','#d2f9e9','#6fc4a0'],['#9fd3ff','#d8efff','#6fa9db'],['#cfc3e6','#e8d8ff','#a896c8'],['#ffe08a','#fff3bd','#d9b85a']];
const BOXC=[['#ff8cc0','#ffd6ea','#d1609a'],['#7cc8ff','#d8efff','#3f8fcf'],['#6fe0b0','#d2f9e9','#36a878'],['#ffd84a','#fff3bd','#d9a800'],['#c9a8ff','#efe6ff','#9a7fd6']];
/* ---------- players ---------- */
const E=new Map();
const inp={hold:null};
let best=store.get('kwsoko-best',{l:0,m:0});if(!best||typeof best!=='object')best={l:0,m:0};
function newE(id,i){const e={id,slot:i,kind:kindOf(id),li:-1,lv:null,bx:[],p:0,mv:0,hist:[],cl:0,tm:0,ft:0,lt:0,done:0,dt:0,fin:0,q:'',qt:0,vp:null,vb:[],face:1,sq:0,bump:0,bd:0,iv:.45+Math.random()*.3,bt:0,pi:0};load(e,0);return e}
function cxy(lv,c){return[c%lv.W,(c/lv.W)|0]}
function load(e,li){
  e.li=li;e.lv=getLevel(li);e.bx=e.lv.b0.slice();e.p=e.lv.p0;e.mv=0;e.hist=[];e.done=0;e.q='';e.pi=0;e.plan=e.lv.sol;
  e.bt=1.4+e.lv.nb*1.5+Math.random();snap(e);
  if(e.kind!=='remote')pregen(li+1);
}
function snap(e){const[x,y]=cxy(e.lv,e.p);e.vp={x,y};e.vb=e.bx.map(c=>{const[a,b]=cxy(e.lv,c);return{x:a,y:b}})}
function solved(e){for(const b of e.bx)if(!e.lv.gm[b])return false;return true}
function canAct(e){return e&&e.kind!=='remote'&&live()&&!e.done&&!e.fin}
function step(e,k){
  if(!canAct(e))return false;
  const lv=e.lv,o=lv.OFF[k],t=e.p+o;e.face=k===3?-1:k===1?1:e.face;
  if(!lv.f[t]){e.bump=.18;e.bd=k;if(e.kind==='me')sfx('bump');return false}
  const bi=e.bx.indexOf(t);
  if(bi>=0){const t2=t+o;if(!lv.f[t2]||e.bx.includes(t2)){e.bump=.18;e.bd=k;if(e.kind==='me')sfx('bump');return false}}
  if(e.hist.length>3000)e.hist.shift();
  e.hist.push({bx:e.bx.slice(),p:e.p,mv:e.mv});
  if(bi>=0){e.bx[bi]=t+o;if(e.kind==='me')sfx(lv.gm[t+o]?'goal':'push')}else if(e.kind==='me')sfx('step');
  e.p=t;e.mv++;e.sq=1;
  if(solved(e))complete(e);
  return true;
}
function undo(e){if(!canAct(e)||!e.hist.length)return;const h=e.hist.pop();e.bx=h.bx;e.p=h.p;e.mv=h.mv;e.q='';if(e.kind==='me')sfx('undo')}
function restart(e){if(!canAct(e)||(!e.mv&&!e.hist.length))return;e.hist.push({bx:e.bx.slice(),p:e.p,mv:e.mv});e.bx=e.lv.b0.slice();e.p=e.lv.p0;e.mv=0;e.q='';snap(e);if(e.kind==='me')sfx('restart')}
function complete(e){
  e.done=1;e.dt=1.3;e.q='';e.cl++;e.tm+=e.mv;e.lt=Math.max(1,Math.round(performance.now()-runAt));
  if(mode!=='solo'&&e.cl>=M.goalN)e.ft=e.lt;
  if(mode==='solo'&&(e.cl>best.l||(e.cl===best.l&&e.tm<best.m))){best={l:e.cl,m:e.tm};store.set('kwsoko-best',best)}
  if(e.kind==='me')sfx('clear',e.mv<=e.lv.par?1:0);
  const v=VIEWS.find(v=>v.e===e);if(v&&v.s){for(const b of e.bx){const[x,y]=cxy(e.lv,b);burst(v.bx+(x+.5)*v.s,v.by+(y+.5)*v.s,'#ff8cc0',10,180)}}
  if(mode==='net')publish(true);
}
/* bot: waits a moment (longer with more boxes), then plays the solver's line at its own pace */
function botTick(e,dt){
  e.bt-=dt;if(e.bt>0)return;
  const s=e.plan||e.lv.sol;if(e.pi>=s.length)return;
  step(e,DCH.indexOf(s[e.pi++]));e.bt=e.iv*(.6+Math.random()*.8);
}
/* ---------- views (computed in draw, used by the pointer) ---------- */
let VIEWS=[];
function layout(){
  const ids=M.sl.filter(id=>E.has(id));if(!ids.length)return[];
  if(mode==='solo'||ids.length===1)return[{e:E.get(ids[0]),x:0,y:0,w:W,h:H,big:1}];
  if(mode==='local'){const a=E.get(ids[0]),b=E.get(ids[1]);
    return W>=H*.95?[{e:a,x:0,y:0,w:W/2-3,h:H,big:1},{e:b,x:W/2+3,y:0,w:W/2-3,h:H,big:1}]:[{e:a,x:0,y:0,w:W,h:H/2-3,big:1},{e:b,x:0,y:H/2+3,w:W,h:H/2-3,big:1}]}
  const me=ids.includes(localIds[0])?localIds[0]:ids[0],ot=ids.filter(id=>id!==me),v=[];
  if(W>=H){const mw=clamp(W*.27,130,250),mh=Math.min(H/ot.length,H*.45);v.push({e:E.get(me),x:0,y:0,w:W-mw-6,h:H,big:1});ot.forEach((id,i)=>v.push({e:E.get(id),x:W-mw,y:i*mh,w:mw,h:mh-6}))}
  else{const mh=clamp(H*.24,110,190),mw=W/ot.length;v.push({e:E.get(me),x:0,y:0,w:W,h:H-mh-6,big:1});ot.forEach((id,i)=>v.push({e:E.get(id),x:i*mw,y:H-mh,w:mw-(i<ot.length-1?6:0),h:mh}))}
  return v;
}
function tsz(g,s,maxW,sz,wt=700){let z=sz;g.font=`${wt} ${z}px Fredoka,sans-serif`;while(z>9&&g.measureText(s).width>maxW){z-=1;g.font=`${wt} ${z}px Fredoka,sans-serif`}return z}
const mmss=ms=>{ms=Math.max(0,ms);const s=Math.ceil(ms/1000);return(s/60|0)+':'+String(s%60).padStart(2,'0')};
const race=()=>mode==='local'||mode==='net';
function timeLeft(){return M.ph==='run'||M.ph==='count'?M.dur-Math.max(0,performance.now()-runAt):M.dur}
const GAME={
  max:4,goal:1,bots:true,local:true,localBots:false,countMs:2000,endMs:2800,noRoundScore:true,
  fill(){return mode==='net'?3:mode==='local'?2:1},
  blurb:'Il mochi spinge le gelatine sui cuori del magazzino. Ne spinge una alla volta e non può tirarle: pensa prima di muoverti.',
  soloLabel:'Gioca da solo',localLabel:'Due sullo stesso PC',netLabel:'Gara in rete',
  hint:'Invio per giocare · Z annulla, R ricomincia · sul telefono scorri sul campo',
  pauseText:'Il mochi si siede su una gelatina e ti aspetta.',
  mInit(){return{seed:1,goalN:RACE_N,dur:RACE_MS,why:''}},
  reset(){E.clear();inp.hold=null;PT.clear()},
  roundInit(){M.seed=1+rnd(2147483646);M.goalN=RACE_N;M.dur=RACE_MS;M.why=''},
  onRound(){E.clear();inp.hold=null;M.sl.forEach((id,i)=>E.set(id,newE(id,i)));pregen(1)},
  director(now){
    if(mode==='solo')return null;
    if(mode==='net'&&!M.sl.some(id=>present(id)&&!id.startsWith('bot'))){M.why='';return{win:null,final:true,champ:'none'}}
    const es=M.sl.map(id=>E.get(id)).filter(e=>e&&present(e.id));
    const fin=es.filter(e=>e.cl>=M.goalN&&e.ft>0).sort((a,b)=>a.ft-b.ft);
    if(fin.length){M.why='goal';return{win:fin[0].id,final:true,champ:fin[0].id}}
    if(now-runAt>=M.dur){
      M.why='time';const r=es.slice().sort((a,b)=>(b.cl-a.cl)||(a.lt-b.lt));
      const w=r[0]&&r[0].cl>0&&!(r[1]&&r[1].cl===r[0].cl&&r[1].lt===r[0].lt)?r[0].id:null;
      return{win:w,final:true,champ:w||'none'};
    }
    return null;
  },
  update(dt,run){
    const a=1-Math.exp(-dt*22);
    for(const e of E.values()){
      if(e.lv){const[x,y]=cxy(e.lv,e.p);e.vp.x+=(x-e.vp.x)*a;e.vp.y+=(y-e.vp.y)*a;
        e.bx.forEach((c,i)=>{const[bx,by]=cxy(e.lv,c),v=e.vb[i]||(e.vb[i]={x:bx,y:by});v.x+=(bx-v.x)*a;v.y+=(by-v.y)*a})}
      e.sq=Math.max(0,e.sq-dt*6);e.bump=Math.max(0,e.bump-dt);
      if(e.kind==='remote')continue;
      if(e.done){e.dt-=dt;if(e.dt<=0){e.done=0;if(race()&&e.cl>=M.goalN)e.fin=1;else load(e,e.li+1);if(mode==='net')publish(true)}continue}
      if(!run)continue;
      if(e.kind==='bot'){botTick(e,dt);continue}
      if(e.q){e.qt-=dt;if(e.qt<=0){const k=DCH.indexOf(e.q[0]);e.q=e.q.slice(1);if(!step(e,k))e.q='';e.qt=.075}}
    }
    // held pad arrow repeats
    const h=inp.hold;if(h&&run){h.t-=dt;if(h.t<=0){step(E.get(localIds[0]),h.k);h.t=.14}}
  },
  draw(g,t){
    VIEWS=layout();
    if(!VIEWS.length){drawDemo(g,t);return}
    for(const v of VIEWS)drawView(g,v,t);
  },
  /* host hand-over: the new host takes the bots over from what their old host last published (level, boxes,
     mochi, counters) and solves on from that exact position; the old host just watches them again */
  hostChange(h){
    for(const e of E.values()){if(!e.id.startsWith('bot'))continue;
      if(!h){e.kind='remote';continue}
      if(e.kind!=='remote')continue;
      e.kind='bot';e.hist=[];e.q='';e.pi=0;e.bt=.5;
      if(e.done){if(race()&&e.cl>=M.goalN){e.done=0;e.fin=1}else e.dt=.8;continue}
      if(solved(e)){e.done=1;e.dt=.8;continue}
      const r=solve(e.lv,e.bx,e.p,BUDGET);
      if(r)e.plan=r.sol;else{e.bx=e.lv.b0.slice();e.p=e.lv.p0;e.mv=0;e.plan=e.lv.sol;snap(e)}
    }
  },
  mine(){return[...E.values()].filter(e=>e.kind!=='remote').map(e=>({i:e.id,r:M.rd,l:e.li,c:e.cl,t:e.tm,m:e.mv,f:e.ft,lt:e.lt,d:e.done||e.fin?1:0,b:e.bx.slice(0,8),p:e.p}))},
  apply(e,peer,fromHost){
    const x=E.get(e.i);if(!x||x.kind!=='remote'||e.r!==M.rd)return;
    if(String(e.i).startsWith('bot')?!fromHost:e.i!==peer)return;
    const li=num(e.l,0,999,0)|0;
    if(li!==x.li){x.li=li;x.lv=getLevel(li);x.bx=x.lv.b0.slice();x.p=x.lv.p0;snap(x)}
    const lv=x.lv,okc=c=>Number.isInteger(c)&&c>=0&&c<lv.f.length&&lv.f[c]===1;
    if(Array.isArray(e.b)&&e.b.length===lv.nb&&e.b.every(okc))x.bx=e.b.slice();
    if(okc(e.p)&&!x.bx.includes(e.p)){if(Math.abs(e.p-x.p)>0)x.face=(e.p-x.p)===1?1:(e.p-x.p)===-1?-1:x.face;x.p=e.p}
    const cl=num(e.c,0,999,0)|0;if(cl>x.cl&&x.kind==='remote'){const v=VIEWS.find(v=>v.e===x);if(v&&v.s)burst(v.bx+lv.W*v.s/2,v.by+lv.H*v.s/2,'#ffd84a',8,120)}
    x.cl=cl;x.tm=num(e.t,0,1e7,0)|0;x.mv=num(e.m,0,1e6,0)|0;x.ft=num(e.f,0,1e8,0);x.lt=num(e.lt,0,1e8,0);x.done=e.d?1:0;
  },
  adopt(m){M.seed=num(m.seed,1,2147483647,1)|0;M.goalN=num(m.goalN,1,50,RACE_N)|0;M.dur=num(m.dur,30000,3600000,RACE_MS);M.why=m.why==='time'||m.why==='goal'?m.why:''},
  scoreText(id){const e=E.get(id);const c=e?e.cl:0;return race()?c+'/'+M.goalN:String(c)},
  roundLine(){
    if(mode==='solo')return'Record: '+best.l+' livelli'+(best.l?' in '+best.m+' mosse':'');
    if(!M.sl.length)return'Livelli sempre nuovi, uguali per tutti.';
    return'Primo a '+M.goalN+' livelli, oppure chi ne ha di più allo scadere. '+(M.ph==='end'||M.ph==='over'?'Gara finita.':'Tempo: '+mmss(timeLeft()));
  },
  endText(){
    const w=M.win,me=w&&localIds.includes(w)&&mode==='net';
    if(M.why==='time')return w?'Tempo! '+(me?'Hai vinto':'Vince '+nameOf(w)):'Tempo! Pareggio';
    return w?(me?'Hai vinto!':nameOf(w)+' vince!'):'Fine gara';
  },
  overText(){
    const r=M.sl.map(id=>E.get(id)).filter(Boolean).sort((a,b)=>(b.cl-a.cl)||(a.lt-b.lt));
    const c=M.champ,t=c&&c!=='none'?(localIds.includes(c)&&mode==='net'?'Hai vinto!':'Vince '+nameOf(c)+'!'):'Pareggio';
    return[t,r.map(e=>nameOf(e.id)+': '+e.cl+(e.cl===1?' livello':' livelli')+', '+e.tm+' mosse').join(' · ')];
  },
  key(e,down){
    const L=mode==='local',c=e.code;
    const mv=L?{KeyW:[0,0],KeyD:[0,1],KeyS:[0,2],KeyA:[0,3],ArrowUp:[1,0],ArrowRight:[1,1],ArrowDown:[1,2],ArrowLeft:[1,3]}
              :{KeyW:[0,0],ArrowUp:[0,0],KeyD:[0,1],ArrowRight:[0,1],KeyS:[0,2],ArrowDown:[0,2],KeyA:[0,3],ArrowLeft:[0,3]};
    const un=L?{KeyQ:0,KeyZ:0,Enter:1,Backspace:1,Numpad0:1}:{KeyZ:0,KeyU:0,Backspace:0};
    const rs=L?{KeyE:0,KeyR:0,ShiftRight:1,Delete:1,NumpadDecimal:1}:{KeyR:0};
    if(mv[c]){if(down){const ent=E.get(localIds[mv[c][0]]);if(ent){ent.q='';step(ent,mv[c][1])}}return true}
    if(un[c]!==undefined){if(down)undo(E.get(localIds[un[c]]));return true}
    if(rs[c]!==undefined){if(down&&!e.repeat)restart(E.get(localIds[rs[c]]));return true}
    return false;
  },
  blur(){inp.hold=null;PT.clear()},
  pad(a,down){
    const e=E.get(localIds[0]),k='URDL'.indexOf(a);
    if(k>=0){if(down){if(e){e.q='';step(e,k)}inp.hold={k,t:.3}}else if(inp.hold&&inp.hold.k===k)inp.hold=null;return}
    if(!down)return;if(a==='Z')undo(e);else if(a==='X')restart(e);
  },
  pointer(t,x,y,ev){
    const id=ev.pointerId;
    if(t==='pointerdown'){const v=VIEWS.find(v=>x>=v.x&&x<v.x+v.w&&y>=v.y&&y<v.y+v.h);if(!v||!v.e||!localIds.includes(v.e.id)||!v.s)return;PT.set(id,{v,x0:x,y0:y,ax:x,ay:y,sw:0})}
    else if(t==='pointermove'){const d=PT.get(id);if(!d)return;const dx=x-d.ax,dy=y-d.ay,th=clamp(d.v.s*.75,16,44);
      if(Math.abs(dx)>th||Math.abs(dy)>th){const k=Math.abs(dx)>Math.abs(dy)?(dx>0?1:3):(dy>0?2:0);d.v.e.q='';step(d.v.e,k);d.ax=x;d.ay=y;d.sw=1}}
    else if(t==='pointerup'){const d=PT.get(id);PT.delete(id);if(!d||d.sw||Math.hypot(x-d.x0,y-d.y0)>14)return;tap(d.v,x,y)}
    else PT.delete(id);
  },
  sfx(k,a){
    if(k==='step')tone(700,.035,'triangle',.025);
    else if(k==='push')tone(300,.07,'square',.025,0,.8);
    else if(k==='goal'){tone(880,.09,'triangle',.05);tone(1320,.12,'triangle',.04,.06)}
    else if(k==='bump')tone(150,.08,'sine',.06);
    else if(k==='undo')tone(620,.06,'triangle',.03,0,.7);
    else if(k==='restart')tone(400,.18,'triangle',.04,0,.5);
    else if(k==='clear')(a?[659,784,988,1319]:[523,659,784,1047]).forEach((f,i)=>tone(f,.12,'triangle',.05,i*.07));
  }
};
const PT=new Map();
function tap(v,x,y){
  const e=v.e,lv=e.lv,cx_=Math.floor((x-v.bx)/v.s),cy_=Math.floor((y-v.by)/v.s);
  if(cx_<0||cy_<0||cx_>=lv.W||cy_>=lv.H)return;
  const c=cy_*lv.W+cx_;if(!lv.f[c]||c===e.p)return;
  const k=lv.OFF.indexOf(c-e.p);if(k>=0&&Math.abs(cx_-e.p%lv.W)+Math.abs(cy_-((e.p/lv.W)|0))===1){e.q='';step(e,k);return}
  if(e.bx.includes(c))return;
  const s=pathTo(lv,e.bx,e.p,c);if(s){e.q=s;e.qt=0}
}
GAME.dbg={get E(){return E},LV,genLevel,solve,diffOf,step,undo,restart,load,
  /* replay a move string on a level from its start: true if every box ends on a heart */
  check(lv,s){const bx=lv.b0.slice();let p=lv.p0;for(const ch of s){const o=lv.OFF[DCH.indexOf(ch)],t=p+o;if(!lv.f[t])return false;const i=bx.indexOf(t);if(i>=0){if(!lv.f[t+o]||bx.includes(t+o))return false;bx[i]=t+o}p=t}return bx.every(b=>lv.gm[b])},
  /* plays the solution of the current level on an entity (for tests) */
  solveNow(id){const e=E.get(id);if(!e||!canAct(e))return false;e.bx=e.lv.b0.slice();e.p=e.lv.p0;e.mv=0;const s=e.lv.sol;for(const ch of s)step(e,DCH.indexOf(ch));return!!e.done},
  stats(seed,li){const t=performance.now(),l=genLevel(seed,li);return{li,nb:l.nb,W:l.W,H:l.H,par:l.par,pushes:l.pushes,exp:l.exp,tries:l.tries,ms:Math.round(performance.now()-t),ok:GAME.dbg.check(l,l.sol),walk:l.exp<0,minP:diffOf(li).minP}}
};
/* ---------- drawing ---------- */
function drawView(g,v,t){
  const e=v.e,lv=e.lv,P=PAL[e.slot%4],big=!!v.big;
  g.save();g.beginPath();g.rect(v.x,v.y,v.w,v.h);g.clip();
  rr(g,v.x+2,v.y+2,v.w-4,v.h-4,16);g.fillStyle=big?'#33204f':'#2f1d4a';g.fill();
  if(!big){g.strokeStyle=P.b;g.lineWidth=2;g.stroke()}
  const narrow=big&&v.w<440,hh0=big?clamp(Math.min(v.w,v.h)*.08,24,36):20,hh=narrow?hh0*1.6:hh0,fh=big?clamp(Math.min(v.w,v.h)*.05,16,24):0,pad=big?10:6;
  // header
  const ty=v.y+pad+hh/2;g.textBaseline='middle';
  if(big){
    const left=(race()?nameOf(e.id)+(localIds.includes(e.id)&&mode==='net'?' (tu)':'')+' · ':'')+'Livello '+(e.li+1)+(race()?'/'+M.goalN:'');
    const right='Mosse '+e.mv+' · par '+lv.par;
    if(narrow){
      g.textAlign='center';tsz(g,left,v.w-pad*2,hh0*.62);g.fillStyle=race()?P.b:'#ffd84a';g.fillText(left,v.x+v.w/2,v.y+pad+hh*.3);
      tsz(g,right,v.w-pad*2,hh0*.56,600);g.fillStyle='#fff6fb';g.fillText(right,v.x+v.w/2,v.y+pad+hh*.78);
    }else{
      g.textAlign='right';tsz(g,right,v.w*.42,hh*.62,600);g.fillStyle='#fff6fb';g.fillText(right,v.x+v.w-pad-4,ty);
      const rw=g.measureText(right).width;g.textAlign='left';tsz(g,left,v.w-pad*2-rw-22,hh*.7);g.fillStyle=race()?P.b:'#ffd84a';g.fillText(left,v.x+pad+4,ty);
    }
  }else{
    const s=nameOf(e.id)+' · '+e.cl+'/'+M.goalN;g.textAlign='center';tsz(g,s,v.w-12,13);g.fillStyle=P.b;g.fillText(s,v.x+v.w/2,ty);
  }
  // board
  const ax=v.x+pad,ay=v.y+pad+hh+4,aw=v.w-pad*2,ah=v.h-pad*2-hh-4-fh;
  const s=Math.max(4,Math.min(aw/lv.W,ah/lv.H,big?68:30)),bx=ax+(aw-lv.W*s)/2,by=ay+(ah-lv.H*s)/2;
  v.s=s;v.bx=bx;v.by=by;
  drawBoard(g,e,bx,by,s,t,big);
  // footer
  if(big&&fh){g.textAlign='center';g.textBaseline='middle';
    const f=race()?(M.ph==='end'||M.ph==='over'?'Gara finita':'Tempo '+mmss(timeLeft())+' · primo a '+M.goalN+' livelli'):(coarse?'↶ annulla · ↻ ricomincia':'Z annulla · R ricomincia')+' · record '+best.l;
    tsz(g,f,v.w-24,fh*.72,600);g.fillStyle='#cfc3e6';g.fillText(f,v.x+v.w/2,v.y+v.h-pad-fh/2)}
  // banners
  const bs=Math.min(v.w/9,big?48:22);
  if(e.fin)bigText(g,'Arrivato!',v.x+v.w/2,by+lv.H*s/2,bs,'#ffd84a');
  else if(e.done){const ok=e.mv<=lv.par;bigText(g,e.kind==='remote'?'Fatto!':ok?(e.mv<lv.par?'Meglio del par!':'Al par!'):'Fatto!',v.x+v.w/2,by+lv.H*s/2,bs,ok?'#ffd84a':'#fff')}
  g.restore();
}
function drawBoard(g,e,ox,oy,s,t,big){
  const lv=e.lv,W_=lv.W,f=lv.f,TH=THEMES[lv.th%THEMES.length];
  const isF=(x,y)=>x>=0&&y>=0&&x<W_&&y<lv.H&&f[y*W_+x];
  // floor
  for(let y=0;y<lv.H;y++)for(let x=0;x<W_;x++)if(f[y*W_+x]){g.fillStyle=(x+y)%2?'#5a3d8a':'#553784';g.fillRect(ox+x*s,oy+y*s,s+.5,s+.5)}
  // soft shadow of the walls on the floor
  g.fillStyle='rgba(20,8,40,.28)';
  for(let y=0;y<lv.H;y++)for(let x=0;x<W_;x++)if(f[y*W_+x]&&!isF(x,y-1))g.fillRect(ox+x*s,oy+y*s,s,s*.18);
  // walls: only those that touch the floor, so the warehouse has its own outline
  for(let y=0;y<lv.H;y++)for(let x=0;x<W_;x++){if(f[y*W_+x])continue;
    let near=false;for(let j=-1;j<=1&&!near;j++)for(let i=-1;i<=1;i++)if(isF(x+i,y+j)){near=true;break}
    if(!near)continue;
    const X=ox+x*s,Y=oy+y*s,m=s*.04;
    rr(g,X+m,Y+m+s*.06,s-2*m,s-2*m,s*.26);g.fillStyle=TH[2];g.fill();
    rr(g,X+m,Y+m,s-2*m,s-2*m-s*.04,s*.26);g.fillStyle=TH[0];g.fill();
    rr(g,X+s*.18,Y+s*.14,s*.64,s*.22,s*.11);g.fillStyle=TH[1];g.fill();
  }
  // hearts
  for(const c of lv.g){const[x,y]=cxy(lv,c),X=ox+(x+.5)*s,Y=oy+(y+.5)*s,on=e.bx.includes(c);
    g.fillStyle=on?'rgba(255,216,74,.5)':'rgba(255,140,192,.85)';heart(g,X,Y+s*.04,s*.26);
    if(!on){g.fillStyle='rgba(255,246,251,.55)';heart(g,X-s*.07,Y-s*.04,s*.07)}}
  // boxes
  e.bx.forEach((c,i)=>{const v=e.vb[i]||{x:c%W_,y:(c/W_)|0},on=lv.gm[c];drawBox(g,ox+v.x*s,oy+v.y*s,s,BOXC[i%BOXC.length],on,t,i)});
  // mochi
  const bump=e.bump>0?Math.sin(e.bump*60)*e.bump*s*.25:0,bdx=e.bd===1?1:e.bd===3?-1:0,bdy=e.bd===2?1:e.bd===0?-1:0;
  drawMochi(g,ox+(e.vp.x+.5)*s+bump*bdx,oy+(e.vp.y+.5)*s+bump*bdy,s*.4,PAL[e.slot%4],e,t);
}
function drawBox(g,X,Y,s,C,on,t,i){
  const m=s*.1,w=s-2*m,jig=on?Math.sin(t*5+i)*s*.02:0;
  g.fillStyle='rgba(20,8,40,.3)';g.beginPath();g.ellipse(X+s/2,Y+s-m*.7,w*.45,s*.07,0,0,7);g.fill();
  rr(g,X+m,Y+m+s*.05,w,w,s*.22);g.fillStyle=C[2];g.fill();
  const gr=g.createLinearGradient(0,Y+m,0,Y+m+w);gr.addColorStop(0,C[1]);gr.addColorStop(.55,C[0]);gr.addColorStop(1,C[0]);
  rr(g,X+m,Y+m+jig,w,w-s*.04,s*.22);g.fillStyle=gr;g.fill();
  if(on){g.strokeStyle='#ffd84a';g.lineWidth=Math.max(2,s*.07);g.stroke()}
  // jelly shine and a little bow
  g.fillStyle='rgba(255,255,255,.55)';rr(g,X+m+w*.12,Y+m+w*.1+jig,w*.3,w*.12,w*.06);g.fill();
  g.fillStyle='#fff6fb';const bx=X+s/2,by=Y+m+jig+s*.02;
  g.beginPath();g.ellipse(bx-s*.08,by,s*.08,s*.05,-.4,0,7);g.ellipse(bx+s*.08,by,s*.08,s*.05,.4,0,7);g.fill();
  g.fillStyle=C[2];g.beginPath();g.arc(bx,by,s*.035,0,7);g.fill();
  if(s>=14)face(g,X+s/2,Y+m+w*.58+jig,w*.32,on?1:0);
  if(on&&s>=14){g.fillStyle='#ffd84a';const k=(t*2+i*.7)%1;g.globalAlpha=1-k;heart(g,X+s*.82,Y+s*.2-k*s*.2,s*.08);g.globalAlpha=1}
}
function drawMochi(g,x,y,r,P,e,t){
  const sq=e.sq*.18,bob=Math.sin(t*3+e.slot)*r*.03,w=r*(1.08+sq),h=r*(.95-sq);
  g.fillStyle='rgba(20,8,40,.3)';g.beginPath();g.ellipse(x,y+r*.82,w*.85,r*.16,0,0,7);g.fill();
  const gr=g.createRadialGradient(x-r*.3,y-r*.4+bob,r*.1,x,y,r*1.1);gr.addColorStop(0,'#ffffff');gr.addColorStop(.7,P.l);gr.addColorStop(1,P.b);
  g.fillStyle=gr;g.beginPath();g.ellipse(x,y+r*.1-h*.05+bob,w,h,0,0,7);g.fill();
  g.strokeStyle='#2b1846';g.lineWidth=Math.max(1,r*.07);g.stroke();
  // a little leaf on top
  g.fillStyle='#6fe0b0';g.beginPath();g.ellipse(x+r*.12,y-h*.82+bob,r*.2,r*.09,-.6,0,7);g.fill();
  const blink=((t+e.slot*1.3)%3.7)<.12;
  face(g,x,y+r*.12+bob,r*.62,e.done||e.fin?1:blink?1:0,e.face);
}
let demo=null;
function drawDemo(g,t){
  if(!demo){const s=M.seed;M.seed=424242;const lv=getLevel(6);M.seed=s;lv.th=0;demo={id:'demo',slot:0,kind:'remote',lv,bx:lv.b0.slice(),p:lv.p0,face:1,sq:0,bump:0,done:0,fin:0,vb:[],vp:null};snap(demo)}
  const lv=demo.lv,s=Math.min((W-40)/lv.W,(H-40)/lv.H,64);
  drawBoard(g,demo,(W-lv.W*s)/2,(H-lv.H*s)/2,s,t,true);
}
