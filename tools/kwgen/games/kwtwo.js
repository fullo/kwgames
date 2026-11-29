/* ======================================================================================================
   KWTwo: a sliding-merge puzzle. Swipe and every mochi on the board slides; two equal mochi that bump merge
   into the next, bigger one (12 stages, Briciola .. Sole). Each level asks for a target mochi; reaching it
   clears the level and a fresh, harder board comes up (stones, then a 5x5 board, higher targets).
   Levels and spawns come from the match seed, so in a race every board gets the same levels and the same
   random stream. Each level is checked before use: the solver (the bot policy) must reach the target with
   that exact spawn stream, otherwise the next variant is tried (fewer stones, then a lower target).
   Cells: 0 empty, -1 stone, 1..12 mochi stage.
   ====================================================================================================== */
const MAXV=12,TIME_VS=180,SLIDE=.09,POP=.15,CLR=1.6;
const VNAME=['','Briciola','Chicco','Goccia','Bottone','Biglia','Pesca','Nuvola','Cuscino','Pagnotta','Cometa','Fragola','Sole'];
const VCOL=['','#fff6fb','#ffd6ea','#7cc8ff','#6fe0b0','#ffd84a','#ff9f7a','#d9c8ff','#ff8cc0','#e0ad72','#a98bff','#ff5f7e','#ffb020'];
const P4=[],P35=[];for(let v=0;v<=MAXV;v++){P4[v]=v*v*v*v;P35[v]=Math.round(v*v*v*Math.sqrt(v))}   // integer tables: same result in every engine
function h32(a,b,c){let h=Math.imul((a|0)^0x9e3779b9,0x85ebca6b)^Math.imul((b|0)+0x632be5ab,0xc2b2ae35)^Math.imul((c|0)+0x165667b1,0x27d4eb2f);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;h=Math.imul(h,0x297a2d39);h^=h>>>15;return h>>>0}
/* mulberry32 on a field of an object, so the state can be saved (undo) and published */
function rn(o,k){const a=o[k]=(o[k]+0x6D2B79F5)|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}
/* level L: [board size, target stage, stones] */
function lvParams(lv){
  const T=[[4,5,0],[4,6,0],[4,6,1],[4,7,1],[4,7,2],[5,8,3],[5,8,4],[5,9,4],[5,9,5]];
  if(lv<=T.length)return T[lv-1];
  return[5,Math.min(11,9+Math.floor((lv-8)/3)),Math.min(6,5+Math.floor((lv-9)/4))];
}
const LC={};
function lines(n,dir){   // dir 0 left 1 right 2 up 3 down; each line lists cell indices front first
  const key=n*4+dir;if(LC[key])return LC[key];const out=[];
  for(let k=0;k<n;k++){const a=[];for(let j=0;j<n;j++){let r,c;if(dir<2){r=k;c=dir===0?j:n-1-j}else{c=k;r=dir===2?j:n-1-j}a.push(r*n+c)}out.push(a)}
  return LC[key]=out;
}
/* one swipe: stones stay, tiles slide up to a stone or the wall, each tile merges once;
   a stone next to a merge breaks. Returns the new cells and what happened, for animation and score. */
function slide(c,n,dir){
  const o=c.map(v=>v<0?-1:0),mg=[],mv=[];let gain=0,moved=false;
  for(const L of lines(n,dir)){let pos=0,open=-1;
    for(let k=0;k<n;k++){const v=c[L[k]];
      if(v<0){pos=k+1;open=-1;continue}if(!v)continue;
      if(open>=0&&o[L[open]]===v&&v<MAXV){o[L[open]]=v+1;mg.push(L[open]);gain+=1<<(v+1);mv.push([L[k],L[open],v]);moved=true;open=-1}
      else{o[L[pos]]=v;mv.push([L[k],L[pos],v]);if(pos!==k)moved=true;open=pos;pos++}}}
  const br=[];
  for(const i of mg){const r=i/n|0,cc=i%n;
    if(r>0&&o[i-n]<0){o[i-n]=0;br.push(i-n)}if(r<n-1&&o[i+n]<0){o[i+n]=0;br.push(i+n)}
    if(cc>0&&o[i-1]<0){o[i-1]=0;br.push(i-1)}if(cc<n-1&&o[i+1]<0){o[i+1]=0;br.push(i+1)}}
  return{c:o,moved,mg,mv,br,gain};
}
function empties(c){const e=[];for(let i=0;i<c.length;i++)if(c[i]===0)e.push(i);return e}
/* new mochi: always two draws from the stream (cell, then stage), 90% Briciola, 10% Chicco */
function spawn(c,o,k){const e=empties(c);if(!e.length)return-1;const i=e[Math.floor(rn(o,k)*e.length)];c[i]=rn(o,k)<.9?1:2;return i}
function canMove(c,n){
  for(let i=0;i<c.length;i++){const v=c[i];if(v===0)return slide(c,n,0).moved||slide(c,n,1).moved||slide(c,n,2).moved||slide(c,n,3).moved;
    if(v>0&&v<MAXV){if(i%n<n-1&&c[i+1]===v)return true;if(i+n<c.length&&c[i+n]===v)return true}}
  return false;
}
/* board value for the bot: empty cells, pairs ready to merge, monotonic lines (per stone-free segment) */
function hseg(s){let e=0,mg=0,sum=0,ml=0,mr=0,prev=0,cnt=0;
  for(const v of s){sum+=P35[v];if(!v){e++;continue}if(prev===v)cnt++;else if(cnt>0){mg+=1+cnt;cnt=0}prev=v}
  if(cnt>0)mg+=1+cnt;
  for(let i=1;i<s.length;i++){if(s[i-1]>s[i])ml+=P4[s[i-1]]-P4[s[i]];else mr+=P4[s[i]]-P4[s[i-1]]}
  return 270*e+700*mg-47*Math.min(ml,mr)-11*sum}
function heurB(c,n){let h=0;
  for(const d of[0,2])for(const L of lines(n,d)){let seg=[];for(let k=0;k<=n;k++){const v=k<n?c[L[k]]:-1;if(v>=0){seg.push(v);continue}if(seg.length)h+=hseg(seg);seg=[]}}
  return h}
