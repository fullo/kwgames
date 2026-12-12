/* ======================================================================================================
   KWMaze: a maze chase. Every mochi runs in the same candy maze eating sprinkles; three grumpy jellies
   chase the nearest mochi. A lollipop makes the jellies pale for a few seconds: then you can eat them.
   When the sprinkles are gone (or time is up) whoever ate the most wins the round.
   The maze comes from the round seed, so every browser builds the same one without sending it.
   Each browser moves its own mochi (the director also moves bots and jellies); mochi are ghosts to each
   other. The director keeps the list of eaten sprinkles and sends it as a hex string in M.dm.
   Units: tiles, x right, y down; an entity at rest stands at a tile centre i+.5.
   ====================================================================================================== */
const GW=19,GH=15,LIMIT=100,PWS=5,SPD=4.4,CATCH=.62,STUN=1.4,SAFE=2;
const DV={L:[-1,0],R:[1,0],U:[0,-1],D:[0,1]},OPP={L:'R',R:'L',U:'D',D:'U'},DS=['L','R','U','D'];
const STARTS=[[1,GH-2],[GW-2,1],[GW-2,GH-2],[1,1]];
const POWS=[[1,7],[GW-2,7]];
const HOUSE=[9,7];
const JC=[['#b393ff','#7d5bd6'],['#ff9f6b','#d9733f'],['#ff6f91','#d1456a']];
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
/* ---- the maze: carve half with a depth-first walk, mirror it, then knock out dead ends so it has loops ---- */
let MZ=null,mzSeed=-1;
function maze(){
  const seed=M.seed||7;
  if(MZ&&mzSeed===seed)return MZ;
  mzSeed=seed;const R=rng(seed),w=new Uint8Array(GW*GH).fill(1);
  const op=(x,y)=>{w[y*GW+x]=0;w[y*GW+(GW-1-x)]=0};
  const seen=new Set(),st=[[9,7]];op(9,7);seen.add(9*100+7);
  while(st.length){
    const[x,y]=st[st.length-1];
    const nb=[[2,0],[-2,0],[0,2],[0,-2]].map(([dx,dy])=>[x+dx,y+dy,dx,dy]).filter(([nx,ny])=>nx>=1&&nx<=9&&ny>=1&&ny<=GH-2&&!seen.has(nx*100+ny));
    if(!nb.length){st.pop();continue}
    const[nx,ny,dx,dy]=nb[Math.floor(R()*nb.length)];
    op(x+dx/2,y+dy/2);op(nx,ny);seen.add(nx*100+ny);st.push([nx,ny]);
  }
  const open=(x,y)=>x>=0&&y>=0&&x<GW&&y<GH&&!w[y*GW+x];
  for(let y=1;y<GH-1;y+=2)for(let x=1;x<=9;x+=2){
    let n=0;for(const d of DS)if(open(x+DV[d][0],y+DV[d][1]))n++;
    if(n>1)continue;
    const c=DS.filter(d=>{const wx=x+DV[d][0],wy=y+DV[d][1];return wx>0&&wy>0&&wx<GW-1&&wy<GH-1&&!open(wx,wy)});
    if(c.length){const d=c[Math.floor(R()*c.length)];op(x+DV[d][0],y+DV[d][1])}
  }
  for(let y=1;y<GH-1;y++)for(let x=1;x<=9;x++)if((x+y)%2===1&&w[y*GW+x]&&R()<.1)op(x,y);
  op(8,7);op(9,7);
  // sprinkles everywhere but the starts and the jelly house; lollipops on the four sides
  const dot=new Uint8Array(GW*GH);let n=0;
  for(let i=0;i<GW*GH;i++)if(!w[i]){dot[i]=1;n++}
  for(const[x,y]of STARTS){if(dot[y*GW+x])n--;dot[y*GW+x]=0}
  for(let x=8;x<=10;x++){if(dot[7*GW+x])n--;dot[7*GW+x]=0}
  for(const[x,y]of POWS)if(!w[y*GW+x])dot[y*GW+x]=2;
  MZ={w,dot,n,img:null,imgS:0};return MZ;
}
const openT=(x,y)=>x>=0&&y>=0&&x<GW&&y<GH&&!maze().w[y*GW+x];
const canGo=(tx,ty,d)=>openT(tx+DV[d][0],ty+DV[d][1]);
/* ---- eaten sprinkles: one byte a tile, reset when the round changes ---- */
let EAT=new Uint8Array(GW*GH),eatRd=-1,eatN=0,dirty=false;
function ensureEat(){if(eatRd!==M.rd){eatRd=M.rd;EAT=new Uint8Array(GW*GH);eatN=0;dirty=true}}
function left(){return maze().n-eatN}
function eatHex(){let s='';for(let i=0;i<GW*GH;i+=4)s+=(EAT[i]|EAT[i+1]<<1|EAT[i+2]<<2|EAT[i+3]<<3).toString(16);return s}
function eatUnion(h){if(typeof h!=='string')return;const D=maze().dot;for(let k=0;k<h.length&&k*4<GW*GH;k++){const v=parseInt(h[k],16)||0;for(let b=0;b<4;b++){const i=k*4+b;if(v>>b&1&&i<GW*GH&&D[i]&&!EAT[i]){EAT[i]=1;eatN++}}}}
function laneT(){return(performance.now()-runAt)/1000}
/* eat what is under (x,y); returns 0, 1 sprinkle or 2 lollipop */
function eatAt(x,y){
  const tx=Math.floor(x),ty=Math.floor(y),i=ty*GW+tx,D=maze().dot;
  if(tx<0||ty<0||tx>=GW||ty>=GH||!D[i]||EAT[i])return 0;
  if(Math.abs(x-tx-.5)>.36||Math.abs(y-ty-.5)>.36)return 0;
  EAT[i]=1;eatN++;dirty=true;
  if(D[i]===2&&director()){M.pw=laneT()+PWS;M.pn=(M.pn||0)+1}
  return D[i];
}
/* ---- movement on the grid: turn only at tile centres, reverse at once ---- */
function move(e,dist,choose){
  for(let k=0;k<8&&dist>1e-6;k++){
    const tx=Math.floor(e.x),ty=Math.floor(e.y),cx=tx+.5,cy=ty+.5;
    let a=e.d?(cx-e.x)*DV[e.d][0]+(cy-e.y)*DV[e.d][1]:0;
    if(!e.d||Math.abs(a)<1e-6){
      e.x=cx;e.y=cy;
      const nd=choose(e,tx,ty);
      if(nd&&canGo(tx,ty,nd))e.d=nd;
      if(!e.d||!canGo(tx,ty,e.d)){e.mv=0;return}
      a=1;
    }else if(a<0)a+=1;
    e.mv=1;const s=Math.min(dist,a);e.x+=DV[e.d][0]*s;e.y+=DV[e.d][1]*s;dist-=s;
    if(s>=a-1e-9){e.x=Math.floor(e.x+DV[e.d][0]*.01)+.5;e.y=Math.floor(e.y+DV[e.d][1]*.01)+.5}
  }
}
/* ---- mochi ---- */
const P=new Map(),J=[];
const inp=[{w:null},{w:null}];
function newP(id,i){const[x,y]=STARTS[i%4];return{id,slot:i,kind:kindOf(id),x:x+.5,y:y+.5,d:null,want:null,sc:0,stun:0,inv:0,sx:x+.5,sy:y+.5,mv:0,look:0,lastT:0,skill:.6,oops:0}}
function home(p){const[x,y]=STARTS[p.slot%4];p.x=p.sx=x+.5;p.y=p.sy=y+.5;p.d=null;p.want=null}
function newJ(k){return{i:'g'+k,k,x:HOUSE[0]+.5,y:HOUSE[1]+.5,sx:HOUSE[0]+.5,sy:HOUSE[1]+.5,d:null,wait:.5+k*1.5,ate:-1,pl:0,mv:0}}
function jPale(j){return j.wait<=0&&laneT()<(M.pw||0)&&j.ate!==(M.pn||0)}
function scr(x,y){return[VIEW.ox+x*VIEW.s,VIEW.oy+y*VIEW.s]}
const VIEW={s:30,ox:0,oy:0};
/* bot: breadth-first search to the nearest sprinkle (or pale jelly) around the tiles near angry jellies */
function botDir(p,tx,ty){
  const N=GW*GH,from=new Int8Array(N).fill(-1),bad=new Uint8Array(N),D=maze().dot,s=tx+ty*GW;
  const rad=p.skill>.75?2:1,hunt=[];
  for(const j of J){const jx=Math.floor(jx0(j)),jy=Math.floor(jy0(j));
    if(jPaleV(j))hunt.push(jy*GW+jx);
    else if(j.wait<=0)for(let dy=-rad;dy<=rad;dy++)for(let dx=-rad;dx<=rad;dx++)if(Math.abs(dx)+Math.abs(dy)<=rad){const x=jx+dx,y=jy+dy;if(x>=0&&y>=0&&x<GW&&y<GH)bad[y*GW+x]=1}}
  if(Math.random()<(1-p.skill)*.18){const o=DS.filter(d=>canGo(tx,ty,d)&&d!==OPP[p.d]);if(o.length)return o[rnd(o.length)]}
  const q=[];
  DS.forEach((d,k)=>{if(!canGo(tx,ty,d))return;const n=s+DV[d][0]+DV[d][1]*GW;if(bad[n])return;from[n]=k;q.push(n)});
  for(let h=0;h<q.length;h++){const c=q[h];
    if(hunt.includes(c)||(D[c]&&!EAT[c]))return DS[from[c]];
    const cx=c%GW,cy=(c/GW)|0;
    for(const d of DS){const nx=cx+DV[d][0],ny=cy+DV[d][1],n=ny*GW+nx;if(openT(nx,ny)&&from[n]<0&&!bad[n]&&n!==s){from[n]=from[c];q.push(n)}}
  }
  // nowhere safe to go: the open way that gets furthest from the nearest jelly
  let best=null,bd=-1;
  for(const d of DS){if(!canGo(tx,ty,d))continue;const nx=tx+DV[d][0]+.5,ny=ty+DV[d][1]+.5;let m=99;for(const j of J)if(j.wait<=0&&!jPaleV(j))m=Math.min(m,Math.abs(jx0(j)-nx)+Math.abs(jy0(j)-ny));if(m>bd){bd=m;best=d}}
  return best;
}
const jx0=j=>director()?j.x:j.sx,jy0=j=>director()?j.y:j.sy;
const jPaleV=j=>director()?jPale(j):!!j.pl;
/* jelly: at each crossing take the way that gets closest to its target (furthest when pale), never back */
function jChoose(j,tx,ty){
  let o=DS.filter(d=>canGo(tx,ty,d)&&d!==OPP[j.d]);if(!o.length)o=DS.filter(d=>canGo(tx,ty,d));
  if(!o.length)return null;
  const pale=jPale(j);
  if(Math.random()<(pale?.35:.06))return o[rnd(o.length)];
  let tgt=null,bd=1e9;
  for(const p of P.values()){if(!present(p.id)||p.stun>0||p.inv>0&&!pale)continue;const d=Math.abs(p.x-j.x)+Math.abs(p.y-j.y);if(d<bd){bd=d;tgt=p}}
  if(!tgt)return o[rnd(o.length)];
  let gx=tgt.x,gy=tgt.y;
  if(j.k===1&&tgt.d){gx+=DV[tgt.d][0]*3;gy+=DV[tgt.d][1]*3}
  if(j.k===2&&bd<4){gx=STARTS[tgt.slot%4][0];gy=STARTS[tgt.slot%4][1]}
  let best=o[0],bv=pale?-1e9:1e9;
  for(const d of o){const v=Math.hypot(tx+.5+DV[d][0]-gx,ty+.5+DV[d][1]-gy);if(pale?v>bv:v<bv){bv=v;best=d}}
  return best;
}
function jSpeed(j){return jPale(j)?2.3:3.8+.2*Math.min(4,(M.rd||1)-1)}
function ouch(p){
  p.stun=STUN;p.sc=Math.max(0,p.sc-5);p.d=null;
  if(p.kind==='me'){sfx('ouch');const[sx,sy]=scr(p.x,p.y);burst(sx,sy,PAL[p.slot%4].b,14,220)}
}
function stepP(p,dt,t){
  if(p.stun>0){p.stun-=dt;if(p.stun<=0){home(p);p.inv=SAFE}return}
  if(p.inv>0)p.inv-=dt;
  if(p.kind==='bot'){p.want=null}
  else{const c=inp[localIds.indexOf(p.id)]||inp[0];if(c.w)p.want=c.w}
  if(p.d&&p.want===OPP[p.d])p.d=p.want;
  move(p,SPD*(p.kind==='bot'?.88:1)*dt,(e,tx,ty)=>e.kind==='bot'?botDir(e,tx,ty):e.want);
  if(p.d)p.look=DV[p.d][0];
  const k=eatAt(p.x,p.y);
  if(k){p.sc+=k===2?5:1;if(p.kind==='me'){sfx(k===2?'pow':'dot');if(k===2){const[sx,sy]=scr(p.x,p.y);burst(sx,sy,'#ff8cc0',16,240)}}}
  for(const j of J){
    if(j.wait>0||j.gone>0)continue;
    if(Math.abs(jx0(j)-p.x)+Math.abs(jy0(j)-p.y)>CATCH)continue;
    if(jPaleV(j)){
      p.sc+=10;j.gone=1;if(director())sendHome(j);
      if(p.kind==='me'){sfx('gulp');const[sx,sy]=scr(p.x,p.y);burst(sx,sy,'#cfe3ff',18,260)}
    }else if(p.inv<=0){ouch(p);return}
  }
}
function sendHome(j){j.x=j.sx=HOUSE[0]+.5;j.y=j.sy=HOUSE[1]+.5;j.d=null;j.wait=3;j.ate=M.pn||0}
const GAME={dbg:{get P(){return P},J,maze,get EAT(){return EAT},left,get T(){return laneT()}},
  max:4,goal:2,bots:true,local:true,localBots:true,countMs:3000,endMs:2600,
  fill(){return 4},
  blurb:'Corri nel labirinto di caramelle e mangia più codette di tutti, senza farti prendere dalle gelatine brontolone.',
  soloLabel:'Gara contro i bot',hint:'Invio per giocare · frecce o tocchi per correre',
  pauseText:'Le gelatine fanno un pisolino.',
  mInit(){return{seed:7,pw:0,pn:0,dm:''}},
  reset(){P.clear();J.length=0},
  roundInit(){M.seed=1+rnd(2147483646);M.pw=0;M.pn=0;M.dm=''},
  onRound(){ensureEat();P.clear();for(const c of inp)c.w=null;M.sl.forEach((id,i)=>{const p=newP(id,i);p.skill=.5+Math.random()*.4;P.set(id,p)});J.length=0;for(let k=0;k<3;k++)J.push(newJ(k))},
  director(){
    const ps=[...P.values()].filter(p=>present(p.id));
    if(mode==='net'&&!M.sl.some(id=>present(id)&&!id.startsWith('bot')))return{win:null,final:true,champ:'none'};
    if(left()<=0||laneT()>LIMIT){const top=Math.max(0,...ps.map(p=>p.sc)),lead=ps.filter(p=>p.sc===top);return{win:top&&lead.length===1?lead[0].id:null}}
    return null;
  },
  update(dt,run){
    ensureEat();const t=laneT();
    for(const p of P.values()){
      if(p.kind==='remote'){p.sx+=(p.x-p.sx)*Math.min(1,dt*14);p.sy+=(p.y-p.sy)*Math.min(1,dt*14);if(Math.abs(p.x-p.sx)+Math.abs(p.y-p.sy)>3){p.sx=p.x;p.sy=p.y}continue}
      if(run)stepP(p,dt,t);else if(p.stun>0)stepP(p,dt,t);
    }
    for(const j of J){
      if(j.gone>0)j.gone-=dt;
      if(!director()){j.sx+=(j.x-j.sx)*Math.min(1,dt*14);j.sy+=(j.y-j.sy)*Math.min(1,dt*14);if(Math.abs(j.x-j.sx)+Math.abs(j.y-j.sy)>3){j.sx=j.x;j.sy=j.y}continue}
      if(!run)continue;
      if(j.wait>0){j.wait-=dt;continue}
      move(j,jSpeed(j)*dt,jChoose);j.sx=j.x;j.sy=j.y;j.pl=jPale(j)?1:0;
      // remote mochi can eat pale jellies too: the director sends them home (the points are counted by their own browser)
      if(j.pl)for(const p of P.values())if(p.kind==='remote'&&p.stun<=0&&Math.abs(p.x-j.x)+Math.abs(p.y-j.y)<=CATCH){sendHome(j);break}
    }
    if(director()&&dirty){M.dm=eatHex();dirty=false}
  },
  draw(g,t){
    const s=Math.floor(Math.min((W-12)/GW,(H-44)/GH));VIEW.s=s;VIEW.ox=Math.round((W-GW*s)/2);VIEW.oy=Math.round((H-GH*s)/2+14);
    const Z=maze(),ox=VIEW.ox,oy=VIEW.oy,T=M.sl.length?laneT():t;
    g.fillStyle='#2b1846';g.fillRect(0,0,W,H);
    if(!Z.img||Z.imgS!==s){Z.img=drawMaze(Z,s);Z.imgS=s}
    g.drawImage(Z.img,ox-4,oy-4,GW*s+8,GH*s+8);
    // sprinkles and lollipops
    const cols=['#ff8cc0','#7cc8ff','#ffd84a','#6fe0b0','#b393ff'];
    for(let i=0;i<GW*GH;i++){const k=Z.dot[i];if(!k||EAT[i])continue;const x=ox+(i%GW+.5)*s,y=oy+(((i/GW)|0)+.5)*s;
      if(k===1){g.fillStyle=cols[i%5];g.save();g.translate(x,y);g.rotate(i*1.7);rr(g,-s*.11,-s*.045,s*.22,s*.09,s*.045);g.fill();g.restore()}
      else drawLolly(g,x,y,s,t)}
    // jellies, then mochi (others as ghosts, mine on top)
    for(const j of J)drawJelly(g,j,s,t);
    const all=[...P.values()].sort((a,b)=>(localIds.includes(a.id))-(localIds.includes(b.id)));
    for(const p of all)drawMochi(g,p,s,t,localIds.includes(p.id)||!localIds.length?1:.55);
    if(!M.sl.length){bigText(g,'KWMaze',W/2,oy+GH*s*.32,Math.min(64,s*2),'#ffd84a');return}
    // points, sprinkles left and clock
    const tl=Math.max(0,Math.ceil(LIMIT-T)),fs=Math.max(13,Math.min(20,s*.6));
    g.font=`700 ${fs}px Fredoka,sans-serif`;g.textBaseline='middle';
    if(M.ph==='run'&&T>0){g.textAlign='right';g.fillStyle=tl<=10?'#ffd84a':'#d9c8ff';g.fillText('🍬 '+left()+'  ⏱ '+tl,ox+GW*s,oy-14)}
    g.textAlign='left';let xx=ox;
    for(const id of M.sl){const p=P.get(id);if(!p)continue;g.fillStyle=PAL[p.slot%4].b;g.beginPath();g.arc(xx+7,oy-14,6,0,7);g.fill();g.fillStyle='#fff6fb';const tx=String(p.sc);g.fillText(tx,xx+16,oy-14);xx+=28+g.measureText(tx).width}
    if(T<(M.pw||0)&&M.ph==='run'){const k=(M.pw-T)/PWS;g.fillStyle='rgba(207,227,255,.9)';rr(g,ox,oy+GH*s+4,GW*s*k,5,3);g.fill()}
  },
  mine(){
    const out=[...P.values()].filter(p=>p.kind!=='remote').map(p=>({i:p.id,r:M.rd,x:Math.round(p.x*100)/100,y:Math.round(p.y*100)/100,s:p.sc,st:p.stun>0?1:0,iv:p.inv>0?1:0,lk:p.look}));
    if(mode==='net'&&director())for(const j of J)out.push({i:j.i,r:M.rd,x:Math.round(j.x*100)/100,y:Math.round(j.y*100)/100,w:j.wait>0?1:0,pl:jPale(j)?1:0});
    return out;
  },
  apply(e,from,fromHost){
    if(e.r!==M.rd)return;
    if(typeof e.i==='string'&&/^g[0-2]$/.test(e.i)){
      if(director()||!fromHost)return;const j=J[+e.i[1]];if(!j)return;
      j.x=num(e.x,0,GW,j.x);j.y=num(e.y,0,GH,j.y);j.wait=e.w?1:0;j.pl=e.pl?1:0;return;
    }
    const p=P.get(e.i);if(!p||p.kind!=='remote')return;
    p.lastT=performance.now();p.x=num(e.x,0,GW,p.x);p.y=num(e.y,0,GH,p.y);p.sc=num(e.s,0,1e5,0)|0;p.stun=e.st?1:0;p.inv=e.iv?1:0;p.look=e.lk<0?-1:e.lk>0?1:0;
    if(!p.stun)eatAt(p.x,p.y);
  },
  adopt(m,old){
    M.seed=num(m.seed,1,2147483647,7)|0;M.pn=num(m.pn,0,1e4,0)|0;M.pw=num(m.pw,0,1e4,0);
    ensureEat();eatUnion(m.dm);
  },
  hostChange(h){
    for(const p of P.values())if(String(p.id).startsWith('bot')){p.kind=kindOf(p.id);p.sx=p.x;p.sy=p.y;p.d=null;if(p.skill==null)p.skill=.6}
    if(h)for(const j of J){j.x=j.sx;j.y=j.sy;j.d=null;if(j.pl)j.ate=-1}
  },
  scoreText(id){const s=M.sc[id]||0,p=P.get(id);return(p?p.sc+' ':'')+'★'.repeat(s)+'☆'.repeat(Math.max(0,GAME.goal-s))},
  roundLine(){return M.rd?'Round '+M.rd+' · chi mangia di più vince · '+GAME.goal+' round per la partita':'Mangia più codette di tutti. Vince chi fa '+GAME.goal+' round.'},
  key(e,down){
    if(!down)return['KeyW','KeyA','KeyS','KeyD','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code);
    const L=mode==='local';
    const map=L?{KeyW:[0,'U'],KeyS:[0,'D'],KeyA:[0,'L'],KeyD:[0,'R'],ArrowUp:[1,'U'],ArrowDown:[1,'D'],ArrowLeft:[1,'L'],ArrowRight:[1,'R']}
               :{ArrowUp:[0,'U'],KeyW:[0,'U'],ArrowDown:[0,'D'],KeyS:[0,'D'],ArrowLeft:[0,'L'],KeyA:[0,'L'],ArrowRight:[0,'R'],KeyD:[0,'R']};
    const k=map[e.code];if(!k)return false;
    inp[k[0]].w=k[1];return true;
  },
  blur(){},
  pad(a,down){if(down)inp[0].w=a},
  // swipe on the field, or tap on a side of your mochi
  pointer(type,x,y,e){
    if(type==='pointerdown'){this._pd={x,y};return}
    if(type!=='pointerup'||!this._pd)return;
    const d=this._pd;this._pd=null;const p=P.get(localIds[0]);if(!p)return;
    let dx=x-d.x,dy=y-d.y;
    if(Math.hypot(dx,dy)<18){const[sx,sy]=scr(p.sx,p.sy);dx=x-sx;dy=y-sy}
    inp[0].w=Math.abs(dx)>Math.abs(dy)?(dx>0?'R':'L'):(dy<0?'U':'D');
  },
  sfx(k,a){
    if(k==='dot'){const n=performance.now();if(n-(this._dt||0)<60)return;this._dt=n;tone(880+rnd(4)*110,.05,'square',.018,0,1.3)}
    else if(k==='pow')[523,784,1047].forEach((f,i)=>tone(f,.1,'triangle',.05,i*.05));
    else if(k==='gulp')tone(300,.25,'triangle',.06,0,3);
    else if(k==='ouch')tone(330,.35,'sawtooth',.04,0,.35);
  }
};
/* the maze picture is drawn once per maze and size: candy walls on a pink floor */
function drawMaze(Z,s){
  const c=document.createElement('canvas'),d=Math.min(2,devicePixelRatio||1);c.width=(GW*s+8)*d;c.height=(GH*s+8)*d;
  const g=c.getContext('2d');g.scale(d,d);g.translate(4,4);
  rr(g,-4,-4,GW*s+8,GH*s+8,16);g.fillStyle='#4a2e75';g.fill();
  rr(g,0,0,GW*s,GH*s,12);g.fillStyle='#ffe9f3';g.fill();
  g.fillStyle='rgba(255,140,192,.12)';for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)if((x+y)%2&&!Z.w[y*GW+x])g.fillRect(x*s,y*s,s,s);
  g.save();rr(g,0,0,GW*s,GH*s,12);g.clip();
  const isW=(x,y)=>x<0||y<0||x>=GW||y>=GH||Z.w[y*GW+x];
  const r=s*.32;
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){if(!Z.w[y*GW+x])continue;
    const px=x*s,py=y*s;
    // round only the corners with no wall next to them, so the walls join into candy sticks
    const tl=!isW(x-1,y)&&!isW(x,y-1),tr=!isW(x+1,y)&&!isW(x,y-1),br=!isW(x+1,y)&&!isW(x,y+1),bl=!isW(x-1,y)&&!isW(x,y+1);
    g.beginPath();g.moveTo(px+(tl?r:0),py);g.lineTo(px+s-(tr?r:0),py);if(tr)g.quadraticCurveTo(px+s,py,px+s,py+r);g.lineTo(px+s,py+s-(br?r:0));if(br)g.quadraticCurveTo(px+s,py+s,px+s-r,py+s);
    g.lineTo(px+(bl?r:0),py+s);if(bl)g.quadraticCurveTo(px,py+s,px,py+s-r);g.lineTo(px,py+(tl?r:0));if(tl)g.quadraticCurveTo(px,py,px+r,py);g.closePath();
    g.fillStyle='#b393ff';g.fill();
    g.fillStyle='rgba(255,255,255,.28)';if(!isW(x,y-1))g.fillRect(px+(tl?r:0),py+s*.12,s-(tl?r:0)-(tr?r:0),s*.14);
  }
  g.restore();rr(g,0,0,GW*s,GH*s,12);g.strokeStyle='#2b1846';g.lineWidth=2;g.stroke();
  return c;
}
function drawLolly(g,x,y,s,t){
  const r=s*(.3+.04*Math.sin(t*6));
  g.fillStyle='#fff6fb';g.fillRect(x-s*.04,y,s*.08,s*.45);
  g.fillStyle='#ff8cc0';g.beginPath();g.arc(x,y,r,0,7);g.fill();
  g.strokeStyle='#fff6fb';g.lineWidth=Math.max(1.5,s*.07);g.beginPath();for(let a=0;a<9;a+=.3){const rr2=r*a/9;g.lineTo(x+Math.cos(a+t*2)*rr2,y+Math.sin(a+t*2)*rr2)}g.stroke();
  g.strokeStyle='#2b1846';g.lineWidth=1.5;g.beginPath();g.arc(x,y,r,0,7);g.stroke();
}
function drawJelly(g,j,s,t){
  const x=director()?j.x:j.sx,y=director()?j.y:j.sy,[px,py]=scr(x,y),r=s*.42,pale=jPaleV(j);
  const blink=pale&&(M.pw-laneT())<1.6&&Math.floor(t*8)%2;
  const C=pale?(blink?['#ffffff','#b9c7e8']:['#cfe3ff','#8fa9d9']):JC[j.k];
  g.save();if(j.wait>0)g.globalAlpha=.75;
  g.fillStyle='rgba(43,24,70,.25)';g.beginPath();g.ellipse(px,py+r*.95,r*.8,r*.2,0,0,7);g.fill();
  const wob=Math.sin(t*10+j.k)*r*.06;
  g.beginPath();g.moveTo(px-r,py+r*.7);g.lineTo(px-r,py-r*.1);g.arc(px,py-r*.1,r,Math.PI,0);g.lineTo(px+r,py+r*.7);
  for(let k=0;k<4;k++){const x1=px+r-(k+.5)*r/2,x2=px+r-(k+1)*r/2;g.quadraticCurveTo(x1,py+r*(k%2?.55:.95)+wob,x2,py+r*.7)}
  g.closePath();
  const gr=g.createLinearGradient(0,py-r,0,py+r);gr.addColorStop(0,C[0]);gr.addColorStop(1,C[1]);g.fillStyle=gr;g.fill();
  g.strokeStyle='#2b1846';g.lineWidth=Math.max(1,s*.06);g.stroke();
  // grumpy brows, or a worried wavy mouth when pale
  const lk=j.d?DV[j.d][0]*r*.12:0,ly=j.d?DV[j.d][1]*r*.1:0;
  g.fillStyle='#fff';for(const k of[-1,1]){g.beginPath();g.ellipse(px+k*r*.36,py-r*.15,r*.22,r*.26,0,0,7);g.fill()}
  g.fillStyle='#2b1846';for(const k of[-1,1]){g.beginPath();g.arc(px+k*r*.36+lk,py-r*.12+ly,r*.11,0,7);g.fill()}
  g.strokeStyle='#2b1846';g.lineWidth=Math.max(1,s*.06);g.lineCap='round';g.beginPath();
  if(pale){for(let k=0;k<5;k++)g.lineTo(px-r*.35+k*r*.175,py+r*.35+(k%2?-1:1)*r*.06)}
  else{g.moveTo(px-r*.58,py-r*.5);g.lineTo(px-r*.18,py-r*.36);g.moveTo(px+r*.58,py-r*.5);g.lineTo(px+r*.18,py-r*.36)}
  g.stroke();g.restore();
}
function drawMochi(g,p,s,t,alpha){
  let x,y;
  if(p.kind==='remote'){x=p.sx;y=p.sy}else{x=p.x;y=p.y;p.sx=x;p.sy=y}
  if(p.stun>0&&p.kind!=='remote'){x=p.x;y=p.y}
  const[px,py0]=scr(x,y),C=PAL[p.slot%4],r=s*.38,bob=p.mv&&!p.stun?Math.abs(Math.sin(t*14))*s*.06:0,py=py0-bob;
  g.save();g.globalAlpha=alpha*(p.inv>0&&Math.floor(t*10)%2?.45:1)*(p.stun>0?.7:1);
  g.fillStyle='rgba(43,24,70,.25)';g.beginPath();g.ellipse(px,py0+r*.85,r*.85,r*.22,0,0,7);g.fill();
  const gr=g.createLinearGradient(0,py-r,0,py+r);gr.addColorStop(0,C.l);gr.addColorStop(.6,C.b);gr.addColorStop(1,C.d);
  g.fillStyle=gr;g.beginPath();g.ellipse(px,py,r,r*.92,0,0,7);g.fill();g.strokeStyle='#2b1846';g.lineWidth=Math.max(1,s*.06);g.stroke();
  face(g,px,py-r*.08,r*.8,p.stun>0?2:0,p.look);
  // a little open mouth while it runs
  if(p.mv&&!p.stun&&Math.floor(t*8)%2){g.fillStyle='#2b1846';g.beginPath();g.ellipse(px+p.look*r*.1,py+r*.3,r*.13,r*.1,0,0,7);g.fill()}
  g.restore();
}
