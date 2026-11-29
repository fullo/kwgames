/* ======================================================================================================
   KWFlow: pairs of mochi of the same colour sit on a grid; draw candy ribbons to join every pair.
   Ribbons cannot cross or overlap; a level is solved when every pair is joined and every cell is full.
   Levels come from the match seed and the level number, so everybody in a race gets the same sequence.
   The generator builds the solution first (the grid split into simple paths, each at least 3 cells long),
   keeps only the two ends of each path and asks a small solver whether that solution is the only one.
   ====================================================================================================== */
/*GEN*/
function fmul(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function fhash(a,b){let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+0x632be5ab,0xc2b2ae35);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;h=Math.imul(h,0x297a2d39);h^=h>>>15;return h>>>0}
const MAXP=14;
const SIZES=[5,5,6,6,7,7,7,8,8,8,9,9,9,9];
function sizeOf(li){return li<SIZES.length?SIZES[li]:10}
function pairsOf(n,R){const lo=n-1,hi=n<10?n:n+2;return lo+Math.floor(R()*(hi-lo+1))}
const NBC={};
function nbs(n){if(NBC[n])return NBC[n];const a=[];for(let c=0;c<n*n;c++){const x=c%n,y=(c/n)|0,l=[];if(y>0)l.push(c-n);if(x<n-1)l.push(c+1);if(y<n-1)l.push(c+n);if(x>0)l.push(c-1);a.push(l)}return NBC[n]=a}
const adj=(n,a,b)=>{const d=Math.abs(a-b);return d===n||(d===1&&((a/n)|0)===((b/n)|0))};
/* does a path run next to itself (two cells side by side that are not one after the other)? */
function touches(n,p){const pos=new Map();p.forEach((c,i)=>pos.set(c,i));for(let i=0;i<p.length;i++)for(const z of nbs(n)[p[i]]){const j=pos.get(z);if(j!==undefined&&j>i+1)return true}return false}
/* split the grid into paths: random walks that prefer cells with few free neighbours */
function tile(n,k,R){
  const N=n*n,NB=nbs(n),own=new Int16Array(N).fill(-1),P=[];
  const deg=c=>{let d=0;for(const q of NB[c])if(own[q]<0)d++;return d};
  const maxL=Math.max(4,Math.round(N/k*1.8));
  let left=N;
  while(left){
    let best=[],bd=9;
    for(let c=0;c<N;c++)if(own[c]<0){const d=deg(c);if(d<bd){bd=d;best=[c]}else if(d===bd)best.push(c)}
    const s=best[Math.floor(R()*best.length)],id=P.length,p=[s];own[s]=id;left--;
    const Lt=3+Math.floor(R()*(maxL-2));
    for(let side=0;side<2;side++)while(p.length<Lt){
      const h=side?p[0]:p[p.length-1];let bc=-1,bs=1e9;
      for(const q of NB[h])if(own[q]<0&&!NB[q].some(z=>z!==h&&own[z]===id)){const sc=deg(q)+R()*2.2;if(sc<bs){bs=sc;bc=q}}
      if(bc<0)break;own[bc]=id;left--;if(side)p.unshift(bc);else p.push(bc);
    }
    P.push(p);
  }
  return P;
}
/* paths shorter than 3: glue them to a neighbour's end, or cut a neighbour and take one half */
function fixShort(n,P,R){
  for(let guard=0;guard<400;guard++){
    const si=P.findIndex(p=>p.length<3);if(si<0)return true;
    const p=P[si],own=new Int16Array(n*n);P.forEach((q,i)=>{for(const c of q)own[c]=i});
    const opts=[];
    for(const fwd of[0,1]){const pp=fwd?p:p.slice().reverse(),e=pp[pp.length-1];// pp ends at e
      for(const q of nbs(n)[e]){const qi=own[q];if(qi===si)continue;const Q=P[qi],j=Q.indexOf(q);
        if(j===0)opts.push([qi,[pp.concat(Q)]]);
        else if(j===Q.length-1)opts.push([qi,[Q.concat(pp.slice().reverse())]]);
        else{const A=Q.slice(0,j+1),B=Q.slice(j+1);if(B.length>=3)opts.push([qi,[A.concat(pp.slice().reverse()),B]]);
          const A2=Q.slice(0,j),B2=Q.slice(j);if(A2.length>=3)opts.push([qi,[pp.concat(B2),A2]])}}}
    const good=opts.filter(o=>!o[1].some(q=>touches(n,q)));if(good.length)opts.splice(0,opts.length,...good);
    if(!opts.length)return false;
    const o=opts[Math.floor(R()*opts.length)],keep=P.filter((_,i)=>i!==si&&i!==o[0]);
    P.length=0;P.push(...keep,...o[1]);
  }
  return false;
}
function setCount(n,P,k,R){
  for(let g=0;g<200&&P.length>k;g++){// join two paths whose ends touch
    const ends=[];P.forEach((p,i)=>{ends.push([p[0],i,0]);ends.push([p[p.length-1],i,1])});
    const opts=[];
    for(const a of ends)for(const b of ends)if(a[1]<b[1]&&adj(n,a[0],b[0])){const A=a[2]?P[a[1]]:P[a[1]].slice().reverse(),B=b[2]?P[b[1]].slice().reverse():P[b[1]];if(!touches(n,A.concat(B)))opts.push([a,b])}
    if(!opts.length)break;
    opts.sort((x,y)=>(P[x[0][1]].length+P[x[1][1]].length)-(P[y[0][1]].length+P[y[1][1]].length));
    const[a,b]=opts[Math.floor(R()*Math.min(4,opts.length))];
    const A=a[2]?P[a[1]]:P[a[1]].slice().reverse(),B=b[2]?P[b[1]].slice().reverse():P[b[1]];
    const keep=P.filter((_,i)=>i!==a[1]&&i!==b[1]);P.length=0;P.push(...keep,A.concat(B));
  }
  for(let g=0;g<200&&P.length<k;g++){// cut the longest path in two
    let li=0;P.forEach((p,i)=>{if(p.length>P[li].length)li=i});const p=P[li];if(p.length<6)break;
    const cut=3+Math.floor(R()*(p.length-5));P.splice(li,1,p.slice(0,cut),p.slice(cut));
  }
}
function validSol(n,P){
  const N=n*n,seen=new Uint8Array(N);let c=0;
  for(const p of P){if(p.length<3)return false;for(let i=0;i<p.length;i++){const x=p[i];if(!(x>=0&&x<N)||seen[x])return false;seen[x]=1;c++;if(i&&!adj(n,p[i-1],x))return false}}
  return c===N;
}
/* count the solutions of a puzzle (up to lim, keeping them), giving up after cap checks of the board (count -1).
   Both ends of every colour grow; at each step the end with the fewest moves branches. Pruning: every empty
   cell needs two open neighbours, both ends of a colour must share an empty region, and every region must
   be reachable by some colour that can still pass through it. */