/* bot and solver: expectimax one move deep (move, then every possible new mochi); depth 0 = greedy */
function bestMove(c,n,tgt,depth=1){let bd=-1,bv=-Infinity;
  for(let d=0;d<4;d++){const r=slide(c,n,d);if(!r.moved)continue;let val;
    if(tgt&&r.mg.some(i=>r.c[i]>=tgt))val=1e12;
    else if(!depth)val=heurB(r.c,n);
    else{const em=empties(r.c);
      if(!em.length)val=heurB(r.c,n)-(canMove(r.c,n)?0:2e5);
      else{let s=0;for(const i of em){for(const[v,p]of[[1,.9],[2,.1]]){r.c[i]=v;let h=heurB(r.c,n);if(em.length===1&&!canMove(r.c,n))h-=2e5;s+=p*h}r.c[i]=0}val=s/em.length}}
    if(val>bv){bv=val;bd=d}}
  return bd}
function solve(c,n,tgt,rs,maxMv){const o={rs};c=c.slice();
  for(let m=0;m<maxMv;m++){const d=bestMove(c,n,tgt);if(d<0)return-1;const r=slide(c,n,d);c=r.c;if(r.mg.some(i=>c[i]>=tgt))return m+1;spawn(c,o,'rs')}
  return-1}
const LVC=new Map();
function genLevel(seed,lv){
  const key=seed+':'+lv;if(LVC.has(key))return LVC.get(key);
  const[n,tg0,ns0]=lvParams(lv);let L=null;
  for(let at=0;!L&&at<80;at++){
    const ns=Math.max(0,ns0-Math.floor(at/3)),tgt=Math.max(4,tg0-Math.max(0,Math.floor((at-3*(ns0+1))/3)));
    const g={s:h32(seed,lv*97+at,7)},c=new Array(n*n).fill(0),rows=new Set(),cols=new Set();
    for(let k=0,tries=0;k<ns&&tries<200;tries++){const i=Math.floor(rn(g,'s')*n*n),r=i/n|0,cc=i%n;
      if(c[i]||(tries<100&&(rows.has(r)||cols.has(cc))))continue;c[i]=-1;rows.add(r);cols.add(cc);k++}
    const o={rs:h32(seed,lv*97+at,11)|0};spawn(c,o,'rs');spawn(c,o,'rs');
    const sol=solve(c,n,tgt,o.rs,(1<<tgt)+150);
    if(sol>0)L={n,tgt,ns,c,rs:o.rs,at,sol};
  }
  if(!L){const c=new Array(16).fill(0),o={rs:seed|0};spawn(c,o,'rs');spawn(c,o,'rs');L={n:4,tgt:4,ns:0,c,rs:o.rs,at:-1,sol:0}}
  if(LVC.size>400)LVC.clear();
  LVC.set(key,L);return L;
}
/* the move itself, shared by the game, the bots and the headless simulations */
function coreMove(b,dir,vs){
  const r=slide(b.c,b.n,dir);if(!r.moved)return null;
  b.c=r.c;b.sc+=r.gain;b.mv++;
  let send=0;if(vs)for(const i of r.mg){const v=b.c[i];if(v>=5)send+=v>=8?2:1}
  const clear=r.mg.some(i=>b.c[i]>=b.tgt);let sp=-1,gst=-1;
  if(!clear){sp=spawn(b.c,b,'rs');
    if(vs&&b.pend>0){const em=empties(b.c),st=b.c.filter(v=>v<0).length;
      if(em.length>=3&&st<(b.n===4?3:5)){gst=em[Math.floor(rn(b,'gs')*em.length)];b.c[gst]=-1;b.pend--}}}
  return{r,send,clear,sp,gst,stuck:!clear&&!canMove(b.c,b.n)};
}
function loadLv(b,seed,lv){const L=genLevel(seed,lv);b.lv=lv;b.n=L.n;b.tgt=L.tgt;b.c=L.c.slice();b.rs=L.rs;b.mv=0;b.prev=null;b.undo=1;b.clr=0;b.stuck=false;
  b.anim={t:SLIDE,mv:[],pop:[],sp:-1,gs:-1,br:[],all:1}}
/* headless games for the tests */
function simSolo(seed,maxLv=12,maxMv=8000,depth=1,eps=0){
  const b={c:[],rs:0,gs:1,pend:0,sc:0,mv:0},R={s:seed^0x5bd1};let tot=0,lv=1,lvMv=[];loadLv(b,seed,1);
  while(tot<maxMv){let d=bestMove(b.c,b.n,b.tgt,depth);if(d<0)return{lv,sc:b.sc,mv:tot,dead:1,lvMv};
    if(eps&&rn(R,'s')<eps){const ok=[0,1,2,3].filter(k=>slide(b.c,b.n,k).moved);d=ok[Math.floor(rn(R,'s')*ok.length)]}
    const e=coreMove(b,d,false);tot++;
    if(e.clear){lvMv.push(b.mv);if(lv>=maxLv)return{lv,sc:b.sc,mv:tot,dead:0,top:1,lvMv};lv++;loadLv(b,seed,lv)}
    else if(e.stuck)return{lv,sc:b.sc,mv:tot,dead:1,lvMv}}
  return{lv,sc:b.sc,mv:tot,dead:0,cap:1,lvMv};
}
/* versus: k bots, each moves every `pace` ticks (ticks of 0.25 s), stones go to the next player still in */
function simVs(seed,k=2,secs=TIME_VS,eps=.06,paces){
  const bs=[];for(let i=0;i<k;i++){const b={slot:i,c:[],rs:0,gs:h32(seed,i,99)|0,pend:0,sc:0,mv:0,sent:new Array(4).fill(0),recv:new Array(4).fill(0),alive:true,clrT:0,placed:0,got:0,R:{s:seed*7+i}};loadLv(b,seed,1);bs.push(b)}
  const tick=.25,pace=paces||bs.map((b,i)=>2+i%2);let t=0,step=0,win=null;
  while(t<secs){
    for(const b of bs){if(!b.alive)continue;
      for(const o of bs)if(o!==b){const got=o.sent[b.slot];if(got>b.recv[o.slot]){const d=got-b.recv[o.slot];b.pend=Math.min(9,b.pend+d);b.got+=d;b.recv[o.slot]=got}}
      if(b.clrT>0){b.clrT-=tick;if(b.clrT<=0)loadLv(b,seed,b.lv+1);continue}
      if(step%pace[b.slot])continue;
      let d=bestMove(b.c,b.n,b.tgt);if(d<0){b.alive=false;continue}
      if(rn(b.R,'s')<eps){const ok=[0,1,2,3].filter(q=>slide(b.c,b.n,q).moved);d=ok[Math.floor(rn(b.R,'s')*ok.length)]}
      const p0=b.pend,e=coreMove(b,d,true);if(e.gst>=0)b.placed++;
      if(e.send){for(let q=1;q<k;q++){const o=bs[(b.slot+q)%k];if(o.alive){b.sent[o.slot]+=e.send;break}}}
      if(e.clear)b.clrT=CLR;else if(e.stuck)b.alive=false}
    const al=bs.filter(b=>b.alive);if(al.length<=1){win=al[0]||null;break}
    t+=tick;step++}
  const rank=(a,b)=>(b.lv-a.lv)||(b.sc-a.sc);
  if(!win){const al=bs.filter(b=>b.alive).sort(rank);win=al[0]||bs.slice().sort(rank)[0]}
  return{t,win:win.slot,bs:bs.map(b=>({lv:b.lv,sc:b.sc,alive:b.alive,sent:b.sent.reduce((a,x)=>a+x,0),got:b.got,placed:b.placed,pend:b.pend,stones:b.c.filter(v=>v<0).length}))};
}

