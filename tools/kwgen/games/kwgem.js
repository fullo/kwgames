/* ======================================================================================================
   KWGem: a glass case 6 wide and 13 tall. A column of three candy gems falls: move it, cycle its
   colours, drop it. Three or more of a colour in a row (across, down or diagonal) pop, the gems above
   fall and can pop again (a chain). Now and then a column of stars falls: it pops every gem of the
   colour it lands on. Pieces come from the seed and the piece number only, so online everybody gets
   the same columns in the same order; chains and big pops send stones to the others.
   ====================================================================================================== */
const GC=6,GR=13,GN=GC*GR,STONE=7,STAR=8;
const GCOL=['#ff8cc0','#6fe0b0','#ffd84a','#7cc8ff','#c9a8ff','#ffb38a'];
function mul(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hsh(a,b,c){let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+0x632be5ab,0xc2b2ae35)^Math.imul((c|0)+0x27d4eb2f,0x165667b1);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;h=Math.imul(h,0x297a2d39);h^=h>>>15;return h>>>0}
function shade(hex,f){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const m=f<0?0:255,k=Math.abs(f);r=Math.round(r+(m-r)*k);g=Math.round(g+(m-g)*k);b=Math.round(b+(m-b)*k);return'rgb('+r+','+g+','+b+')'}
/* ---- levels: more gems popped, higher level; faster fall and, at 3 and 6, one more colour ---- */
const lvOf=(gems,ls)=>Math.min(20,1+Math.floor(Math.max(0,gems)/ls));
const ncOf=lv=>lv<3?4:lv<6?5:6;
const gravOf=lv=>Math.max(.06,.8*Math.pow(.86,lv-1));
const SOFT=.035;
function genPiece(seed,k,lv){
  if(k>=10&&hsh(seed,k,9)%26===0)return[STAR,STAR,STAR];
  const r=mul(hsh(seed,k,1)),nc=ncOf(lv),c=[0,1,2].map(()=>1+Math.floor(r()*nc));
  if(c[0]===c[1]&&c[1]===c[2])c[2]=1+(c[2]%nc);
  return c;
}
const ptsOf=(n,step,lv)=>Math.round(n*10*step*(1+(lv-1)*.2));
const sendOf=(chain,tot)=>Math.max(0,chain-1)*2+Math.floor(Math.max(0,tot-3)/3);
/* ---- the case ---- */
function at(g,x,y){if(x<0||x>=GC||y>=GR)return 9;if(y<0)return 0;return g[y*GC+x]}
// a piece sits in column x, its bottom gem on row y, the other two above it
function fitsP(g,x,y){for(let i=0;i<3;i++)if(at(g,x,y-2+i))return false;return true}
function landY(g,x,y){while(fitsP(g,x,y+1))y++;return y}
const cyc=(c,d)=>d>0?[c[2],c[0],c[1]]:[c[1],c[2],c[0]];
function findMatches(g){
  const m=new Set();
  for(let y=0;y<GR;y++)for(let x=0;x<GC;x++){const v=g[y*GC+x];if(v<1||v>6)continue;
    for(const[dx,dy]of[[1,0],[0,1],[1,1],[1,-1]]){
      if(at(g,x-dx,y-dy)===v)continue;
      let n=1;while(at(g,x+dx*n,y+dy*n)===v)n++;
      if(n>=3)for(let k=0;k<n;k++)m.add((y+dy*k)*GC+x+dx*k)}}
  return m;
}
// the stars: what they pop depends on what is right under the column
function starMarks(g,x,y){
  const m=new Set(),u=at(g,x,y+1);
  for(let i=0;i<3;i++){const yy=y-2+i;if(yy>=0&&g[yy*GC+x]===STAR)m.add(yy*GC+x)}
  if(u>=1&&u<=6||u===STONE)for(let i=0;i<GN;i++)if(g[i]===u)m.add(i);
  return{m,u:u>=1&&u<=STONE?u:0};
}
// stones next to a popped gem break too
function withStones(g,m){const out=new Set(m);for(const i of m){if(g[i]===STONE)continue;const x=i%GC,y=i/GC|0;
  for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]])if(at(g,x+dx,y+dy)===STONE)out.add((y+dy)*GC+x+dx)}return out}
function settle(g){const moved=[];for(let x=0;x<GC;x++){let w=GR-1;for(let y=GR-1;y>=0;y--){const v=g[y*GC+x];if(!v)continue;if(w!==y){g[w*GC+x]=v;g[y*GC+x]=0;moved.push(w*GC+x)}w--}}return moved}
function heights(g){const h=[];for(let x=0;x<GC;x++){let y=0;while(y<GR&&!g[y*GC+x])y++;h.push(GR-y)}return h}
/* ---- a case (one player) ---- */
function newCase(id,slot,seed,kind){return{id,slot,kind,g:new Array(GN).fill(0),p:null,nx:[1,2,3],k:-1,score:0,gems:0,lv:1,chain:0,top:0,tot:0,step:0,
  alive:true,st:'play',flash:null,fT:0,star:null,pend:0,sent:0,recv:{},hd:null,das:0,soft:false,fall:0,lock:0,lres:0,
  rs:hsh(seed,slot,7)|1,plan:null,think:1,skill:1,bt:new Float32Array(GN).fill(-9),shake:0,_v:null}}