function solve(n,ends,lim,cap){
  const N=n*n,K=ends.length,NB=nbs(n),F=new Int16Array(4*N).fill(-1),col=new Int8Array(N).fill(-1),hd=new Int16Array(2*K),done=new Uint8Array(K);
  for(let x=0;x<N;x++)NB[x].forEach((y,i)=>{F[4*x+i]=y});
  const reg=new Int16Array(N),q=new Int16Array(N),rok=new Uint8Array(N+1);
  ends.forEach(([a,b],c)=>{col[a]=c;col[b]=c;hd[2*c]=a;hd[2*c+1]=b});
  let nodes=0,stop=false,ne=0;const sols=[],ed=new Int32Array(2*N);
  function ok(){
    nodes++;reg.fill(-1);let nr=0;
    for(let s=0;s<N;s++){if(col[s]>=0||reg[s]>=0)continue;
      let qh=0,qt=0;q[qt++]=s;reg[s]=nr;rok[nr]=0;
      while(qh<qt){const x=q[qh++];let free=0;
        for(let k=4*x,e=k+4;k<e;k++){const y=F[k];if(y<0)break;const c=col[y];
          if(c<0){free++;if(reg[y]<0){reg[y]=nr;q[qt++]=y}}else if(!done[c]&&(hd[2*c]===y||hd[2*c+1]===y))free++}
        if(free<2)return false}
      nr++}
    for(let c=0;c<K;c++){if(done[c])continue;const h=hd[2*c],t=hd[2*c+1];let any=adj(n,h,t);
      for(let i=4*h;i<4*h+4;i++){const a=F[i];if(a<0)break;if(col[a]>=0)continue;const r=reg[a];
        for(let j=4*t;j<4*t+4;j++){const b2=F[j];if(b2<0)break;if(col[b2]<0&&reg[b2]===r){rok[r]=1;any=true;break}}}
      if(!any)return false}
    for(let r=0;r<nr;r++)if(!rok[r])return false;
    return true;
  }
  const L=new Int16Array(4*(N+2));
  function rec(left,dep){
    if(stop)return;if(nodes>cap){stop=true;return}
    if(!left){for(let x=0;x<N;x++)if(col[x]<0)return;sols.push(new Set(ed.slice(0,ne)));if(sols.length>=lim)stop=true;return}
    let be=-1,bm=9;
    for(let e=0;e<2*K;e++){const c=e>>1;if(done[c])continue;const h=hd[e],o=hd[e^1];let m=0;
      for(let k=4*h;k<4*h+4;k++){const y=F[k];if(y<0)break;if(col[y]<0||y===o)m++}
      if(!m)return;if(m<bm){bm=m;be=e;if(m===1)break}}
    const c=be>>1,h=hd[be],o=hd[be^1],base=4*dep;let m=0;
    for(let k=4*h;k<4*h+4;k++){const y=F[k];if(y<0)break;if(col[y]<0||y===o)L[base+m++]=y}
    for(let i=0;i<m;i++){const y=L[base+i];
      ed[ne++]=h<y?h*N+y:y*N+h;
      if(y===o){done[c]=1;if(ok())rec(left-1,dep+1);done[c]=0}
      else{col[y]=c;hd[be]=y;if(ok())rec(left,dep+1);hd[be]=h;col[y]=-1}
      ne--;
      if(stop)return;
    }
  }
  if(ok())rec(K,0);
  return{count:nodes>cap?-1:sols.length,nodes,sols};
}
function edges(n,P){const N=n*n,e=new Set();for(const p of P)for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i];e.add(a<b?a*N+b:b*N+a)}return e}
const LV={};
/* level li of a seed: {n, ends:[[a,b]...], sol:[[cells]...], uniq}.
   Start with a few pairs less than wanted; while the solver finds a second solution, cut one of our paths
   at a cell that the other solution colours differently (that kills the other solution), and ask again. */
