/* ======================================================================================================
   KWHop: hop across candy roads and a milk river. Everybody starts at the bottom of the same field; reach
   the strawberry meadow at the top, come back to the start and go again: first to 3 crossings wins the round.
   Lanes are made from the round seed and move as a pure function of the round clock, so every browser
   sees the same cars and biscuits without sending them. Each browser moves its own mochi (the director
   also moves the bots); players are ghosts to each other.
   Units: x in cells (0..COLS, a mochi stands at a cell centre i+.5), row 0 at the bottom, row ROWS-1 the goal.
   ====================================================================================================== */
const COLS=11,ROWS=13,CROSS=3,HOP=.15,DEAD=.9,HOME=.5,LIMIT=90;
const CARC=[['#ff8cc0','#d1609a'],['#7cc8ff','#3f8fcf'],['#ffd84a','#d9a800'],['#b393ff','#7d5bd6'],['#ff9f6b','#d9733f'],['#6fe0b0','#36a878']];
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const mod=(a,n)=>((a%n)+n)%n;
/* ---- lanes: grass, road (cars kill), river (stand on biscuits or fall in) ---- */
let LN=null,lnSeed=-1;
function lanes(){
  const seed=M.seed||7,rd=M.rd||1;
  if(LN&&lnSeed===seed*100+rd)return LN;
  lnSeed=seed*100+rd;
  const R=rng(seed),sp=1+.12*Math.min(5,rd-1);
  const a=3+Math.floor(R()*2),b=3+Math.floor(R()*2),c=ROWS-2-a-b-2;
  const riverFirst=R()<.35;
  const kinds=[];
  const blk=(k,n)=>{for(let i=0;i<n;i++)kinds.push(k)};
  if(riverFirst){blk('river',b);blk('grass',1);blk('road',a);blk('grass',1);blk('river',c)}
  else{blk('road',a);blk('grass',1);blk('river',b);blk('grass',1);blk('road',c)}
  const L=[{k:'start'}];let dir=R()<.5?1:-1;
  kinds.forEach((k,i)=>{
    if(k==='grass'){L.push({k});return}
    dir=-dir;
    if(k==='road'){const len=R()<.25?2:1,gap=2.4+R()*2.6;
      L.push({k,dir,sp:(1.1+R()*2)*sp,len,per:len+gap,off:R()*10,col:Math.floor(R()*CARC.length)})}
    else{const len=2+Math.floor(R()*3),gap=1.4+R()*1.4;
      L.push({k,dir,sp:(.7+R()*1.1)*sp,len,per:len+gap,off:R()*10})}
  });
  L.push({k:'goal'});
  LN=L;return L;
}
function laneT(){return(performance.now()-runAt)/1000}
/* where along the lane's pattern a point is: 0..per, an object covers 0..len */
function phase(l,x,t){return mod(x-l.off-l.dir*l.sp*t,l.per)}
function onObj(l,x,t,m){const u=phase(l,x,t);return u<l.len+m||u>l.per-m}
/* is a mochi at (row,x) at time t safe? */
function safe(row,x,t){
  const l=lanes()[row];if(!l)return false;
  if(l.k==='road')return!onObj(l,x,t,.32);
  if(l.k==='river')return x>.2&&x<COLS-.2&&onObj(l,x,t,.12);
  return true;
}
const P=new Map();
const inp=[{q:null,h:null,ht:0},{q:null,h:null,ht:0}];
const DIRS={U:[0,1],D:[0,-1],L:[-1,0],R:[1,0]};
function startX(slot){return[2,8,4,6][slot%4]+.5}
function newP(id,i){return{id,slot:i,kind:kindOf(id),x:startX(i),row:0,hop:0,fx:0,fr:0,tx:0,tr:0,dead:0,home:0,cross:0,best:0,ft:0,look:0,sx:startX(i),sr:0,lastT:0,think:0,skill:.6}}
function respawn(p){p.x=startX(p.slot);p.row=0;p.hop=0;p.dead=0;p.home=0}
function tryHop(p,d){
  if(p.hop||p.dead||p.home)return false;
  const[dx,dr]=DIRS[d],nr=p.row+dr;
  if(nr<0||nr>=ROWS)return false;
  let nx=p.x+dx;if(nx<.5||nx>COLS-.5)return false;
  // off the river the mochi lines up with the grid again
  const L=lanes();if(L[nr].k!=='river')nx=clamp(Math.floor(nx)+.5,.5,COLS-.5);
  p.fx=p.x;p.fr=p.row;p.tx=nx;p.tr=nr;p.hop=HOP;p.look=dx;
  if(p.kind==='me')sfx('hop');
  return true;
}
function die(p,why){
  p.dead=DEAD;p.hop=0;
  if(p.kind==='me'){sfx(why==='water'?'splash':'bonk');const[sx,sy]=scr(p.x,p.row);burst(sx,sy,why==='water'?'#bfe8ff':PAL[p.slot%4].b,14,220)}
}
function stepP(p,dt,c,t){
  if(p.dead){p.dead-=dt;if(p.dead<=0)respawn(p);return}
  if(p.home){p.home-=dt;if(p.home<=0)respawn(p);return}
  if(p.hop){p.hop-=dt;
    if(p.hop<=0){p.hop=0;p.x=p.tx;p.row=p.tr;if(p.row>p.best)p.best=p.row;
      if(p.row===ROWS-1){p.cross++;p.home=HOME;if(p.cross>=CROSS&&!p.ft)p.ft=Math.max(1,performance.now()-runAt);
        if(p.kind==='me'){sfx(p.cross>=CROSS?'finish':'home');const[sx,sy]=scr(p.x,p.row);burst(sx,sy,'#ffd84a',18,260)}
        publish(true);return}}
    else return;
  }
  if(c){
    if(c.q){tryHop(p,c.q);c.q=null;c.ht=0}
    else if(c.h){c.ht+=dt;if(c.ht>.2)tryHop(p,c.h)}
  }
  if(p.hop)return;
  const l=lanes()[p.row];
  if(l.k==='river')p.x+=l.dir*l.sp*dt;
  if(!safe(p.row,p.x,t))die(p,l.k==='river'?'water':'car');
}
/* bot: looks a little ahead with the lane clock and picks up, wait, sideways or back, in that order.
   Skill is how long it thinks between hops and how often it hops without looking. */
