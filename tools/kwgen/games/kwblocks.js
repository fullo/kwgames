/* ======================================================================================================
   KWBlocks: a 10×10 candy tray. Three mochi pieces at a time, placed as they are (they never turn).
   Full rows and columns pop. Pieces come from the seed and the set number only, so online everybody
   gets the same pieces in the same order; clearing 2+ lines at once sends stones to the others.
   Every set starts with at least one piece that fits: if none does, the biggest one is swapped for a
   small piece that fits (the "rescue"), so a set never kills you by itself.
   ====================================================================================================== */
const N_=10,STONE=8,IDLE=15;
const COL=['#ff8cc0','#6fe0b0','#ffd84a','#7cc8ff','#c9a8ff','#ffb38a','#a8e86a'];
/* [tier, colour, rows]: tier 0 small (1–3 cells), 1 four cells, 2 big, 3 awkward */
const SHP=[
  [0,0,'#'],[0,1,'##'],[0,1,'#|#'],[0,2,'###'],[0,2,'#|#|#'],[0,3,'##|#.'],[0,3,'##|.#'],[0,3,'#.|##'],[0,3,'.#|##'],
  [1,4,'##|##'],[1,5,'####'],[1,5,'#|#|#|#'],
  [1,6,'#.|#.|##'],[1,6,'.#|.#|##'],[1,6,'##|#.|#.'],[1,6,'##|.#|.#'],[1,6,'###|#..'],[1,6,'###|..#'],[1,6,'#..|###'],[1,6,'..#|###'],
  [1,0,'###|.#.'],[1,0,'.#.|###'],[1,0,'#.|##|#.'],[1,0,'.#|##|.#'],
  [1,1,'.##|##.'],[1,1,'##.|.##'],[1,1,'#.|##|.#'],[1,1,'.#|##|#.'],
  [2,2,'#####'],[2,2,'#|#|#|#|#'],
  [2,3,'###|#..|#..'],[2,3,'###|..#|..#'],[2,3,'#..|#..|###'],[2,3,'..#|..#|###'],
  [2,4,'##|##|#.'],[2,4,'##|##|.#'],[2,4,'###|##.'],[2,4,'.##|###'],
  [3,5,'.#.|###|.#.'],
  [3,6,'#.#|###'],[3,6,'###|#.#'],[3,6,'##|#.|##'],[3,6,'##|.#|##'],
  [3,0,'#..|##.|.##'],[3,0,'..#|.##|##.'],[3,0,'##.|.##|..#'],[3,0,'.##|##.|#..'],
  [3,1,'###|.#.|.#.'],[3,1,'.#.|.#.|###'],[3,1,'#..|###|#..'],[3,1,'..#|###|..#'],
  [3,2,'##.|.#.|.##'],[3,2,'.##|.#.|##.']
];
const SH=SHP.map(([t,c,s])=>{const rows=s.split('|'),cells=[];rows.forEach((r,y)=>[...r].forEach((ch,x)=>{if(ch==='#')cells.push([x,y])}));
  return{t,v:c+1,c:cells,w:Math.max(...cells.map(a=>a[0]))+1,h:Math.max(...cells.map(a=>a[1]))+1,n:cells.length}});
const TIER=[0,1,2,3].map(t=>SH.map((s,i)=>s.t===t?i:-1).filter(i=>i>=0));
function mul(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hsh(a,b,c){let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+0x632be5ab,0xc2b2ae35)^Math.imul((c|0)+0x27d4eb2f,0x165667b1);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;h=Math.imul(h,0x297a2d39);h^=h>>>15;return h>>>0}
function shade(hex,f){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const m=f<0?0:255,k=Math.abs(f);r=Math.round(r+(m-r)*k);g=Math.round(g+(m-g)*k);b=Math.round(b+(m-b)*k);return'rgb('+r+','+g+','+b+')'}
/* ---- levels: a level every ls sets; bigger and odder pieces get likelier, stones from level 3 ---- */
const lvOf=(k,ls)=>1+Math.floor(Math.max(0,k)/ls);
function tierW(L){return[Math.max(1.5,6-L*.5),4,Math.min(4,.4+L*.4),Math.min(3,Math.max(0,(L-2)*.4))]}
function genSet(seed,k,ls){
  const r=mul(hsh(seed,k,1)),w=tierW(lvOf(k,ls)),tot=w[0]+w[1]+w[2]+w[3],out=[];
  for(let i=0;i<3;i++){let x=r()*tot,t=0;while(t<3&&x>=w[t]){x-=w[t];t++}if(!w[t])t=1;const l=TIER[t];out.push(l[Math.floor(r()*l.length)])}
  // at least one small piece in every set
  if(!out.some(i=>SH[i].t===0)){const l=TIER[0];out[Math.floor(r()*3)]=l[Math.floor(r()*l.length)]}
  return out;
}
function stoneCount(k,ls){const L=lvOf(k,ls);if(L<3||k<=0)return 0;const every=Math.max(2,6-Math.floor(L/3));return k%every===0?Math.min(5,1+Math.floor((L-3)/2)):0}
/* ---- grid ---- */
function fits(g,s,x,y){const S=SH[s];if(!S||x<0||y<0||x+S.w>N_||y+S.h>N_)return false;for(const[a,b]of S.c)if(g[(y+b)*N_+x+a])return false;return true}
function anyFit(g,s){const S=SH[s];if(!S)return false;for(let y=0;y<=N_-S.h;y++)for(let x=0;x<=N_-S.w;x++)if(fits(g,s,x,y))return true;return false}
function fullLines(g){const rows=[],cols=[];
  for(let y=0;y<N_;y++){let f=1;for(let x=0;x<N_;x++)if(!g[y*N_+x]){f=0;break}if(f)rows.push(y)}
  for(let x=0;x<N_;x++){let f=1;for(let y=0;y<N_;y++)if(!g[y*N_+x]){f=0;break}if(f)cols.push(x)}
  return{rows,cols}}
function clearFull(g){const{rows,cols}=fullLines(g),mark=new Set(),cl=[];
  for(const y of rows)for(let x=0;x<N_;x++)mark.add(y*N_+x);for(const x of cols)for(let y=0;y<N_;y++)mark.add(y*N_+x);
  for(const i of mark){cl.push([i%N_,i/N_|0,g[i]]);g[i]=0}return{n:rows.length+cols.length,cl,rows,cols}}
