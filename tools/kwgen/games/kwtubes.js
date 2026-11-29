/* ======================================================================================================
   KWTubes: glass test tubes full of coloured jelly. Pour the top run of one tube into another (empty, or same
   colour on top, with room) until every colour sits whole in its own tube. Levels come from a seed, are checked
   with an A* solver before use, and get harder: more colours, fewer spare tubes, hidden layers, tubes of other heights.
   ====================================================================================================== */
/*CORE*/
/* ---------- core: levels, rules, solver (pure functions, no framework globals) ----------
   A tube is a string, bottom first, one char per jelly layer ('a'..'l' = colour 0..11). caps[i] = height of tube i.
   Every colour has exactly K layers. Solved: every tube is empty or holds the K layers of one colour. */
const K=4,NCOL=12;
function mul(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hash2(a,b){let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+0x632be5ab,0xc2b2ae35);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;h=Math.imul(h,0x297a2d39);h^=h>>>15;return h>>>0}
function runLen(x){const c=x[x.length-1];let k=1;while(k<x.length&&x[x.length-1-k]===c)k++;return k}
function doneT(x){return x.length===K&&runLen(x)===K}
function solvedT(t){for(const x of t)if(x.length&&!doneT(x))return false;return true}
function segs(t){let s=0;for(const x of t){if(!x.length)continue;s++;for(let i=1;i<x.length;i++)if(x[i]!==x[i-1])s++}return s}
function nColours(t){const s=new Set();for(const x of t)for(const c of x)s.add(c);return s.size}
/* how many layers a pour from i to j moves (0 = not allowed): the top run, as much as fits */
function canPour(t,caps,i,j){if(i===j)return 0;const a=t[i],b=t[j];if(!a.length||b.length>=caps[j])return 0;const c=a[a.length-1];if(b.length&&b[b.length-1]!==c)return 0;return Math.min(runLen(a),caps[j]-b.length)}
function pourS(t,i,j,k){const n=t.slice();n[j]=t[j]+t[i].slice(t[i].length-k);n[i]=t[i].slice(0,t[i].length-k);return n}
function keyOf(t,caps){const a=new Array(t.length);for(let i=0;i<t.length;i++)a[i]=caps[i]+t[i];a.sort();return a.join(',')}
/* candidate moves for the solver: skip finished tubes, pointless moves into an empty tube, and twin empty tubes */
function solverMoves(t,caps){
  const out=[];
  for(let i=0;i<t.length;i++){const a=t[i];if(!a.length||doneT(a))continue;const uni=runLen(a)===a.length;
    const emp=new Set();
    for(let j=0;j<t.length;j++){const k=canPour(t,caps,i,j);if(!k)continue;
      if(!t[j].length){if(uni&&caps[j]<=caps[i])continue;if(uni&&caps[i]>=K)continue;if(emp.has(caps[j]))continue;emp.add(caps[j])}
      out.push(i,j,k)}}
  return out;
}
/* weighted A*: h = segments - colours is a lower bound (a pour joins at most two segments), so w=1 gives the shortest solution */
function astar(t0,caps,budget,w){
  const nC=nColours(t0),H=t=>segs(t)-nC;
  const st=[t0],par=[-1],mv=[null],gg=[0],seen=new Map([[keyOf(t0,caps),0]]);
  const hf=[],hg=[],hi=[];   // binary heap on (f, -g, id)
  const less=(a,b)=>hf[a]<hf[b]||(hf[a]===hf[b]&&(hg[a]>hg[b]||(hg[a]===hg[b]&&hi[a]<hi[b])));
  const sw=(a,b)=>{let x=hf[a];hf[a]=hf[b];hf[b]=x;x=hg[a];hg[a]=hg[b];hg[b]=x;x=hi[a];hi[a]=hi[b];hi[b]=x};
  const push=(f,g,id)=>{hf.push(f);hg.push(g);hi.push(id);let c=hf.length-1;while(c>0){const p=(c-1)>>1;if(less(c,p)){sw(c,p);c=p}else break}};
  const pop=()=>{const id=hi[0],n=hf.length-1;sw(0,n);hf.pop();hg.pop();hi.pop();let c=0;for(;;){const l=2*c+1,r=l+1;let m=c;if(l<n&&less(l,m))m=l;if(r<n&&less(r,m))m=r;if(m===c)break;sw(c,m);c=m}return id};
  push(w*H(t0),0,0);let exp=0;
  while(hf.length){
    const id=pop(),t=st[id],g=gg[id];
    if(seen.get(keyOf(t,caps))<g)continue;
    if(solvedT(t)){const p=[];for(let k=id;par[k]>=0;k=par[k])p.push(mv[k]);return{moves:p.reverse(),exp}}
    if(++exp>budget)return{moves:null,exp};
    const ms=solverMoves(t,caps);
    for(let q=0;q<ms.length;q+=3){const nt=pourS(t,ms[q],ms[q+1],ms[q+2]),key=keyOf(nt,caps),ng=g+1,old=seen.get(key);
      if(old!==undefined&&old<=ng)continue;seen.set(key,ng);
      const nid=st.length;st.push(nt);par.push(id);mv.push([ms[q],ms[q+1]]);gg.push(ng);push(ng+w*H(nt),ng,nid)}
  }
  return{moves:null,exp};
}
/* level check (mode 'gen'): up to 6 colours exact first, then weighted (a few moves over the shortest, much faster);
   a mix that needs more than the budget is thrown away. Hints and bots get a bigger budget. Returns {moves, opt} or null */