function botSafe(r,x,t0,win){
  const l=lanes()[r];
  for(let k=0;k<=win/.05;k++){const tt=t0+k*.05,xx=l.k==='river'?x+l.dir*l.sp*(k*.05):x;if(!safe(r,xx,tt))return false}
  return true;
}
function botCtl(p,dt,t){
  if(p.hop||p.dead||p.home)return null;
  p.think-=dt;if(p.think>0)return null;
  p.think=.04+(1-p.skill)*.22+Math.random()*.08;
  const L=lanes(),land=t+HOP;
  const dest=(d)=>{const[dx,dr]=DIRS[d],r=p.row+dr;if(r<0||r>=ROWS)return null;let x=p.x+dx;if(x<.5||x>COLS-.5)return null;if(L[r].k!=='river')x=clamp(Math.floor(x)+.5,.5,COLS-.5);return[r,x]};
  const ok=d=>{const q=dest(d);return q&&botSafe(q[0],q[1],land,.45)};
  if(Math.random()<(1-p.skill)*.04)return{q:'U'};
  if(ok('U'))return{q:'U'};
  const l=L[p.row];
  if(botSafe(p.row,p.x,t,.4)&&!(l.k==='river'&&(p.x<1.2||p.x>COLS-1.2)))return null;
  const side=p.x<COLS/2?['R','L']:['L','R'];
  for(const d of side)if(ok(d))return{q:d};
  if(ok('D'))return{q:'D'};
  return null;
}
function scr(x,row){const v=VIEW;return[v.ox+x*v.s,v.oy+(ROWS-1-row)*v.s+v.s/2]}
const VIEW={s:30,ox:0,oy:0};
const GAME={dbg:{get P(){return P},lanes,safe,get T(){return laneT()}},
  max:4,goal:2,bots:true,local:true,localBots:true,countMs:3000,endMs:2600,
  fill(){return 4},
  blurb:'Salta tra le macchinine di zucchero e i biscotti sul fiume di latte: chi arriva tre volte in cima per primo vince.',
  soloLabel:'Gara contro i bot',hint:'Invio per giocare · frecce o tocchi per saltare',
  pauseText:'Le macchinine si sono fermate al semaforo.',
  mInit(){return{seed:7}},
  reset(){P.clear()},
  roundInit(){M.seed=1+rnd(2147483646)},
  onRound(){P.clear();for(const c of inp){c.q=c.h=null;c.ht=0}M.sl.forEach((id,i)=>{const p=newP(id,i);p.skill=.5+Math.random()*.4;P.set(id,p)})},
  director(){
    const ps=[...P.values()].filter(p=>present(p.id));
    const fin=ps.filter(p=>p.ft>0).sort((a,b)=>a.ft-b.ft);
    if(fin.length)return{win:fin[0].id};
    if(mode==='net'&&!M.sl.some(id=>present(id)&&!id.startsWith('bot')))return{win:null,final:true,champ:'none'};
    if(laneT()>LIMIT){const top=Math.max(0,...ps.map(p=>p.cross)),lead=ps.filter(p=>p.cross===top);return{win:top&&lead.length===1?lead[0].id:null}}
    return null;
  },
  update(dt,run){
    const t=laneT();
    for(const p of P.values()){
      if(p.kind==='remote'){p.sx+=(p.x-p.sx)*Math.min(1,dt*14);p.sr+=(p.row-p.sr)*Math.min(1,dt*14);continue}
      let c=null;
      if(run&&!p.ft){if(p.kind==='bot')c=botCtl(p,dt,t);else c=inp[localIds.indexOf(p.id)]||inp[0]}
      if(run||p.dead||p.hop||p.home)stepP(p,dt,c,t);
    }
  },
  draw(g,t){
    const s=Math.floor(Math.min((W-16)/COLS,(H-40)/ROWS));VIEW.s=s;VIEW.ox=(W-COLS*s)/2;VIEW.oy=(H-ROWS*s)/2+12;
    const T=M.sl.length?laneT():t,L=lanes(),ox=VIEW.ox,oy=VIEW.oy,FW=COLS*s;
    g.fillStyle='#2b1846';g.fillRect(0,0,W,H);
    g.save();rr(g,ox,oy,FW,ROWS*s,14);g.clip();
    L.forEach((l,r)=>{const y=oy+(ROWS-1-r)*s;
      if(l.k==='road'){g.fillStyle='#5b3f86';g.fillRect(ox,y,FW,s);g.fillStyle='rgba(255,246,251,.35)';for(let x=0;x<COLS;x++)g.fillRect(ox+x*s+s*.3,y+s-2,s*.4,2)}
      else if(l.k==='river'){g.fillStyle='#8fd3ff';g.fillRect(ox,y,FW,s);g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=2;g.beginPath();for(let x=0;x<COLS;x++){const xx=ox+((x*s+t*20*l.dir)%FW+FW)%FW;g.moveTo(xx,y+s*.5);g.quadraticCurveTo(xx+s*.15,y+s*.35,xx+s*.3,y+s*.5)}g.stroke()}
      else if(l.k==='goal'){g.fillStyle='#ffe3ef';g.fillRect(ox,y,FW,s);for(let x=0;x<COLS;x++){g.fillStyle=x%2?'#ff8cc0':'#ffb3d4';heart(g,ox+x*s+s/2,y+s*.55,s*.16)}}
      else{g.fillStyle=r%2?'#bff2dc':'#a8ecd0';g.fillRect(ox,y,FW,s);g.fillStyle='rgba(54,168,120,.35)';for(let x=0;x<COLS;x++){const h=((x*7+r*13)%5)/5;g.beginPath();g.arc(ox+x*s+s*(.2+h*.6),y+s*(.3+((x+r)%3)*.2),s*.05,0,7);g.fill()}}
      // moving things: draw every copy of the pattern that shows
      if(l.k==='road'||l.k==='river'){
        const base=l.off+l.dir*l.sp*T,k0=Math.floor((-l.len-base)/l.per)-1,k1=Math.ceil((COLS-base)/l.per)+1;
        for(let k=k0;k<=k1;k++){const x0=base+k*l.per;if(x0>COLS||x0+l.len<0)continue;
          if(l.k==='road')drawCar(g,ox+x0*s,y,l.len*s,s,CARC[l.col],l.dir,t);else drawBiscuit(g,ox+x0*s,y,l.len*s,s)}
      }
    });
    g.restore();
    rr(g,ox-3,oy-3,FW+6,ROWS*s+6,16);g.strokeStyle='#4a2e75';g.lineWidth=5;g.stroke();
    // mochi: the others first, as ghosts; my own on top
    const all=[...P.values()].sort((a,b)=>(localIds.includes(a.id))-(localIds.includes(b.id)));
    for(const p of all)drawHopper(g,p,s,t,localIds.includes(p.id)||!localIds.length?1:.5);
    if(!M.sl.length){bigText(g,'KWHop',W/2,oy+s*3.5,Math.min(64,s*1.8),'#ffd84a');return}
    // crossings and clock
    const left=Math.max(0,Math.ceil(LIMIT-T));
    if(M.ph==='run'&&T>0){g.font=`700 ${Math.max(14,s*.5)}px Fredoka,sans-serif`;g.textAlign='right';g.textBaseline='middle';g.fillStyle=left<=10?'#ffd84a':'#d9c8ff';g.fillText('⏱ '+left,ox+FW,oy-14)}
    g.textAlign='left';g.textBaseline='middle';let xx=ox;
    for(const id of M.sl){const p=P.get(id);if(!p)continue;g.fillStyle=PAL[p.slot%4].b;g.beginPath();g.arc(xx+7,oy-14,6,0,7);g.fill();g.fillStyle='#fff6fb';g.font=`700 ${Math.max(13,s*.45)}px Fredoka,sans-serif`;const tx=p.cross+'/'+CROSS;g.fillText(tx,xx+16,oy-14);xx+=26+g.measureText(tx).width}
    for(const id of localIds){const p=P.get(id);if(p&&p.ft){const[sx,sy]=scr(p.sx,p.sr);bigText(g,'Arrivato!',sx,sy-s,Math.max(16,s*.7),'#ffd84a')}}
  },
  mine(){return[...P.values()].filter(p=>p.kind!=='remote').map(p=>{const h=p.hop>0,x=h?p.tx:p.x,r=h?p.tr:p.row;return{i:p.id,r:M.rd,x:Math.round(x*100)/100,w:r,d:p.dead>0?1:0,c:p.cross,b:p.best,ft:Math.round(p.ft),lk:p.look}})},
  apply(e){
    const p=P.get(e.i);if(!p||p.kind!=='remote'||e.r!==M.rd)return;
    p.lastT=performance.now();p.x=num(e.x,0,COLS,p.x);p.row=num(e.w,0,ROWS-1,p.row)|0;p.dead=e.d?1:0;
    p.cross=num(e.c,0,CROSS,0)|0;p.best=num(e.b,0,ROWS-1,0)|0;p.ft=num(e.ft,0,1e8,0);p.look=e.lk<0?-1:e.lk>0?1:0;
    if(Math.abs(p.sr-p.row)>2){p.sx=p.x;p.sr=p.row}
  },
  adopt(m){M.seed=num(m.seed,1,2147483647,7)|0},
  hostChange(h){for(const p of P.values())if(String(p.id).startsWith('bot')){p.kind=kindOf(p.id);p.sx=p.x;p.sr=p.row;p.hop=0;p.home=0;if(p.skill==null)p.skill=.6}},
  scoreText(id){const s=M.sc[id]||0,p=P.get(id);return(p?p.cross+'/'+CROSS+' ':'')+'★'.repeat(s)+'☆'.repeat(Math.max(0,GAME.goal-s))},
  roundLine(){return M.rd?'Round '+M.rd+' · '+CROSS+' traversate · vince chi fa '+GAME.goal+' round':'Primo a '+CROSS+' traversate. Vince chi fa '+GAME.goal+' round.'},
  key(e,down){
    const L=mode==='local';
    const map=L?{KeyW:[0,'U'],KeyS:[0,'D'],KeyA:[0,'L'],KeyD:[0,'R'],ArrowUp:[1,'U'],ArrowDown:[1,'D'],ArrowLeft:[1,'L'],ArrowRight:[1,'R']}
               :{ArrowUp:[0,'U'],KeyW:[0,'U'],Space:[0,'U'],ArrowDown:[0,'D'],KeyS:[0,'D'],ArrowLeft:[0,'L'],KeyA:[0,'L'],ArrowRight:[0,'R'],KeyD:[0,'R']};
    const k=map[e.code];if(!k)return false;
    const c=inp[k[0]];
    if(down){if(!e.repeat){c.q=k[1];c.h=k[1];c.ht=0}}
    else if(c.h===k[1]){c.h=null;c.ht=0}
    return true;
  },
  blur(){for(const c of inp){c.q=c.h=null;c.ht=0}},
  pad(a,down){const c=inp[0];if(down){c.q=a;c.h=a;c.ht=0}else if(c.h===a){c.h=null;c.ht=0}},
  // swipe on the field, or tap on a side of your mochi
  pointer(type,x,y,e){
    if(type==='pointerdown'){this._pd={x,y};return}
    if(type!=='pointerup'||!this._pd)return;
    const d=this._pd;this._pd=null;const p=P.get(localIds[0]);if(!p)return;
    let dx=x-d.x,dy=y-d.y;
    if(Math.hypot(dx,dy)<18){const[sx,sy]=scr(p.x,p.row);dx=x-sx;dy=y-sy}
    inp[0].q=Math.abs(dx)>Math.abs(dy)?(dx>0?'R':'L'):(dy<0?'U':'D');
  },
  sfx(k,a){
    if(k==='hop')tone(520,.07,'square',.025,0,1.5);
    else if(k==='bonk')tone(200,.25,'sawtooth',.04,0,.4);
    else if(k==='splash')tone(900,.3,'triangle',.04,0,.25);
    else if(k==='home')[659,784,988].forEach((f,i)=>tone(f,.1,'triangle',.05,i*.06));
    else if(k==='finish')[523,659,784,1047,1319].forEach((f,i)=>tone(f,.12,'triangle',.05,i*.08));
  }
};
function drawCar(g,x,y,w,s,C,dir,t){
  const h=s*.62,top=y+(s-h)/2+1;
  g.fillStyle='rgba(43,24,70,.25)';rr(g,x+3,top+h-3,w-6,6,3);g.fill();
  g.fillStyle=C[0];rr(g,x+2,top,w-4,h,h*.42);g.fill();g.strokeStyle='#2b1846';g.lineWidth=Math.max(1,s*.05);g.stroke();
  // window and a little face looking where it goes
  const fx=dir>0?x+w-s*.42:x+s*.42;
  g.fillStyle='#e8f6ff';rr(g,fx-s*.2,top+h*.14,s*.4,h*.4,5);g.fill();
  face(g,fx+dir*s*.03,top+h*.66,s*.28,0,dir);
  g.fillStyle='#2b1846';for(const wx of[x+s*.3,x+w-s*.3]){g.beginPath();g.arc(wx,top+h,s*.11,0,7);g.fill()}
}
function drawBiscuit(g,x,y,w,s){
  const h=s*.7,top=y+(s-h)/2;
  g.fillStyle='rgba(43,24,70,.18)';rr(g,x+2,top+4,w-4,h,h*.3);g.fill();
  g.fillStyle='#f2c27b';rr(g,x+2,top,w-4,h,h*.3);g.fill();g.strokeStyle='#b07a3a';g.lineWidth=2;g.stroke();
  g.fillStyle='#b07a3a';for(let i=0;i<Math.floor(w/s)*2;i++){g.beginPath();g.arc(x+s*.3+i*s*.5,top+h*(i%2?.35:.65),s*.05,0,7);g.fill()}
}
function drawHopper(g,p,s,t,alpha){
  let x,row,lift=0;
  if(p.kind==='remote'){x=p.sx;row=p.sr}
  else if(p.hop>0){const k=1-p.hop/HOP;x=p.fx+(p.tx-p.fx)*k;row=p.fr+(p.tr-p.fr)*k;lift=Math.sin(k*Math.PI)*s*.35}
  else{x=p.x;row=p.row}
  if(p.kind!=='remote'){p.sx=x;p.sr=row}
  const[sx,sy0]=scr(x,row),C=PAL[p.slot%4],r=s*.34,sy=sy0-lift;
  g.save();g.globalAlpha=alpha*(p.dead?.6:1);
  g.fillStyle='rgba(43,24,70,.25)';g.beginPath();g.ellipse(sx,sy0+r*.8,r*.9,r*.25,0,0,7);g.fill();
  const sq=p.hop>0?1.12:1;
  const gr=g.createLinearGradient(0,sy-r,0,sy+r);gr.addColorStop(0,C.l);gr.addColorStop(.6,C.b);gr.addColorStop(1,C.d);
  g.fillStyle=gr;g.beginPath();g.ellipse(sx,sy,r/sq,r*sq*.92,0,0,7);g.fill();g.strokeStyle='#2b1846';g.lineWidth=Math.max(1,s*.05);g.stroke();
  face(g,sx,sy-r*.05,r*.8,p.dead?2:p.home?1:0,p.look);
  g.restore();
}