// would filling the empty cell i complete its row or column?
function completes(g,i){const x=i%N_,y=i/N_|0;let r=0,c=0;for(let k=0;k<N_;k++){if(g[y*N_+k])r++;if(g[k*N_+x])c++}return r>=N_-1||c>=N_-1}
/* ---- a tray (one player) ---- */
function newTray(id,slot,seed,kind){return{id,slot,kind,g:new Array(N_*N_).fill(0),pc:[-1,-1,-1],k:-1,score:0,lines:0,streak:0,top:0,alive:true,pend:0,sent:0,recv:{},
  sel:0,cx:3,cy:3,showG:false,rs:hsh(seed,slot,7)|1,resc:0,moves:0,idle:0,think:1.5,skill:1,bt:new Float32Array(N_*N_).fill(-9),shake:0,_v:null}}
function trng(t){const a=t.rs=(t.rs+0x6D2B79F5)|0;let x=Math.imul(a^a>>>15,1|a);x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296}
function startSet(t,ctx){
  t.k++;const k=t.k,ev={lvUp:k>0&&lvOf(k,ctx.ls)>lvOf(k-1,ctx.ls),stones:[],resc:false};t.pc=genSet(ctx.seed,k,ctx.ls);
  const ns=stoneCount(k,ctx.ls);
  if(ns){const r=mul(hsh(ctx.seed,k,3)),ord=[...Array(N_*N_).keys()];for(let i=ord.length-1;i>0;i--){const j=Math.floor(r()*(i+1));const q=ord[i];ord[i]=ord[j];ord[j]=q}
    for(const i of ord){if(ev.stones.length>=ns)break;if(!t.g[i]&&!completes(t.g,i)){t.g[i]=STONE;ev.stones.push(i)}}}
  if(!t.pc.some(s=>anyFit(t.g,s))){
    const ok=TIER[0].filter(s=>anyFit(t.g,s));
    if(ok.length){let bi=0;for(let i=1;i<3;i++)if(SH[t.pc[i]].n>SH[t.pc[bi]].n)bi=i;t.pc[bi]=ok[hsh(ctx.seed,k,5)%ok.length];t.resc++;ev.resc=true}
  }
  t.sel=0;return ev;
}
function dropStones(t,n){const out=[];for(let a=0;a<n;a++){const free=[];for(let i=0;i<N_*N_;i++)if(!t.g[i]&&!completes(t.g,i))free.push(i);if(!free.length)break;const i=free[Math.floor(trng(t)*free.length)];t.g[i]=STONE;out.push(i)}return out}
function canGo(t){return t.pc.some(s=>s>=0&&anyFit(t.g,s))}
function nextSel(t,from,dir=1){for(let k=1;k<=3;k++){const i=((from+dir*k)%3+3)%3;if(t.pc[i]>=0)return i}return from}
function placeAt(t,slot,x,y,ctx){
  const s=t.pc[slot];if(s==null||s<0||!t.alive||!fits(t.g,s,x,y))return null;
  const S=SH[s],res={s,x,y,cells:[],n:0,cl:[],rows:[],cols:[],pts:0,send:0,lvUp:false,stones:[],arr:[],resc:false,newSet:false,dead:false,clean:false,streak:0};
  for(const[a,b]of S.c){const i=(y+b)*N_+x+a;t.g[i]=S.v;res.cells.push(i)}
  t.pc[slot]=-1;t.moves++;t.idle=0;
  const c=clearFull(t.g);res.n=c.n;res.cl=c.cl;res.rows=c.rows;res.cols=c.cols;
  let pts=S.n;
  if(c.n){t.streak++;t.lines+=c.n;pts+=Math.round(5*c.n*(c.n+1)*Math.min(4,1+.5*(t.streak-1)));
    if(t.g.every(v=>!v)){pts+=300;res.clean=true}
    if(ctx.vs){let snd=(c.n>=2?c.n-1:0)+(t.streak>=3?1:0)+(res.clean?2:0);const cancel=Math.min(t.pend,snd);t.pend-=cancel;snd-=cancel;t.sent+=snd;res.send=snd}}
  else t.streak=0;
  t.top=Math.max(t.top,t.streak);res.streak=t.streak;t.score+=pts;res.pts=pts;
  // stones that wait for you land after a move that clears nothing
  if(t.pend>0&&!c.n){const m=Math.min(5,t.pend);t.pend-=m;res.arr=dropStones(t,m)}
  if(t.pc.every(v=>v<0)){const ev=startSet(t,ctx);res.newSet=true;res.lvUp=ev.lvUp;res.stones=ev.stones;res.resc=ev.resc}
  else t.sel=nextSel(t,slot);
  if(!canGo(t)){t.alive=false;res.dead=true}
  return res;
}
/* ---- bot: every piece in every spot, one step deep, plus "do the other pieces still fit?" ---- */
function emptyRect(g,w,h){for(let y=0;y<=N_-h;y++)for(let x=0;x<=N_-w;x++){let ok=1;for(let b=0;b<h&&ok;b++)for(let a=0;a<w;a++)if(g[(y+b)*N_+x+a]){ok=0;break}if(ok)return true}return false}
function evalG(g){
  let holes=0,semi=0,tr=0;
  for(let y=0;y<N_;y++)for(let x=0;x<N_;x++){const i=y*N_+x,f=g[i]?1:0;
    if(x===0&&!f)tr++;if(y===0&&!f)tr++;
    if(f!==(x===N_-1?1:g[i+1]?1:0))tr++;if(f!==(y===N_-1?1:g[i+N_]?1:0))tr++;
    if(!f){const nb=(x===0||g[i-1]?1:0)+(x===N_-1||g[i+1]?1:0)+(y===0||g[i-N_]?1:0)+(y===N_-1||g[i+N_]?1:0);if(nb===4)holes++;else if(nb===3)semi++}}
  return-tr-holes*7-semi*2+(emptyRect(g,3,3)?8:0)+(emptyRect(g,5,1)?3:0)+(emptyRect(g,1,5)?3:0);
}
function botMove(t,skill=1){
  let best=null;const slots=[0,1,2].filter(i=>t.pc[i]>=0);
  for(const sl of slots){const s=t.pc[sl],S=SH[s];
    for(let y=0;y<=N_-S.h;y++)for(let x=0;x<=N_-S.w;x++){if(!fits(t.g,s,x,y))continue;
      const g=t.g.slice();for(const[a,b]of S.c)g[(y+b)*N_+x+a]=1;
      const c=clearFull(g);let sc=evalG(g)+c.n*14+(c.n>1?c.n*10:0)+(c.n&&t.streak?8:0)+S.n*.3;
      for(const o of slots)if(o!==sl&&!anyFit(g,t.pc[o]))sc-=80;
      if(skill<1)sc+=(Math.random()-.5)*(1-skill)*30;
      if(!best||sc>best.sc)best={sl,x,y,sc}}}
  return best;
}
/* ---- game side: trays of this match, drags, effects ---- */
const T=new Map(),drags=new Map(),pops=[],texts=[],SPR=new Map();
let VW=[],best=store.get('kwblocks-best',0),startBest=0,botsOff=false;
const ctxM=()=>({seed:M.seed||1,ls:M.ls||5,vs:mode!=='solo'});
const now_=()=>performance.now()/1000;
function clampCur(j){const s=j.pc[j.sel];if(s>=0){j.cx=clamp(j.cx,0,N_-SH[s].w);j.cy=clamp(j.cy,0,N_-SH[s].h)}}
function say(j,s,col,sz){const v=j._v;if(!v||v.mini)return;texts.push({x:v.ox+v.B/2,y:v.oy+v.B*.42+texts.filter(q=>now_()-q.t0<.3).length*v.cs*.9,s,col:col||'#fff',sz:sz||Math.max(18,v.cs*.8),t0:now_()})}
function doPlace(j,slot,x,y){
  if(!live()||!j.alive)return false;
  const res=placeAt(j,slot,x,y,ctxM()),me=j.kind==='me';
  if(!res){if(me){sfx('no');j.shake=.3}return false}
  const t=now_(),v=j._v;
  for(const i of res.cells.concat(res.arr,res.stones))j.bt[i]=t;
  if(v){const cs=v.cs;
    for(const[cx_,cy_,val]of res.cl)pops.push({x:v.ox+(cx_+.5)*cs,y:v.oy+(cy_+.5)*cs,sz:cs,col:val===STONE?'stone':COL[val-1],t0:t});
    for(const r of res.rows)burst(v.ox+v.B/2,v.oy+(r+.5)*cs,COL[(r+j.slot)%7],v.mini?4:12,v.mini?120:260);
    for(const c of res.cols)burst(v.ox+(c+.5)*cs,v.oy+v.B/2,COL[(c+3)%7],v.mini?4:12,v.mini?120:260);
  }
  if(res.n){if(res.n>=2)say(j,['','','Due linee!','Tre linee!','Quattro linee!'][res.n]||res.n+' linee!','#ffd84a');
    if(res.streak>=2)say(j,'Combo ×'+res.streak,'#ff8cc0');if(res.clean)say(j,'Vassoio pulito!','#6fe0b0');
    if(res.send)say(j,res.send===1?'Mandi 1 sassolino':'Mandi '+res.send+' sassolini','#7cc8ff',v&&Math.max(15,v.cs*.55));
    if(me){sfx('clear',res.n);if(res.streak>=2||res.n>=3)sfx('combo')}}
  else if(me)sfx('put');
  if(res.lvUp){say(j,'Livello '+lvOf(j.k,ctxM().ls)+'!','#fff');if(me)sfx('level')}
  if((res.stones.length||res.arr.length)&&me)sfx('stone');
  if(res.stones.length&&!res.lvUp)say(j,'Sassolini!','#cfc3e6');
  if(res.dead){if(me)sfx('lose');else sfx('lose2')}
  if(mode==='solo'&&j.score>best){best=j.score;store.set('kwblocks-best',best)}
  clampCur(j);
  if(mode==='net')publish(true);
  return true;
}
function ghostOf(j){
  for(const d of drags.values())if(d.j===j)return d.gh?Object.assign({drag:d},d.gh):{drag:d};
  if(j.kind==='me'&&j.showG&&j.alive&&live()){const s=j.pc[j.sel];if(s>=0)return{s,x:j.cx,y:j.cy,ok:fits(j.g,s,j.cx,j.cy)}}
  return null;
}
function dragGhost(d){
  const j=d.j,v=j._v,s=j.pc[d.slot];if(!v||s<0){d.gh=null;return}
  const S=SH[s],cs=v.cs,lift=d.touch?S.h*cs/2+cs*1.3:0;
  d.tx=d.x-S.w*cs/2;d.ty=d.y-S.h*cs/2-lift;
  const fx_=(d.tx-v.ox)/cs,fy_=(d.ty-v.oy)/cs;
  if(fx_<-1.2||fy_<-1.2||fx_>N_-S.w+1.2||fy_>N_-S.h+1.2){d.gh=null;return}
  // snap to the nearest spot that fits, within about one cell
  let bx=clamp(Math.round(fx_),0,N_-S.w),by=clamp(Math.round(fy_),0,N_-S.h),bd=1e9,ok=false;
  for(let y=Math.floor(fy_)-1;y<=Math.ceil(fy_)+1;y++)for(let x=Math.floor(fx_)-1;x<=Math.ceil(fx_)+1;x++){
    if(!fits(j.g,s,x,y))continue;const dd=(x-fx_)**2+(y-fy_)**2;if(dd<bd&&dd<.8){bd=dd;bx=x;by=y;ok=true}}
  d.gh={s,x:bx,y:by,ok};
}
function hoverCur(v,x,y){const j=v.j,s=j.pc[j.sel];if(s<0)return;const S=SH[s];j.cx=clamp(Math.round((x-v.ox)/v.cs-S.w/2),0,N_-S.w);j.cy=clamp(Math.round((y-v.oy)/v.cs-S.h/2),0,N_-S.h)}
const inBoard=(v,x,y)=>x>=v.ox-v.fr&&x<=v.ox+v.B+v.fr&&y>=v.oy-v.fr&&y<=v.oy+v.B+v.fr;
function act(j,a,rep){
  if(!j||!live()||!j.alive)return;
  if(a==='go'){if(!rep){j.showG=true;doPlace(j,j.sel,j.cx,j.cy)}return}
  if(a==='L'||a==='R'||a==='U'||a==='D'){if(!j.showG){j.showG=true;return}j.cx+=a==='L'?-1:a==='R'?1:0;j.cy+=a==='U'?-1:a==='D'?1:0;clampCur(j);return}
  const was=j.sel;
  if(a==='n')j.sel=nextSel(j,j.sel,1);else if(a==='p')j.sel=nextSel(j,j.sel,-1);else if(a>=0&&j.pc[a]>=0)j.sel=a;
  j.showG=true;clampCur(j);if(j.sel!==was&&j.kind==='me')sfx('pick');
}
/* ---- layout: big boards for the players of this browser, small ones for the others ---- */
function mainView(j,rx,ry,rw,rh){
  const hd=clamp(rh*.07,26,40),pd=8;
  const bR=Math.min((rh-hd-pd*2)/1.06,(rw-pd*2)/1.54),bB=Math.min((rw-pd*2)/1.06,(rh-hd-pd*2)/1.46);
  const right=bR>bB*1.05,B=Math.max(50,right?bR:bB),cs=B/N_,fr=B*.03,v={j,cs,B,fr,hd,mini:false,right,slots:[]};
  if(right){const tw=B*.44,tot=B+2*fr+B*.04+tw;v.ox=rx+(rw-tot)/2+fr;v.oy=ry+hd+(rh-hd-B-2*fr)/2+fr;
    const sx=v.ox+B+fr+B*.04,sh=(B+2*fr)/3;for(let i=0;i<3;i++)v.slots.push({x:sx,y:v.oy-fr+i*sh,w:tw,h:sh-B*.025})}
  else{const th=B*.36,tot=B+2*fr+B*.04+th;v.ox=rx+(rw-B)/2;v.oy=ry+hd+(rh-hd-tot)/2+fr;
    const sy=v.oy+B+fr+B*.04,sw=(B+2*fr)/3;for(let i=0;i<3;i++)v.slots.push({x:v.ox-fr+i*sw,y:sy,w:sw-B*.025,h:th})}
  return v;
}
function miniView(j,rx,ry,rw,rh){const hd=clamp(rh*.14,15,22),B=Math.max(30,Math.min(rw-12,rh-hd-10)/1.06),fr=B*.03;return{j,cs:B/N_,B,fr,hd,mini:true,slots:[],ox:rx+(rw-B)/2,oy:ry+hd+(rh-hd-B)/2}}
function layoutAll(){
  VW=[];const ids=M.sl.filter(id=>T.has(id));
  if(!ids.length){VW.push(mainView(demoTray(),0,0,W,H));return}
  const mine=ids.filter(id=>localIds.includes(id)),oth=ids.filter(id=>!localIds.includes(id));
  if(!mine.length){const n=oth.length,cols=n<=2?n:W>H*1.6?n:2,rows=Math.ceil(n/cols);oth.forEach((id,k)=>VW.push(miniView(T.get(id),(k%cols)*W/cols,Math.floor(k/cols)*H/rows,W/cols,H/rows)))}
  else if(!oth.length){const n=mine.length,cols=W>=H*.95?n:1,rows=Math.ceil(n/cols);mine.forEach((id,k)=>VW.push(mainView(T.get(id),(k%cols)*W/cols,Math.floor(k/cols)*H/rows,W/cols,H/rows)))}
  else if(W>H*1.2){const sw=Math.min(W*.27,240),mh=Math.min(H/oth.length,sw*1.1),y0=(H-mh*oth.length)/2;VW.push(mainView(T.get(mine[0]),0,0,W-sw,H));oth.forEach((id,k)=>VW.push(miniView(T.get(id),W-sw,y0+k*mh,sw,mh)))}
  else{const n=Math.max(3,oth.length),mw=W/n,sh=Math.min(H*.21,mw*1.12),x0=(W-mw*oth.length)/2;oth.forEach((id,k)=>VW.push(miniView(T.get(id),x0+k*mw,0,mw,sh)));VW.push(mainView(T.get(mine[0]),0,sh,W,H-sh))}
  for(const v of VW)v.j._v=v;
}
/* ---- drawing ---- */
function sprite(col,sz){
  sz=Math.max(4,Math.round(sz));const key=col+'|'+sz;let c=SPR.get(key);if(c)return c;
  if(SPR.size>400)SPR.clear();
  const d=Math.min(2,devicePixelRatio||1);c=document.createElement('canvas');c.width=c.height=Math.ceil(sz*d);
  const q=c.getContext('2d');q.scale(d,d);const m=sz*.05,w=sz-m*2,r=sz*.3,st=col==='stone',base=st?'#b9aecc':col;
  q.fillStyle='rgba(20,8,40,.38)';rr(q,m,m+sz*.06,w,w*.94,r);q.fill();
  const gr=q.createLinearGradient(0,m,0,m+w);gr.addColorStop(0,shade(base,.45));gr.addColorStop(.55,base);gr.addColorStop(1,shade(base,-.18));
  q.fillStyle=gr;rr(q,m,m,w,w*.94,r);q.fill();q.strokeStyle='rgba(43,24,70,.55)';q.lineWidth=Math.max(1,sz*.045);q.stroke();
  if(st){q.fillStyle='#9a8fb2';for(const[a,b,k]of[[.3,.65,.11],[.7,.38,.08],[.62,.74,.06]]){q.beginPath();q.arc(m+w*a,m+w*b,w*k,0,7);q.fill()}
    q.strokeStyle='#6f6488';q.lineWidth=Math.max(1,sz*.04);q.lineCap='round';q.beginPath();q.moveTo(m+w*.5,m+w*.1);q.lineTo(m+w*.4,m+w*.36);q.lineTo(m+w*.55,m+w*.52);q.stroke()}
  else{q.fillStyle='rgba(255,255,255,.55)';rr(q,m+w*.16,m+w*.09,w*.42,w*.13,w*.07);q.fill()}
  SPR.set(key,c);return c;
}
function cell(g,x,y,sz,val,sc=1){const d=sz*sc;g.drawImage(sprite(val===STONE?'stone':COL[val-1],d),x+(sz-d)/2,y+(sz-d)*.7,d,d)}
function drawPiece(g,s,px,py,c,t,faces,look){const S=SH[s];for(const[a,b]of S.c){const x=px+a*c,y=py+b*c;cell(g,x,y,c,S.v);if(faces&&c>11)face(g,x+c/2,y+c*.56,c*.38,((t+s*.7+a*.37+b*.21)%4.7)<.13?1:0,look||0)}}
function txt(g,s,x,y,sz,col,al,wt){g.font=`${wt||700} ${Math.round(sz)}px Fredoka,sans-serif`;g.textAlign=al||'left';g.textBaseline='middle';g.fillStyle=col;g.fillText(s,x,y)}
function drawMain(g,v,t){
  const j=v.j,{cs,B,fr}=v,demo=j.id==='demo',ctx=ctxM(),lv=lvOf(j.k,ctx.ls),vs=mode!=='solo'&&!demo;
  const sx=j.shake>0?Math.sin(t*70)*j.shake*cs*.4:0,ox=v.ox+sx,oy=v.oy;
  // header
  if(!demo){const hy=oy-fr-v.hd*.5,x0=v.ox-fr,x1=v.right?v.slots[0].x+v.slots[0].w:v.ox+B+fr,fs=v.hd*.6;
    g.font=`700 ${Math.round(fs)}px Fredoka,sans-serif`;
    const left=vs?nameOf(j.id)+(mode==='net'?' (tu)':''):'Livello '+lv;txt(g,left,x0,hy,fs,vs?PAL[j.slot%4].b:'#e8d8ff');
    let lx=x0+g.measureText(left).width+fs*.5;
    if(!vs)for(let i=0;i<ctx.ls;i++){g.fillStyle=i<(j.k%ctx.ls)?'#ffd84a':'rgba(232,216,255,.3)';g.beginPath();g.arc(lx+i*fs*.55,hy,fs*.17,0,7);g.fill()}
    else txt(g,'liv. '+lv,lx,hy,fs*.8,'#e8d8ff',undefined,600);
    txt(g,String(j.score),x1,hy,fs*1.05,'#ffd84a','right');
    const mid=(x0+x1)/2+(v.right?-B*.12:fs*1.2);let ms='',mc='#ff8cc0';
    if(vs&&j.alive&&j.idle>IDLE-5&&live()){ms='Sassolino tra '+Math.ceil(IDLE-j.idle);mc='#ff8cc0'}
    else if(j.pend>0){for(let i=0;i<Math.min(6,j.pend);i++)g.drawImage(sprite('stone',fs*.9),mid-fs*1.6+i*fs*.55,hy-fs*.45,fs*.9,fs*.9);ms='';txt(g,'×'+j.pend,mid-fs*1.6+Math.min(6,j.pend)*fs*.55+fs*.5,hy,fs*.8,'#cfc3e6',undefined,600)}
    else if(j.streak>=2){ms='combo ×'+j.streak}
    if(ms)txt(g,ms,mid,hy,fs*.78,mc,'center',600);
  }
  // tray frame
  g.fillStyle='rgba(15,5,30,.35)';rr(g,ox-fr,oy-fr+cs*.18,B+fr*2,B+fr*2,fr*2.2);g.fill();
  rr(g,ox-fr,oy-fr,B+fr*2,B+fr*2,fr*2.2);g.fillStyle=j.alive?'#e8d8ff':'#8f80ad';g.fill();
  rr(g,ox,oy,B,B,fr*1.4);g.fillStyle='#3d2563';g.fill();
  const gh=ghostOf(j);let hi=null;
  if(gh&&gh.ok){const g2=j.g.slice();for(const[a,b]of SH[gh.s].c)g2[(gh.y+b)*N_+gh.x+a]=1;const fl=fullLines(g2);if(fl.rows.length||fl.cols.length)hi=fl}
  for(let y=0;y<N_;y++)for(let x=0;x<N_;x++){if(j.g[y*N_+x])continue;rr(g,ox+x*cs+cs*.08,oy+y*cs+cs*.08,cs*.84,cs*.84,cs*.24);g.fillStyle=(x+y)%2?'#4a2e75':'#45296e';g.fill()}
  if(hi){g.fillStyle='rgba(255,216,74,.22)';for(const r of hi.rows){rr(g,ox,oy+r*cs,B,cs,cs*.3);g.fill()}for(const c of hi.cols){rr(g,ox+c*cs,oy,cs,B,cs*.3);g.fill()}}
  const hiSet=hi?new Set([...hi.rows.flatMap(r=>[...Array(N_).keys()].map(x=>r*N_+x)),...hi.cols.flatMap(c=>[...Array(N_).keys()].map(y=>y*N_+c))]):null;
  const look=gh&&gh.s>=0?gh.x+SH[gh.s].w/2:null,dead=!j.alive;
  for(let i=0;i<N_*N_;i++){const val=j.g[i];if(!val)continue;const x=i%N_,y=i/N_|0,px=ox+x*cs,py=oy+y*cs,age=t-j.bt[i];
    const sc=age<.3?1+.16*Math.sin(age/.3*Math.PI):1;cell(g,px,py,cs,val,sc);
    if(val!==STONE&&cs>11){const mood=dead?2:hiSet&&hiSet.has(i)?1:((t+i*.73)%5.3)<.13?1:0;face(g,px+cs/2,py+cs*.56,cs*.38,mood,look==null?0:clamp((look-x-.5)/3,-1,1))}}
  if(gh&&gh.s>=0&&gh.x!=null&&!gh.drag){const S=SH[gh.s];
    if(gh.ok){g.globalAlpha=.5+.15*Math.sin(t*6);drawPiece(g,gh.s,ox+gh.x*cs,oy+gh.y*cs,cs,t,false);g.globalAlpha=1}
    else{g.strokeStyle='#ff5c8a';g.lineWidth=Math.max(2,cs*.07);g.setLineDash([cs*.2,cs*.15]);for(const[a,b]of S.c){rr(g,ox+(gh.x+a)*cs+cs*.1,oy+(gh.y+b)*cs+cs*.1,cs*.8,cs*.8,cs*.22);g.stroke()}g.setLineDash([])}}
  if(gh&&gh.drag&&gh.ok){g.globalAlpha=.42;drawPiece(g,gh.s,ox+gh.x*cs,oy+gh.y*cs,cs,t,false);g.globalAlpha=1}
  if(dead&&!demo){g.fillStyle='rgba(43,24,70,.45)';rr(g,ox,oy,B,B,fr*1.4);g.fill();if(mode!=='solo')bigText(g,'Fuori!',ox+B/2,oy+B*.75,Math.max(20,cs*.9),'#ff8cc0')}
  // the three pieces on offer
  v.slots.forEach((r,i)=>{
    const s=j.pc[i],sel=i===j.sel&&s>=0&&j.alive&&!demo&&j.kind==='me',dragging=[...drags.values()].some(d=>d.j===j&&d.slot===i);
    rr(g,r.x,r.y,r.w,r.h,Math.min(r.w,r.h)*.16);g.fillStyle=sel?'rgba(232,216,255,.2)':'rgba(61,37,99,.75)';g.fill();
    if(sel){g.strokeStyle=PAL[j.slot%4].b;g.lineWidth=Math.max(2,cs*.08);g.stroke()}
    if(!coarse&&!demo&&j.kind==='me'&&s>=0){const ks=mode==='local'?(localIds.indexOf(j.id)?'':String(i+1)):String(i+1);if(ks)txt(g,ks,r.x+cs*.3,r.y+cs*.35,Math.max(11,cs*.36),'rgba(232,216,255,.6)',undefined,600)}
    if(s<0||dragging)return;
    const S=SH[s],pc=Math.min(cs*.72,r.w*.84/Math.max(3,S.w),r.h*.84/Math.max(3,S.h)),fitOk=anyFit(j.g,s);
    g.globalAlpha=fitOk||demo?1:.32;drawPiece(g,s,r.x+(r.w-S.w*pc)/2,r.y+(r.h-S.h*pc)/2,pc,t,true);g.globalAlpha=1});
}
function drawMini(g,v,t){
  const j=v.j,{cs,B,fr}=v,ox=v.ox,oy=v.oy,P=PAL[j.slot%4],hy=oy-fr-v.hd*.5,fs=v.hd*.68;
  g.font=`700 ${Math.round(fs)}px Fredoka,sans-serif`;let nm=nameOf(j.id);const maxw=B*.62;if(g.measureText(nm).width>maxw){while(nm.length>3&&g.measureText(nm+'…').width>maxw)nm=nm.slice(0,-1);nm+='…'}
  txt(g,nm,ox-fr,hy,fs,P.b);txt(g,String(j.score),ox+B+fr,hy,fs,'#ffd84a','right');
  rr(g,ox-fr,oy-fr,B+fr*2,B+fr*2,fr*2.5);g.fillStyle=j.alive?'#e8d8ff':'#8f80ad';g.fill();rr(g,ox,oy,B,B,fr*1.5);g.fillStyle='#3d2563';g.fill();
  for(let i=0;i<N_*N_;i++){const val=j.g[i];if(val)cell(g,ox+(i%N_)*cs,oy+(i/N_|0)*cs,cs,val,t-j.bt[i]<.3?1.15:1)}
  if(j.pend>0){g.drawImage(sprite('stone',fs),ox+B*.5-fs*.9,hy-fs*.5,fs,fs);txt(g,'×'+j.pend,ox+B*.5+fs*.2,hy,fs*.85,'#cfc3e6',undefined,600)}
  if(!j.alive){g.fillStyle='rgba(43,24,70,.45)';rr(g,ox,oy,B,B,fr*1.5);g.fill();bigText(g,'Fuori',ox+B/2,oy+B/2,Math.max(14,B*.16),'#ff8cc0')}
}
let demo=null;
function demoTray(){
  if(!demo){demo=newTray('demo',0,7,'demo');const pat=['..........','..........','.....12...','....1133..','2...5533.4','22..5566.4','77.6666..4','771111.334','7322225534','.333.55.44'];
    pat.forEach((r,y)=>[...r].forEach((ch,x)=>{if(ch!=='.')demo.g[y*N_+x]=+ch}));demo.pc=[38,12,1];demo.alive=true}
  return demo;
}
const GAME={dbg:{get T(){return T},SH,TIER,genSet,fits,anyFit,fullLines,placeAt,startSet,botMove,evalG,lvOf,stoneCount,newTray,
    get VW(){return VW},set botsOff(v){botsOff=!!v},get best(){return best},
    place(id,slot,x,y){const j=T.get(id);return j?doPlace(j,slot,x,y):false},
    botPlay(id){const j=T.get(id),m=j&&botMove(j,1);return m?doPlace(j,m.sl,m.x,m.y):false},
    // a whole game with the bot, outside the match: invariants checked after every move
    sim(seed,o={}){const ls=o.ls||5,vs=!!o.vs,ctx={seed,ls,vs},t=newTray('sim',0,seed,'sim'),err=[];startSet(t,ctx);let noSmall=0,startNoFit=0;
      const chkSet=()=>{if(!genSet(seed,t.k,ls).some(i=>SH[i].t===0))noSmall++;if(!canGo(t))startNoFit++};chkSet();
      while(t.alive&&t.moves<(o.max||3000)){const m=botMove(t,o.skill==null?1:o.skill);if(!m){err.push('alive but no move');break}
        const r=placeAt(t,m.sl,m.x,m.y,ctx);if(!r){err.push('place refused');break}
        const fl=fullLines(t.g);if(fl.rows.length||fl.cols.length)err.push('full line left');
        if(t.g.some(v=>!(v>=0&&v<=8)))err.push('bad cell');if(r.newSet)chkSet();
        if(vs&&t.moves%4===0)t.pend+=1+(t.moves%3);
        if(!r.dead&&!canGo(t))err.push('alive without a fit')}
      return{score:t.score,moves:t.moves,sets:t.k+1,level:lvOf(t.k,ls),lines:t.lines,resc:t.resc,top:t.top,noSmall,startNoFit,err:err.slice(0,3),errN:err.length}}},
  max:4,goal:2,bots:true,local:true,localBots:false,countMs:2000,endMs:2600,pubMs:100,noRoundScore:false,
  fill(){return mode==='solo'?1:mode==='local'?2:4},
  blurb:'Metti i mochi nel vassoio 10×10: righe e colonne piene spariscono. Quando nessuno dei tre pezzi entra più, la partita finisce.',
  soloLabel:'Gioca da solo',localLabel:'Due sullo stesso PC',netLabel:'Sfida in rete',
  hint:'Invio per giocare · trascina i pezzi nel vassoio',
  pauseText:'I mochi fanno un pisolino nel vassoio.',
  mInit(){return{seed:1,ls:5}},
  reset(){T.clear();drags.clear();pops.length=0;texts.length=0},
  roundInit(){M.seed=1+rnd(2147483646);M.ls=mode==='solo'?6:4},
  onRound(){T.clear();drags.clear();pops.length=0;texts.length=0;startBest=best;const c=ctxM();
    M.sl.forEach((id,i)=>{const j=newTray(id,i,c.seed,kindOf(id));startSet(j,c);j.skill=.6+Math.random()*.35;j.think=1.6+Math.random();j.showG=!coarse&&j.kind==='me';T.set(id,j)})},
  director(){
    const js=M.sl.map(id=>T.get(id)).filter(Boolean);
    if(mode==='solo')return js[0]&&!js[0].alive?{final:true,win:null,champ:'none'}:null;
    if(mode==='net'&&!M.sl.some(id=>present(id)&&!id.startsWith('bot')))return{win:null,final:true,champ:'none'};
    const al=js.filter(j=>j.alive&&present(j.id));
    if(al.length<=1)return{win:al[0]?al[0].id:null};
    // only bots left in play: the one with more points takes the round, nobody has to watch them
    if(!al.some(j=>!j.id.startsWith('bot'))){al.sort((a,b)=>b.score-a.score);return{win:al[0].id}}
    return null;
  },
  update(dt,run){
    const c=ctxM();
    for(const j of T.values()){
      j.shake=Math.max(0,j.shake-dt);
      if(j.kind==='remote'||!run||!j.alive)continue;
      if(c.vs&&j.kind==='me'){j.idle+=dt;if(j.idle>IDLE){j.idle=IDLE-8;const a=dropStones(j,1),tt=now_();for(const i of a)j.bt[i]=tt;sfx('stone');if(!canGo(j)){j.alive=false;sfx('lose')}publish(true)}}
      if(j.kind==='bot'&&!botsOff){j.think-=dt;if(j.think<=0){const m=botMove(j,j.skill);if(m)doPlace(j,m.sl,m.x,m.y);else j.alive=false;j.think=1.3+Math.random()*1.3}}
    }
    // stones from the others (absolute counters, so nothing is lost)
    if(c.vs&&run)for(const j of T.values()){if(j.kind==='remote'||!j.alive)continue;
      for(const o of T.values()){if(o===j)continue;const was=j.recv[o.id]||0;if(o.sent>was){j.pend=Math.min(40,j.pend+o.sent-was);j.recv[o.id]=o.sent;if(j.kind==='me')sfx('send')}}}
    const t=now_();for(let i=pops.length-1;i>=0;i--)if(t-pops[i].t0>.45)pops.splice(i,1);for(let i=texts.length-1;i>=0;i--)if(t-texts[i].t0>1.3)texts.splice(i,1);
  },
  draw(g,t){
    g.fillStyle='#2b1846';g.fillRect(0,0,W,H);
    g.fillStyle='rgba(232,216,255,.05)';for(let y=18;y<H;y+=36)for(let x=18+(y/36%2)*18;x<W;x+=36){g.beginPath();g.arc(x,y,2,0,7);g.fill()}
    layoutAll();
    for(const v of VW)v.mini?drawMini(g,v,t):drawMain(g,v,t);
    for(const p of pops){const a=(t-p.t0)/.45,s=p.sz*(1+a*.6);g.globalAlpha=Math.max(0,1-a);g.drawImage(sprite(p.col,p.sz),p.x-s/2,p.y-s/2,s,s);g.globalAlpha=1}
    for(const d of drags.values()){const j=d.j,v=j._v,s=j.pc[d.slot];if(!v||s<0||d.tx==null)continue;const S=SH[s];
      g.fillStyle='rgba(15,5,30,.3)';for(const[a,b]of S.c){rr(g,d.tx+a*v.cs+v.cs*.12,d.ty+b*v.cs+v.cs*.3,v.cs*.85,v.cs*.85,v.cs*.25);g.fill()}
      drawPiece(g,s,d.tx,d.ty-v.cs*.08,v.cs,t,true)}
    for(const q of texts){const a=(t-q.t0)/1.3;g.globalAlpha=Math.max(0,Math.min(1,(1-a)*2.5));bigText(g,q.s,q.x,q.y-a*q.sz*1.6,q.sz*(a<.12?.7+a*2.5:1),q.col);g.globalAlpha=1}
  },
  mine(){return[...T.values()].filter(j=>j.kind!=='remote').map(j=>({i:j.id,r:M.rd,g:j.g.join(''),p:j.pc.slice(),k:j.k,sc:j.score,a:j.alive?1:0,sn:j.sent,pd:j.pend,st:j.streak,rv:Object.assign({},j.recv)}))},
  // the host hands over: bots continue from the boards the old host last published; a former host stops driving them
  hostChange(h){const c=ctxM();for(const j of T.values()){if(!String(j.id).startsWith('bot'))continue;
    if(h&&j.kind==='remote'){j.kind='bot';j.think=.8+Math.random();j.skill=.6+Math.random()*.35;j.rs=hsh(c.seed,j.slot+j.k*7,j.score)|1;j.sel=Math.max(0,j.pc.findIndex(v=>v>=0))}
    else if(!h&&j.kind==='bot')j.kind='remote'}},
  apply(e){
    const j=T.get(e.i);if(!j||j.kind!=='remote'||e.r!==M.rd)return;
    if(typeof e.g==='string'&&/^[0-8]{100}$/.test(e.g)){const ng=[...e.g].map(Number),v=j._v,t=now_();let cl=0;
      for(let i=0;i<N_*N_;i++){if(j.g[i]&&!ng[i]){cl++;if(v&&cl%3===1)burst(v.ox+(i%N_+.5)*v.cs,v.oy+((i/N_|0)+.5)*v.cs,j.g[i]===STONE?'#b9aecc':COL[j.g[i]-1],2,90)}else if(!j.g[i]&&ng[i])j.bt[i]=t}
      j.g=ng}
    if(Array.isArray(e.p)&&e.p.length===3)j.pc=e.p.map(s=>{const n=num(s,-1,SH.length-1,-1)|0;return n});
    j.k=num(e.k,0,1e6,j.k)|0;j.score=num(e.sc,0,1e9,0)|0;j.streak=num(e.st,0,1e4,0)|0;j.pend=num(e.pd,0,99,0)|0;
    const wasA=j.alive;j.alive=!!e.a;if(wasA&&!j.alive)sfx('lose2');j.sent=Math.max(j.sent,num(e.sn,0,1e6,0)|0);
    if(e.rv&&typeof e.rv==='object'){let n=0;for(const k in e.rv){if(++n>8)break;if(k.length<=12)j.recv[k]=Math.max(j.recv[k]||0,num(e.rv[k],0,1e6,0)|0)}}
  },
  adopt(m){M.seed=num(m.seed,1,2147483647,1)|0;M.ls=num(m.ls,1,20,5)|0},
  scoreText(id){const j=T.get(id),p=j?j.score:0;if(mode==='solo')return String(p);const s=M.sc[id]||0;return'★'.repeat(s)+'☆'.repeat(Math.max(0,GAME.goal-s))+' '+p},
  out(id){const j=T.get(id);return!!j&&!j.alive},
  roundLine(){return mode==='solo'?'Record: '+best:M.rd?'Round '+M.rd+' · resta in gioco per ultimo · vince chi fa '+GAME.goal+' round':'Resta in gioco più degli altri.'},
  overText(){if(mode==='solo'){const j=T.get(localIds[0]),sc=j?j.score:0;return[sc>startBest&&sc>0?'Nuovo record!':'Vassoio pieno','Punti '+sc+' · livello '+(j?lvOf(j.k,ctxM().ls):1)+' · record '+best]}return null},
  endText(){return mode==='solo'?'Niente più spazio!':(M.win?(localIds.includes(M.win)&&mode==='net'?'Round tuo!':nameOf(M.win)+' vince il round!'):'Pareggio!')},
  key(e,down){
    const L=mode==='local',c=e.code;let p=0,a=null;
    const mv={KeyA:'L',KeyD:'R',KeyW:'U',KeyS:'D',ArrowLeft:'L',ArrowRight:'R',ArrowUp:'U',ArrowDown:'D'};
    if(mv[c]){a=mv[c];if(L&&c.startsWith('Arrow'))p=1}
    else if(c==='Space'){a='go'}
    else if(c==='Enter'||c==='NumpadEnter'){a='go';if(L)p=1}
    else if(c==='Digit1'||c==='Digit2'||c==='Digit3'){a=+c.slice(5)-1}
    else if(c==='Numpad1'||c==='Numpad2'||c==='Numpad3'){a=+c.slice(6)-1;if(L)p=1}
    else if(c==='KeyQ'){a='p'}else if(c==='KeyE'||c==='Tab'){a='n'}
    else if(c==='Comma'){a='p';p=L?1:0}else if(c==='Period'||c==='ShiftRight'){a='n';p=L?1:0}
    if(a===null)return false;
    if(down)act(T.get(localIds[p]),a,e.repeat);
    return true;
  },
  blur(){drags.clear()},
  pad(){},
  pointer(type,x,y,e){
    const id=e.pointerId,touch=e.pointerType!=='mouse';
    if(type==='pointerdown'){
      if(!live())return;
      for(const v of VW){if(v.mini||v.j.kind!=='me'||!v.j.alive)continue;const j=v.j;
        for(let i=0;i<3;i++){const r=v.slots[i];if(j.pc[i]>=0&&x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h){
          if(j.sel!==i)sfx('pick');j.sel=i;clampCur(j);if(touch)j.showG=false;const d={j,slot:i,x,y,x0:x,y0:y,touch,moved:false,gh:null};drags.set(id,d);dragGhost(d);return}}
        if(inBoard(v,x,y)){const s=j.pc[j.sel];if(s==null||s<0)return;
          if(touch){j.showG=false;const d={j,slot:j.sel,x,y,x0:x,y0:y,touch,moved:false,gh:null};drags.set(id,d);dragGhost(d)}
          else{hoverCur(v,x,y);j.showG=true;doPlace(j,j.sel,j.cx,j.cy)}
          return}}
    }else if(type==='pointermove'){
      const d=drags.get(id);
      if(d){d.x=x;d.y=y;if(Math.hypot(x-d.x0,y-d.y0)>8)d.moved=true;dragGhost(d);return}
      if(!touch)for(const v of VW)if(!v.mini&&v.j.kind==='me'&&inBoard(v,x,y)){hoverCur(v,x,y);v.j.showG=true}
    }else if(type==='pointerup'){
      const d=drags.get(id);drags.delete(id);
      if(d&&d.moved){if(d.gh&&d.gh.ok){d.j.cx=d.gh.x;d.j.cy=d.gh.y;doPlace(d.j,d.slot,d.gh.x,d.gh.y)}else if(d.gh)sfx('no')}
    }else drags.delete(id);
  },
  sfx(k,a){
    if(k==='pick')tone(660,.05,'triangle',.03,0,1.3);
    else if(k==='put'){tone(330,.09,'sine',.08,0,.6);tone(520,.05,'triangle',.025,.02)}
    else if(k==='clear'){const f=[523,659,784,988,1175,1319];for(let i=0;i<Math.min(6,(a||1)+1);i++)tone(f[i],.12,'triangle',.05,i*.05)}
    else if(k==='combo')[784,988,1175,1568].forEach((f,i)=>tone(f,.1,'square',.025,.2+i*.05));
    else if(k==='stone')tone(160,.16,'sine',.09,0,.6);
    else if(k==='send')tone(260,.12,'triangle',.05,0,.7);
    else if(k==='level')[523,784,1047].forEach((f,i)=>tone(f,.14,'triangle',.05,i*.09));
    else if(k==='no')tone(200,.12,'square',.025,0,.8);
    else if(k==='lose')[392,330,262,196].forEach((f,i)=>tone(f,.2,'triangle',.06,i*.14));
    else if(k==='lose2')tone(300,.2,'triangle',.04,0,.6);
  }
};