function genLevel(seed,li){
  const key=seed+':'+li;if(LV[key])return LV[key];
  const R=fmul(fhash(seed,li)),n=sizeOf(li),k=pairsOf(n,R);
  let fb=null,lv=null,budget=n<=8?60000:36000;
  for(let a=0;a<40&&!lv&&budget>0;a++){
    const P=tile(n,k,R);if(!fixShort(n,P,R))continue;setCount(n,P,k,R);
    if(!validSol(n,P)||P.some(p=>touches(n,p)))continue;
    for(let i=P.length-1;i>0;i--){const j=Math.floor(R()*(i+1));[P[i],P[j]]=[P[j],P[i]]}
    for(let f=0;f<3&&budget>0;f++){
      const ends=P.map(p=>[p[0],p[p.length-1]]);
      if(P.length<=MAXP&&(!fb||Math.abs(P.length-k)<Math.abs(fb.ends.length-k)))fb={n,ends,sol:P.map(p=>p.slice()),uniq:false};
      const r=solve(n,ends,2,Math.min(budget,15000));budget-=r.nodes;
      if(r.count===1){if(P.length<=Math.min(k+3,MAXP))lv={n,ends,sol:P,uniq:true};break}
      if(r.count<0)break;
      const e1=edges(n,P),N=n*n,e2=r.sols.find(s=>[...s].some(x=>!e1.has(x)));if(!e2)break;
      let cut=null;
      for(let c=0;c<P.length&&!cut;c++){const p=P[c];if(p.length<6)continue;
        const js=[];for(let j=3;j<=p.length-3;j++){const a=p[j-1],b=p[j];if(!e2.has(a<b?a*N+b:b*N+a))js.push(j)}
        if(js.length)cut=[c,js[Math.floor(R()*js.length)]]}
      if(!cut||P.length>=Math.min(k+3,MAXP))break;
      const p=P[cut[0]];P.splice(cut[0],1,p.slice(0,cut[1]),p.slice(cut[1]));
    }
  }
  if(!lv)lv=fb;
  if(!lv){// never seen in tests; plain rows keep the game going
    const P=[];for(let y=0;y<n;y++){const row=[];for(let x=0;x<n;x++)row.push(y*n+x);P.push(row)}lv={n,ends:P.map(p=>[p[0],p[p.length-1]]),sol:P,uniq:false}}
  const ks=Object.keys(LV);if(ks.length>60)delete LV[ks[0]];
  return LV[key]=lv;
}
/*ENDGEN*/
const TGT=5,HCD=6,HPEN=25;
const COLS=['#ff8cc0','#6fe0b0','#ffd84a','#7cc8ff','#b993ff','#ff9f5a','#ff5470','#b6e85a','#3ccfcf','#fff6fb','#5a7dff','#e266e0','#c48a5c','#2fae6e'];
function shade(hex,f){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const m=f<0?0:255,k=Math.abs(f);r=Math.round(r+(m-r)*k);g=Math.round(g+(m-g)*k);b=Math.round(b+(m-b)*k);return'rgb('+r+','+g+','+b+')'}
function rgba(hex,a){const n=parseInt(hex.slice(1),16);return'rgba('+(n>>16)+','+(n>>8&255)+','+(n&255)+','+a+')'}
const fmt=s=>{s=Math.max(0,Math.floor(s));return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function loadBest(){const v=store.get('kwflow-best',null),o={lv:0,sc:0,t:{}};if(v&&typeof v==='object'){o.lv=num(v.lv,0,1e6,0)|0;o.sc=num(v.sc,0,1e9,0)|0;if(v.t&&typeof v.t==='object')for(let n=5;n<=10;n++){const x=num(v.t[n],1,1e6,0);if(x)o.t[n]=x}}return o}
let best=loadBest();
const B=new Map();                 // id -> board
/* ---- one board: the level, the ribbons drawn on it, timers ---- */
function newBoard(id,i){return{id,slot:i,kind:kindOf(id),lv:0,L:null,paths:[],own:null,conn:[],filled:0,pr:0,g:'',sel:-1,lastC:-1,moves:0,t:0,score:0,hints:0,lhint:0,hcd:0,
  win:0,fin:false,perf:false,pts:0,cx:0,cy:0,kd:-1,kb:false,drag:false,base:null,sk:-1,msg:'',msgT:0,hl:{},skill:.5+Math.random()*.25,bt:0,bT:1,_v:null}}
function prepLevel(L){if(L.ea)return L;const N=L.n*L.n;L.ea=new Int8Array(N).fill(-1);L.ends.forEach(([a,b],c)=>{L.ea[a]=c;L.ea[b]=c});return L}
function loadLevel(b){
  const L=prepLevel(genLevel(M.seed,b.lv)),n=L.n;
  Object.assign(b,{L,paths:L.ends.map(()=>[]),own:new Int8Array(n*n),sel:-1,lastC:-1,moves:0,t:0,lhint:0,win:0,kd:-1,drag:false,base:null,sk:-1,msg:'',msgT:0,hl:{},bt:0});
  b.cx=Math.min(b.cx,n-1);b.cy=Math.min(b.cy,n-1);
  if(b.kind==='bot')b.bT=n*n*b.skill*(.8+Math.random()*.5);
  rebuild(b);
  if(b.kind!=='remote'){const s=M.seed,l=b.lv+1;setTimeout(()=>{if(M.seed===s)genLevel(s,l)},450)}
}
function rebuild(b){
  const L=b.L,N=L.n*L.n,own=b.own;own.fill(-1);
  L.ends.forEach(([a,c2],c)=>{own[a]=c;own[c2]=c});
  b.paths.forEach((p,c)=>{for(const x of p)own[x]=c});
  let f=0,s='';for(let i=0;i<N;i++){if(own[i]>=0)f++;s+=own[i]<0?'.':String.fromCharCode(97+own[i])}
  b.conn=b.paths.map((p,c)=>p.length>=2&&L.ea[p[p.length-1]]===c&&p[p.length-1]!==p[0]);
  const K2=2*L.ends.length;b.filled=f;b.pr=Math.round(100*(f-K2)/Math.max(1,N-K2));b.g=s;
}
const solved=b=>b.filled===b.L.n*b.L.n&&b.conn.every(Boolean);
function canPlay(b){return b&&b.L&&b.kind==='me'&&!b.win&&!b.fin&&live()}
/* a stroke: grab a mochi or a ribbon, then step cell by cell; other ribbons are cut where the stroke passes
   and grow back if the stroke leaves again (they are rebuilt from the copy taken when the stroke started) */
function grab(b,cell){
  if(!canPlay(b))return -1;
  release(b);
  const L=b.L,e=L.ea[cell];let c=-1;
  b.base=b.paths.map(p=>p.slice());
  if(e>=0){c=e;b.paths[c]=[cell]}
  else if(b.own[cell]>=0){c=b.own[cell];const p=b.paths[c];b.paths[c]=p.slice(0,p.indexOf(cell)+1)}
  if(c<0){b.base=null;return -1}
  b.sk=c;b.sel=c;settle(b);sfx('pick',c);return c;
}
function settle(b){
  const c=b.sk,set=new Set(b.paths[c]);
  b.paths.forEach((q,d)=>{if(d===c)return;const bq=b.base[d];let i=0;while(i<bq.length&&!set.has(bq[i]))i++;b.paths[d]=bq.slice(0,i)});
  rebuild(b);
}
function step(b,cell){
  const c=b.sk;if(c<0||!b.base)return false;
  const n=b.L.n,p=b.paths[c],h=p[p.length-1];
  if(cell===h)return true;if(!(cell>=0&&cell<n*n)||!adj(n,h,cell))return false;
  const i=p.indexOf(cell);
  if(i>=0)b.paths[c]=p.slice(0,i+1);
  else{if(b.conn[c])return false;const e=b.L.ea[cell];if(e>=0&&e!==c)return false;
    const cut=b.own[cell]>=0&&b.own[cell]!==c&&e<0;b.paths[c]=p.concat(cell);if(cut)sfx('cut')}
  const was=b.conn[c];settle(b);
  if(b.conn[c]&&!was){sfx('connect',c);if(b.kind==='me'){const v=b._v;if(v)burst(v.x+(cell%n+.5)*v.cs,v.y+((cell/n|0)+.5)*v.cs,COLS[c],8,140)}}
  else if(i<0)sfx('step',b.paths[c].length);
  if(solved(b)){release(b);onSolved(b)}
  else if(b.conn.every(Boolean)&&b.filled<n*n)say(b,'Tutte unite: ora riempi le caselle vuote.');
  return true;
}
function toward(b,cell){
  const n=b.L.n;
  for(let k=0;k<2*n;k++){
    if(b.sk<0)return;const p=b.paths[b.sk],h=p[p.length-1];if(h===cell)return;
    const hx=h%n,hy=(h/n)|0,dx=cell%n-hx,dy=((cell/n)|0)-hy;
    const ax=dx?h+Math.sign(dx):-1,ay=dy?h+Math.sign(dy)*n:-1,order=Math.abs(dx)>=Math.abs(dy)?[ax,ay]:[ay,ax];
    let moved=false;for(const q of order)if(q>=0&&step(b,q)){moved=true;break}
    if(!moved)return;
  }
}
function release(b){
  if(!b.base){b.sk=-1;b.kd=-1;return}
  if(JSON.stringify(b.paths)!==JSON.stringify(b.base)&&b.sk!==b.lastC){b.moves++;b.lastC=b.sk}
  b.base=null;b.sk=-1;b.kd=-1;
}
function say(b,s){b.msg=s;b.msgT=3}
function clearSel(b){
  if(!canPlay(b))return;release(b);const c=b.sel;if(c<0||!b.paths[c].length)return;
  b.paths[c]=[];b.moves++;b.lastC=-1;rebuild(b);sfx('clear');
}
function resetLevel(b){if(!canPlay(b))return;release(b);if(!b.paths.some(p=>p.length))return;b.paths=b.paths.map(()=>[]);b.moves++;b.lastC=-1;rebuild(b);sfx('clear')}
/* the hint lays down the longest ribbon that is not yet right, taken from the generator's solution */
function sameAs(p,s){return p.length===s.length&&(p.every((x,i)=>x===s[i])||p.every((x,i)=>x===s[s.length-1-i]))}
function hint(b){
  if(!canPlay(b))return;if(b.hcd>0){say(b,'Il prossimo aiuto tra '+Math.ceil(b.hcd)+' s.');sfx('bump');return}
  release(b);const S=b.L.sol;let pick=-1,bl=-1;
  S.forEach((s,c)=>{if(!sameAs(b.paths[c],s)&&s.length>bl){bl=s.length;pick=c}});
  if(pick<0)return;
  b.base=b.paths.map(p=>p.slice());b.sk=pick;b.paths[pick]=S[pick].slice();settle(b);b.base=null;b.sk=-1;
  b.lhint++;b.hints++;b.hcd=HCD;b.moves++;b.lastC=pick;b.sel=pick;b.hl[pick]=1;
  say(b,'Aiuto: un nastro al suo posto, −'+HPEN+' punti.');sfx('hint');
  if(solved(b))onSolved(b);
}
function onSolved(b){
  const L=b.L,n=L.n;
  b.perf=b.moves<=L.ends.length&&!b.lhint;b.pts=Math.max(5,n*n+(b.perf?10:0)-HPEN*b.lhint);
  b.score+=b.pts;b.lv++;b.win=1.5;b.kd=-1;b.drag=false;b.msg='';
  if(mode!=='solo'&&b.lv>=TGT)b.fin=true;
  if(b.kind==='me'){sfx('solve');const v=b._v;if(v)for(let k=0;k<6;k++)burst(v.x+v.S*(.15+.7*Math.random()),v.y+v.S*(.15+.7*Math.random()),COLS[k%L.ends.length],10,220)}
  else sfx('other');
  if(mode==='solo'&&b.kind==='me'){best.lv=Math.max(best.lv,b.lv);best.sc=Math.max(best.sc,b.score);if(!b.lhint&&(!best.t[n]||b.t<best.t[n]))best.t[n]=Math.round(b.t*10)/10;store.set('kwflow-best',best)}
  if(mode==='net')publish(true);
}
function botStep(b,dt){
  b.bt+=dt;const L=b.L,f=Math.min(1,b.bt/b.bT);let m=Math.floor(L.n*L.n*f);
  b.paths=L.sol.map(s=>{const k=Math.min(s.length,m);m-=k;return s.slice(0,k)});rebuild(b);
  if(f>=1&&solved(b))onSolved(b);
}
/* ---- input ---- */
function boardAt(x,y){
  for(const b of B.values())if(b.kind==='me'&&b._v&&!b._v.mini){const v=b._v;if(x>=v.ax&&x<=v.ax+v.aw&&y>=v.ay&&y<=v.ay+v.ah)return b}
  return null;
}
function cellAt(b,x,y,loose){const v=b._v,n=b.L.n;let cx=Math.floor((x-v.x)/v.cs),cy=Math.floor((y-v.y)/v.cs);
  if(!loose&&(cx<0||cy<0||cx>=n||cy>=n))return -1;cx=clamp(cx,0,n-1);cy=clamp(cy,0,n-1);return cy*n+cx}
const inRect=(r,x,y)=>r&&x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h;
function kMove(b,dx,dy){
  if(!b||!b.L)return;b.kb=true;const n=b.L.n,nx=clamp(b.cx+dx,0,n-1),ny=clamp(b.cy+dy,0,n-1);if(nx===b.cx&&ny===b.cy)return;
  if(b.kd>=0&&b.base){if(step(b,ny*n+nx)){b.cx=nx;b.cy=ny;if(b.sk>=0&&b.conn[b.sk])release(b)}else sfx('bump')}
  else{b.cx=nx;b.cy=ny;sfx('tick')}
}
function kPick(b){
  if(!canPlay(b))return;b.kb=true;
  if(b.kd>=0){release(b);return}
  const c=grab(b,b.cy*b.L.n+b.cx);if(c>=0)b.kd=c;else sfx('bump');
}
let demo=null;
const GAME={
  max:4,goal:1,bots:true,local:true,localBots:false,endMs:2600,noRoundScore:true,minNet:2,
  get countMs(){return mode==='solo'?1200:3000},
  fill(){return mode==='net'?4:mode==='local'?2:1},
  blurb:'Unisci i mochi dello stesso colore con nastri di caramella. I nastri non si incrociano e alla fine ogni casella deve essere piena.',
  soloLabel:'Gioca da solo',localLabel:'Sfida a due sullo stesso PC',netLabel:'Gara in rete',
  hint:'Invio per giocare · trascina da un mochi · da soli i livelli non finiscono, in sfida vince chi ne risolve 5',
  pauseText:'I nastri restano dove li hai lasciati.',
  mInit(){return{seed:1}},
  reset(){B.clear()},
  roundInit(){M.seed=1+rnd(2147483646)},
  onRound(){B.clear();M.sl.forEach((id,i)=>{const b=newBoard(id,i);B.set(id,b);loadLevel(b);const n=b.L.n;b.cx=b.cy=n>>1})},
  director(){
    if(mode==='solo')return null;
    const fin=M.sl.map(id=>B.get(id)).filter(b=>b&&b.lv>=TGT&&present(b.id)).sort((a,b)=>b.score-a.score);
    if(fin.length)return{win:fin[0].id,final:true,champ:fin[0].id};
    if(mode==='net'&&!M.sl.some(id=>present(id)&&!id.startsWith('bot')))return{win:null,final:true,champ:'none'};
    return null;
  },
  update(dt,run){
    for(const b of B.values()){
      if(b.msgT>0)b.msgT-=dt;
      if(b.kind==='remote'||!b.L)continue;
      if(b.win>0){b.win-=dt;if(b.win<=0){b.win=0;if(!b.fin)loadLevel(b)}continue}
      if(!run||b.fin)continue;
      b.t+=dt;b.hcd=Math.max(0,b.hcd-dt);
      if(b.kind==='bot')botStep(b,dt);
    }
  },
  draw(g,t){drawAll(g,t)},
  mine(){return[...B.values()].filter(b=>b.kind!=='remote'&&b.L).map(b=>({i:b.id,r:M.rd,lv:b.lv,sc:b.score,pr:b.pr,g:b.g,h:b.hints,w:b.win>0?1:0,...(b.kind==='bot'?{bt:Math.round(b.bt*10)/10,bT:Math.round(b.bT*10)/10}:{})}))},
  apply(e,pid,fromHost){
    const b=B.get(e.i);if(!b||b.kind!=='remote'||e.r!==M.rd)return;
    if(e.i!==pid&&!(fromHost&&String(e.i).startsWith('bot')))return;
    const lv=num(e.lv,0,TGT,0)|0;
    if(lv!==b.lv){if(lv>b.lv)sfx('other');b.lv=lv;b.fin=lv>=TGT;if(!b.fin){b.L=prepLevel(genLevel(M.seed,lv));b.own=new Int8Array(b.L.n*b.L.n)}}
    if(String(e.i).startsWith('bot')){b.bt=num(e.bt,0,1e4,0);b.bT=num(e.bT,0,1e4,0)}
    b.score=num(e.sc,0,1e7,0)|0;b.pr=num(e.pr,0,100,0)|0;b.hints=num(e.h,0,1e4,0)|0;b.win=e.w?1:0;
    const s=str(e.g,100),N=b.L.n*b.L.n,K=b.L.ends.length;
    if(s.length===N&&s!==b.g){b.g=s;for(let i=0;i<N;i++){const c=s.charCodeAt(i)-97;b.own[i]=c>=0&&c<K?c:-1}}
  },
  adopt(m){M.seed=num(m.seed,1,2147483647,1)|0},
  /* host hand-over: the new host takes the bots over from what the old host last published
     (level, points, time spent on the level); the old host stops driving them */
  hostChange(now){
    for(const b of B.values()){if(!String(b.id).startsWith('bot'))continue;
      if(now){if(b.kind==='bot')continue;b.kind='bot';b.win=0;b.fin=b.lv>=TGT;if(b.fin||!b.L)continue;
        const n=b.L.n;if(!(b.bT>0)||b.bt>=b.bT){b.bT=n*n*b.skill*(.8+Math.random()*.5);b.bt=0}
        b.own=new Int8Array(n*n);botStep(b,0)}
      else if(b.kind==='bot'){b.kind='remote';b.win=0}}
  },
  scoreText(id){const b=B.get(id);if(!b)return'';return mode==='solo'?b.lv+' risolti · '+b.score+' pt':b.lv+'/'+TGT+(b.fin?' ✓':' · '+b.pr+'%')},
  roundLine(){
    if(mode==='solo'){const b=B.get(localIds[0]),n=b&&b.L?b.L.n:5,bt=best.t[n];return'Record: '+best.lv+' livelli, '+best.sc+' punti'+(bt?' · '+n+'×'+n+' più veloce '+fmt(bt):'')}
    return'Vince chi risolve per primo '+TGT+' livelli. Gli altri hanno gli stessi livelli.';
  },
  endText(){const w=M.win;return w?(localIds.includes(w)&&mode==='net'?'Hai risolto '+TGT+' livelli!':nameOf(w)+' risolve '+TGT+' livelli!'):'Gara finita'},
  overText(){
    if(mode==='solo')return null;const c=M.champ;
    const t=c&&c!=='none'?(localIds.includes(c)?(mode==='local'?'Vince '+nameOf(c)+'!':'Hai vinto!'):'Vince '+nameOf(c)):'Gara finita';
    return[t,M.sl.map(id=>{const b=B.get(id);return nameOf(id)+' '+(b?b.lv:0)+(b&&b.lv===1?' livello':' livelli')}).join(' · ')];
  },
  key(e,down){
    if(!down)return['Space','Enter','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Backspace'].includes(e.code);
    const L=mode==='local';
    const map=L?{KeyW:[0,'U'],KeyS:[0,'D'],KeyA:[0,'L'],KeyD:[0,'R'],Space:[0,'P'],KeyX:[0,'X'],KeyE:[0,'H'],
                 ArrowUp:[1,'U'],ArrowDown:[1,'D'],ArrowLeft:[1,'L'],ArrowRight:[1,'R'],Enter:[1,'P'],NumpadEnter:[1,'P'],Backspace:[1,'X'],Delete:[1,'X'],ShiftRight:[1,'H']}
               :{KeyW:[0,'U'],KeyS:[0,'D'],KeyA:[0,'L'],KeyD:[0,'R'],ArrowUp:[0,'U'],ArrowDown:[0,'D'],ArrowLeft:[0,'L'],ArrowRight:[0,'R'],
                 Space:[0,'P'],Enter:[0,'P'],NumpadEnter:[0,'P'],Backspace:[0,'X'],Delete:[0,'X'],KeyX:[0,'X'],KeyH:[0,'H'],KeyR:[0,'Z']};
    const k=map[e.code];if(!k)return false;
    const b=B.get(localIds[k[0]]);if(!b||b.kind!=='me')return true;
    const a=k[1];
    if(a==='U')kMove(b,0,-1);else if(a==='D')kMove(b,0,1);else if(a==='L')kMove(b,-1,0);else if(a==='R')kMove(b,1,0);
    else if(e.repeat)return true;
    else if(a==='P')kPick(b);else if(a==='X'){b.kb=true;clearSel(b)}else if(a==='H')hint(b);else if(a==='Z')resetLevel(b);
    return true;
  },
  blur(){for(const b of B.values())if(b.kind==='me'){b.drag=false;release(b)}},
  pad(a,down){if(!down)return;const b=B.get(localIds[0]);if(!b)return;if(a==='H')hint(b);else if(a==='X')clearSel(b);else if(a==='Z')resetLevel(b)},
  pointer(t,x,y){
    if(t==='pointerdown'){
      const b=boardAt(x,y);if(!b)return;this._pb=b;
      if(inRect(b._hb,x,y)){hint(b);this._pb=null;return}
      if(inRect(b._rb,x,y)){resetLevel(b);this._pb=null;return}
      const c=cellAt(b,x,y);if(c<0)return;b.kb=false;
      if(grab(b,c)>=0){b.drag=true;b.cx=c%b.L.n;b.cy=(c/b.L.n)|0}
    }else if(t==='pointermove'){const b=this._pb;if(!b||!b.drag||b.sk<0)return;toward(b,cellAt(b,x,y,true))}
    else{const b=this._pb;if(b){b.drag=false;release(b)}this._pb=null}
  },
  sfx(k,a){
    if(k==='step')tone(392*Math.pow(2,Math.min(24,a||0)/24),.05,'triangle',.03);
    else if(k==='pick')tone(660,.05,'sine',.04,0,1.25);
    else if(k==='connect'){const f=[523,587,659,784,880,988,1047,1175,1319,1397,1568,1760,1976,2093][(a||0)%14];tone(f,.12,'triangle',.05);tone(f*1.5,.16,'sine',.035,.06)}
    else if(k==='cut')tone(240,.08,'square',.02,0,.6);
    else if(k==='solve')[523,659,784,1047,1319].forEach((f,i)=>tone(f,.14,'triangle',.05,i*.07));
    else if(k==='hint')tone(880,.2,'sine',.05,0,1.5);
    else if(k==='bump')tone(150,.06,'sine',.05);
    else if(k==='tick')tone(900,.02,'triangle',.015);
    else if(k==='clear')tone(420,.12,'triangle',.04,0,.5);
    else if(k==='other')tone(1175,.06,'sine',.02);
  },
  dbg:{hostChange:x=>GAME.hostChange(x),genLevel,solve,validSol,touches,sizeOf,get B(){return B},grab,step,toward,release,hint,clearSel,resetLevel,solved,TGT,
    solveNow(id){const b=B.get(id);if(!b||!b.L||b.win||b.fin)return false;b.paths=b.L.sol.map(s=>s.slice());rebuild(b);if(solved(b)){onSolved(b);return true}return false},
    skip(id){const b=B.get(id);if(b&&b.win>0)b.win=.001}}
};
/* ---- drawing ---- */
function drawAll(g,t){
  const all=M.sl.filter(id=>B.has(id)).map(id=>B.get(id));
  if(!all.length){drawDemo(g,t);return}
  let mains=all.filter(b=>b.kind==='me'),others=all.filter(b=>b.kind!=='me');
  if(!mains.length){mains=others;others=[]}
  const P=10;let ax=P,ay=P,aw=W-2*P,ah=H-2*P;
  if(others.length){
    if(W>H*1.05){const sw=Math.min(230,Math.max(130,aw*.26));layMinis(g,others,ax+aw-sw,ay,sw,ah,true,t);aw-=sw+10}
    else{const sh=Math.min(140,Math.max(90,ah*.2));layMinis(g,others,ax,ay,aw,sh,false,t);ay+=sh+8;ah-=sh+8}
  }
  const n=mains.length,side=n<3?(W>=H):true;
  mains.forEach((b,k)=>{
    let x=ax,y=ay,w=aw,h=ah;
    if(n>1){if(side){w=(aw-12*(n-1))/n;x=ax+k*(w+12)}else{h=(ah-10*(n-1))/n;y=ay+k*(h+10)}}
    drawMain(g,b,x,y,w,h,t,n>1);
    if(k&&side){g.fillStyle='#2b1846';g.fillRect(x-8,ay,4,ah)}
  });
}
function layMinis(g,list,x,y,w,h,col,t){
  const n=list.length;
  list.forEach((b,k)=>{const cw=col?w:(w-8*(n-1))/n,ch=col?Math.min((h-8*(n-1))/n,w+40):h;
    drawMini(g,b,col?x:x+k*(cw+8),col?y+k*(ch+8):y,cw,ch,t)});
}
function drawMini(g,b,x,y,w,h,t){
  const P=PAL[b.slot%4];
  rr(g,x,y,w,h,14);g.fillStyle='rgba(43,24,70,.55)';g.fill();
  const fs=Math.max(11,Math.min(15,w/11));
  g.textBaseline='middle';g.textAlign='left';g.font='700 '+fs+'px Fredoka,sans-serif';g.fillStyle=P.b;
  g.fillText(clipT(g,nameOf(b.id),w-16),x+8,y+fs*.9);
  g.font='600 '+fs+'px Fredoka,sans-serif';g.fillStyle='#ffd84a';g.fillText(b.fin?'Finito: '+TGT+' livelli':'Livello '+(b.lv+1)+' · '+b.pr+'%',x+8,y+fs*2.1);
  const top=y+fs*2.9,S=Math.max(10,Math.min(w-16,h-(top-y)-8));
  if(b.L){b._v={mini:true};drawGrid(g,b,x+(w-S)/2,top,S,t,true)}
}
function clipT(g,s,w){if(g.measureText(s).width<=w)return s;while(s.length>1&&g.measureText(s+'…').width>w)s=s.slice(0,-1);return s+'…'}
function pill(g,x,y,w,h,label,on){
  rr(g,x,y+3,w,h,h/2);g.fillStyle=on?'#d9a800':'rgba(0,0,0,.25)';g.fill();
  rr(g,x,y,w,h,h/2);g.fillStyle=on?'#ffd84a':'#4a2e75';g.fill();
  g.fillStyle=on?'#2b1846':'#cfc3e6';g.font='700 '+Math.round(h*.46)+'px Fredoka,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(label,x+w/2,y+h/2+1);
}
function drawMain(g,b,ax,ay,aw,ah,t,multi){
  const big=b.kind==='me';
  const hh=clamp(ah*.1,40,50),foot=26,S=Math.max(60,Math.min(aw-8,ah-hh-foot-10));
  const oy=ay+Math.max(0,(ah-hh-foot-10-S)/2),bx=ax+(aw-S)/2,by=oy+hh+4,hw=Math.min(aw,Math.max(S,Math.min(aw,360))),hx=ax+(aw-hw)/2;
  const L=b.L,n=L?L.n:5;
  b._v={mini:false,x:bx,y:by,S,cs:S/n,ax,ay,aw,ah};
  // header: level, size, moves and time on the left, buttons on the right
  const P=PAL[b.slot%4],f1=Math.round(clamp(hh*.42,16,21)),f2=Math.round(clamp(hh*.3,12,15));
  g.textBaseline='middle';g.textAlign='left';
  const title=(multi||mode==='net'?nameOf(b.id)+(mode==='net'&&b.kind==='me'?' (tu)':'')+' · ':'')+(b.fin&&!b.win?'Finito!':'Livello '+(b.win>0?b.lv:b.lv+1));
  g.font='700 '+f1+'px Fredoka,sans-serif';g.fillStyle=multi||mode==='net'?P.b:'#fff6fb';
  let bw=0;
  if(big&&!b.fin){bw=Math.round(clamp(hw*.2,66,92));const ph=Math.round(hh*.66),py=oy+(hh-ph)/2,rw=ph;
    b._rb={x:hx+hw-rw,y:py,w:rw,h:ph};b._hb={x:hx+hw-rw-8-bw,y:py,w:bw,h:ph};
    pill(g,b._hb.x,py,bw,ph,b.hcd>0?'Aiuto '+Math.ceil(b.hcd):'Aiuto',b.hcd<=0&&!b.win);pill(g,b._rb.x,py,rw,ph,'↺',false);bw+=rw+16}
  else{b._hb=b._rb=null}
  g.textAlign='left';g.textBaseline='middle';g.font='700 '+f1+'px Fredoka,sans-serif';g.fillStyle=multi||mode==='net'?P.b:'#fff6fb';
  const lvN=b.win>0?b.lv:b.lv+1,short=(multi||mode==='net')&&!(b.fin&&!b.win)?nameOf(b.id)+' · liv. '+lvN:title;
  g.fillText(clipT(g,g.measureText(title).width<=hw-bw?title:short,hw-bw),hx,oy+hh*.32);
  g.font='500 '+f2+'px Fredoka,sans-serif';g.fillStyle='#cfc3e6';
  const sub=b.fin?(b.lv+' livelli · '+b.score+' punti'):big?(n+'×'+n+' · mosse '+b.moves+' · '+fmt(b.t)+' · '+b.score+' pt'):(n+'×'+n+' · '+b.pr+'% · '+b.score+' pt');
  g.fillText(clipT(g,sub,hw-bw),hx,oy+hh*.76);
  if(L)drawGrid(g,b,bx,by,S,t,!big);
  // footer: a message, or what to do
  const msg=b.msgT>0&&b.msg?b.msg:b.fin?'Hai finito: aspetta gli altri.':mode==='solo'?'Unisci le coppie e riempi tutte le caselle.':'Livelli risolti '+b.lv+' su '+TGT+'.';
  g.textAlign='center';g.font='500 '+Math.round(clamp(S/26,12,15))+'px Fredoka,sans-serif';g.fillStyle=b.msgT>0?'#ffd84a':'#cfc3e6';
  g.fillText(clipT(g,msg,aw-8),ax+aw/2,by+S+foot/2+6);
}
function drawGrid(g,b,x,y,S,t,mini){
  const L=b.L,n=L.n,cs=S/n,K=L.ends.length,own=b.own,ea=L.ea;
  g.save();
  rr(g,x-6,y-4,S+12,S+12,Math.max(8,cs*.4));g.fillStyle='rgba(0,0,0,.25)';g.fill();
  rr(g,x-6,y-6,S+12,S+12,Math.max(8,cs*.4));g.fillStyle='#cfc3e6';g.fill();
  rr(g,x-2,y-2,S+4,S+4,Math.max(6,cs*.3));g.fillStyle='#4a2e75';g.fill();
  const gp=Math.max(1,cs*.06);
  for(let i=0;i<n*n;i++){const cx=x+(i%n)*cs,cy=y+((i/n)|0)*cs,c=own[i];
    rr(g,cx+gp,cy+gp,cs-2*gp,cs-2*gp,cs*.22);g.fillStyle=c>=0?rgba(COLS[c],b.conn[c]||mini?.42:.26):'#3a2260';g.fill()}
  const ctr=i=>[x+(i%n+.5)*cs,y+(((i/n)|0)+.5)*cs];
  if(!mini){
    const lw=cs*.4;g.lineCap='round';g.lineJoin='round';
    b.paths.forEach((p,c)=>{if(p.length<2)return;const col=COLS[c];
      const path=()=>{g.beginPath();p.forEach((q,k)=>{const[px,py]=ctr(q);if(k)g.lineTo(px,py);else g.moveTo(px,py)})};
      path();g.save();g.translate(0,cs*.06);g.strokeStyle='rgba(30,10,50,.45)';g.lineWidth=lw;g.stroke();g.restore();
      path();g.strokeStyle=col;g.lineWidth=lw;g.stroke();
      path();g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=lw*.5;g.setLineDash([cs*.14,cs*.2]);g.lineDashOffset=RM?0:-t*cs*.5;g.stroke();g.setLineDash([]);
      g.save();g.translate(-lw*.12,-lw*.16);path();g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=lw*.16;g.stroke();g.restore();
    });
    // head of the ribbon being drawn
    if(b.sk>=0&&b.kind==='me'){const p=b.paths[b.sk];if(p.length){const[hx,hy]=ctr(p[p.length-1]);g.fillStyle=rgba(COLS[b.sk],.35);g.beginPath();g.arc(hx,hy,cs*.46,0,7);g.fill()}}
  }
  // mochi at the ends
  for(let i=0;i<n*n;i++){const c=ea[i];if(c<0)continue;const[mx,my]=ctr(i),col=COLS[c],dn=b.conn[c];
    const bob=dn&&!RM?Math.sin(t*4+c)*cs*.03:0,r=cs*(mini?.34:.37);
    const gr=g.createRadialGradient(mx-r*.35,my-r*.45+bob,r*.1,mx,my+bob,r);gr.addColorStop(0,shade(col,.55));gr.addColorStop(.65,col);gr.addColorStop(1,shade(col,-.22));
    g.fillStyle='rgba(30,10,50,.35)';g.beginPath();g.ellipse(mx,my+r*.95,r*.8,r*.22,0,0,7);g.fill();
    g.fillStyle=gr;g.beginPath();g.ellipse(mx,my+bob,r,r*.92,0,0,7);g.fill();g.strokeStyle='rgba(43,24,70,.6)';g.lineWidth=Math.max(1,r*.07);g.stroke();
    if(r>=5){const blink=((t*.9+c*.37)%4.3)<.1;face(g,mx,my+bob+r*.08,r*.62,dn?1:blink?1:0)}
    if(b.hl[c]&&!mini){g.fillStyle='#ffd84a';heart(g,mx+r*.75,my-r*.75,r*.22)}
  }
  // keyboard cursor
  if(!mini&&b.kind==='me'&&b.kb&&!b.win){const cx=x+b.cx*cs,cy=y+b.cy*cs,pulse=RM?0:Math.sin(t*6)*cs*.03;
    rr(g,cx+gp-pulse,cy+gp-pulse,cs-2*gp+2*pulse,cs-2*gp+2*pulse,cs*.24);g.strokeStyle=b.kd>=0?COLS[b.kd]:'#fff6fb';g.lineWidth=Math.max(2,cs*.08);g.stroke();
    rr(g,cx-gp-pulse,cy-gp-pulse,cs+2*gp+2*pulse,cs+2*gp+2*pulse,cs*.28);g.strokeStyle='#2b1846';g.lineWidth=Math.max(1,cs*.04);g.stroke()}
  if(b.win>0||b.fin){g.fillStyle='rgba(43,24,70,'+(b.fin&&!b.win?.55:.3)+')';rr(g,x-2,y-2,S+4,S+4,cs*.3);g.fill();
    const sz=mini?Math.max(13,S*.13):Math.max(20,S*.11);
    bigText(g,b.fin&&!(b.win>0&&!mini)?'Finito!':b.perf&&!mini?'Perfetto!':'Risolto!',x+S/2,y+S*.45,sz,'#ffd84a');
    if(!mini&&b.win>0)bigText(g,'+'+b.pts+' punti',x+S/2,y+S*.45+sz*1.1,sz*.55,'#fff6fb')}
  g.restore();
}
function drawDemo(g,t){
  if(!demo){demo=newBoard('demo',0);demo.kind='demo';const s=M.seed;M.seed=424242;loadLevel(demo);M.seed=s}
  const L=demo.L,N=L.n*L.n,f=((t*.12)%1.3);let m=Math.floor(N*Math.min(1,f));
  demo.paths=L.sol.map(s=>{const k=Math.min(s.length,m);m-=k;return s.slice(0,k)});rebuild(demo);
  const S=Math.min(W,H)*.78;drawGrid(g,demo,(W-S)/2,(H-S)/2,S,t,false);
}