function trng(t){const a=t.rs=(t.rs+0x6D2B79F5)|0;let x=Math.imul(a^a>>>15,1|a);x=x+Math.imul(x^x>>>7,61|x)^x;return((x^x>>>14)>>>0)/4294967296}
function spawn(j,c){
  j.k++;j.p={x:2,y:0,c:genPiece(c.seed,j.k,j.lv)};j.nx=genPiece(c.seed,j.k+1,j.lv);
  j.fall=0;j.lock=0;j.lres=0;j.plan=null;j.st='play';
  if(j.g[2]){j.alive=false;j.st='dead';j.p=null;return false}
  return true;
}
// stones that wait for you land on top, one per column, after a column that pops nothing
function dropStones(t,n){
  const cols=[...Array(GC).keys()];for(let i=cols.length-1;i>0;i--){const k=Math.floor(trng(t)*(i+1));const q=cols[i];cols[i]=cols[k];cols[k]=q}
  const out=[];for(const x of cols.slice(0,Math.min(GC,n))){let y=GR-1;while(y>=0&&t.g[y*GC+x])y--;if(y>=1){t.g[y*GC+x]=STONE;out.push(y*GC+x)}}
  return out;
}
/* all the logic of a turn, so the bot and the tests run it with no drawing: lock, then pop until nothing pops */
function lockAt(j){
  const p=j.p,res={top:false,cells:[]};
  for(let i=0;i<3;i++){const yy=p.y-2+i;if(yy<0){res.top=true;continue}j.g[yy*GC+p.x]=p.c[i];res.cells.push(yy*GC+p.x)}
  j.star=p.c[0]===STAR?{x:p.x,y:p.y}:null;j.p=null;j.chain=0;j.tot=0;j.step=0;
  return res;
}
function marksNow(j){if(j.star){const s=starMarks(j.g,j.star.x,j.star.y);j.star=null;return s}return{m:findMatches(j.g),u:0}}
function popMarks(j,m,ls){
  const all=withStones(j.g,m),cl=[];let n=0;
  for(const i of all){const v=j.g[i];cl.push([i,v]);if(v>=1&&v<=6)n++;j.g[i]=0}
  j.step++;j.chain=j.step;const pts=ptsOf(n,j.step,j.lv);j.score+=pts;j.tot+=n;j.gems+=n;
  const lv0=j.lv;j.lv=lvOf(j.gems,ls);
  const moved=settle(j.g);
  return{cl,n,pts,moved,lvUp:j.lv>lv0};
}
// after the last pop: stones to send (cancelling your own first), or stones that fall on you
function finishTurn(j,vs){
  const r={send:0,arr:[],chain:j.step,tot:j.tot};
  j.top=Math.max(j.top,j.step);
  if(j.step>0){if(vs){let s=sendOf(j.step,j.tot);const c=Math.min(j.pend,s);j.pend-=c;s-=c;j.sent+=s;r.send=s}}
  else if(j.pend>0){const n=Math.min(GC,j.pend);j.pend-=n;r.arr=dropStones(j,n)}
  return r;
}
/* ---- bot: every column and every turn of the colours, one step deep ---- */
function simulate(g0,x,y,c,lv){
  const g=g0.slice();let dead=false;for(let i=0;i<3;i++){const yy=y-2+i;if(yy<0)dead=true;else g[yy*GC+x]=c[i]}
  if(dead)return null;
  let star=c[0]===STAR?{x,y}:null,step=0,tot=0,pts=0,su=0;
  for(;;){let m;if(star){const s=starMarks(g,star.x,star.y);m=s.m;su=s.u;star=null}else m=findMatches(g);
    if(!m.size)break;const all=withStones(g,m);let n=0;for(const i of all){if(g[i]>=1&&g[i]<=6)n++;g[i]=0}step++;tot+=n;pts+=ptsOf(n,step,lv);settle(g)}
  return{g,step,tot,pts,su};
}
function evalCase(g){
  const h=heights(g);let s=0,pairs=0;
  for(const v of h)s-=v*v*.35;
  s-=Math.max(...h)*3;if(h[2]>=GR-4)s-=400;if(h[2]>=GR-2)s-=2000;
  for(let x=1;x<GC;x++)s-=Math.abs(h[x]-h[x-1])*1.5;
  for(let y=0;y<GR;y++)for(let x=0;x<GC;x++){const v=g[y*GC+x];if(v<1||v>6)continue;
    for(const[dx,dy]of[[1,0],[0,1],[1,1],[1,-1]])if(at(g,x+dx,y+dy)===v)pairs++}
  return s+pairs*4;
}
function botPlan(j,skill=1){
  const p=j.p;if(!p)return null;let best=null;
  const rots=p.c[0]===STAR?[0]:[0,1,2];
  for(let x=0;x<GC;x++){
    // reachable: nothing in the way along the top
    let ok=true;for(let xx=Math.min(x,p.x);xx<=Math.max(x,p.x);xx++)if(!fitsP(j.g,xx,p.y)){ok=false;break}
    if(!ok)continue;
    const y=landY(j.g,x,p.y);
    for(const r of rots){let c=p.c;for(let k=0;k<r;k++)c=cyc(c,1);
      const s=simulate(j.g,x,y,c,j.lv);let sc;
      if(!s)sc=-1e6;
      else{sc=evalCase(s.g)+s.pts*.6+s.step*s.step*60+s.tot*6;
        if(c[0]===STAR)sc+=s.su===STONE?80:0}
      if(skill<1)sc+=(Math.random()-.5)*(1-skill)*120;
      if(!best||sc>best.sc)best={x,r,sc}}}
  return best;
}
/* ---- game side ---- */
const T=new Map(),pops=[],texts=[],SPR=new Map(),gest=new Map();
let VW=[],best=store.get('kwgem-best',0),startBest=0,botsOff=false;
const ctxM=()=>({seed:M.seed||1,ls:M.ls||25,vs:mode!=='solo'});
const now_=()=>performance.now()/1000;
function say(j,s,col,sz){const v=j._v;if(!v||v.mini)return;texts.push({x:v.ox+v.BW/2,y:v.oy+v.BH*.4+texts.filter(q=>now_()-q.t0<.3).length*v.cs*.9,s,col:col||'#fff',sz:sz||Math.max(18,v.cs*.7),t0:now_()})}
function tryMove(j,dx){const p=j.p;if(!p||!fitsP(j.g,p.x+dx,p.y))return false;p.x+=dx;touchLock(j);return true}
function touchLock(j){if(j.p&&!fitsP(j.g,j.p.x,j.p.y+1)&&j.lres<12){j.lock=0;j.lres++}}
function rotate(j,d){const p=j.p;if(!p||p.c[0]===STAR)return;p.c=cyc(p.c,d);touchLock(j);if(j.kind==='me')sfx('turn')}
function hardDrop(j){const p=j.p;if(!p)return;const y=landY(j.g,p.x,p.y);j.score+=(y-p.y)*2;p.y=y;doLock(j)}
function doLock(j){
  const c=ctxM(),me=j.kind==='me',r=lockAt(j),t=now_();
  for(const i of r.cells)j.bt[i]=t;
  if(r.top){j.alive=false;j.st='dead';j.shake=.5;sfx(me?'lose':'lose2');if(mode==='net')publish(true);return}
  if(me)sfx('land');
  j.st='res';nextPop(j);
}
function nextPop(j){
  const s=marksNow(j);
  if(s.m.size){j.flash=s.m;j.fT=RM?.18:.32;if(s.u&&j.step===0)say(j,s.u===STONE?'Via i sassolini!':'Stelle!','#ffd84a');return}
  // nothing left to pop
  const c=ctxM(),r=finishTurn(j,c.vs),me=j.kind==='me';
  if(r.chain>=2)say(j,'Catena ×'+r.chain,'#ff8cc0');
  if(r.send)say(j,r.send===1?'Mandi 1 sassolino':'Mandi '+r.send+' sassolini','#7cc8ff',j._v&&Math.max(15,j._v.cs*.5));
  if(r.arr.length){const t=now_();for(const i of r.arr)j.bt[i]=t;if(me)sfx('stone');j.shake=.25}
  if(mode==='solo'&&j.score>best){best=j.score;store.set('kwgem-best',best)}
  if(!spawn(j,c)){j.shake=.5;sfx(me?'lose':'lose2')}
  if(mode==='net')publish(true);
}
function endFlash(j){
  const c=ctxM(),v=j._v,me=j.kind==='me',res=popMarks(j,j.flash,c.ls),t=now_();j.flash=null;
  if(v)for(const[i,val]of res.cl){const x=v.ox+(i%GC+.5)*v.cs,y=v.oy+((i/GC|0)+.5)*v.cs;pops.push({x,y,sz:v.cs,v:val,t0:t});if(!v.mini)burst(x,y,val===STONE?'#b9aecc':val===STAR?'#fff3bd':GCOL[val-1],5,200)}
  for(const i of res.moved)j.bt[i]=t;
  if(me)sfx('pop',j.step);
  if(res.lvUp){say(j,'Livello '+j.lv+'!','#fff');if(me)sfx('level')}
  nextPop(j);
}
function act(j,a,down){
  if(!j||!j.alive)return;
  if(a==='D'){j.soft=!!down;return}
  if(a==='L'||a==='R'){if(down){if(live()&&j.st==='play'&&tryMove(j,a==='L'?-1:1)&&j.kind==='me')sfx('move');j.hd=a;j.das=.17}else if(j.hd===a)j.hd=null;return}
  if(!down||!live()||j.st!=='play')return;
  if(a==='U')rotate(j,1);else if(a==='Z')rotate(j,-1);else if(a==='X')hardDrop(j);
}
/* ---- layout: big cases for the players of this browser, small ones for the others ---- */
function mainView(j,rx,ry,rw,rh){
  const hd=clamp(rh*.06,24,38),pd=10,side=3.3;
  const cs=Math.max(8,Math.min((rh-hd-pd*2)/(GR+.4),(rw-pd*2)/(GC+side+.6))),BW=cs*GC,BH=cs*GR,fr=cs*.18;
  const tot=BW+cs*(side+.4);
  return{j,cs,BW,BH,fr,hd,mini:false,ox:rx+(rw-tot)/2,oy:ry+hd+(rh-hd-BH)/2,sx:rx+(rw-tot)/2+BW+cs*.4+fr,sw:cs*side-fr};
}
function miniView(j,rx,ry,rw,rh){const hd=clamp(rh*.12,15,22),cs=Math.max(3,Math.min((rw-14)/GC,(rh-hd-10)/GR)),BW=cs*GC,BH=cs*GR;return{j,cs,BW,BH,fr:cs*.2,hd,mini:true,ox:rx+(rw-BW)/2,oy:ry+hd+(rh-hd-BH)/2}}
function layoutAll(){
  VW=[];const ids=M.sl.filter(id=>T.has(id));
  if(!ids.length){VW.push(mainView(demoCase(),0,0,W,H));return}
  const mine=ids.filter(id=>localIds.includes(id)),oth=ids.filter(id=>!localIds.includes(id));
  if(!mine.length){const n=oth.length;oth.forEach((id,k)=>VW.push(miniView(T.get(id),k*W/n,0,W/n,H)))}
  else if(!oth.length){const n=mine.length;mine.forEach((id,k)=>VW.push(mainView(T.get(id),k*W/n,0,W/n,H)))}
  else if(W>H*.9){const sw=Math.min(W*.34,oth.length*Math.min(150,H*.45/GR*GC+20)),mw=sw/oth.length;VW.push(mainView(T.get(mine[0]),0,0,W-sw,H));oth.forEach((id,k)=>VW.push(miniView(T.get(id),W-sw+k*mw,H*.06,mw,H*.7)))}
  else{const n=Math.max(3,oth.length),mw=W/n,sh=Math.min(H*.24,mw*2.3),x0=(W-mw*oth.length)/2;oth.forEach((id,k)=>VW.push(miniView(T.get(id),x0+k*mw,0,mw,sh)));VW.push(mainView(T.get(mine[0]),0,sh,W,H-sh))}
  for(const v of VW)v.j._v=v;
}
/* ---- drawing: every colour has its own shape too, so they never depend on colour alone ---- */
function gemPath(q,v,cx,cy,r){
  q.beginPath();
  if(v===1){const s=r*.64;q.moveTo(cx,cy+s*1.3);q.bezierCurveTo(cx-s*1.9,cy+s*.05,cx-s*.85,cy-s*1.45,cx,cy-s*.55);q.bezierCurveTo(cx+s*.85,cy-s*1.45,cx+s*1.9,cy+s*.05,cx,cy+s*1.3);q.closePath()}
  else if(v===2)q.arc(cx,cy,r*.88,0,Math.PI*2);
  else if(v===3){q.moveTo(cx,cy-r);q.lineTo(cx+r*.9,cy);q.lineTo(cx,cy+r);q.lineTo(cx-r*.9,cy);q.closePath()}
  else if(v===4){q.moveTo(cx,cy-r);q.bezierCurveTo(cx+r*.2,cy-r*.55,cx+r*.82,cy-r*.1,cx+r*.82,cy+r*.2);q.arc(cx,cy+r*.2,r*.82,0,Math.PI);q.bezierCurveTo(cx-r*.82,cy-r*.1,cx-r*.2,cy-r*.55,cx,cy-r);q.closePath()}
  else if(v===5)rr(q,cx-r*.82,cy-r*.82,r*1.64,r*1.64,r*.42);
  else if(v===6){for(let i=0;i<6;i++){const a=i*Math.PI/3-Math.PI/2;q.lineTo(cx+Math.cos(a)*r*.95,cy+Math.sin(a)*r*.95)}q.closePath()}
  else if(v===STAR){for(let i=0;i<10;i++){const a=i*Math.PI/5-Math.PI/2,k=i%2?r*.45:r;q.lineTo(cx+Math.cos(a)*k,cy+Math.sin(a)*k*.98+r*.06)}q.closePath()}
  else rr(q,cx-r*.86,cy-r*.8,r*1.72,r*1.66,r*.36);
}
function gemSprite(v,sz){
  sz=Math.max(4,Math.round(sz));const key=v+'|'+sz;let c=SPR.get(key);if(c)return c;
  if(SPR.size>300)SPR.clear();
  const d=Math.min(2,devicePixelRatio||1);c=document.createElement('canvas');c.width=c.height=Math.ceil(sz*d);
  const q=c.getContext('2d');q.scale(d,d);q.lineJoin='round';
  const cx=sz/2,cy=sz/2,r=sz*.44,base=v===STONE?'#b9aecc':v===STAR?'#fff3bd':GCOL[v-1];
  q.fillStyle='rgba(20,8,40,.35)';gemPath(q,v,cx,cy+sz*.05,r);q.fill();
  const gr=q.createLinearGradient(0,cy-r,0,cy+r);
  if(v===STAR){['#ff8cc0','#ffd84a','#6fe0b0','#7cc8ff','#c9a8ff'].forEach((h,i)=>gr.addColorStop(i/4,h))}
  else{gr.addColorStop(0,shade(base,.5));gr.addColorStop(.55,base);gr.addColorStop(1,shade(base,-.2))}
  q.fillStyle=gr;gemPath(q,v,cx,cy,r);q.fill();q.strokeStyle='rgba(43,24,70,.6)';q.lineWidth=Math.max(1,sz*.05);q.stroke();
  if(v===STONE){q.fillStyle='#9a8fb2';for(const[a,b,k]of[[-.35,.25,.13],[.3,-.2,.1],[.25,.4,.07]]){q.beginPath();q.arc(cx+a*r,cy+b*r,r*k,0,7);q.fill()}
    q.strokeStyle='#6f6488';q.lineWidth=Math.max(1,sz*.045);q.lineCap='round';q.beginPath();q.moveTo(cx,cy-r*.75);q.lineTo(cx-r*.15,cy-r*.3);q.lineTo(cx+r*.1,cy);q.stroke()}
  else{q.fillStyle='rgba(255,255,255,.6)';q.beginPath();q.ellipse(cx-r*.32,cy-r*.42,r*.2,r*.1,-.6,0,7);q.fill()}
  SPR.set(key,c);return c;
}
function gem(g,x,y,cs,v,sc=1,faceOn=false,mood=0,look=0){
  const d=cs*sc;g.drawImage(gemSprite(v,d),x+(cs-d)/2,y+(cs-d)*.6,d,d);
  if(faceOn&&v>=1&&v<=6&&cs>15)face(g,x+cs/2,y+cs*(v===1?.5:v===4?.6:.55),cs*.3*sc,mood,look);
}
function txt(g,s,x,y,sz,col,al,wt){g.font=`${wt||700} ${Math.round(sz)}px Fredoka,sans-serif`;g.textAlign=al||'left';g.textBaseline='middle';g.fillStyle=col;g.fillText(s,x,y)}
function caseBg(g,v,j){
  const{ox,oy,BW,BH,fr,cs}=v;
  g.fillStyle='rgba(15,5,30,.35)';rr(g,ox-fr,oy-fr+cs*.15,BW+fr*2,BH+fr*2,fr*2.5);g.fill();
  rr(g,ox-fr,oy-fr,BW+fr*2,BH+fr*2,fr*2.5);g.fillStyle=j.alive?'#e8d8ff':'#8f80ad';g.fill();
  rr(g,ox,oy,BW,BH,fr*1.6);g.fillStyle='#3d2563';g.fill();
  for(let x=0;x<GC;x+=2){g.fillStyle='rgba(74,46,117,.55)';g.fillRect(ox+x*cs,oy,cs,BH)}
}
function pieceDrawY(j){const p=j.p;if(!p||j.kind==='remote'||!live()||j.st!=='play')return p?p.y:0;
  if(!fitsP(j.g,p.x,p.y+1))return p.y;const rate=j.soft?SOFT:gravOf(j.lv);return p.y+Math.min(.95,j.fall/rate)}