function solve(t,caps,big){
  const tries=big==='gen'?(nColours(t)<=6?[[1,3000],[1.5,6000]]:[[1.5,3000],[4,6000]]):[[1.5,5000],[4,12000]];
  let exp=0;
  for(const[w,b]of tries){const r=astar(t,caps,b,w);exp+=r.exp;if(r.moves)return{moves:r.moves,opt:w===1,exp}}
  return null;
}
/* difficulty from the level index: colours 3 -> 12, empty tubes 2 -> 1 (+ a short one), twists from level 6 */
function spec(idx){
  const n=idx<4?3+idx:Math.min(NCOL,7+((idx-4)>>1));
  const tw=idx<5?'':['hid','tall',''][idx%3];
  let caps=new Array(n).fill(K),emp=[K,K];
  if(tw==='tall'){const k=n>=8?2:1;for(let i=0;i<k;i++){caps[i]=K+1;caps[n-1-i]=K-1}}
  if(tw===''&&idx>=8)emp=[K,2];
  return{n,tw,caps,emp};
}
function genLevel(seed,idx){
  const sp=spec(idx),r=mul(hash2(seed|0,idx*7919+13));
  let emp=sp.emp.slice();
  for(let at=0;at<60;at++){
    if(at===30)emp.push(K);              // very unlucky: one more empty tube
    // colours: pick n of the 12 at random, so the palette changes from level to level
    const pal=[...Array(NCOL).keys()];for(let i=pal.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[pal[i],pal[j]]=[pal[j],pal[i]]}
    const bag=[];for(let c=0;c<sp.n;c++)for(let k=0;k<K;k++)bag.push(String.fromCharCode(97+pal[c]));
    for(let i=bag.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[bag[i],bag[j]]=[bag[j],bag[i]]}
    const cc=sp.caps.slice();for(let i=cc.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[cc[i],cc[j]]=[cc[j],cc[i]]}
    const t=[];let p=0;for(const c of cc){t.push(bag.slice(p,p+c).join(''));p+=c}
    // no tube already finished, nothing too easy
    if(t.some(x=>doneT(x)||(x.length>=3&&runLen(x)>=3)))continue;
    if(segs(t)-sp.n<sp.n*1.6)continue;
    const caps=cc.concat(emp),tubes=t.concat(emp.map(()=>''));
    if(caps.filter(c=>c>=K).length<sp.n)continue;
    const s=solve(tubes,caps,'gen');
    if(!s||s.moves.length<sp.n+1)continue;
    const hid=tubes.map(x=>[...x].map((c,i)=>sp.tw==='hid'&&i<x.length-1));
    return{idx,n:sp.n,tw:sp.tw,caps,tubes,hid,par:s.moves.length,opt:s.opt,sol:s.moves,tries:at+1};
  }
  return null;
}
/*ENDCORE*/

/* ---------- game ---------- */
const COL=['#ff8cc0','#6fe0b0','#ffd84a','#7cc8ff','#b393ff','#ff9f5a','#ff5577','#a6e05a','#2fb8b0','#b07a52','#f6efff','#5c6cff'];
const GLC=['rgba(43,24,70,.5)','rgba(43,24,70,.5)','rgba(43,24,70,.5)','rgba(43,24,70,.5)','rgba(255,255,255,.8)','rgba(43,24,70,.5)','rgba(255,255,255,.8)','rgba(43,24,70,.5)','rgba(255,255,255,.8)','rgba(255,255,255,.8)','rgba(43,24,70,.45)','rgba(255,255,255,.85)'];
const RACE_N=5,RACE_MS=6*60000,RACE_START=2,ANIM=.62;
const LV=new Map();        // seed:idx -> level (shared by every board of this browser)
function getLevel(seed,idx){const k=seed+':'+idx;let L=LV.get(k);if(!L){L=genLevel(seed,idx);if(LV.size>40)LV.clear();LV.set(k,L)}return L}
function preload(seed,idx){setTimeout(()=>{if(M.seed===seed)getLevel(seed,idx)},120)}
const B=new Map();
let best=store.get('kwtubes-best',{p:0,l:0});if(!best||typeof best!=='object')best={p:0,l:0};
let padVis=false;
function checkPad(){const e=document.querySelector('.pad');padVis=!!e&&getComputedStyle(e).display!=='none'}
let uid=1;
function newBoard(id,i){return{id,slot:i,kind:kindOf(id),lv:0,idx:0,L:null,t:[],ids:[],caps:[],hidS:new Set(),seen:new Set(),sel:-1,cur:0,kbd:false,hist:[],moves:0,pts:0,hints:0,bonus:false,anim:null,ft:0,freeze:0,clearT:0,gain:0,think:2,plan:null,hint:null,hintAt:-1,banner:0,msg:'',msgT:0,shake:-1,shakeT:0,popT:{},rows:1,disp:null,lastT:0}}
function loadLevel(b,idx){
  const L=getLevel(M.seed,idx);b.idx=idx;b.L=L;b.t=L.tubes.slice();b.caps=L.caps.slice();
  b.ids=L.tubes.map(x=>[...x].map(()=>uid++));b.hidS=new Set();b.seen=new Set();
  L.hid.forEach((h,ti)=>h.forEach((q,k)=>{if(q)b.hidS.add(b.ids[ti][k])}));
  b.init={t:b.t.slice(),ids:b.ids.map(a=>a.slice())};
  b.sel=-1;b.hist=[];b.moves=0;b.hints=0;b.bonus=false;b.anim=null;b.clearT=0;b.plan=null;b.hint=null;b.hintAt=-1;b.banner=1.9;b.popT={};b.freeze=0;
  b.cur=Math.min(b.cur,b.t.length-1);b.think=2.2+Math.random()*1.5;
  if(b.kind!=='remote')preload(M.seed,idx+1);
}
const isHid=(b,ti,k)=>b.hidS.has(b.ids[ti][k])&&!b.seen.has(b.ids[ti][k]);
function reveal(b){for(let i=0;i<b.t.length;i++)if(b.ids[i].length)b.seen.add(b.ids[i][b.ids[i].length-1])}
function canAct(b){return b.kind!=='remote'&&live()&&M.ph==='run'&&!b.clearT&&b.freeze<=0&&!(b.ft&&mode!=='solo')&&b.L}
function say(b,s,t=2.2){b.msg=s;b.msgT=t}
function pour(b,i,j){
  const k=canPour(b.t,b.caps,i,j);if(!k)return false;
  b.hist.push({t:b.t.slice(),ids:b.ids.map(a=>a.slice())});if(b.hist.length>300)b.hist.shift();
  const c=b.t[i].charCodeAt(b.t[i].length-1)-97,moved=b.ids[i].slice(b.ids[i].length-k);
  b.t=pourS(b.t,i,j,k);b.ids=b.ids.slice();b.ids[i]=b.ids[i].slice(0,b.ids[i].length-k);b.ids[j]=b.ids[j].concat(moved);
  for(const q of moved)b.seen.add(q);reveal(b);
  b.moves++;b.sel=-1;b.hint=null;b.anim={i,j,k,c,p:0};
  if(b.kind==='me')sfx('glug',[k,b.t[j].length,b.caps[j]]);
  if(doneT(b.t[j]))b.popT[j]=1;
  if(solvedT(b.t))b.clearT=1.5;
  return true;
}
function undo(b){if(!canAct(b)||!b.hist.length)return;b.anim=null;const h=b.hist.pop();b.t=h.t;b.ids=h.ids;b.sel=-1;b.hint=null;b.plan=null;reveal(b);if(b.kind==='me')sfx('undo')}
function restart(b){if(!canAct(b)||!b.hist.length)return;b.anim=null;b.hist.push({t:b.t.slice(),ids:b.ids.map(a=>a.slice())});b.t=b.init.t.slice();b.ids=b.init.ids.map(a=>a.slice());if(b.bonus){b.t.push('');b.ids.push([])}b.sel=-1;b.hint=null;b.plan=null;reveal(b);if(b.kind==='me')sfx('undo')}
function hint(b){
  if(!canAct(b))return;b.anim=null;
  if(b.hintAt!==b.moves||!b.hint){
    const r=solve(b.t,b.caps,true);
    if(!r){say(b,'Così non si chiude più: annulla qualche mossa.',3);if(b.kind==='me')sfx('no');return}
    b.hints++;b.hintAt=b.moves;b.hint={i:r.moves[0][0],j:r.moves[0][1],t:4};
    if(mode!=='solo'){b.freeze=2;say(b,'Aiuto: 2 secondi di attesa',2)}
  }else b.hint.t=4;
  if(b.kind==='me')sfx('hint');
}
function bonus(b){
  if(!canAct(b))return;
  if(b.bonus){say(b,'La provetta in più si usa una volta per livello.');if(b.kind==='me')sfx('no');return}
  b.bonus=true;b.t=b.t.concat('');b.ids=b.ids.concat([[]]);b.caps=b.caps.concat(K);for(const h of b.hist){h.t.push('');h.ids.push([])}
  b.hint=null;b.plan=null;
  if(mode!=='solo'){b.freeze=5;say(b,'Provetta in arrivo: 5 secondi',2)}else say(b,'Provetta in più: −20 punti a fine livello');
  if(b.kind==='me')sfx('bonus');
}
/* a tap (or Space) on tube i: select it, pour into it, or switch the selection */
function act(b,i){
  if(!canAct(b)||i<0||i>=b.t.length)return;
  if(b.anim)b.anim=null;
  if(b.sel<0){if(b.t[i].length&&!doneT(b.t[i])){b.sel=i;if(b.kind==='me')sfx('pick')}else{b.shake=i;b.shakeT=.3;if(b.kind==='me')sfx('no')}return}
  if(b.sel===i){b.sel=-1;if(b.kind==='me')sfx('drop');return}
  if(pour(b,b.sel,i))return;
  if(b.t[i].length&&!doneT(b.t[i])){b.sel=i;if(b.kind==='me')sfx('pick')}else{b.shake=i;b.shakeT=.3;b.sel=-1;if(b.kind==='me')sfx('no')}
}
function levelDone(b){
  const L=b.L,par=L.par,g=Math.max(5,10*L.n+(b.moves<=par?5*L.n:0)-5*b.hints-(b.bonus?20:0));
  b.pts+=g;b.gain=g;b.lv++;
  if(mode==='solo'&&b.kind==='me'&&b.pts>best.p){best={p:b.pts,l:b.lv};store.set('kwtubes-best',best)}
  if(mode!=='solo'&&b.lv>=M.N){b.ft=Math.max(1,performance.now()-runAt);b.anim=null;if(b.kind==='me')sfx('finish');publish(true);return}
  loadLevel(b,(mode==='solo'?0:M.st)+b.lv);publish(true);
}
/* bot: follows a solver plan at a human pace, sometimes slips and plans again */
function botStep(b,dt){
  if(!canAct(b)||b.anim)return;
  const sp=GAME.dbg.botSpeed||1;b.think-=dt*sp;if(b.think>0)return;
  if(!b.plan||!b.plan.length){const r=solve(b.t,b.caps,true);if(!r){if(b.hist.length>6)restart(b);else undo(b);b.think=1.2;return}b.plan=r.moves}
  let mv=b.plan.shift();
  if(Math.random()<.07&&b.L.n>4){const ms=solverMoves(b.t,b.caps);if(ms.length>=6){const q=3*Math.floor(Math.random()*ms.length/3);mv=[ms[q],ms[q+1]];b.plan=null}}
  b.sel=mv[0];
  setTimeout(()=>{if(B.get(b.id)===b&&b.sel===mv[0]&&canAct(b)){if(!pour(b,mv[0],mv[1])){b.plan=null;b.sel=-1}}},350/sp);
  b.think=.8+Math.random()*1.1+(b.t[mv[0]]&&b.t[mv[0]].length>3?.3:0);
}
/* host hand-over: the new host rebuilds each bot from what the old host last published and plays on from there;
   a former host stops driving bots and shows them as remote boards */