const B=new Map();   // id -> board
let best=store.get('kwtwo-best',{sc:0,lv:0});if(!best||typeof best!=='object')best={sc:0,lv:0};best={sc:num(best.sc,0,1e9,0)|0,lv:num(best.lv,0,9999,0)|0};
function newBd(id,i){const b={id,slot:i,kind:kindOf(id),n:4,c:new Array(16).fill(0),lv:1,tgt:5,sc:0,mv:0,rs:1,gs:h32(M.seed,i,99)|0,alive:true,stuck:false,clr:0,prev:null,undo:1,
  pend:0,sent:[0,0,0,0],recv:{},anim:null,think:1.2+Math.random()*.6,shake:0,_v:null};
  if(b.kind!=='remote')loadLv(b,M.seed,1);return b}
/* the next level is checked by the solver ahead of time, while the player looks at the new board */
function preLv(b){const s=M.seed,lv=b.lv+1;setTimeout(()=>{if(M.seed===s)genLevel(s,lv)},600)}
function target(b){const n=M.sl.length;for(let k=1;k<n;k++){const id=M.sl[(b.slot+k)%n],o=B.get(id);if(o&&o.alive&&present(id))return o.slot}return-1}
function cellXY(b,i){const v=b._v;return v?[v.x+(i%b.n+.5)*v.cs,v.y+((i/b.n|0)+.5)*v.cs]:null}
function doMove(b,dir){
  if(!b||b.kind==='remote'||!b.alive||b.clr>0||b.stuck||!live())return false;
  const vs=mode!=='solo',me=b.kind==='me';
  const prev=mode==='solo'?{c:b.c.slice(),sc:b.sc,rs:b.rs,mv:b.mv}:null;
  const e=coreMove(b,dir,vs);
  if(!e){if(me){sfx('bump');b.shake=.2}return false}
  if(prev)b.prev=prev;
  b.anim={t:0,mv:e.r.mv,pop:e.r.mg,sp:e.sp,gs:e.gst,br:e.r.br};
  if(e.send){const k=target(b);if(k>=0)b.sent[k]+=e.send}
  for(const i of e.r.mg){const p=cellXY(b,i);if(p)burst(p[0],p[1],VCOL[b.c[i]],5+b.c[i],100+b.c[i]*14)}
  for(const i of e.r.br){const p=cellXY(b,i);if(p)burst(p[0],p[1],'#b9aecc',10,170)}
  if(me){if(e.r.mg.length)sfx('merge',Math.max(...e.r.mg.map(i=>b.c[i])));else sfx('move');if(e.r.br.length)sfx('crack');if(e.gst>=0)sfx('stone')}
  if(e.clear){b.clr=CLR;if(me)sfx('clear');const v=b._v;if(v)for(let k=0;k<5;k++)burst(v.x+v.cs*b.n*(.15+.175*k),v.y+v.cs*b.n*.4,VCOL[b.tgt],14,260)}
  else if(e.stuck){if(mode==='solo'&&b.undo&&b.prev){b.stuck=true;if(me)sfx('stuck')}else die(b)}
  return true;
}
function die(b){
  b.alive=false;b.stuck=false;if(b.kind==='me')sfx('lose');
  if(mode==='solo'&&(b.sc>best.sc||b.lv>best.lv)){best={sc:Math.max(best.sc,b.sc),lv:Math.max(best.lv,b.lv)};store.set('kwtwo-best',best)}
  if(mode==='net')publish(true);
}
function undoB(b){
  if(mode!=='solo'||!b||!b.undo||!b.prev||b.clr>0||!b.alive||!live())return;
  const p=b.prev;b.c=p.c;b.sc=p.sc;b.rs=p.rs;b.mv=p.mv;b.prev=null;b.undo=0;b.stuck=false;b.anim=null;sfx('undo');
}
function soloOver(){const b=B.get(localIds[0]),sc=b?b.sc:0,lv=b?b.lv:1;
  return[sc>=best.sc&&sc>0?'Nuovo record!':'Bloccato','Livello '+lv+' · '+sc+' punti · record '+best.sc]}