function drawMain(g,v,t){
  const j=v.j,{cs,BW,BH,fr}=v,demo=j.id==='demo',vs=mode!=='solo'&&!demo,me=j.kind==='me';
  const sh=j.shake>0?Math.sin(t*70)*j.shake*cs*.3:0,ox=v.ox+sh,oy=v.oy;
  if(!demo){const hy=oy-fr-v.hd*.5,x0=v.ox-fr,x1=v.sx+v.sw,fs=v.hd*.62;
    const left=vs?nameOf(j.id)+(mode==='net'?' (tu)':''):'Livello '+j.lv;txt(g,left,x0,hy,fs,vs?PAL[j.slot%4].b:'#e8d8ff');
    txt(g,String(j.score),x1,hy,fs*1.05,'#ffd84a','right')}
  caseBg(g,{...v,ox},j);
  g.save();rr(g,ox,oy,BW,BH,fr*1.6);g.clip();
  // danger: the column where pieces come in is nearly full
  const h2=heights(j.g)[2];if(h2>=GR-4&&j.alive&&!demo){g.fillStyle=`rgba(255,92,138,${.18+.12*Math.sin(t*8)})`;g.fillRect(ox+2*cs,oy,cs,cs*3)}
  const p=j.p,dead=!j.alive,look=p?clamp((p.x-2.5)/3,-1,1):0;
  for(let i=0;i<GN;i++){const val=j.g[i];if(!val)continue;const x=i%GC,y=i/GC|0,age=t-j.bt[i];
    let sc=age<.25?1+.14*Math.sin(age/.25*Math.PI):1,mood=dead?2:((t+i*.73)%5.3)<.13?1:0;
    if(j.flash&&j.flash.has(i)){mood=1;sc=1+.12*Math.sin(t*30);g.globalAlpha=.55+.45*Math.abs(Math.sin(t*18))}
    gem(g,ox+x*cs,oy+y*cs,cs,val,sc,true,mood,look);g.globalAlpha=1}
  if(p&&j.alive){
    if(me&&live()){const ly=landY(j.g,p.x,p.y);if(ly>p.y){g.lineWidth=Math.max(1.5,cs*.06);g.setLineDash([cs*.12,cs*.1]);for(let i=0;i<3;i++){const v=p.c[i];g.strokeStyle=v===STAR?'#fff3bd':GCOL[v-1];gemPath(g,v,ox+(p.x+.5)*cs,oy+(ly-2+i+.5)*cs,cs*.4);g.stroke()}g.setLineDash([])}}
    const py=pieceDrawY(j);for(let i=0;i<3;i++)gem(g,ox+p.x*cs,oy+(py-2+i)*cs,cs,p.c[i],1,true,0,look)}
  g.restore();
  if(dead&&!demo){g.fillStyle='rgba(43,24,70,.45)';rr(g,ox,oy,BW,BH,fr*1.6);g.fill();if(mode!=='solo')bigText(g,'Fuori!',ox+BW/2,oy+BH*.45,Math.max(20,cs*.9),'#ff8cc0')}
  // the side: next column, level, stones on the way
  const sx=v.sx,sw=v.sw,fs=Math.max(11,cs*.42);
  rr(g,sx,oy-fr,sw,cs*4.1,cs*.4);g.fillStyle='rgba(61,37,99,.8)';g.fill();
  txt(g,'Prossima',sx+sw/2,oy-fr+cs*.42,fs,'#e8d8ff','center',600);
  const pc=cs*.8;for(let i=0;i<3;i++)gem(g,sx+(sw-pc)/2,oy-fr+cs*.8+i*pc,pc,j.nx[i],1,true);
  let yy=oy-fr+cs*4.5;
  const line=(a,b,col)=>{txt(g,a,sx+2,yy,fs*.9,'#cfc3e6',undefined,600);txt(g,b,sx+sw-2,yy,fs*1.05,col||'#fff','right');yy+=fs*1.7};
  if(!demo){if(vs)line('Livello',String(j.lv));line('Gemme',String(j.gems));if(j.top>=2)line('Catena max',String(j.top),'#ff8cc0');if(mode==='solo')line('Record',String(Math.max(best,j.score)),'#ffd84a')}
  if(!demo&&vs&&j.pend>0){yy+=fs*.3;const s=Math.min(sw/6.2,cs*.6);for(let i=0;i<Math.min(6,j.pend);i++)g.drawImage(gemSprite(STONE,s),sx+i*s*1.02,yy-s/2,s,s);yy+=s;txt(g,j.pend===1?'1 sassolino in arrivo':j.pend+' sassolini in arrivo',sx,yy+fs*.4,fs*.8,'#cfc3e6',undefined,600)}
}
function drawMini(g,v,t){
  const j=v.j,{cs,BW,BH,fr}=v,ox=v.ox,oy=v.oy,P=PAL[j.slot%4],hy=oy-fr-v.hd*.5,fs=v.hd*.66;
  g.font=`700 ${Math.round(fs)}px Fredoka,sans-serif`;let nm=nameOf(j.id);const maxw=BW*.6;if(g.measureText(nm).width>maxw){while(nm.length>3&&g.measureText(nm+'…').width>maxw)nm=nm.slice(0,-1);nm+='…'}
  txt(g,nm,ox-fr,hy,fs,P.b);txt(g,String(j.score),ox+BW+fr,hy,fs,'#ffd84a','right');
  caseBg(g,v,j);
  for(let i=0;i<GN;i++){const val=j.g[i];if(val)gem(g,ox+(i%GC)*cs,oy+(i/GC|0)*cs,cs,val,t-j.bt[i]<.25?1.15:1)}
  const p=j.p;if(p&&j.alive)for(let i=0;i<3;i++){const y=p.y-2+i;if(y>=0)gem(g,ox+p.x*cs,oy+y*cs,cs,p.c[i])}
  if(j.pend>0){g.drawImage(gemSprite(STONE,fs),ox+BW*.5-fs*.9,hy-fs*.5,fs,fs);txt(g,'×'+j.pend,ox+BW*.5+fs*.2,hy,fs*.85,'#cfc3e6',undefined,600)}
  if(!j.alive){g.fillStyle='rgba(43,24,70,.45)';rr(g,ox,oy,BW,BH,fr);g.fill();bigText(g,'Fuori',ox+BW/2,oy+BH/2,Math.max(14,BW*.2),'#ff8cc0')}
}
let demo=null;
function demoCase(){
  if(!demo){demo=newCase('demo',0,7,'demo');
    const pat=['......','......','......','......','......','......','..1...','..3..2','.24.15','543216','131652','246135','652414'];
    pat.forEach((r,y)=>[...r].forEach((ch,x)=>{if(ch!=='.')demo.g[y*GC+x]=+ch}));demo.p={x:3,y:4,c:[2,4,1]};demo.nx=[STAR,STAR,STAR]}
  return demo;
}
const GAME={dbg:{get T(){return T},genPiece,findMatches,starMarks,settle,heights,simulate,botPlan,lockAt,popMarks,finishTurn,newCase,spawn,fitsP,landY,lvOf,ncOf,gravOf,sendOf,
    get VW(){return VW},set botsOff(v){botsOff=!!v},get best(){return best},
    // a whole game with the bot, outside the match: invariants checked after every turn
    sim(seed,o={}){const ls=o.ls||25,vs=!!o.vs,c={seed,ls,vs},j=newCase('sim',0,seed,'sim'),err=[];spawn(j,c);let turns=0,stars=0,maxCh=0;
      while(j.alive&&turns<(o.max||2000)){const pl=botPlan(j,o.skill==null?1:o.skill);if(!pl){err.push('no plan');break}
        for(let k=0;k<pl.r;k++)j.p.c=cyc(j.p.c,1);j.p.x=pl.x;j.p.y=landY(j.g,pl.x,j.p.y);if(j.p.c[0]===STAR)stars++;
        const r=lockAt(j);if(r.top){j.alive=false;break}
        for(;;){const s=marksNow(j);if(!s.m.size)break;popMarks(j,s.m,ls)}
        if(findMatches(j.g).size)err.push('match left');
        for(let x=0;x<GC;x++){let seen=false;for(let y=0;y<GR;y++){const v=j.g[y*GC+x];if(v)seen=true;else if(seen)err.push('floating gem')}}
        if(j.g.some(v=>!(v>=0&&v<=7)))err.push('bad cell');
        maxCh=Math.max(maxCh,j.step);finishTurn(j,vs);if(vs&&turns%5===0)j.pend+=1+turns%4;turns++;spawn(j,c)}
      return{score:j.score,turns,gems:j.gems,level:j.lv,stars,maxChain:maxCh,err:[...new Set(err)].slice(0,3),errN:err.length}}},
  max:4,goal:2,bots:true,local:true,localBots:false,countMs:2000,endMs:2600,pubMs:90,noRoundScore:false,
  fill(){return mode==='solo'?1:mode==='local'?2:4},
  blurb:'Cadono colonne di tre gemme: metti in fila tre o più gemme dello stesso colore, in orizzontale, in verticale o in diagonale, e spariscono.',
  soloLabel:'Gioca da solo',localLabel:'Due sullo stesso PC',netLabel:'Sfida in rete',
  hint:'Invio per giocare · frecce o tocchi sul campo',
  pauseText:'Le gemme fanno un pisolino nella vetrina.',
  mInit(){return{seed:1,ls:25}},
  reset(){T.clear();gest.clear();pops.length=0;texts.length=0},
  roundInit(){M.seed=1+rnd(2147483646);M.ls=mode==='solo'?30:20},
  onRound(){T.clear();gest.clear();pops.length=0;texts.length=0;startBest=best;const c=ctxM();
    M.sl.forEach((id,i)=>{const j=newCase(id,i,c.seed,kindOf(id));spawn(j,c);j.skill=.55+Math.random()*.4;j.think=.8+Math.random()*.5;T.set(id,j)})},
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
      if(j.st==='res'){if(j.flash){j.fT-=dt;if(j.fT<=0)endFlash(j)}continue}
      if(j.st!=='play'||!j.p)continue;
      if(j.kind==='bot'&&!botsOff){
        if(!j.plan){j.plan=botPlan(j,j.skill)||{x:j.p.x,r:0};j.think=Math.max(j.think,.15+(1-j.skill)*.4)}
        j.think-=dt;
        if(j.think<=0){j.think=.07+(1-j.skill)*.16+Math.random()*.06;const pl=j.plan;
          if(pl.r>0){rotate(j,1);pl.r--}
          else if(j.p.x!==pl.x){if(!tryMove(j,pl.x>j.p.x?1:-1))pl.x=j.p.x}
          else{hardDrop(j);continue}}
      }
      if(j.hd){j.das-=dt;while(j.das<=0){j.das+=.055;if(!tryMove(j,j.hd==='L'?-1:1))break}}
      const p=j.p,rate=j.soft?SOFT:gravOf(j.lv);
      j.fall+=dt;
      while(j.fall>=rate){if(fitsP(j.g,p.x,p.y+1)){j.fall-=rate;p.y++;if(j.soft)j.score++;j.lock=0}else{j.fall=Math.min(j.fall,rate);break}}
      if(!fitsP(j.g,p.x,p.y+1)){j.lock+=dt;if(j.lock>=(j.soft?.15:.5))doLock(j)}
    }
    // stones from the others (absolute counters, so nothing is lost)
    if(c.vs&&run)for(const j of T.values()){if(j.kind==='remote'||!j.alive)continue;
      for(const o of T.values()){if(o===j)continue;const was=j.recv[o.id]||0;if(o.sent>was){j.pend=Math.min(30,j.pend+o.sent-was);j.recv[o.id]=o.sent;if(j.kind==='me')sfx('send')}}}
    const t=now_();for(let i=pops.length-1;i>=0;i--)if(t-pops[i].t0>.4)pops.splice(i,1);for(let i=texts.length-1;i>=0;i--)if(t-texts[i].t0>1.3)texts.splice(i,1);
  },
  draw(g,t){
    g.fillStyle='#2b1846';g.fillRect(0,0,W,H);
    g.fillStyle='rgba(232,216,255,.05)';for(let y=18;y<H;y+=36)for(let x=18+(y/36%2)*18;x<W;x+=36){g.beginPath();g.arc(x,y,2,0,7);g.fill()}
    layoutAll();
    for(const v of VW)v.mini?drawMini(g,v,t):drawMain(g,v,t);
    for(const p of pops){const a=(t-p.t0)/.4,s=p.sz*(1+a*.7);g.globalAlpha=Math.max(0,1-a);g.drawImage(gemSprite(p.v,p.sz),p.x-s/2,p.y-s/2,s,s);g.globalAlpha=1}
    for(const q of texts){const a=(t-q.t0)/1.3;g.globalAlpha=Math.max(0,Math.min(1,(1-a)*2.5));bigText(g,q.s,q.x,q.y-a*q.sz*1.6,q.sz*(a<.12?.7+a*2.5:1),q.col);g.globalAlpha=1}
  },
  mine(){return[...T.values()].filter(j=>j.kind!=='remote').map(j=>({i:j.id,r:M.rd,g:j.g.join(''),p:j.p?[j.p.x,j.p.y,...j.p.c]:null,n:j.nx.slice(),k:j.k,sc:j.score,lv:j.lv,gm:j.gems,tp:j.top,a:j.alive?1:0,sn:j.sent,pd:j.pend,rv:Object.assign({},j.recv)}))},
  // the host hands over: bots continue from the cases the old host last published; a former host stops driving them
  hostChange(h){const c=ctxM();for(const j of T.values()){if(!String(j.id).startsWith('bot'))continue;
    if(h&&j.kind==='remote'){j.kind='bot';j.think=.6+Math.random()*.4;j.skill=.55+Math.random()*.4;j.rs=hsh(c.seed,j.slot+j.k*7,j.score)|1;j.flash=null;j.star=null;j.plan=null;
      if(j.alive){if(j.p&&fitsP(j.g,j.p.x,j.p.y)){j.st='play';j.fall=0;j.lock=0}else{j.k--;spawn(j,c)}}}
    else if(!h&&j.kind==='bot')j.kind='remote'}},
  apply(e){
    const j=T.get(e.i);if(!j||j.kind!=='remote'||e.r!==M.rd)return;
    if(typeof e.g==='string'&&/^[0-8]{78}$/.test(e.g)){const ng=[...e.g].map(Number),v=j._v,t=now_();
      for(let i=0;i<GN;i++){if(j.g[i]&&!ng[i]){if(v)pops.push({x:v.ox+(i%GC+.5)*v.cs,y:v.oy+((i/GC|0)+.5)*v.cs,sz:v.cs,v:j.g[i],t0:t})}else if(!j.g[i]&&ng[i])j.bt[i]=t}
      j.g=ng}
    const cOk=a=>a.every(x=>Number.isInteger(x)&&x>=1&&x<=8);
    if(Array.isArray(e.p)&&e.p.length===5){const q=e.p.map(x=>num(x,-9,99,0)|0);j.p=q[0]>=0&&q[0]<GC&&q[1]>=0&&q[1]<GR&&cOk(q.slice(2))?{x:q[0],y:q[1],c:q.slice(2)}:null}else j.p=null;
    if(Array.isArray(e.n)&&e.n.length===3){const q=e.n.map(x=>num(x,1,8,1)|0);if(cOk(q))j.nx=q}
    j.k=num(e.k,-1,1e6,j.k)|0;j.score=num(e.sc,0,1e9,0)|0;j.lv=num(e.lv,1,20,1)|0;j.gems=num(e.gm,0,1e7,0)|0;j.top=num(e.tp,0,99,0)|0;j.pend=num(e.pd,0,99,0)|0;
    const wasA=j.alive;j.alive=!!e.a;if(wasA&&!j.alive)sfx('lose2');j.sent=Math.max(j.sent,num(e.sn,0,1e6,0)|0);
    if(e.rv&&typeof e.rv==='object'){let n=0;for(const k in e.rv){if(++n>8)break;if(k.length<=12)j.recv[k]=Math.max(j.recv[k]||0,num(e.rv[k],0,1e6,0)|0)}}
  },
  adopt(m){M.seed=num(m.seed,1,2147483647,1)|0;M.ls=num(m.ls,1,100,25)|0},
  scoreText(id){const j=T.get(id),p=j?j.score:0;if(mode==='solo')return String(p);const s=M.sc[id]||0;return'★'.repeat(s)+'☆'.repeat(Math.max(0,GAME.goal-s))+' '+p},
  out(id){const j=T.get(id);return!!j&&!j.alive},
  roundLine(){return mode==='solo'?'Record: '+best:M.rd?'Round '+M.rd+' · resta in gioco per ultimo · vince chi fa '+GAME.goal+' round':'Resta in gioco più degli altri.'},
  overText(){if(mode==='solo'){const j=T.get(localIds[0]),sc=j?j.score:0;return[sc>startBest&&sc>0?'Nuovo record!':'Vetrina piena','Punti '+sc+' · livello '+(j?j.lv:1)+' · gemme '+(j?j.gems:0)+' · record '+best]}return null},
  endText(){return mode==='solo'?'Vetrina piena!':(M.win?(localIds.includes(M.win)&&mode==='net'?'Round tuo!':nameOf(M.win)+' vince il round!'):'Pareggio!')},
  key(e,down){
    const L=mode==='local',c=e.code;let p=0,a=null;
    const mv={ArrowLeft:'L',ArrowRight:'R',ArrowUp:'U',ArrowDown:'D',KeyA:'L',KeyD:'R',KeyW:'U',KeyS:'D'};
    if(mv[c]){a=mv[c];if(L&&c.startsWith('Arrow'))p=1}
    else if(c==='Space'){a='X'}
    else if(c==='Enter'||c==='NumpadEnter'){a='X';if(L)p=1}
    else if(c==='KeyX'){a='U'}else if(c==='KeyZ'){a='Z'}
    else if(c==='ShiftRight'){a='Z';p=L?1:0}else if(c==='ShiftLeft'||c==='KeyQ'){a='Z'}
    if(a===null)return false;
    if(e.repeat)return true;
    act(T.get(localIds[p]),a,down);
    return true;
  },
  blur(){gest.clear();for(const j of T.values()){j.hd=null;j.soft=false}},
  pad(a,down){act(T.get(localIds[0]),a,down)},
  // touch on the case: drag sideways to move, tap to turn, a quick swipe down to drop, hold low to fall faster
  pointer(type,x,y,e){
    const id=e.pointerId;
    if(type==='pointerdown'){
      if(!live())return;
      for(const v of VW){if(v.mini||v.j.kind!=='me'||!v.j.alive)continue;
        if(x>=v.ox-v.cs&&x<=v.sx+v.sw&&y>=v.oy-v.hd&&y<=v.oy+v.BH+v.cs){gest.set(id,{v,x0:x,y0:y,t0:performance.now(),dx:0,moved:false,soft:false});return}}
    }else if(type==='pointermove'){
      const d=gest.get(id);if(!d)return;const j=d.v.j,cs=d.v.cs;
      const steps=Math.trunc((x-d.x0)/(cs*.9));
      while(d.dx<steps){if(!tryMove(j,1))break;d.dx++;d.moved=true;sfx('move')}
      while(d.dx>steps){if(!tryMove(j,-1))break;d.dx--;d.moved=true;sfx('move')}
      if(Math.abs(x-d.x0)>10||Math.abs(y-d.y0)>10)d.moved=true;
      const soft=y-d.y0>cs*1.2&&Math.abs(x-d.x0)<cs*1.5;if(soft!==d.soft){d.soft=soft;j.soft=soft}
    }else if(type==='pointerup'){
      const d=gest.get(id);gest.delete(id);if(!d)return;const j=d.v.j,dt=performance.now()-d.t0,dy=y-d.y0;
      if(d.soft){d.soft=false;j.soft=false}
      if(!d.moved&&dt<350)act(j,'U',true);
      else if(dy>d.v.cs*2&&dt<300&&Math.abs(x-d.x0)<d.v.cs*1.5)act(j,'X',true);
    }else{const d=gest.get(id);gest.delete(id);if(d&&d.soft)d.v.j.soft=false}
  },
  sfx(k,a){
    if(k==='move')tone(520,.03,'triangle',.02);
    else if(k==='turn')tone(700,.05,'triangle',.03,0,1.25);
    else if(k==='land'){tone(300,.08,'sine',.07,0,.7);tone(480,.04,'triangle',.02,.02)}
    else if(k==='pop'){const f=[523,659,784,988,1175,1319,1568],s=Math.min(6,(a||1)-1);tone(f[s],.12,'triangle',.05);tone(f[s]*1.5,.1,'sine',.03,.05)}
    else if(k==='stone')tone(160,.16,'sine',.09,0,.6);
    else if(k==='send')tone(260,.12,'triangle',.05,0,.7);
    else if(k==='level')[523,784,1047].forEach((f,i)=>tone(f,.14,'triangle',.05,i*.09));
    else if(k==='lose')[392,330,262,196].forEach((f,i)=>tone(f,.2,'triangle',.06,i*.14));
    else if(k==='lose2')tone(300,.2,'triangle',.04,0,.6);
  }
};
