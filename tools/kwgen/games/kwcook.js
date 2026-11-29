/* ======================================================================================================
   KWCook: a co-op kitchen. Mochi chefs take rice, strawberries, fish and seaweed from the crates,
   chop and cook them, put them together on a plate and serve the orders before they run out.
   The kitchen (items, pots, boards, orders, score) belongs to the director; every chef moves on its own
   screen and sends its position and how many times it pressed "prendi", the director runs the rest.
   ====================================================================================================== */
const MAP=[
'#R#F#P#A#D###',
'#...........S',
'X...........S',
'#..#T##O##..#',
'#..##T##O#..#',
'#...........#',
'#...........#',
'##T##O####D##'];
const GW=13,GH=MAP.length,CR=.3,SPD=3.4,BSPD=2.7;
const CRATE={R:'rice',F:'straw',P:'fish',A:'weed'};
const ING={rice:{n:'Riso',cook:1},straw:{n:'Fragola',chop:1},fish:{n:'Pesce',chop:1},weed:{n:'Alga'}};
const REC=[{n:'Onigiri',c:['rice','weed'],v:20,t:60},{n:'Mochi alla fragola',c:['rice','straw'],v:20,t:60},{n:'Sushi',c:['rice','fish','weed'],v:32,t:80},{n:'Sashimi',c:['fish'],v:12,t:45}];
const SHIFT=150;
const cellAt=(x,y)=>(x<0||y<0||x>=GW||y>=GH)?'#':MAP[y][x];
const walk=(x,y)=>cellAt(x,y)==='.';
const ci=(x,y)=>y*GW+x;
const ready=it=>it&&it.k!=='pl'&&it.s===1||it&&it.k==='weed';
function plateOk(c){return REC.some(r=>c.every(k=>r.c.includes(k)))}
function plateRec(c){return REC.findIndex(r=>r.c.length===c.length&&r.c.every(k=>c.includes(k)))}
/* ---- the kitchen, director side ---- */
function newCk(){return{it:{},h:{},ch:{},or:[],tl:SHIFT,sc:0,ok:0,ko:0,nx:2,n:0,dv:{},ev:0,msg:'',mt:0}}
function ck(){return M.ck}
function addOrder(K){const r=K.n<2?(K.n===0?0:3):rnd(REC.length);const R=REC[r];K.or.push({r,t:R.t,T:R.t,id:++K.n,b:''})}
function toPlate(pl,it){if(!ready(it)||pl.c.includes(it.k))return false;const c=pl.c.concat(it.k);if(!plateOk(c))return false;pl.c=c;return true}
function say(K,m){K.msg=m;K.mt=2}
// the "prendi" button: pick up, put down, combine, serve, throw away
function interact(K,id,cx,cy){
  const t=cellAt(cx,cy),k=ci(cx,cy),it=K.it[k]||null,h=K.h[id]||null;
  if(t==='.')return false;
  if(!h){
    if(CRATE[t]){K.h[id]={k:CRATE[t],s:CRATE[t]==='weed'?1:0,p:0};return 'take'}
    if(t==='D'){K.h[id]={k:'pl',c:[]};return 'take'}
    if(it){K.h[id]=it;delete K.it[k];return 'take'}
    return false;
  }
  if(t==='X'){if(h.k==='pl'){if(!h.c.length)return false;h.c=[]}else K.h[id]=null;return 'trash'}
  if(t==='S'){
    if(h.k!=='pl'||!h.c.length)return false;const r=plateRec(h.c);const oi=K.or.findIndex(o=>o.r===r);
    if(r<0||oi<0){say(K,'Nessuno ha ordinato questo');return false}
    const o=K.or[oi],tip=Math.round(8*o.t/o.T);K.sc+=REC[r].v+tip;K.ok++;K.dv[id]=(K.dv[id]||0)+1;K.or.splice(oi,1);K.h[id]=null;K.ev++;say(K,REC[r].n+'! +'+(REC[r].v+tip));return 'serve';
  }
  if(t==='O'){
    if(!it){if(h.k==='rice'&&h.s===0){K.it[k]={k:'rice',s:0,p:0,o:h.o||''};K.h[id]=null;return 'put'}return false}
    if(h.k==='pl'&&toPlate(h,it)){delete K.it[k];return 'put'}return false;
  }
  if(t==='T'||t==='#'){
    if(!it){K.it[k]=h;K.h[id]=null;return 'put'}
    if(it.k==='pl'&&h.k!=='pl'&&toPlate(it,h)){K.h[id]=null;return 'put'}
    if(h.k==='pl'&&it.k!=='pl'&&toPlate(h,it)){delete K.it[k];return 'put'}
    return false;
  }
  return false;
}
function stepKitchen(K,dt,chops){
  K.tl-=dt;if(K.mt>0)K.mt-=dt;
  for(const k in K.it){const it=K.it[k],x=k%GW,y=(k/GW)|0;
    if(cellAt(x,y)==='O'&&it.k==='rice'){const was=it.s;it.p+=dt/6;it.s=it.p>=3?2:it.p>=1?1:0;if(was!==it.s)K.ev++}}
  for(const[k]of chops){const it=K.it[k];if(it&&ING[it.k]&&ING[it.k].chop&&it.s===0){it.p+=dt/1.6;if(it.p>=1){it.s=1;it.p=1;K.ev++}}}
  for(let i=K.or.length-1;i>=0;i--){const o=K.or[i];o.t-=dt;if(o.t<=0){K.or.splice(i,1);K.ko++;K.sc=Math.max(0,K.sc-6);say(K,'Ordine perso: '+REC[o.r].n)}}
  K.nx-=dt;if(K.nx<=0&&K.or.length<5){addOrder(K);K.nx=Math.max(9,17-2*M.sl.length)+Math.random()*4}
  if(!K.or.length&&K.nx>2)K.nx=2;
}
/* ---- chefs: continuous movement on the grid ---- */
function blocked(x,y){
  const x0=Math.floor(x-CR),x1=Math.floor(x+CR),y0=Math.floor(y-CR),y1=Math.floor(y+CR);
  for(let yy=y0;yy<=y1;yy++)for(let xx=x0;xx<=x1;xx++){if(walk(xx,yy))continue;const nx=clamp(x,xx,xx+1),ny=clamp(y,yy,yy+1);if((x-nx)**2+(y-ny)**2<CR*CR)return true}
  return false;
}
function moveChef(c,dx,dy,dt,sp){
  const l=Math.hypot(dx,dy);if(l<.01)return;dx/=l;dy/=l;
  if(Math.abs(dx)>Math.abs(dy))c.f=dx>0?0:2;else c.f=dy>0?1:3;
  const nx=c.x+dx*sp*dt;if(!blocked(nx,c.y))c.x=nx;
  const ny=c.y+dy*sp*dt;if(!blocked(c.x,ny))c.y=ny;
}
const DIRS=[[1,0],[0,1],[-1,0],[0,-1]];
function facing(c){const cx=Math.floor(c.x),cy=Math.floor(c.y),d=DIRS[c.f];return[cx+d[0],cy+d[1]]}
/* ---- local chefs ---- */
let chefs={};        // id -> {x,y,f,a,u} for chefs moved by this browser
const view={};       // id -> smoothed position of chefs moved elsewhere
const inp=[{L:0,R:0,U:0,D:0,C:0},{L:0,R:0,U:0,D:0,C:0}];
const lastA={};       // director: actions already done per chef
let V={s:40,ox:0,oy:0},bots={},seenOk=0,handSeen={},chopT=0;
const SPAWN=[[2.5,1.5],[10.5,1.5],[2.5,5.5],[10.5,5.5]];
function spawnChef(i){const p=SPAWN[Math.max(0,i)%4];return{x:p[0],y:p[1],f:1,a:0,u:0}}
function press(id){
  const c=chefs[id];if(!c)return;c.a++;
  if(director()){const[fx,fy]=facing(c);interact(ck(),id,fx,fy);lastA[id+'@'+M.rd]=c.a}else sfx('tap')
}
/* ---- bots: pick an order, keep a plate for it, fetch, chop, cook, put together, serve ---- */
function stations(t){const out=[];for(let y=0;y<GH;y++)for(let x=0;x<GW;x++)if(MAP[y][x]===t)out.push([x,y]);return out}
function pathTo(sx,sy,goals){// BFS on floor to a cell next to any goal, returns [path, goal]
  const prev=new Int16Array(GW*GH).fill(-2),q=[ci(sx,sy)];prev[ci(sx,sy)]=-1;
  const isGoal=k=>{const x=k%GW,y=(k/GW)|0;for(const[gx,gy]of goals)if(Math.abs(gx-x)+Math.abs(gy-y)===1)return[gx,gy];return null};
  while(q.length){const k=q.shift(),g=isGoal(k);if(g){const p=[];let c=k;while(c>=0){p.unshift(c);c=prev[c]}return{p,g}}
    const x=k%GW,y=(k/GW)|0;for(const[dx,dy]of DIRS){const nx=x+dx,ny=y+dy;if(walk(nx,ny)&&prev[ci(nx,ny)]===-2){prev[ci(nx,ny)]=k;q.push(ci(nx,ny))}}}
  return null;
}
function botThink(id,c,K){
  const b=bots[id]||(bots[id]={pc:-1,o:0,go:null,wait:0});
  const h=K.h[id];
  // the order this bot cooks for
  if(!K.or.some(o=>o.id===b.o)){b.o=0}
  if(!b.o){const o=K.or.find(o=>!o.b||o.b===id);if(o){o.b=id;b.o=o.id}}
  const o=K.or.find(o=>o.id===b.o);
  const plate=b.pc>=0?K.it[b.pc]:null;if(b.pc>=0&&(!plate||plate.k!=='pl'))b.pc=-1;
  const free=t=>stations(t).filter(([x,y])=>!K.it[ci(x,y)]);
  const mineAt=(t,f)=>stations(t).filter(([x,y])=>{const it=K.it[ci(x,y)];return it&&f(it)});
  const near=list=>list.length?list:null;
  if(h){
    if(h.k==='rice'&&h.s===2)return{to:stations('X'),act:'p'};
    if(b.trash)return{to:stations('X'),act:'p'};
    if(h.k==='pl'){const r=plateRec(h.c);
      if(h.c.length&&r>=0&&K.or.some(q=>q.r===r))return{to:stations('S'),act:'p'};
      if(h.c.length&&(!o||h.c.some(k=>!REC[o.r].c.includes(k))))return{to:stations('X'),act:'p'};
      return{to:free('#'),act:'p',then:'plate'};
    }
    if(h.k==='rice'&&h.s===0){const p=free('O');return{to:p.length?p:free('#'),act:'p'}}
    if(ING[h.k].chop&&h.s===0){const p=free('T');return{to:p.length?p:free('#'),act:'p',then:'chop'}}
    // a ready ingredient goes on my plate
    if(b.pc>=0)return{to:[[b.pc%GW,(b.pc/GW)|0]],act:'p'};
    return{to:free('#'),act:'p'};
  }
  const burnt=mineAt('O',it=>it.s===2);if(burnt.length)return{to:burnt,act:'p'};
  if(!o)return null;
  if(b.pc<0){// a plate sitting around with something for this order, else a clean one
    return{to:stations('D'),act:'p'};
  }
  const R=REC[o.r],have=plate.c;
  if(have.some(k=>!R.c.includes(k)))return{to:[[b.pc%GW,(b.pc/GW)|0]],act:'p'};
  if(R.c.every(k=>have.includes(k)))return{to:[[b.pc%GW,(b.pc/GW)|0]],act:'p'};
  for(const k of R.c){if(have.includes(k))continue;
    const done=near(mineAt(k==='rice'?'O':'T',it=>it.k===k&&it.s===1&&(!it.o||it.o===id)));if(done)return{to:done,act:'p'};
    if(k==='rice'){if(mineAt('O',it=>it.k==='rice'&&it.s===0&&it.o===id).length)continue;if(!free('O').length)continue}
    if(ING[k].chop){const raw=mineAt('T',it=>it.k===k&&it.s===0&&it.o===id);if(raw.length)return{to:raw,act:'u'}}
    const crate=stations(Object.keys(CRATE).find(t=>CRATE[t]===k));return{to:crate,act:'p',claim:true};
  }
  const cooking=mineAt('O',it=>it.o===id&&it.s===0);if(cooking.length)return{to:cooking,act:'w'};
  return null;
}
function botStep(id,c,K,dt){
  const b=bots[id]||(bots[id]={pc:-1,o:0,go:null,wait:0});
  b.wait-=dt;if(b.wait>0)return;
  if(!b.go||b.go.age>.6){const g=botThink(id,c,K);b.go=g?{...g,age:0}:null;if(b.go){const r=pathTo(Math.floor(c.x),Math.floor(c.y),b.go.to);b.go.path=r}}
  if(!b.go)return;b.go.age+=dt;const r=b.go.path;if(!r){b.go=null;b.wait=.4;return}
  const last=r.p[r.p.length-1],lx=last%GW+.5,ly=((last/GW)|0)+.5;
  // walk the path, then face the goal and act
  // aim for the cell after the one I'm on
  const here=ci(Math.floor(c.x),Math.floor(c.y));let idx=r.p.indexOf(here);if(idx<0)idx=0;
  const cc=r.p[idx],cx_=cc%GW+.5,cy_=((cc/GW)|0)+.5;let tx=lx,ty=ly;
  if(idx+1<r.p.length){const nk=r.p[idx+1];tx=nk%GW+.5;ty=((nk/GW)|0)+.5}
  let dx=tx-c.x,dy=ty-c.y;const d=Math.hypot(dx,dy);if(Math.abs(tx-cx_)>.1&&Math.abs(c.y-cy_)>.08)dx*=.2;if(Math.abs(ty-cy_)>.1&&Math.abs(c.x-cx_)>.08)dy*=.2;
  if(Math.hypot(lx-c.x,ly-c.y)>.12){moveChef(c,dx,dy,dt,Math.min(BSPD,d/dt));c.u=0;return}
  const gx=r.g[0]-Math.floor(c.x),gy=r.g[1]-Math.floor(c.y);c.f=DIRS.findIndex(q=>q[0]===gx&&q[1]===gy);if(c.f<0)c.f=1;
  const act=b.go.act;
  if(act==='u'){c.u=1;const it=K.it[ci(r.g[0],r.g[1])];if(!it||it.s!==0){c.u=0;b.go=null}return}
  if(act==='w'){c.u=0;b.wait=.3;b.go=null;return}
  c.u=0;const before=K.h[id];const res=interact(K,id,r.g[0],r.g[1]);
  if(!res&&before&&before.k!=='pl')b.trash=true;
  if(res){const now=K.h[id];if(!now)b.trash=false;
    if(b.go.claim&&now)now.o=id;
    if(b.go.then==='plate'&&!now)b.pc=ci(r.g[0],r.g[1]);
    if(b.go.then==='chop'&&!now){const it=K.it[ci(r.g[0],r.g[1])];if(it)it.o=id}
    if(before&&before.k==='pl'&&!now&&cellAt(r.g[0],r.g[1])==='S')b.pc=-1;
    if(!before&&now&&now.k==='pl'&&ci(r.g[0],r.g[1])===b.pc)b.pc=-1;
  }
  b.go=null;b.wait=.25;
}
/* ---- game ---- */
let best=+store.get('kwcook-best',0)||0;
function stars(sc){const n=Math.max(1,M.sl.length),k=.7+.3*n;return sc>=170*k?3:sc>=110*k?2:sc>=55*k?1:0}
const GAME={dbg:{get chefs(){return chefs},interact,botThink,pathTo,get bots(){return bots},press,stars},
  max:4,goal:1,bots:true,local:true,localBots:false,countMs:3000,endMs:1500,pubMs:80,noRoundScore:true,
  fill(){return mode==='solo'?2:mode==='local'?2:M.sl.length},minNet:2,
  blurb:'Una cucina in squadra: prendi riso, fragole, pesce e alghe, taglia, cuoci, impiatta e servi gli ordini prima che scadano.',
  soloLabel:'Cucina con un bot',localLabel:'Due chef sullo stesso PC',hint:'Invio per giocare · frecce per muoverti · spazio prendi e posa · Shift (tieni) taglia',
  pauseText:'Il riso aspetta nella pentola.',
  mInit(){return{ck:null}},
  reset(){chefs={};bots={};seenOk=0;handSeen={}},
  roundInit(){M.ck=newCk();for(const k in lastA)delete lastA[k];for(const id of M.sl)if(id!==myId)lastA[id+'@'+M.rd]=0;bots={}},
  onRound(){chefs={};localIds.forEach(id=>{chefs[id]=spawnChef(M.sl.indexOf(id))});if(director())M.sl.forEach((id,i)=>{if(id.startsWith('bot'))chefs[id]=spawnChef(i)});bots={};seenOk=M.ck?M.ck.ok:0;handSeen={}},
  director(){const K=ck();if(K&&K.tl<=0){if(mode==='solo'&&K.sc>best){best=K.sc;store.set('kwcook-best',best)}return{win:null,final:true,champ:'team'}}
    if(mode==='net'&&!M.sl.some(id=>present(id)&&!id.startsWith('bot')))return{win:null,final:true,champ:'team'};return null},
  update(dt,run){
    const K=ck();if(!K)return;
    if(K.ok!==seenOk){if(K.ok>seenOk)sfx('serve');seenOk=K.ok}
    for(const id of localIds){const h=JSON.stringify(K.h[id]||null);if(handSeen[id]!==undefined&&handSeen[id]!==h){const a=handSeen[id]==='null',b=h==='null';sfx(a&&!b?'take':!a&&b?'put':'put')}handSeen[id]=h}
    chopT-=dt;if(chopT<=0){chopT=.11;for(const id of localIds){const c=chefs[id];if(c&&c.u&&!K.h[id]){const[fx,fy]=facing(c),it=K.it[ci(fx,fy)];if(cellAt(fx,fy)==='T'&&it&&ING[it.k]&&ING[it.k].chop&&it.s===0)sfx('chop')}}}
    // chefs moved here
    localIds.forEach((id,i)=>{const c=chefs[id];if(!c||!run)return;const I=mode==='local'?inp[i]:inp[0];moveChef(c,I.R-I.L,I.D-I.U,dt,SPD);c.u=I.C?1:0});
    if(!run)return;
    if(director()){
      for(const id of M.sl)if(id.startsWith('bot')){const c=chefs[id]||(chefs[id]=spawnChef(M.sl.indexOf(id)));botStep(id,c,K,dt)}
      const chops=new Map();
      for(const id of M.sl){const c=chefs[id]||view[id];if(c&&c.u&&!K.h[id]){const[fx,fy]=facing(c);if(cellAt(fx,fy)==='T')chops.set(ci(fx,fy),1)}}
      stepKitchen(K,dt,chops);
      for(const id in chefs)K.ch[id]=[Math.round(chefs[id].x*100)/100,Math.round(chefs[id].y*100)/100,chefs[id].f,chefs[id].u?1:0];
    }
    for(const id of M.sl){if(chefs[id])continue;const p=K.ch[id];if(!p)continue;const v=view[id]||(view[id]={x:p[0],y:p[1],f:p[2],u:0});const k=Math.min(1,dt*12);v.x+=(p[0]-v.x)*k;v.y+=(p[1]-v.y)*k;v.f=p[2];v.u=p[3];if(Math.hypot(p[0]-v.x,p[1]-v.y)>2){v.x=p[0];v.y=p[1]}}
  },
  draw(g,t){drawKitchen(g,t)},
  mine(){if(mode!=='net'||!M.ck)return[];const c=chefs[myId];if(!c)return[];return[{k:'c',i:myId,r:M.rd,x:Math.round(c.x*100)/100,y:Math.round(c.y*100)/100,f:c.f,a:c.a,u:c.u}]},
  apply(e,pid){
    if(!director()||mode!=='net'||e.r!==M.rd||e.i!==pid||pid===myId)return;const K=ck();if(!K||!M.sl.includes(pid))return;
    const v=view[pid]||(view[pid]={x:2,y:2,f:1,u:0});
    const x=num(e.x,0,GW,v.x),y=num(e.y,0,GH,v.y);v.x=x;v.y=y;v.f=num(e.f,0,3,1)|0;v.u=e.u?1:0;K.ch[pid]=[x,y,v.f,v.u];
    const key=pid+'@'+M.rd,a=num(e.a,0,1e6,0)|0;if(lastA[key]==null){lastA[key]=a;return}
    let n=0;while(lastA[key]<a&&n<3){lastA[key]++;n++;const[fx,fy]=facing(v);interact(K,pid,fx,fy)}lastA[key]=Math.max(lastA[key],a);
  },
  adopt(m){M.ck=validCk(m.ck)},
  // host hand-over: bots start again from where they stand; presses already sent are not replayed
  hostChange(h){const K=ck();bots={};
    for(const id of M.sl){if(id.startsWith('bot')){if(h&&K&&K.ch[id]){const p=K.ch[id];chefs[id]={x:p[0],y:p[1],f:p[2],a:0,u:0}}else if(!h)delete chefs[id]}}
    if(h)for(const k in lastA)delete lastA[k]},
  scoreText(id){const K=ck();if(!K)return'';const n=K.dv[id]||0;return n+(n===1?' piatto':' piatti')},
  roundLine(){const K=ck();if(!K)return'Lavorate insieme: un chef taglia, l\'altro cuoce.';return'Punti '+K.sc+' · serviti '+K.ok+(K.ko?' · persi '+K.ko:'')+(mode==='solo'?' · record '+best:'')},
  endText(){return'Fine turno!'},
  overText(){const K=ck();if(!K)return null;const s=stars(K.sc);return[(s?'★'.repeat(s)+'☆'.repeat(3-s):'Nessuna stella')+' · '+K.sc+' punti','Piatti serviti '+K.ok+(K.ko?' · ordini persi '+K.ko:'')+(mode==='solo'?' · record '+best:'')]},
  key(e,down){
    const L=mode==='local';
    const map=L?{KeyA:[0,'L'],KeyD:[0,'R'],KeyW:[0,'U'],KeyS:[0,'D'],Space:[0,'P'],KeyC:[0,'P'],ShiftLeft:[0,'C'],KeyV:[0,'C'],ArrowLeft:[1,'L'],ArrowRight:[1,'R'],ArrowUp:[1,'U'],ArrowDown:[1,'D'],Enter:[1,'P'],KeyL:[1,'P'],ShiftRight:[1,'C'],KeyK:[1,'C']}
               :{ArrowLeft:[0,'L'],KeyA:[0,'L'],ArrowRight:[0,'R'],KeyD:[0,'R'],ArrowUp:[0,'U'],KeyW:[0,'U'],ArrowDown:[0,'D'],KeyS:[0,'D'],Space:[0,'P'],KeyC:[0,'P'],Enter:[0,'P'],ShiftLeft:[0,'C'],ShiftRight:[0,'C'],KeyV:[0,'C'],KeyE:[0,'C']};
    const k=map[e.code];if(!k)return false;
    if(k[1]==='P'){if(down&&!e.repeat&&live()){const id=localIds[k[0]];press(id)}}else inp[k[0]][k[1]]=down?1:0;
    return true;
  },
  blur(){for(const c of inp){c.L=c.R=c.U=c.D=c.C=0}},
  pad(a,down){if(a==='P'){if(down&&live())press(localIds[0])}else inp[0][a]=down?1:0},
  sfx(k){
    if(k==='take')tone(660,.06,'triangle',.05,0,1.3);
    else if(k==='put')tone(440,.06,'triangle',.05,0,.8);
    else if(k==='trash')tone(200,.12,'sawtooth',.04,0,.5);
    else if(k==='serve')[784,988,1175].forEach((f,i)=>tone(f,.12,'triangle',.06,i*.06));
    else if(k==='tap')tone(520,.03,'triangle',.03);
    else if(k==='chop')tone(1200+Math.random()*300,.025,'square',.02);
  }
};
function validIt(x,depth){
  if(!x||typeof x!=='object')return null;const k=['rice','straw','fish','weed','pl'].includes(x.k)?x.k:null;if(!k)return null;
  if(k==='pl')return{k,c:Array.isArray(x.c)?x.c.filter(q=>ING[q]).slice(0,3):[]};
  return{k,s:num(x.s,0,2,0)|0,p:num(x.p,0,3,0),o:typeof x.o==='string'?x.o.slice(0,12):''};
}
function validCk(x){
  if(!x||typeof x!=='object')return null;const K=newCk();
  if(x.it&&typeof x.it==='object')for(const k in x.it){const n=num(Number(k),0,GW*GH-1,-1)|0;const it=validIt(x.it[k]);if(n>=0&&it)K.it[n]=it}
  if(x.h&&typeof x.h==='object')for(const k in x.h)if(k.length<=12)K.h[k]=validIt(x.h[k]);
  if(x.ch&&typeof x.ch==='object')for(const k in x.ch){const p=x.ch[k];if(k.length<=12&&Array.isArray(p))K.ch[k]=[num(p[0],0,GW,1),num(p[1],0,GH,1),num(p[2],0,3,1)|0,p[3]?1:0]}
  if(Array.isArray(x.or))K.or=x.or.slice(0,6).map(o=>({r:num(o&&o.r,0,REC.length-1,0)|0,t:num(o&&o.t,0,200,0),T:num(o&&o.T,1,200,60),id:num(o&&o.id,0,1e6,0)|0,b:''}));
  K.tl=num(x.tl,-5,SHIFT,0);K.sc=num(x.sc,0,1e6,0)|0;K.ok=num(x.ok,0,1e4,0)|0;K.ko=num(x.ko,0,1e4,0)|0;K.ev=num(x.ev,0,1e7,0)|0;K.msg=str(x.msg,40);K.mt=num(x.mt,0,3,0);
  if(x.dv&&typeof x.dv==='object')for(const k in x.dv)if(k.length<=12)K.dv[k]=num(x.dv[k],0,1e4,0)|0;
  return K;
}
/* ---- drawing ---- */
function icon(g,k,s_,x,y,r,t){
  // k: ingredient kind, s_: 0 raw, 1 ready, 2 burnt
  g.save();g.translate(x,y);
  if(k==='rice'){
    if(s_===0){g.fillStyle='#e8d8ff';rr(g,-r*.8,-r*.7,r*1.6,r*1.4,r*.4);g.fill();g.fillStyle='#fff6fb';for(let i=0;i<7;i++){g.beginPath();g.ellipse(-r*.45+(i%4)*r*.3,-r*.25+(i>>2)*r*.4,r*.12,r*.07,.5,0,7);g.fill()}
      g.fillStyle='#6b4aa3';g.font=`700 ${r*.55}px Fredoka,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('riso',0,r*.45)}
    else{g.fillStyle=s_===2?'#3d2563':'#fff6fb';g.beginPath();g.ellipse(0,r*.15,r*.8,r*.6,0,0,7);g.fill();g.strokeStyle='rgba(43,24,70,.4)';g.lineWidth=1.5;g.stroke();if(s_===1){g.fillStyle='rgba(43,24,70,.18)';for(let i=0;i<5;i++){g.beginPath();g.arc(-r*.4+i*r*.2,r*.05+(i%2)*r*.2,r*.06,0,7);g.fill()}}}
  }else if(k==='straw'){
    if(s_===0){g.fillStyle='#ff5c9a';g.beginPath();g.moveTo(0,r*.8);g.bezierCurveTo(-r*.9,r*.1,-r*.8,-r*.55,0,-r*.4);g.bezierCurveTo(r*.8,-r*.55,r*.9,r*.1,0,r*.8);g.fill();g.fillStyle='#4fcf9a';g.beginPath();g.ellipse(0,-r*.5,r*.45,r*.18,0,0,7);g.fill();g.fillStyle='#ffd84a';for(const[a,b]of[[-.3,0],[.3,0],[0,.35],[-.15,-.2],[.15,-.2]]){g.beginPath();g.arc(a*r,b*r,r*.05,0,7);g.fill()}}
    else{for(let i=0;i<3;i++){g.fillStyle='#ff5c9a';g.beginPath();g.ellipse(-r*.45+i*r*.45,0,r*.28,r*.38,0,0,7);g.fill();g.fillStyle='#ffd6ea';g.beginPath();g.ellipse(-r*.45+i*r*.45,0,r*.14,r*.2,0,0,7);g.fill()}}
  }else if(k==='fish'){
    if(s_===0){g.fillStyle='#7cc8ff';g.beginPath();g.ellipse(-r*.1,0,r*.65,r*.38,0,0,7);g.fill();g.beginPath();g.moveTo(r*.45,0);g.lineTo(r*.9,-r*.35);g.lineTo(r*.9,r*.35);g.closePath();g.fill();g.fillStyle='#2b1846';g.beginPath();g.arc(-r*.45,-r*.08,r*.08,0,7);g.fill()}
    else{for(let i=0;i<3;i++){g.fillStyle='#ff9e7a';rr(g,-r*.75+i*r*.5,-r*.35,r*.42,r*.7,r*.12);g.fill();g.strokeStyle='#fff6fb';g.lineWidth=1.5;g.beginPath();g.moveTo(-r*.7+i*r*.5,-r*.1);g.lineTo(-r*.4+i*r*.5,r*.15);g.stroke()}}
  }else if(k==='weed'){g.fillStyle='#2f6b52';rr(g,-r*.7,-r*.55,r*1.4,r*1.1,r*.15);g.fill();g.strokeStyle='#4fcf9a';g.lineWidth=1.2;for(let i=0;i<3;i++){g.beginPath();g.moveTo(-r*.5,-r*.3+i*r*.3);g.lineTo(r*.5,-r*.3+i*r*.3);g.stroke()}}
  g.restore();
}
function dish(g,ri,x,y,r){
  const k=REC[ri].c;g.save();g.translate(x,y);
  if(ri===0){g.fillStyle='#fff6fb';g.beginPath();g.moveTo(0,-r*.8);g.quadraticCurveTo(r*.9,r*.6,0,r*.7);g.quadraticCurveTo(-r*.9,r*.6,0,-r*.8);g.fill();g.fillStyle='#2f6b52';g.fillRect(-r*.35,r*.15,r*.7,r*.5);face(g,0,-r*.05,r*.35,0)}
  else if(ri===1){g.fillStyle='#fff6fb';g.beginPath();g.ellipse(0,r*.2,r*.75,r*.55,0,0,7);g.fill();icon(g,'straw',0,0,-r*.3,r*.45);face(g,0,r*.3,r*.3,0)}
  else if(ri===2){for(let i=0;i<2;i++){const sx=(i?r*.42:-r*.42);g.fillStyle='#2f6b52';g.beginPath();g.arc(sx,0,r*.42,0,7);g.fill();g.fillStyle='#fff6fb';g.beginPath();g.arc(sx,0,r*.32,0,7);g.fill();g.fillStyle='#ff9e7a';g.beginPath();g.arc(sx,0,r*.14,0,7);g.fill()}}
  else{icon(g,'fish',1,0,0,r*.9)}
  g.restore();
}
function drawItem(g,it,x,y,r,t){
  if(!it)return;
  if(it.k==='pl'){g.fillStyle='#fff6fb';g.beginPath();g.ellipse(x,y+r*.1,r*.95,r*.62,0,0,7);g.fill();g.strokeStyle='#cfc3e6';g.lineWidth=2;g.stroke();
    const ri=plateRec(it.c);if(ri>=0&&it.c.length===REC[ri].c.length){dish(g,ri,x,y,r*.7);return}
    it.c.forEach((k,i)=>icon(g,k,1,x+(i-(it.c.length-1)/2)*r*.6,y,r*.45,t));return}
  icon(g,it.k,it.s,x,y,r*.8,t);
}
function drawKitchen(g,t){
  const top=1.7,s=Math.min(W/GW,H/(GH+top)),ox=(W-GW*s)/2,oy=top*s+(H-(GH+top)*s)/2;V={s,ox,oy};
  const X=x=>ox+x*s,Y=y=>oy+y*s;const K=ck();
  // floor
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){g.fillStyle=(x+y)&1?'#4a2f78':'#553a86';g.fillRect(X(x),Y(y),s+.5,s+.5)}
  // stations
  for(let y=0;y<GH;y++)for(let x=0;x<GW;x++){const c=MAP[y][x];if(c==='.')continue;const px=X(x),py=Y(y);
    rr(g,px+1,py+1,s-2,s-2,s*.18);g.fillStyle=c==='X'?'#3d2563':c==='S'?'#ffd84a':c==='O'?'#cfc3e6':c==='T'?'#e8c39a':'#ffd6ea';g.fill();
    rr(g,px+1,py+s*.72,s-2,s*.27,s*.12);g.fillStyle='rgba(43,24,70,.18)';g.fill();
    if(CRATE[c]){rr(g,px+s*.12,py+s*.12,s*.76,s*.62,s*.1);g.fillStyle='#b9824a';g.fill();g.fillStyle='#9a6a38';g.fillRect(px+s*.12,py+s*.4,s*.76,s*.05);icon(g,CRATE[c],CRATE[c]==='weed'?1:0,px+s/2,py+s*.42,s*.3,t)}
    else if(c==='D'){for(let i=0;i<3;i++){g.fillStyle='#fff6fb';g.beginPath();g.ellipse(px+s/2,py+s*(.55-i*.09),s*.32,s*.14,0,0,7);g.fill();g.strokeStyle='#cfc3e6';g.lineWidth=1.5;g.stroke()}}
    else if(c==='X'){g.fillStyle='#6b4aa3';rr(g,px+s*.22,py+s*.2,s*.56,s*.6,s*.1);g.fill();g.fillStyle='#2b1846';g.fillRect(px+s*.18,py+s*.16,s*.64,s*.08);face(g,px+s/2,py+s*.52,s*.18,1)}
    else if(c==='S'){g.fillStyle='#fff6fb';g.beginPath();g.arc(px+s/2,py+s*.55,s*.2,Math.PI,0);g.fill();g.fillRect(px+s*.25,py+s*.55,s*.5,s*.05);g.beginPath();g.arc(px+s/2,py+s*.33,s*.04,0,7);g.fill()}
    else if(c==='O'){g.fillStyle='#3d2563';g.beginPath();g.ellipse(px+s/2,py+s*.5,s*.36,s*.3,0,0,7);g.fill();g.fillStyle='#6b4aa3';g.beginPath();g.ellipse(px+s/2,py+s*.45,s*.3,s*.2,0,0,7);g.fill()}
    else if(c==='T'){rr(g,px+s*.14,py+s*.2,s*.72,s*.52,s*.08);g.fillStyle='#f3dcbf';g.fill();g.strokeStyle='#b9824a';g.lineWidth=2;g.stroke()}
  }
  // items on the stations
  if(K)for(const k in K.it){const it=K.it[k],x=k%GW,y=(k/GW)|0,px=X(x)+s/2,py=Y(y)+s*.45;
    if(cellAt(x,y)==='O'&&it.k==='rice'){g.fillStyle=it.s===2?'#3d2563':'#fff6fb';g.beginPath();g.ellipse(px,py,s*.26,s*.16,0,0,7);g.fill();
      if(it.s<2){const q=it.s===0?it.p:Math.min(1,(it.p-1)/2);ring(g,px,py-s*.05,s*.42,it.s===0?q:q,it.s===0?'#ffd84a':'#ff8cc0')}
      if(it.s>=1)for(let i=0;i<3;i++){const ph=(t*.8+i/3)%1;g.globalAlpha=(1-ph)*.7;g.fillStyle=it.s===2?'#3d2563':'#fff6fb';g.beginPath();g.arc(px+(i-1)*s*.15+Math.sin(t*3+i)*3,py-s*.25-ph*s*.5,s*(.05+ph*.06),0,7);g.fill()}g.globalAlpha=1;
      if(it.s===1&&it.p>2.2){bigText(g,'!',px+s*.3,py-s*.3,s*.4,'#ff8cc0')}
      continue}
    drawItem(g,it,px,py,s*.38,t);
    if(cellAt(x,y)==='T'&&ING[it.k]&&ING[it.k].chop&&it.s===0&&it.p>0){rr(g,px-s*.35,py+s*.32,s*.7,s*.1,s*.05);g.fillStyle='rgba(43,24,70,.5)';g.fill();rr(g,px-s*.35,py+s*.32,s*.7*it.p,s*.1,s*.05);g.fillStyle='#ffd84a';g.fill()}
  }
  // chefs
  const all=[];for(const id of M.sl){const c=chefs[id]||view[id];if(c)all.push([id,c])}
  all.sort((a,b)=>a[1].y-b[1].y);
  for(const[id,c]of all){const i=M.sl.indexOf(id),C=PAL[i%4],px=X(c.x),py=Y(c.y),r=s*.3;
    // the station I face
    if(localIds.includes(id)){const[fx,fy]=facing(c);if(cellAt(fx,fy)!=='.'){g.strokeStyle=C.b;g.lineWidth=3;rr(g,X(fx)+3,Y(fy)+3,s-6,s-6,s*.16);g.stroke()}}
    g.fillStyle='rgba(43,24,70,.3)';g.beginPath();g.ellipse(px,py+r*.9,r*.9,r*.3,0,0,7);g.fill();
    const bob=c.u?Math.sin(t*30)*1.5:0;
    g.fillStyle=C.b;g.beginPath();g.ellipse(px,py+bob,r,r*.9,0,0,7);g.fill();g.strokeStyle='rgba(43,24,70,.5)';g.lineWidth=1.5;g.stroke();
    // the chef hat
    g.fillStyle='#fff6fb';g.beginPath();g.arc(px-r*.35,py-r*1.05+bob,r*.32,0,7);g.arc(px+r*.35,py-r*1.05+bob,r*.32,0,7);g.arc(px,py-r*1.25+bob,r*.38,0,7);g.fill();g.fillRect(px-r*.5,py-r*1.05+bob,r,r*.3);
    const lx=[.5,0,-.5,0][c.f];face(g,px+lx*r*.3,py+r*.1+bob,r*.55,0,lx);
    const h=K&&K.h[id];if(h){const hx=px+DIRS[c.f][0]*r*.8,hy=py+DIRS[c.f][1]*r*.6-r*.2;drawItem(g,h,hx,hy,s*.3,t)}
    if(c.u&&!h){const[fx,fy]=facing(c);if(cellAt(fx,fy)==='T'){const a=Math.sin(t*30)*.5;g.save();g.translate(X(fx)+s*.75,Y(fy)+s*.25);g.rotate(a);g.fillStyle='#cfc3e6';g.fillRect(-s*.04,-s*.2,s*.08,s*.25);g.fillStyle='#6b4aa3';g.fillRect(-s*.05,s*.05,s*.1,s*.12);g.restore()}}
    g.font=`700 ${Math.max(10,s*.22)}px Fredoka,sans-serif`;g.textAlign='center';g.textBaseline='bottom';g.lineWidth=3;g.strokeStyle='#2b1846';const nm=localIds.includes(id)&&mode!=='local'?'tu':nameOf(id);g.strokeText(nm,px,py-r*1.6);g.fillStyle=C.l||'#fff';g.fillText(nm,px,py-r*1.6);
  }
  // orders and clock
  if(K){
    const cw=Math.min(s*2.5,(GW*s-s*2)/5-6),chh=s*1.45;
    K.or.forEach((o,i)=>{const x=ox+i*(cw+6),y=oy-top*s+s*.1,R=REC[o.r],q=o.t/o.T,urgent=q<.25&&Math.sin(t*12)>0;
      rr(g,x,y,cw,chh,10);g.fillStyle=urgent?'#ffd6ea':'#e8d8ff';g.fill();
      rr(g,x+5,y+chh-11,cw-10,7,4);g.fillStyle='rgba(43,24,70,.25)';g.fill();rr(g,x+5,y+chh-11,(cw-10)*q,7,4);g.fillStyle=q>.5?'#4fcf9a':q>.25?'#ffd84a':'#ff8cc0';g.fill();
      const pr=Math.min(cw*.2,chh*.28);g.fillStyle='#fff6fb';g.beginPath();g.ellipse(x+pr+8,y+chh*.45,pr*1.05,pr*.85,0,0,7);g.fill();g.strokeStyle='#cfc3e6';g.lineWidth=1.5;g.stroke();
      dish(g,o.r,x+pr+8,y+chh*.43,pr*.8);
      g.fillStyle='#2b1846';g.font=`700 ${Math.max(9,Math.min(13,cw*.1))}px Fredoka,sans-serif`;g.textAlign='left';g.textBaseline='top';
      const nm=R.n.replace('Mochi alla fragola','Mochi fragola');g.fillText(nm,x+pr*2+14,y+6,cw-pr*2-18);
      R.c.forEach((k,j)=>{const ir=Math.min(cw*.075,chh*.13);icon(g,k,1,x+pr*2+14+ir+j*ir*2.3,y+chh*.55,ir,t)});
    });
    const tl=Math.max(0,Math.ceil(K.tl)),mm=Math.floor(tl/60),ss=String(tl%60).padStart(2,'0');
    g.textAlign='right';g.textBaseline='top';g.font=`700 ${Math.max(14,s*.42)}px Fredoka,sans-serif`;g.fillStyle=tl<=20?'#ff8cc0':'#fff6fb';g.fillText(mm+':'+ss,ox+GW*s-4,oy-top*s+s*.12);
    g.fillStyle='#ffd84a';g.fillText(K.sc+' pt',ox+GW*s-4,oy-top*s+s*.62);
    if(K.mt>0&&K.msg){g.globalAlpha=Math.min(1,K.mt);bigText(g,K.msg,W/2,oy+GH*s/2,Math.min(28,W/22),'#ffd84a');g.globalAlpha=1}
  }
}
function ring(g,x,y,r,q,col){g.strokeStyle='rgba(43,24,70,.35)';g.lineWidth=4;g.beginPath();g.arc(x,y,r,0,7);g.stroke();g.strokeStyle=col;g.beginPath();g.arc(x,y,r,-Math.PI/2,-Math.PI/2+q*Math.PI*2);g.stroke()}