let ptr={on:false};
function boardAt(x,y){
  if(mode!=='local')return localIds[0];
  let bi=localIds[0],bd=1e9;for(const id of localIds){const b=B.get(id);if(!b||!b._v)continue;const v=b._v,cx_=v.x+v.cs*b.n/2,cy_=v.y+v.cs*b.n/2,d=Math.hypot(x-cx_,y-cy_);if(d<bd){bd=d;bi=id}}
  return bi;
}
const GAME={dbg:{get B(){return B},slide,spawn,canMove,heurB,bestMove,solve,genLevel,lvParams,coreMove,simSolo,simVs,doMove,undoB,die,target,get best(){return best},
    timeWarp(sec){runAt-=sec*1000},
    setCells(id,c){const b=B.get(id);b.c=c.slice();b.n=Math.round(Math.sqrt(c.length));b.anim=null}},
  max:4,goal:1,bots:true,local:true,localBots:false,endMs:2600,noRoundScore:true,
  get countMs(){return mode==='solo'?0:3000},
  fill(){return mode==='net'?4:1},
  blurb:'Scorri la tavola: due mochi uguali che si scontrano diventano un mochi più grande. Crea il mochi obiettivo e passi al livello dopo.',
  soloLabel:'Gioca da solo',localLabel:'Sfida a due sullo stesso PC',netLabel:'Sfida in rete',
  hint:'Invio per giocare · frecce, WASD o scorri col dito',
  pauseText:'I mochi aspettano fermi sulla tavola.',
  mInit(){return{seed:1,el:0}},
  reset(){B.clear();ptr.on=false},
  roundInit(){M.seed=1+rnd(2147483646)},
  onRound(){B.clear();M.sl.forEach((id,i)=>B.set(id,newBd(id,i)));const b0=[...B.values()].find(b=>b.kind!=='remote');if(b0)preLv(b0)},
  director(now){
    const bs=M.sl.map(id=>B.get(id)).filter(Boolean);
    if(mode==='solo')return bs[0]&&!bs[0].alive?{final:true,win:null,champ:'none'}:null;
    M.el=Math.max(0,Math.round(now-runAt));   // run time so far: a new host restarts the 3 minutes from here
    const rank=(a,b)=>(b.lv-a.lv)||(b.sc-a.sc),al=bs.filter(b=>b.alive&&present(b.id)).sort(rank);
    if(al.length<=1){const w=al[0]||bs.slice().sort(rank)[0];return{win:w?w.id:null,final:true,champ:w?w.id:'none'}}
    if(now-runAt>=TIME_VS*1000){const w=al[0],tie=al[1].lv===w.lv&&al[1].sc===w.sc;return{win:tie?null:w.id,final:true,champ:tie?'none':w.id}}
    return null;
  },
  update(dt,run){
    for(const b of B.values()){
      if(b.anim)b.anim.t+=dt;b.shake=Math.max(0,b.shake-dt);
      if(b.kind==='remote'||!run||!b.alive)continue;
      if(b.clr>0){b.clr-=dt;if(b.clr<=0){loadLv(b,M.seed,b.lv+1);preLv(b);if(b.kind==='me')sfx('level')}continue}
      if(b.kind==='bot'){b.think-=dt;if(b.think<=0){b.think=.5+Math.random()*.45;b.bm=(b.bm||0)+1;
        let d=bestMove(b.c,b.n,b.tgt);if(d<0){die(b);continue}
        if(Math.random()<(b.bm<10?.3:.06)){const ok=[0,1,2,3].filter(q=>slide(b.c,b.n,q).moved);d=ok[rnd(ok.length)]}
        doMove(b,d)}}
    }
    // stones from the others: absolute counters per target slot, so nothing is lost or counted twice
    if(mode!=='solo'&&run)for(const b of B.values()){if(b.kind==='remote'||!b.alive)continue;
      for(const o of B.values()){if(o===b)continue;const got=o.sent[b.slot]||0,was=b.recv[o.id]||0;if(got>was){b.pend=Math.min(9,b.pend+got-was);b.recv[o.id]=got}}}
  },
  draw(g,t){
    const bs=M.sl.map(id=>B.get(id)).filter(Boolean);
    if(!bs.length){const s=Math.min(W,H)*.8;drawPanel(g,demoB(),(W-s)/2,(H-s)/2,s,s,t,1);return}
    const vs=mode!=='solo',top=vs?40:6;
    if(vs&&(M.ph==='run'||M.ph==='count')){const left=M.ph==='run'?Math.max(0,TIME_VS-(performance.now()-runAt)/1000):M.ph==='count'?TIME_VS:0,s=Math.ceil(left);
      bigText(g,Math.floor(s/60)+':'+String(s%60).padStart(2,'0'),W/2,22,22,left<20&&M.ph==='run'?'#ff8cc0':'#ffd84a')}
    for(const[b,x,y,w,h,big]of rects(bs,8,top,W-16,H-top-8))drawPanel(g,b,x,y,w,h,t,big);
  },
  mine(){return[...B.values()].filter(b=>b.kind!=='remote').map(b=>({i:b.id,r:M.rd,n:b.n,c:b.c.slice(),lv:b.lv,t:b.tgt,sc:b.sc,a:b.alive?1:0,cl:b.clr>0?1:0,ct:Math.round(Math.max(0,b.clr)*100)/100,sn:b.sent.slice(),p:b.pend,mv:b.mv,rs:b.rs,gs:b.gs,rv:M.sl.map(id=>b.recv[id]||0)}))},
  apply(e){
    const b=B.get(str(e.i,12));if(!b||b.kind!=='remote'||e.r!==M.rd)return;
    const n=num(e.n,4,5,4)|0;if(!Array.isArray(e.c)||e.c.length!==n*n)return;
    b.n=n;b.c=e.c.map(v=>num(v,-1,MAXV,0)|0);
    b.lv=num(e.lv,1,9999,1)|0;b.tgt=num(e.t,1,MAXV,5)|0;b.sc=num(e.sc,0,1e9,0)|0;b.mv=num(e.mv,0,1e6,0)|0;
    const wa=b.alive;b.alive=!!e.a;if(wa&&!b.alive)sfx('out');b.clr=e.cl?num(e.ct,.05,CLR,.5):0;b.pend=num(e.p,0,99,0)|0;
    // what a new host needs to carry a bot on: the two random streams and the stones already taken from each player
    b.rs=num(e.rs,-2147483648,4294967295,b.rs)|0;b.gs=num(e.gs,-2147483648,4294967295,b.gs)|0;
    if(Array.isArray(e.rv))M.sl.forEach((id,k)=>{b.recv[id]=Math.max(b.recv[id]||0,num(e.rv[k],0,1e6,0)|0)});
    if(Array.isArray(e.sn))for(let k=0;k<4;k++)b.sent[k]=Math.max(b.sent[k],num(e.sn[k],0,1e6,0)|0);
  },
  adopt(m){M.seed=num(m.seed,1,2147483647,1)|0;M.el=num(m.el,0,1e7,0)|0},
  /* host hand-over: the new host takes the bots over from the mirrors it last received (board, level, score,
     random streams, stones sent, taken and waiting, level party) and restarts the clock from the adopted run time;
     a former host turns its bots back into mirrors */
  hostChange(h){
    if(h&&M.ph==='run')runAt=performance.now()-M.el;
    for(const b of B.values()){if(!String(b.id).startsWith('bot'))continue;
      if(h&&b.kind==='remote'){b.kind='bot';b.think=.4+Math.random()*.4;b.anim=null;b.bm=99}
      else if(!h&&b.kind==='bot')b.kind='remote'}
  },
  scoreText(id){const b=B.get(id);return b?'liv '+b.lv+' · '+b.sc:'0'},
  out(id){const b=B.get(id);return!!b&&!b.alive},
  roundLine(){return mode==='solo'?'Record: '+best.sc+' punti · livello '+best.lv:'Chi resta senza mosse è fuori. Dopo 3 minuti vince chi è al livello più alto.'},
  endText(){
    if(mode==='solo')return'Bloccato!';
    return M.win?(localIds.includes(M.win)&&mode==='net'?'Hai vinto!':nameOf(M.win)+' vince!'):'Pareggio!';
  },
  // a getter: the shell destructures overText() when it exists, so versus must see no function at all
  get overText(){return mode==='solo'?soloOver:undefined},
  key(e,down){
    const dm={ArrowLeft:0,ArrowRight:1,ArrowUp:2,ArrowDown:3,KeyA:0,KeyD:1,KeyW:2,KeyS:3};
    if(mode==='idle')return false;
    if(e.code==='KeyZ'){if(down&&!e.repeat)undoB(B.get(localIds[0]));return true}
    if(e.code==='Enter'||e.code==='NumpadEnter'){if(down){const b=B.get(localIds[0]);if(mode==='solo'&&b&&b.stuck)die(b)}return true}
    if(!(e.code in dm))return false;
    if(down&&!e.repeat){const who=mode==='local'&&e.code.startsWith('Arrow')?1:0;doMove(B.get(localIds[who]),dm[e.code])}
    return true;
  },
  blur(){ptr.on=false},
  pad(a,down){if(!down)return;const b=B.get(localIds[0]);if(a==='Z')undoB(b);else{const d={L:0,R:1,U:2,D:3}[a];if(d!=null)doMove(b,d)}},
  pointer(t,x,y){
    if(t==='pointerdown'){ptr={on:true,x,y,done:false,id:boardAt(x,y)};return}
    if(!ptr.on)return;
    if(t==='pointermove'||t==='pointerup'){const dx=x-ptr.x,dy=y-ptr.y,d=Math.hypot(dx,dy);
      if(!ptr.done&&d>(t==='pointerup'?18:34)){ptr.done=true;doMove(B.get(ptr.id),Math.abs(dx)>Math.abs(dy)?(dx<0?0:1):(dy<0?2:3))}
      if(t==='pointerup'){if(!ptr.done){const b=B.get(ptr.id);if(mode==='solo'&&b&&b.stuck)die(b)}ptr.on=false}}
    else ptr.on=false;
  },
  sfx(k,a){
    if(k==='move')tone(300,.05,'triangle',.025,0,1.25);
    else if(k==='bump')tone(150,.07,'sine',.05,0,.8);
    else if(k==='merge'){const f=[0,392,440,494,523,587,659,698,784,880,988,1047,1175][a]||1175;tone(f,.1,'triangle',.05);tone(f*2,.09,'sine',.025,.04)}
    else if(k==='crack'){tone(900,.04,'square',.025,0,.5);tone(600,.05,'square',.02,.04,.5)}
    else if(k==='stone')tone(170,.16,'sine',.08,0,.6);
    else if(k==='clear')[659,784,988,1319,1568].forEach((f,i)=>tone(f,.14,i%2?'square':'triangle',.04,i*.07));
    else if(k==='level')tone(880,.12,'triangle',.04,0,1.3);
    else if(k==='undo')tone(700,.1,'triangle',.04,0,.55);
    else if(k==='stuck')[440,392].forEach((f,i)=>tone(f,.18,'triangle',.05,i*.14));
    else if(k==='lose')[392,330,262].forEach((f,i)=>tone(f,.2,'triangle',.06,i*.14));
    else if(k==='out')tone(300,.2,'triangle',.04,0,.6);
  }
};
/* ---------- layout ---------- */
function rects(bs,X,Y,WW,HH){
  const me=bs.find(b=>localIds.includes(b.id));
  if(mode==='net'&&me&&bs.length>1){
    const ot=bs.filter(b=>b!==me),k=ot.length,out=[];
    if(WW>=HH*1.05){const cw=Math.min(WW*.3,HH/k+30);out.push([me,X,Y,WW-cw-12,HH,1]);ot.forEach((b,i)=>out.push([b,X+WW-cw,Y+i*HH/k,cw,HH/k,0]))}
    else{const rh=Math.min(HH*.27,WW/k+26);ot.forEach((b,i)=>out.push([b,X+i*WW/k,Y,WW/k,rh,0]));out.push([me,X,Y+rh+8,WW,HH-rh-8,1])}
    return out;
  }
  const n=bs.length;let bc=1,bv=-1;
  for(let c=1;c<=n;c++){const r=Math.ceil(n/c),v=Math.min(WW/c,HH/r-50);if(v>bv){bv=v;bc=c}}
  const r=Math.ceil(n/bc),w=WW/bc,h=HH/r;
  const gx=bc>1?8:0,gy=r>1?6:0;
  return bs.map((b,i)=>[b,X+(i%bc)*w+gx,Y+Math.floor(i/bc)*h+gy,w-2*gx,h-2*gy,n<=2?1:0]);
}
function fitFont(g,s,maxw,sz,wt=700){let f=sz;g.font=`${wt} ${f}px Fredoka,sans-serif`;while(f>9&&g.measureText(s).width>maxw){f-=1;g.font=`${wt} ${f}px Fredoka,sans-serif`}return f}
function drawPanel(g,b,x,y,w,h,t,big){
  const multi=M.sl.length>1,col=multi?PAL[b.slot%4]:null;
  const hh=big?clamp(Math.min(w,h)*.14,34,64):clamp(Math.min(w,h)*.16,20,30);
  const bs=Math.max(40,Math.min(w-4,h-hh-8)),bx=x+(w-bs)/2,by=y+hh+Math.max(0,(h-hh-bs)/2);
  const hy=by-hh;g.save();g.textBaseline='middle';
  if(b.id!=='demo'){
    if(big){
      const f1=Math.round(hh*.4),y1=hy+hh*.3,y2=hy+hh*.74;
      g.textAlign='right';g.font=`700 ${f1}px Fredoka,sans-serif`;g.fillStyle='#ffd84a';const sct=String(b.sc);g.fillText(sct,bx+bs,y1);const sw=g.measureText(sct).width;
      g.textAlign='left';const lt=multi?nameOf(b.id)+(localIds.includes(b.id)&&mode==='net'?' (tu)':''):'Livello '+b.lv;fitFont(g,lt,bs-sw-16,f1);g.fillStyle=multi?col.b:'#fff6fb';g.fillText(lt,bx,y1);
      // row 2: target, then undo / record / incoming stones
      const pre=(multi?'Liv. '+b.lv+' · ':'')+'obiettivo',tn=VNAME[b.tgt]+' ('+b.tgt+')';let f2=Math.round(hh*.29);
      for(;f2>9;f2--){g.font=`600 ${f2}px Fredoka,sans-serif`;const a=g.measureText(pre).width;g.font=`700 ${f2}px Fredoka,sans-serif`;if(a+g.measureText(tn).width+f2*2<=bs)break}
      g.font=`600 ${f2}px Fredoka,sans-serif`;g.fillStyle='#d9c8ff';g.fillText(pre,bx,y2);let px=bx+g.measureText(pre).width+f2*.9;
      drawMochi(g,px,y2+f2*.05,f2*1.75,b.tgt,t,3,1,false,false);px+=f2*.95;g.fillStyle='#fff6fb';g.font=`700 ${f2}px Fredoka,sans-serif`;g.fillText(tn,px,y2);px+=g.measureText(tn).width;
      g.textAlign='right';
      if(mode==='solo'){const s=b.undo&&b.prev?(coarse?'↶ annulla':'Z annulla'):'record '+best.sc;if(bx+bs-g.measureText(s).width>px+10){g.font=`600 ${f2}px Fredoka,sans-serif`;g.fillStyle=b.undo&&b.prev?'#6fe0b0':'#d9c8ff';g.fillText(s,bx+bs,y2)}}
      else if(b.pend>0){const r=f2*.42;for(let k=0;k<Math.min(9,b.pend);k++)drawStone(g,bx+bs-r-k*r*2.3,y2,r*2.4)}
    }else{
      const f=Math.round(hh*.56),yy=hy+hh*.45;g.textAlign='right';g.font=`700 ${f}px Fredoka,sans-serif`;g.fillStyle='#ffd84a';const s='L'+b.lv+' · '+b.sc;g.fillText(s,bx+bs,yy);
      const sw=g.measureText(s).width;g.textAlign='left';fitFont(g,nameOf(b.id),bs-sw-8,f);g.fillStyle=col?col.b:'#fff6fb';g.fillText(nameOf(b.id),bx,yy);
    }
  }
  const sx=b.shake>0?Math.sin(t*70)*b.shake*14:0;
  drawGrid(g,b,bx+sx,by,bs,t,col?col.b:'#cfc3e6');
  // board banners
  const cx_=bx+bs/2,cy_=by+bs/2;
  if(b.clr>0||!b.alive||b.stuck){g.globalAlpha=.6;rr(g,bx,by,bs,bs,bs*.06);g.fillStyle='#2b1846';g.fill();g.globalAlpha=1}
  if(b.clr>0){const k=b.kind==='remote'?1:clamp((CLR-b.clr)/.25,0,1),bo=1+.15*Math.sin(t*9);
    bigText(g,'Livello '+b.lv,cx_,cy_-bs*.08,bs*.12*k*bo,'#ffd84a');bigText(g,'superato!',cx_,cy_+bs*.08,bs*.1*k,'#fff6fb')}
  else if(b.stuck){bigText(g,'Nessuna mossa',cx_,cy_-bs*.07,bs*.1,'#ff8cc0');bigText(g,coarse?'↶ annulla · tocca per chiudere':'Z annulla · Invio chiude',cx_,cy_+bs*.07,Math.min(bs*.055,bs*.95/16),'#fff6fb')}
  else if(!b.alive&&M.ph!=='lobby')bigText(g,mode==='solo'?'Bloccato':'Fuori!',cx_,cy_,bs*.13,'#ff8cc0');
  g.restore();
}
function drawGrid(g,b,bx,by,bs,t,col){
  const n=b.n,pd=bs*.035,cs=(bs-2*pd)/n;b._v={x:bx+pd,y:by+pd,cs};
  g.fillStyle='rgba(0,0,0,.28)';rr(g,bx,by+bs*.025,bs,bs,bs*.06);g.fill();
  rr(g,bx,by,bs,bs,bs*.06);g.fillStyle=col;g.fill();
  rr(g,bx+pd*.45,by+pd*.45,bs-pd*.9,bs-pd*.9,bs*.05);g.fillStyle='#2b1846';g.fill();
  g.fillStyle='#3d2563';for(let i=0;i<n*n;i++)rr(g,bx+pd+(i%n)*cs+cs*.06,by+pd+(i/n|0)*cs+cs*.06,cs*.88,cs*.88,cs*.24),g.fill();
  const P=i=>[bx+pd+(i%n+.5)*cs,by+pd+((i/n|0)+.5)*cs],a=b.anim,at=a?a.t:9;
  if(a&&at<SLIDE&&a.mv.length){const k=1-(1-at/SLIDE)**2;
    for(let i=0;i<n*n;i++)if(b.c[i]<0&&i!==a.gs){const p=P(i);drawStone(g,p[0],p[1],cs)}
    for(const i of a.br){const p=P(i);drawStone(g,p[0],p[1],cs)}
    for(const[f,to,v]of a.mv){const p=P(f),q=P(to);drawMochi(g,p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k,cs,v,t,to)}
  }else{const k=a?clamp((at-SLIDE)/POP,0,1):1;
    for(let i=0;i<n*n;i++){const v=b.c[i];if(!v)continue;let s=1;
      if(a){if(a.all)s=k;else if(a.pop.includes(i))s=1+.22*Math.sin(Math.PI*k);else if(i===a.sp||i===a.gs)s=k}
      if(s<.02)continue;const p=P(i);if(v<0)drawStone(g,p[0],p[1],cs*s);else drawMochi(g,p[0],p[1],cs,v,t,i,s,b.clr>0&&v>=b.tgt)}}
}
function shade(hex,f){const q=parseInt(hex.slice(1),16);let r=q>>16,gg=q>>8&255,bb=q&255;const m=f<0?0:255,k=Math.abs(f);r=Math.round(r+(m-r)*k);gg=Math.round(gg+(m-gg)*k);bb=Math.round(bb+(m-bb)*k);return'rgb('+r+','+gg+','+bb+')'}
function drawStone(g,x,y,s){
  const w=s*.74,h=s*.66;g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(x,y+h*.48,w*.42,h*.12,0,0,7);g.fill();
  const gr=g.createLinearGradient(x,y-h/2,x,y+h/2);gr.addColorStop(0,'#c3b9d6');gr.addColorStop(1,'#857a9e');g.fillStyle=gr;
  g.beginPath();g.moveTo(x-w*.5,y+h*.2);g.quadraticCurveTo(x-w*.52,y-h*.42,x-w*.1,y-h*.5);g.quadraticCurveTo(x+w*.4,y-h*.55,x+w*.5,y-h*.05);g.quadraticCurveTo(x+w*.55,y+h*.5,x,y+h*.5);g.quadraticCurveTo(x-w*.48,y+h*.52,x-w*.5,y+h*.2);g.fill();
  g.strokeStyle='#2b1846';g.lineWidth=Math.max(1,s*.035);g.stroke();
  g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.ellipse(x-w*.18,y-h*.25,w*.14,h*.07,-.4,0,7);g.fill();
  g.strokeStyle='rgba(43,24,70,.55)';g.lineWidth=Math.max(1,s*.025);g.beginPath();g.moveTo(x+w*.02,y-h*.48);g.lineTo(x+w*.12,y-h*.2);g.lineTo(x,y-h*.02);g.lineTo(x+w*.1,y+h*.2);g.stroke();
}
/* a mochi: size grows with the stage, each stage has its colour and its own little extra */
function drawMochi(g,x,y,s,v,t,sd,k=1,joy=false,badge=true){
  const w=s*(.58+.03*(v-1))*k,h=w*.86,top=y-h/2+s*.03*k,R=h*.47,col=VCOL[v],yy=top+h/2;
  if(w<2)return;
  g.fillStyle='rgba(0,0,0,.25)';g.beginPath();g.ellipse(x,top+h+s*.01,w*.4,h*.1,0,0,7);g.fill();
  if(v===12){g.save();g.translate(x,yy);g.rotate(t*.6);g.fillStyle='rgba(255,226,110,.9)';for(let i=0;i<8;i++){g.rotate(Math.PI/4);g.beginPath();g.moveTo(-w*.1,-h*.42);g.lineTo(0,-h*.66);g.lineTo(w*.1,-h*.42);g.fill()}g.restore()}
  if(v===8){g.fillStyle=shade(col,-.12);for(const q of[-1,1]){g.beginPath();g.moveTo(x+q*w*.42,top+h*.3);g.lineTo(x+q*w*.36,top-h*.2);g.lineTo(x+q*w*.08,top+h*.08);g.fill()}
    g.fillStyle='#ffd6ea';for(const q of[-1,1]){g.beginPath();g.moveTo(x+q*w*.36,top+h*.18);g.lineTo(x+q*w*.33,top-h*.06);g.lineTo(x+q*w*.18,top+h*.08);g.fill()}}
  const gr=g.createRadialGradient(x-w*.2,top+h*.25,w*.05,x,yy,w*.62);gr.addColorStop(0,shade(col,.5));gr.addColorStop(.65,col);gr.addColorStop(1,shade(col,-.2));
  g.fillStyle=gr;rr(g,x-w/2,top,w,h,R);g.fill();g.strokeStyle='rgba(43,24,70,.6)';g.lineWidth=Math.max(1,w*.035);g.stroke();
  const ty=top;g.lineCap='round';
  if(v===1){for(const[a,b2,c2]of[[-.22,.22,'#ff8cc0'],[.2,.18,'#6fe0b0'],[.02,.12,'#7cc8ff']]){g.fillStyle=c2;rr(g,x+a*w-w*.04,ty+b2*h-h*.015,w*.08,h*.04,h*.02);g.fill()}}
  else if(v===2){g.strokeStyle='#36a878';g.lineWidth=Math.max(1,w*.04);g.beginPath();g.moveTo(x,ty+h*.04);g.lineTo(x,ty-h*.14);g.stroke();g.fillStyle='#6fe0b0';
    for(const q of[-1,1]){g.beginPath();g.ellipse(x+q*w*.1,ty-h*.16,w*.1,w*.05,q*-.5,0,7);g.fill()}}
  else if(v===3){g.fillStyle='#d8efff';g.beginPath();g.moveTo(x+w*.05,ty-h*.22);g.quadraticCurveTo(x+w*.17,ty-h*.02,x+w*.05,ty+h*.04);g.quadraticCurveTo(x-w*.07,ty-h*.02,x+w*.05,ty-h*.22);g.fill();g.strokeStyle='rgba(43,24,70,.5)';g.lineWidth=Math.max(1,w*.025);g.stroke()}
  else if(v===4){g.fillStyle='#ff8cc0';const bx2=x-w*.27,by2=ty+h*.06;for(const q of[-1,1]){g.beginPath();g.moveTo(bx2,by2);g.lineTo(bx2+q*w*.16,by2-h*.1);g.lineTo(bx2+q*w*.16,by2+h*.1);g.fill()}g.fillStyle='#d1609a';g.beginPath();g.arc(bx2,by2,w*.045,0,7);g.fill()}
  else if(v===5){star(g,x+w*.26,ty+h*.1,w*.12,'#ff8cc0')}
  else if(v===6){g.strokeStyle='#8a5a3a';g.lineWidth=Math.max(1,w*.035);g.beginPath();g.moveTo(x,ty+h*.05);g.lineTo(x+w*.02,ty-h*.1);g.stroke();g.fillStyle='#6fe0b0';g.beginPath();g.ellipse(x+w*.13,ty-h*.08,w*.13,w*.06,-.4,0,7);g.fill()}
  else if(v===7){g.fillStyle='#fff6fb';for(const[a,r]of[[-.16,.12],[0,.16],[.16,.12]]){g.beginPath();g.arc(x+a*w,ty+h*.02,w*r,0,7);g.fill()}g.strokeStyle='rgba(43,24,70,.35)';g.lineWidth=Math.max(1,w*.02);g.beginPath();g.arc(x,ty+h*.02,w*.16,Math.PI*1.1,Math.PI*1.9);g.stroke()}
  else if(v===9){g.fillStyle='#fff6fb';rr(g,x-w*.2,ty-h*.08,w*.4,h*.16,h*.03);g.fill();for(const[a,r]of[[-.14,.12],[0,.15],[.14,.12]]){g.beginPath();g.arc(x+a*w,ty-h*.14,w*r,0,7);g.fill()}g.strokeStyle='rgba(43,24,70,.4)';g.lineWidth=Math.max(1,w*.02);rr(g,x-w*.2,ty-h*.08,w*.4,h*.16,h*.03);g.stroke()}
  else if(v===10){g.strokeStyle='rgba(255,246,251,.8)';g.lineWidth=Math.max(1,w*.03);for(let i=0;i<3;i++){g.beginPath();g.moveTo(x+w*.12-i*w*.05,ty+h*.1+i*h*.05);g.lineTo(x-w*.12-i*w*.05,ty+h*.18+i*h*.05);g.stroke()}star(g,x+w*.24,ty+h*.05,w*.13,'#ffd84a')}
  else if(v===11){g.fillStyle='#fff3bd';for(const[a,b2]of[[-.25,.55],[.24,.6],[-.1,.78],[.12,.8],[.3,.38],[-.32,.34]]){g.beginPath();g.ellipse(x+a*w,ty+b2*h,w*.025,w*.035,0,0,7);g.fill()}
    g.fillStyle='#36a878';for(let i=-2;i<=2;i++){g.beginPath();g.ellipse(x+i*w*.08,ty+h*.02,w*.07,w*.035,i*.5,0,7);g.fill()}}
  else if(v===12){g.fillStyle='#ffd84a';g.beginPath();g.moveTo(x-w*.22,ty+h*.06);g.lineTo(x-w*.26,ty-h*.2);g.lineTo(x-w*.1,ty-h*.06);g.lineTo(x,ty-h*.26);g.lineTo(x+w*.1,ty-h*.06);g.lineTo(x+w*.26,ty-h*.2);g.lineTo(x+w*.22,ty+h*.06);g.closePath();g.fill();g.strokeStyle='#d9a800';g.lineWidth=Math.max(1,w*.025);g.stroke();g.fillStyle='#ff5f7e';g.beginPath();g.arc(x,ty-h*.02,w*.035,0,7);g.fill()}
  const blink=((t+sd*.37)%4.3)<.13;face(g,x,yy+h*.08,w*.4,joy?1:blink?1:0);
  if(v===10){g.strokeStyle='#2b1846';g.lineWidth=Math.max(1,w*.03);for(const q of[-1,1]){g.beginPath();g.arc(x+q*w*.136,yy+h*.08,w*.09,0,7);g.stroke()}g.beginPath();g.moveTo(x-w*.05,yy+h*.08);g.lineTo(x+w*.05,yy+h*.08);g.stroke()}
  // stage number, so the order is never a guess
  if(badge&&s*k>=26&&k>.6){const r=Math.max(6,s*.12),bxx=x+w*.36,byy=top+h*.84;g.fillStyle='#fff6fb';g.beginPath();g.arc(bxx,byy,r,0,7);g.fill();g.strokeStyle='#2b1846';g.lineWidth=Math.max(1,r*.18);g.stroke();
    g.fillStyle='#2b1846';g.textAlign='center';g.textBaseline='middle';g.font=`700 ${Math.round(r*1.25)}px Fredoka,sans-serif`;g.fillText(String(v),bxx,byy+r*.05)}
}
function star(g,x,y,r,col){g.fillStyle=col;g.beginPath();for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,q=i%2?r*.45:r;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.closePath();g.fill();g.strokeStyle='rgba(43,24,70,.5)';g.lineWidth=Math.max(1,r*.12);g.stroke()}
let demo=null;
function demoB(){if(!demo)demo={id:'demo',slot:0,kind:'remote',n:4,c:[1,2,3,4,8,7,6,5,9,10,11,12,0,-1,0,2],lv:1,tgt:5,sc:0,alive:true,clr:0,stuck:false,anim:null,shake:0,pend:0};return demo}