function takeBot(b){
  b.kind='bot';b.anim=null;b.plan=null;b.sel=-1;b.hint=null;b.hist=[];b.freeze=0;b.think=1+Math.random();b._cheer=0;
  const L=getLevel(M.seed,b.idx);if(!L)return;b.L=L;
  b.hidS=new Set();b.seen=new Set();
  b.init={t:L.tubes.slice(),ids:L.tubes.map(x=>[...x].map(()=>uid++))};L.hid.forEach((h,ti)=>h.forEach((q,k)=>{if(q)b.hidS.add(b.init.ids[ti][k])}));
  if(b.disp&&b.dcaps&&b.dcaps.length>=L.caps.length){
    b.t=b.disp.map(x=>x.toLowerCase());b.caps=b.dcaps.slice();b.bonus=b.caps.length>L.caps.length;
    b.ids=b.disp.map(x=>[...x].map(c=>{const q=uid++;if(c>='A'&&c<='L')b.hidS.add(q);return q}));
  }else{b.t=b.init.t.slice();b.ids=b.init.ids.map(a=>a.slice());b.caps=L.caps.slice();b.bonus=false}
  reveal(b);
  b.clearT=!b.ft&&solvedT(b.t)?1:0;
}
function dropBot(b){b.disp=enc(b).split('|');b.dcaps=b.caps.slice();b.kind='remote';b.anim=null;b.plan=null;b.clearT=0;b.freeze=0}
/* network form: tubes joined by |, uppercase = still hidden; caps as digits */
function enc(b){return b.t.map((x,i)=>[...x].map((c,k)=>isHid(b,i,k)?c.toUpperCase():c).join('')).join('|')}
function dec(s){if(typeof s!=='string'||s.length>140)return null;const a=s.split('|');if(a.length>16||!a.every(x=>/^[a-lA-L]{0,6}$/.test(x)))return null;return a}
function view(b){
  if(b.kind!=='remote'||!b.disp)return{t:b.t,caps:b.caps,hid:(i,k)=>isHid(b,i,k)};
  return{t:b.disp.map(x=>x.toLowerCase()),caps:b.dcaps,hid:(i,k)=>{const c=b.disp[i][k];return c>='A'&&c<='L'}};
}
const GAME={
  max:4,goal:1,bots:true,local:true,localBots:false,endMs:2600,noRoundScore:true,pubMs:120,
  get countMs(){return mode==='solo'?0:3000},
  fill(){return mode==='net'?3:1},
  blurb:'Provette di vetro piene di gelatine colorate. Versa da una provetta all\'altra finché ogni colore è tutto insieme nella sua.',
  soloLabel:'Gioca da solo',localLabel:'Gara in due sullo stesso PC',netLabel:'Gara in rete',
  hint:'Invio per giocare · tocca una provetta, poi quella dove versare',
  pauseText:'Le gelatine riposano, le provette aspettano.',
  mInit(){return{seed:1,N:RACE_N,dur:RACE_MS,st:RACE_START}},
  reset(){B.clear()},
  hostChange(h){if(mode!=='net')return;for(const b of B.values()){if(!b.id.startsWith('bot'))continue;if(h&&b.kind==='remote')takeBot(b);else if(!h&&b.kind==='bot')dropBot(b)}},
  resize(){checkPad()},
  roundInit(){M.seed=1+rnd(2147483646);M.N=RACE_N;M.dur=RACE_MS;M.st=mode==='solo'?0:RACE_START},
  onRound(){B.clear();M.sl.forEach((id,i)=>{const b=newBoard(id,i);B.set(id,b);loadLevel(b,mode==='solo'?0:M.st)})},
  director(now){
    if(mode==='solo')return null;
    const bs=M.sl.map(id=>B.get(id)).filter(b=>b&&present(b.id));
    if(mode==='net'&&!bs.some(b=>!b.id.startsWith('bot')))return{win:null,final:true,champ:'none'};
    const fin=bs.filter(b=>b.ft>0).sort((a,b)=>a.ft-b.ft);
    if(fin.length)return{win:fin[0].id,final:true,champ:fin[0].id};
    if(now>=runAt+M.dur){
      const r=bs.slice().sort((a,b)=>b.lv-a.lv||b.pts-a.pts);
      const w=r[0]&&(!r[1]||r[1].lv!==r[0].lv||r[1].pts!==r[0].pts)?r[0].id:null;
      return{win:w,final:true,champ:w||'none'};
    }
    return null;
  },
  update(dt,run){
    for(const b of B.values()){
      if(b.anim){b.anim.p+=dt/ANIM;if(b.anim.p>=1){if(b.popT[b.anim.j]===1){b.popT[b.anim.j]=.9;if(b.kind==='me')sfx('full');const v=b._tv&&b._tv[b.anim.j];if(v)burst(v.cx,v.yt,COL[b.anim.c],14,170)}b.anim=null}}
      for(const k in b.popT)if(b.popT[k]<1){b.popT[k]-=dt;if(b.popT[k]<=0)delete b.popT[k]}
      b.banner=Math.max(0,b.banner-dt);b.msgT=Math.max(0,b.msgT-dt);b.shakeT=Math.max(0,b.shakeT-dt);
      if(b.hint){b.hint.t-=dt;if(b.hint.t<=0)b.hint=null}
      if(b.kind==='remote'||!run||M.ph!=='run')continue;
      if(b.freeze>0)b.freeze-=dt;
      if(b.clearT>0&&!b.anim){b.clearT-=dt;if(b.clearT<=1.3&&!b._cheer){b._cheer=1;if(b.kind==='me')sfx('clear');const r=b._rect;if(r)for(let q=0;q<3;q++)burst(r.x+r.w*(.25+q*.25),r.y+r.h*.45,COL[(b.idx+q*3)%12],16,240)}
        if(b.clearT<=0){b.clearT=0;b._cheer=0;levelDone(b)}}
      if(b.kind==='bot')botStep(b,dt);
    }
  },
  draw(g,t){
    g.fillStyle='#2b1846';g.fillRect(0,0,W,H);
    g.fillStyle='rgba(207,195,230,.06)';for(let y=18;y<H;y+=36)for(let x=18+((y/36|0)%2)*18;x<W;x+=36){g.beginPath();g.arc(x,y,2,0,7);g.fill()}
    const mine=localIds.map(id=>B.get(id)).filter(Boolean),others=M.sl.filter(id=>!localIds.includes(id)).map(id=>B.get(id)).filter(Boolean);
    if(!mine.length){drawDemo(g,t);return}
    let mx=0,my=0,mw=W,mh=H;
    if(others.length){
      if(W>=H*1.05){const sw=Math.min(230,W*.3);mw=W-sw;const ch=Math.min(190,(H-12)/others.length);others.forEach((b,k)=>drawMini(g,b,mw,6+k*ch,sw-8,ch-8,t))}
      else{const sh=Math.min(118,H*.2);my=sh;mh=H-sh;const cw=(W-8)/others.length;others.forEach((b,k)=>drawMini(g,b,4+k*cw,4,cw-6,sh-8,t))}
    }
    if(mine.length===2){if(mw>mh*.95){drawBoard(g,mine[0],mx,my,mw/2,mh,t);drawBoard(g,mine[1],mx+mw/2,my,mw/2,mh,t)}else{drawBoard(g,mine[0],mx,my,mw,mh/2,t);drawBoard(g,mine[1],mx,my+mh/2,mw,mh/2,t)}}
    else drawBoard(g,mine[0],mx,my,mw,mh,t);
  },
  mine(){return[...B.values()].filter(b=>b.kind!=='remote'&&b.L).map(b=>({i:b.id,r:M.rd,lv:b.lv,x:b.idx,t:enc(b),c:b.caps.join(''),mv:b.moves,p:b.pts,ft:Math.round(b.ft),s:b.sel,pr:b.L.par}))},
  apply(e){
    const b=B.get(e.i);if(!b||b.kind!=='remote'||e.r!==M.rd)return;
    const t=dec(e.t),c=typeof e.c==='string'&&/^[2-6]{1,16}$/.test(e.c)?[...e.c].map(Number):null;
    if(t&&c&&t.length===c.length&&t.every((x,i)=>x.length<=c[i])){b.disp=t;b.dcaps=c}
    b.lastT=performance.now();b.lv=num(e.lv,0,99,0)|0;b.idx=num(e.x,0,999,0)|0;b.moves=num(e.mv,0,1e5,0)|0;b.pts=num(e.p,0,1e7,0)|0;b.ft=num(e.ft,0,1e8,0);
    b.sel=num(e.s,-1,15,-1)|0;b.rpar=num(e.pr,0,999,0)|0;
  },
  adopt(m){M.seed=num(m.seed,1,2147483647,1)|0;M.N=num(m.N,1,20,RACE_N)|0;M.dur=num(m.dur,30000,3600000,RACE_MS);M.st=num(m.st,0,30,RACE_START)|0},
  scoreText(id){const b=B.get(id);if(!b)return'0';return mode==='solo'?String(b.pts):b.lv+'/'+M.N},
  out(id){return mode==='net'&&!present(id)},
  roundLine(){
    if(mode==='solo'){const b=B.get(localIds[0]);return'Livello '+(b?b.lv+1:1)+' · record '+best.p+' punti'}
    return'Gara: vince chi chiude per primo '+M.N+' livelli. Allo scadere dei '+Math.round(M.dur/60000)+' minuti conta chi ne ha chiusi di più.';
  },
  endText(){const w=M.win;if(!w)return'Pareggio!';return localIds.includes(w)&&mode==='net'?'Hai vinto!':nameOf(w)+' vince!'},
  overText(){
    if(mode==='solo')return null;
    const r=M.sl.map(id=>B.get(id)).filter(Boolean).sort((a,b)=>(b.lv-a.lv)||(b.pts-a.pts));
    const c=M.champ,t=c&&c!=='none'?(localIds.includes(c)&&mode==='net'?'Hai vinto!':'Vince '+nameOf(c)+'!'):'Pareggio';
    return[t,r.map(b=>nameOf(b.id)+': '+b.lv+(b.lv===1?' livello, ':' livelli, ')+b.pts+' punti').join(' · ')];
  },
  key(e,down){
    if(!down)return['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Space'].includes(e.code);
    const L=mode==='local';
    const P1={KeyA:'L',KeyD:'R',KeyW:'U',KeyS:'D',Space:'A',KeyQ:'Z',KeyE:'H',KeyR:'X',KeyF:'B'};
    const P2={ArrowLeft:'L',ArrowRight:'R',ArrowUp:'U',ArrowDown:'D',Enter:'A',NumpadEnter:'A',Backspace:'Z',ShiftRight:'H'};
    const S={ArrowLeft:'L',KeyA:'L',ArrowRight:'R',KeyD:'R',ArrowUp:'U',KeyW:'U',ArrowDown:'D',KeyS:'D',Space:'A',Enter:'A',NumpadEnter:'A',KeyZ:'Z',Backspace:'Z',KeyR:'X',KeyH:'H',KeyT:'B'};
    let p=0,a;if(L){a=P1[e.code];if(!a){a=P2[e.code];p=1}}else a=S[e.code];
    if(!a)return false;
    const b=B.get(localIds[p]);if(!b)return true;
    if('LRUD'.includes(a)){const n=b.t.length,row=Math.ceil(n/b.rows);if(!b.kbd){b.kbd=true;return true}
      b.cur=a==='L'?(b.cur+n-1)%n:a==='R'?(b.cur+1)%n:a==='U'?(b.cur-row>=0?b.cur-row:b.cur):(b.cur+row<n?b.cur+row:b.cur);if(b.kind==='me')sfx('tick');return true}
    if(e.repeat)return true;
    if(a==='A'){if(!b.kbd){b.kbd=true;return true}act(b,b.cur)}else if(a==='Z')undo(b);else if(a==='X')restart(b);else if(a==='H')hint(b);else if(a==='B')bonus(b);
    return true;
  },
  pad(a,down){if(!down)return;const b=B.get(localIds[0]);if(!b)return;if(a==='Z')undo(b);else if(a==='X')restart(b);else if(a==='H')hint(b);else if(a==='B')bonus(b)},
  pointer(type,x,y){
    if(type!=='pointerdown')return;
    for(const id of localIds){const b=B.get(id);if(!b||!b._rect)continue;const r=b._rect;if(x<r.x||x>r.x+r.w||y<r.y||y>r.y+r.h)continue;
      if(b._btn)for(const q of b._btn)if(x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h){({Z:undo,X:restart,H:hint,B:bonus})[q.a](b);return}
      if(b._tv){let bi=-1,bd=1e9;b._tv.forEach((v,i)=>{if(x>=v.cx-v.hw&&x<=v.cx+v.hw&&y>=v.top&&y<=v.bot){const d=Math.abs(x-v.cx);if(d<bd){bd=d;bi=i}}});if(bi>=0){b.kbd=false;b.cur=bi;act(b,bi)}else if(b.sel>=0){b.sel=-1}}
      return}
  },
  sfx(k,a){
    if(k==='glug'){const[n,lvl,cap]=a;for(let i=0;i<n;i++){const f=260+((lvl-n+i+1)/cap)*260;tone(f,.09,'sine',.09,.2+i*.12,.62);tone(f*2.02,.05,'triangle',.02,.2+i*.12+.03,.8)}tone(1500,.04,'triangle',.02,0,1.2)}
    else if(k==='pick')tone(620,.07,'triangle',.045,0,1.35);
    else if(k==='drop')tone(560,.07,'triangle',.035,0,.75);
    else if(k==='tick')tone(900,.025,'triangle',.02);
    else if(k==='no'){tone(220,.09,'square',.03,0,.85);tone(190,.1,'square',.025,.08,.8)}
    else if(k==='undo')tone(700,.08,'sine',.05,0,.6);
    else if(k==='full')[1047,1319,1568].forEach((f,i)=>tone(f,.09,'triangle',.04,i*.06));
    else if(k==='clear')[659,784,988,1319].forEach((f,i)=>tone(f,.14,'triangle',.05,i*.09));
    else if(k==='hint')[880,1175].forEach((f,i)=>tone(f,.1,'sine',.045,i*.09));
    else if(k==='bonus')[392,523,659].forEach((f,i)=>tone(f,.1,'square',.03,i*.07));
    else if(k==='finish')[523,659,784,1047,1319].forEach((f,i)=>tone(f,.12,'triangle',.05,i*.08));
  }
};
GAME.dbg={get B(){return B},getLevel,genLevel,solve,spec,canPour,pourS,solvedT,act,undo,restart,hint,bonus,
  /* play the solver's moves on a board with no animation; n moves, or all */
  auto(id,n=999){const b=B.get(id);if(!b)return-1;const r=solve(b.t,b.caps,true);if(!r)return-2;let k=0;for(const[i,j]of r.moves){if(k>=n)break;pour(b,i,j);b.anim=null;k++}return k},
  jump(id,idx){const b=B.get(id);b.lv=idx;loadLevel(b,idx);return b.L.tw+" "+b.L.n},
  state(id){const b=B.get(id);return b&&{lv:b.lv,idx:b.idx,t:b.t.slice(),caps:b.caps.slice(),moves:b.moves,pts:b.pts,ft:b.ft,par:b.L&&b.L.par,clearT:b.clearT,kind:b.kind,disp:b.disp}}};

/* ---------- drawing ---------- */
const ease=q=>q<.5?2*q*q:1-2*(1-q)*(1-q);
function shadeC(hex,f){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const m=f<0?0:255,k=Math.abs(f);r=Math.round(r+(m-r)*k);g=Math.round(g+(m-g)*k);b=Math.round(b+(m-b)*k);return'rgb('+r+','+g+','+b+')'}
function glyph(g,k,x,y,s){
  g.beginPath();
  switch(k%12){
    case 0:g.arc(x,y,s*.55,0,7);g.fill();break;
    case 1:heart(g,x,y-s*.1,s*.55);break;
    case 2:for(let i=0;i<10;i++){const a=-Math.PI/2+i*Math.PI/5,r=i%2?s*.32:s*.75;g.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}g.closePath();g.fill();break;
    case 3:g.moveTo(x,y-s*.65);g.lineTo(x+s*.65,y+s*.5);g.lineTo(x-s*.65,y+s*.5);g.closePath();g.fill();break;
    case 4:g.rect(x-s*.5,y-s*.5,s,s);g.fill();break;
    case 5:g.moveTo(x,y-s*.7);g.lineTo(x+s*.55,y);g.lineTo(x,y+s*.7);g.lineTo(x-s*.55,y);g.closePath();g.fill();break;
    case 6:g.rect(x-s*.6,y-s*.18,s*1.2,s*.36);g.rect(x-s*.18,y-s*.6,s*.36,s*1.2);g.fill();break;
    case 7:g.arc(x,y,s*.6,0,7);g.moveTo(x+s*.28,y);g.arc(x,y,s*.28,0,7);g.fill('evenodd');break;
    case 8:g.arc(x-s*.38,y,s*.27,0,7);g.arc(x+s*.38,y,s*.27,0,7);g.fill();break;
    case 9:for(const[a,b]of[[0,-.42],[-.4,.3],[.4,.3]]){g.moveTo(x+a*s+s*.24,y+b*s);g.arc(x+a*s,y+b*s,s*.24,0,7)}g.fill();break;
    case 10:g.arc(x,y,s*.6,Math.PI*.35,Math.PI*1.65);g.arc(x+s*.32,y,s*.45,Math.PI*1.5,Math.PI*.5,true);g.fill();break;
    default:g.rect(x-s*.62,y-s*.17,s*1.24,s*.34);g.fill();
  }
}
/* tube with its mouth at (x,yt): lay = colour per layer (-1 hidden), ex = a part-layer on top while pouring */
function drawTube(g,x,yt,u,cap,lay,ex,o){
  const lh=u*.8,h=cap*lh+u*.5,w=u,r=w/2,in_=u*.11;
  g.save();
  if(o.alpha!=null)g.globalAlpha=o.alpha;
  // shadow, glow
  if(o.glow){g.save();g.shadowColor=o.glow;g.shadowBlur=u*.5;rr(g,x-r,yt,w,h,r);g.strokeStyle=o.glow;g.lineWidth=u*.12;g.stroke();g.restore()}
  rr(g,x-r,yt,w,h,r);g.fillStyle='rgba(255,246,251,.10)';g.fill();
  // jelly
  g.save();rr(g,x-r+in_,yt+in_*.5,w-2*in_,h-in_*1.5,r-in_);g.clip();
  const yb=yt+h-in_;let y=yb;
  if(o.slide){const full=(lay.length+(ex?ex.amt:0))*lh;y-=o.slide*Math.max(0,h-in_*1.5-full)}
  const fillL=(c,y0,hh,top)=>{
    if(c<0){g.fillStyle='#8f80ad';g.fillRect(x-r,y0-hh,w,hh+.6);g.fillStyle='#6f6290';g.fillRect(x-r,y0-hh,w,Math.max(1,u*.05));
      g.fillStyle='#fff6fb';g.font=`700 ${lh*.62}px Fredoka,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('?',x,y0-hh/2+lh*.03);return}
    const gr=g.createLinearGradient(x-r,0,x+r,0);gr.addColorStop(0,shadeC(COL[c],.25));gr.addColorStop(.5,COL[c]);gr.addColorStop(1,shadeC(COL[c],-.15));
    g.fillStyle=gr;g.fillRect(x-r,y0-hh,w,hh+.6);
    if(top){g.fillStyle=shadeC(COL[c],.45);g.beginPath();g.ellipse(x,y0-hh,r,Math.min(hh,u*.1),0,0,7);g.fill()}
    if(hh>lh*.55&&!o.noGlyph){g.fillStyle=GLC[c];glyph(g,c,x,y0-hh/2,u*.22)}
  };
  for(let k=0;k<lay.length;k++){fillL(lay[k],y,lh,k===lay.length-1&&!(ex&&ex.amt>0));y-=lh}
  if(ex&&ex.amt>0){fillL(ex.c,y,lh*ex.amt,true);y-=lh*ex.amt}
  g.restore();
  // glass
  rr(g,x-r,yt,w,h,r);g.strokeStyle=o.dim?'#8f80ad':'#e8d8ff';g.lineWidth=Math.max(1.5,u*.07);g.stroke();
  g.fillStyle='rgba(255,255,255,.32)';rr(g,x-r+u*.16,yt+u*.3,u*.11,h-u*.8,u*.06);g.fill();
  rr(g,x-r*1.18,yt-u*.06,w*1.18,u*.16,u*.08);g.fillStyle=o.dim?'#8f80ad':'#e8d8ff';g.fill();
  if(o.done){rr(g,x-r*.8,yt-u*.34,w*.8,u*.34,u*.1);g.fillStyle='#ff8cc0';g.fill();g.fillStyle='#ffd6ea';rr(g,x-r*.6,yt-u*.3,w*.3,u*.08,u*.04);g.fill();
    face(g,x,yt+h-in_-lh*K/2-lh*.1,u*.42,1)}
  else if(o.face&&lay.length){const k=lay.length-1;face(g,x,y+lh*.5+(ex&&ex.amt>0?lh*ex.amt:0),u*.4,0,o.look||0)}
  g.restore();
  return h;
}
function layout(n,caps,aw,ah,umax){
  const mc=Math.max(...caps);let bestU=0,bestR=1;
  for(let r=1;r<=3;r++){const c=Math.ceil(n/r),u=Math.min(aw/(c*1.55+.2),ah/(r*(mc*.8+1.55)));if(u>bestU*1.04){bestU=u;bestR=r}}
  return{u:Math.min(umax,bestU),rows:bestR,per:Math.ceil(n/bestR),mc};
}
function placeTubes(n,caps,x,y,aw,ah,umax){
  const Lo=layout(n,caps,aw,ah,umax),u=Lo.u,rowH=Lo.mc*.8*u+u*1.55,tot=rowH*Lo.rows,y0=y+(ah-tot)/2,out=[];
  for(let i=0;i<n;i++){const rw=Math.floor(i/Lo.per),inRow=Math.min(Lo.per,n-rw*Lo.per),col=i-rw*Lo.per,pitch=u*1.55;
    const cx=x+aw/2+(col-(inRow-1)/2)*pitch,bot=y0+rw*rowH+u*.8+Lo.mc*.8*u+u*.5,h=caps[i]*.8*u+u*.5;
    out.push({cx,bot,yt:bot-h,top:bot-h-u*.9,hw:pitch/2,h,shelf:bot})}
  return{tv:out,u,rows:Lo.rows};
}
function drawBoard(g,b,x,y,w,h,t){
  const P=PAL[b.slot%4],pad=8,small=w<380;
  b._rect={x,y,w,h};
  rr(g,x+pad*.5,y+pad*.5,w-pad,h-pad,18);g.fillStyle='rgba(61,37,99,.55)';g.fill();
  if(mode!=='solo'){g.strokeStyle=P.b;g.lineWidth=2.5;g.stroke()}
  // header: name or level, points; then level/colours, moves and par
  const hy=y+pad+16,fs=small?14:17,L=b.L;g.textBaseline='middle';g.font=`700 ${fs}px Fredoka,sans-serif`;
  g.textAlign='left';g.fillStyle=mode==='solo'?'#fff6fb':P.b;
  let nm=mode==='solo'?'Livello '+(b.lv+1):nameOf(b.id);while(nm.length>3&&g.measureText(nm).width>w*.55)nm=nm.slice(0,-1);g.fillText(nm,x+pad+8,hy);
  g.textAlign='right';g.fillStyle='#ffd84a';g.fillText(b.pts+' punti',x+w-pad-8,hy);
  const sy=hy+21;g.font=`600 ${small?12:14}px Fredoka,sans-serif`;g.fillStyle='#cfc3e6';
  g.textAlign='left';g.fillText(mode==='solo'?(L?L.n+' colori':''):'Livello '+Math.min(b.lv+1,M.N)+' di '+M.N,x+pad+8,sy);
  g.textAlign='right';g.fillText('mosse '+b.moves+(L?' · par '+L.par:''),x+w-pad-8,sy);
  if(mode!=='solo'&&(M.ph==='run'||M.ph==='count')){const s=Math.ceil(clamp(runAt+M.dur-performance.now(),0,M.dur)/1000);g.textAlign='center';g.font=`700 ${small?14:16}px Fredoka,sans-serif`;g.fillStyle=s<=30?'#ff8cc0':'#ffd84a';g.fillText('⏱ '+Math.floor(s/60)+':'+String(s%60).padStart(2,'0'),x+w/2,sy)}
  // buttons
  const btns=mode==='local'||!padVis,bh=btns?Math.min(44,Math.max(34,h*.08)):0,top=sy+14,bot=y+h-pad-(btns?bh+10:4);
  b._btn=null;
  if(btns){const defs=[['Z',small?'↶':'↶ Annulla'],['X',small?'↺':'↺ Da capo'],['H',small?'Aiuto':'Aiuto'],['B',small?'+1':'+ Provetta']],bw=Math.min(130,(w-2*pad-16-30)/4),gx=x+(w-(bw*4+30))/2;
    b._btn=defs.map((d,k)=>({a:d[0],x:gx+k*(bw+10),y:y+h-pad-bh-6,w:bw,h:bh,l:d[1]}));
    for(const q of b._btn){const off=q.a==='B'&&b.bonus||q.a==='Z'&&!b.hist.length||q.a==='X'&&!b.hist.length;
      rr(g,q.x,q.y,q.w,q.h,q.h/2);g.fillStyle=off?'rgba(74,46,117,.6)':'#4a2e75';g.fill();g.strokeStyle=off?'#5d4687':'#cfc3e6';g.lineWidth=2;g.stroke();
      g.fillStyle=off?'#8f80ad':'#fff6fb';g.font=`600 ${Math.min(15,q.h*.4)}px Fredoka,sans-serif`;g.textAlign='center';g.fillText(q.l,q.x+q.w/2,q.y+q.h/2+1)}}
  if(!L)return;
  // tubes
  const n=b.t.length,pl=placeTubes(n,b.caps,x+pad,top,w-2*pad,bot-top,72),u=pl.u;b.rows=pl.rows;b._tv=pl.tv;
  const cx=x+w/2,cy=y+h*.5;
  for(const v of pl.tv){g.fillStyle='rgba(43,24,70,.55)';rr(g,v.cx-v.hw*.82,v.shelf-u*.08,v.hw*1.64,u*.26,u*.13);g.fill()}
  const an=b.anim;
  for(let i=0;i<n;i++){
    if(an&&an.i===i)continue;
    const v=pl.tv[i];let lay=b.t[i],ex=null,ids=b.ids[i];
    let L2=[...lay].map((c,k)=>isHid(b,i,k)?-1:c.charCodeAt(0)-97);
    if(an&&an.j===i){const q=an.p<.3?0:an.p<.75?(an.p-.3)/.45:1;L2=L2.slice(0,L2.length-an.k);ex={c:an.c,amt:an.k*q}}
    const lift=b.sel===i?u*.5:0,sh=b.shakeT>0&&b.shake===i?Math.sin(b.shakeT*60)*u*.08:0;
    const hl=b.hint&&(b.hint.i===i||b.hint.j===i)&&(t*3%1<.65);
    const done=doneT(lay)&&!(an&&an.j===i&&an.p<.75),pop=b.popT[i]>0&&b.popT[i]<1?b.popT[i]:0;
    g.save();if(pop){const s=1+Math.sin((1-pop)*Math.PI*3)*.06*pop;g.translate(v.cx,v.bot);g.scale(s,s);g.translate(-v.cx,-v.bot)}
    drawTube(g,v.cx+sh,v.yt-lift,u,b.caps[i],L2,ex,{glow:b.sel===i?'#ffd84a':hl?'#7cc8ff':null,done,face:b.sel===i,look:0});
    g.restore();
    if(b.kbd&&b.cur===i&&b.kind==='me'){g.fillStyle=P.b;g.strokeStyle='#2b1846';g.lineWidth=2;g.beginPath();const cy=v.bot+u*.06;g.moveTo(v.cx,cy);g.lineTo(v.cx-u*.24,cy+u*.3);g.lineTo(v.cx+u*.24,cy+u*.3);g.closePath();g.fill();g.stroke()}
    if(hl&&b.hint.i===i)bigText(g,'da qui',v.cx,v.top+u*.1,Math.max(11,u*.3),'#7cc8ff');
    if(hl&&b.hint.j===i)bigText(g,'a qui',v.cx,v.top+u*.1,Math.max(11,u*.3),'#7cc8ff');
  }
  // the tube in flight: lift, tilt over the target, pour, come back
  if(an){
    const sv=pl.tv[an.i],tv=pl.tv[an.j],H_=sv.h;let side=sv.cx>tv.cx?1:sv.cx<tv.cx?-1:(an.i%2?1:-1);
    {const ex_=tv.cx+side*.95*(H_+u*.3);if(ex_<x+4||ex_>x+w-4)side=-side}
    const A=-side*1.95,px=tv.cx+side*u*.32,py=tv.yt-u*.55,rx=sv.cx,ry=sv.yt-u*.5;
    let mx,my,ang,amt;const p=an.p;
    if(p<.3){const q=ease(p/.3);mx=rx+(px-rx)*q;my=ry+(py-ry)*q-Math.sin(q*Math.PI)*u*.6;ang=A*q;amt=an.k}
    else if(p<.75){const q=(p-.3)/.45;mx=px;my=py;ang=A+Math.sin(q*Math.PI*4)*.05;amt=an.k*(1-q);
      const sy0=py,sy1=tv.yt+tv.h-u*.11-(b.t[an.j].length-an.k+an.k*q)*u*.8;g.strokeStyle=COL[an.c];g.lineCap='round';g.lineWidth=u*.17*(1-Math.abs(q-.5));g.beginPath();g.moveTo(px-side*u*.05,sy0);g.quadraticCurveTo(px-side*u*.2,(sy0+sy1)/2,tv.cx+Math.sin(t*30)*u*.03,sy1);g.stroke()}
    else{const q=ease((p-.75)/.25);mx=px+(rx-px)*q;my=py+(ry-py)*q;ang=A*(1-q);amt=0}
    const lay=[...b.t[an.i]].map((c,k)=>isHid(b,an.i,k)?-1:c.charCodeAt(0)-97);
    g.save();g.translate(mx,my);g.rotate(ang);drawTube(g,0,0,u,b.caps[an.i],lay,{c:an.c,amt},{face:true,look:side,slide:clamp(Math.abs(ang)/1.4-.3,0,1)});g.restore();
  }
  // banners
  if(b.banner>0&&b.lv<(mode==='solo'?1e9:M.N)&&!b.clearT&&b.freeze<=0){
    const tx=L.tw==='hid'?'Strati nascosti: si scoprono quando restano in cima':L.tw==='tall'?'Provette di altezze diverse':'',fs=Math.min(40,w/10);let f2=Math.min(17,w/25);
    g.font=`700 ${f2}px Fredoka,sans-serif`;if(tx&&g.measureText(tx).width>w-50){f2*=(w-50)/g.measureText(tx).width;g.font=`700 ${f2}px Fredoka,sans-serif`}const bw=Math.min(w-20,Math.max(fs*5,tx?g.measureText(tx).width+40:0)),bh=fs*1.5+(tx?f2*1.8:0);
    g.globalAlpha=Math.min(1,b.banner*1.6);rr(g,cx-bw/2,cy-bh/2,bw,bh,20);g.fillStyle='rgba(43,24,70,.88)';g.fill();g.strokeStyle='#cfc3e6';g.lineWidth=2;g.stroke();
    bigText(g,'Livello '+(b.lv+1),cx,cy-(tx?f2*.9:0),fs,'#fff6fb');if(tx)bigText(g,tx,cx,cy+fs*.55,f2,'#7cc8ff');g.globalAlpha=1}
  if(b.clearT>0&&!b.anim){bigText(g,'Fatto!',cx,cy-10,Math.min(54,w/8),'#ffd84a');const L_=b.L,gn=Math.max(5,10*L_.n+(b.moves<=L_.par?5*L_.n:0)-5*b.hints-(b.bonus?20:0));
    bigText(g,'+'+gn+' punti'+(b.moves<=L_.par?' · nel par!':''),cx,cy+Math.min(40,w/11),Math.min(22,w/18),'#fff6fb')}
  if(b.ft&&mode!=='solo')bigText(g,'Arrivato! '+fmt(b.ft),cx,cy,Math.min(44,w/9),'#ffd84a');
  if(b.freeze>0)bigText(g,'Attendi '+Math.ceil(b.freeze),cx,cy,Math.min(36,w/10),'#ff8cc0');
  if(b.msgT>0){g.globalAlpha=Math.min(1,b.msgT*2);bigText(g,b.msg,cx,bot-6,Math.min(17,w/24),'#fff6fb');g.globalAlpha=1}
}
function fmt(ms){const s=Math.round(ms/1000);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')}
function drawMini(g,b,x,y,w,h,t){
  const P=PAL[b.slot%4],vw=view(b);
  rr(g,x+2,y+2,w-4,h-4,14);g.fillStyle='rgba(61,37,99,.6)';g.fill();g.strokeStyle=P.b;g.lineWidth=2;g.stroke();
  g.textBaseline='middle';g.font='700 13px Fredoka,sans-serif';g.textAlign='left';g.fillStyle=P.b;
  let nm=nameOf(b.id);while(nm.length>3&&g.measureText(nm).width>w-70)nm=nm.slice(0,-1);g.fillText(nm,x+10,y+14);
  g.textAlign='right';g.fillStyle='#ffd84a';g.fillText(b.lv+'/'+M.N,x+w-10,y+14);
  if(!vw.t||!vw.t.length)return;
  const pl=placeTubes(vw.t.length,vw.caps,x+6,y+24,w-12,h-30,26),u=pl.u;
  pl.tv.forEach((v,i)=>{const lay=[...vw.t[i]].map((c,k)=>vw.hid(i,k)?-1:c.charCodeAt(0)-97);
    drawTube(g,v.cx,v.yt-(b.sel===i?u*.4:0),u,vw.caps[i],lay,null,{done:doneT(vw.t[i]),noGlyph:u<14,alpha:b.ft?.5:1})});
  if(b.ft)bigText(g,'Arrivato!',x+w/2,y+h/2+8,Math.min(22,w/7),'#ffd84a');
  else if(present(b.id)===false)bigText(g,'Uscito',x+w/2,y+h/2+8,18,'#cfc3e6');
}
let demoT=null;
function drawDemo(g,t){
  if(!demoT)demoT=['abca','dbcd','acbd','',''];
  const caps=[4,4,4,4,4],pl=placeTubes(5,caps,W*.15,H*.08,W*.7,H*.84,70);
  pl.tv.forEach((v,i)=>{const bob=Math.sin(t*2+i)*pl.u*.06;drawTube(g,v.cx,v.yt+bob,pl.u,4,[...demoT[i]].map(c=>c.charCodeAt(0)-97),null,{face:i===1,look:Math.sin(t)})});
}
