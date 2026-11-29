/* ======================================================================================================
   KWPool: 8-ball with mochi balls. Strawberries (1-7) against blueberries (9-15), then the liquorice 8.
   Turn based. The shot is simulated with a fixed step; online the shooter sends the shot and its result,
   the host makes it the match state and the others replay it, then snap to the final positions.
   ====================================================================================================== */
const TL=1000,TWD=500,BR=12.5,MU=190,HS=1/240,VMAXS=1700;
const POCK=[[-6,-6,27],[TL/2,-14,24],[TL+6,-6,27],[-6,TWD+6,27],[TL/2,TWD+14,24],[TL+6,TWD+6,27]];
const CM=30,SM=24;
const BCOL=i=>i===0?{b:'#fff6fb',d:'#cfc3e6',l:'#ffffff'}:i===8?{b:'#3d2563',d:'#1d1238',l:'#6b4aa3'}:i<8?{b:'#ff8cc0',d:'#d1609a',l:'#ffd6ea'}:{b:'#7cc8ff',d:'#3f8fcf',l:'#d8efff'};
const grpOf=i=>i===0?'c':i===8?'8':i<8?'p':'b';
const GNAME={p:'Fragole',b:'Mirtilli'};
function rack(){
  const b=[[TL*.25,TWD/2,1]];const order=[1,9,2,10,8,3,11,4,12,5,13,6,14,7,15],fx_=TL*.7;let k=0;
  const pos=[];for(let row=0;row<5;row++)for(let j=0;j<=row;j++)pos.push([fx_+row*BR*1.75,TWD/2+(j-row/2)*BR*2.02]);
  // 8 in the middle of the third row, a corner of each colour at the back
  const ids=[1,9,2,10,8,11,3,12,4,13,5,14,6,15,7];
  const out=[];out[0]=b[0];pos.forEach((p,i)=>{out[ids[i]]=[p[0],p[1],1]});return out;
}
function cloneB(b){return b.map(a=>a.slice())}
/* ---- physics: x,y,vx,vy,on per ball; returns events of the whole shot ---- */
function simInit(b){return b.map(a=>({x:a[0],y:a[1],vx:0,vy:0,on:!!a[2]}))}
function simShot(S,ang,pow){S[0].vx=Math.cos(ang)*pow*VMAXS;S[0].vy=Math.sin(ang)*pow*VMAXS;return{first:-1,pot:[],cush:0,t:0}}
function moving(S){for(const s of S)if(s.on&&(s.vx||s.vy))return true;return false}
function stepSim(S,ev){
  const n=S.length;
  for(const s of S){if(!s.on)continue;const v=Math.hypot(s.vx,s.vy);if(v>0){const nv=Math.max(0,v-MU*HS);if(nv<4){s.vx=s.vy=0}else{s.vx*=nv/v;s.vy*=nv/v}}s.x+=s.vx*HS;s.y+=s.vy*HS}
  for(let i=0;i<n;i++){const a=S[i];if(!a.on)continue;
    for(let j=i+1;j<n;j++){const b=S[j];if(!b.on)continue;const dx=b.x-a.x,dy=b.y-a.y,d2=dx*dx+dy*dy;if(d2>=4*BR*BR)continue;
      const d=Math.sqrt(d2)||.01,nx=dx/d,ny=dy/d,ov=2*BR-d;a.x-=nx*ov/2;a.y-=ny*ov/2;b.x+=nx*ov/2;b.y+=ny*ov/2;
      const rv=(b.vx-a.vx)*nx+(b.vy-a.vy)*ny;if(rv<0){const J=-rv*.96;a.vx-=nx*J;a.vy-=ny*J;b.vx+=nx*J;b.vy+=ny*J;
        if(ev&&ev.first<0&&(i===0||j===0))ev.first=i===0?j:i;if(ev)ev.hits=(ev.hits||0)+1}}
    // cushions, open at the pocket mouths
    const inCx=a.x<CM||a.x>TL-CM,inS=Math.abs(a.x-TL/2)<SM,inCy=a.y<CM||a.y>TWD-CM;
    if(a.y<BR&&!inCx&&!inS){a.y=BR;if(a.vy<0){a.vy=-a.vy*.78;a.vx*=.97;if(ev)ev.cush++}}
    if(a.y>TWD-BR&&!inCx&&!inS){a.y=TWD-BR;if(a.vy>0){a.vy=-a.vy*.78;a.vx*=.97;if(ev)ev.cush++}}
    if(a.x<BR&&!inCy){a.x=BR;if(a.vx<0){a.vx=-a.vx*.78;a.vy*=.97;if(ev)ev.cush++}}
    if(a.x>TL-BR&&!inCy){a.x=TL-BR;if(a.vx>0){a.vx=-a.vx*.78;a.vy*=.97;if(ev)ev.cush++}}
    // a ball that dies in the mouth, past the rail line, drops in
    const hang=(a.x<0||a.x>TL||a.y<0||a.y>TWD)&&a.vx*a.vx+a.vy*a.vy<1600;
    for(const[px,py,pr]of POCK)if(hang?(a.x-px)**2+(a.y-py)**2<(pr+BR*2)**2:(a.x-px)**2+(a.y-py)**2<pr*pr){a.on=false;a.vx=a.vy=0;if(ev)ev.pot.push(i);break}
    // the jaws: a ball in a mouth that misses the pocket stays on the table
    if(a.on){if(a.x<-BR){a.x=-BR;a.vx=Math.abs(a.vx)*.5}if(a.x>TL+BR){a.x=TL+BR;a.vx=-Math.abs(a.vx)*.5}if(a.y<-BR){a.y=-BR;a.vy=Math.abs(a.vy)*.5}if(a.y>TWD+BR){a.y=TWD+BR;a.vy=-Math.abs(a.vy)*.5}}
  }
  if(ev)ev.t+=HS;
}
function runShot(b,ang,pow){const S=simInit(b),ev=simShot(S,ang,pow);let k=0;while(moving(S)&&k<240*14){stepSim(S,ev);k++}return{S,ev}}
/* ---- rules (shooter slot s) ---- */
function rules(tb,s,ev,S){
  const g=tb.g.slice(),mine=g[s],opp=1-s,potG=ev.pot.map(grpOf),cueIn=ev.pot.includes(0),eight=ev.pot.includes(8),fst=ev.first>=0?grpOf(ev.first):'';
  let left=0;if(mine)for(let i=1;i<16;i++)if(grpOf(i)===mine&&tb.b[i][2])left++;
  const onEight=!!mine&&left===0;
  // open table: anything but the 8 (after the break); with a group: your own, or the 8 once yours are gone
  const foul=cueIn||ev.first<0||(mine?(onEight?fst!=='8':fst!==mine):(fst==='8'&&tb.n>0));
  const nt={b:S.map((a,i)=>[Math.round(a.x*10)/10,Math.round(a.y*10)/10,a.on?1:0]),t:s,g,h:0,n:tb.n+1,w:-1,m:''};
  if(eight){
    if(tb.n===0){let x=TL*.7+BR*3.5;const free=x_=>nt.b.every((b,i)=>i===8||!b[2]||Math.hypot(b[0]-x_,b[1]-TWD/2)>BR*2+1);while(!free(x)&&x<TL-BR*2)x+=BR;nt.b[8]=[x,TWD/2,1];nt.m='8sp'}
    else{const ok=!foul&&onEight;nt.w=ok?s:opp;nt.m=ok?'8ok':'8ko';return nt}
  }
  if(!mine&&!foul){const fp=potG.find(x=>x==='p'||x==='b');if(fp){g[s]=fp;g[opp]=fp==='p'?'b':'p';nt.m='grp'}}
  const myNow=g[s],potMine=myNow?potG.includes(myNow):potG.some(x=>x==='p'||x==='b');
  if(cueIn)nt.b[0]=[TL*.25,TWD/2,1];
  if(foul){nt.t=opp;nt.h=1;nt.m=nt.m==='8sp'?nt.m:(cueIn?'cue':ev.first<0?'miss':'wrong')}
  else if(potMine){nt.t=s;nt.m=nt.m||'again'}
  else{nt.t=opp;nt.m=nt.m||'pass'}
  return nt;
}
/* ---- local state ---- */
let anim=null,lastShot=0,aim={a:Math.PI,p:.55,placing:false},drag=null,place=null;
const keys={L:0,R:0,U:0,D:0,slow:0};
function tb(){return M.tb}
// the cue ball as I see it: with ball in hand my own placement wins over what the host sends
function cueXY(){const t=tb();return place&&t&&t.h&&place.n===t.n?[place.x,place.y]:t?[t.b[0][0],t.b[0][1]]:[0,0]}
function withCue(b,c){const bb=cloneB(b);bb[0]=[c[0],c[1],1];return bb}
function myTurn(){const t=tb();if(!t||M.ph!=='run'||anim||t.w>=0)return null;const id=M.sl[t.t];return localIds.includes(id)?id:null}
function startAnim(b,cx_,cy_,a,p,n,after){const bb=cloneB(b);bb[0]=[cx_,cy_,1];const S=simInit(bb),ev=simShot(S,a,p);anim={S,ev,acc:0,n,after};lastShot=n;sfx('cue',p)}
function shoot(){
  const id=myTurn();if(!id||aim.placing)return;
  const t=tb(),s=t.t,b0=cueXY(),a=aim.a,p=clamp(aim.p,.05,1),bb=withCue(t.b,b0);
  const{S,ev}=runShot(bb,a,p),nt=rules({...t,b:bb},s,ev,S);place=null;
  if(director()){M.shot={n:nt.n,s,a,p,cx:b0[0],cy:b0[1],init:bb};M.tb=nt;startAnim(bb,b0[0],b0[1],a,p,nt.n);publish(true)}
  else{myShot={i:id,r:M.rd,n:nt.n,a,p,cx:b0[0],cy:b0[1],tb:nt};startAnim(bb,b0[0],b0[1],a,p,nt.n);publish(true)}
}
let myShot=null;
/* ---- bot: ghost-ball aims at every own ball and pocket, simulate the best few, keep the one that pots and stays legal ---- */
function botPlan(b,ts,quick){
  const t=tb(),s=t.t,mine=t.g[s],c=b[0];
  let left=0;for(let i=1;i<16;i++)if(b[i][2]&&grpOf(i)===mine)left++;
  const tg=[];for(let i=1;i<16;i++){if(!b[i][2])continue;const gg=grpOf(i);if(mine?(left===0?gg==='8':gg===mine):(gg!=='8'))tg.push(i)}
  const cand=[];
  for(const i of tg)for(const[px,py]of POCK){const dx=px-b[i][0],dy=py-b[i][1],dl=Math.hypot(dx,dy),gx=b[i][0]-dx/dl*BR*2,gy=b[i][1]-dy/dl*BR*2,ax=gx-c[0],ay=gy-c[1],al=Math.hypot(ax,ay);
    const cut=Math.acos(clamp((ax*dx+ay*dy)/(al*dl),-1,1));if(cut>1.25)continue;
    cand.push({a:Math.atan2(ay,ax),p:clamp(.25+(al+dl)/2200+cut*.15,.2,.95),sc:-cut*2-(al+dl)/800})}
  cand.sort((x,y)=>y.sc-x.sc);
  let best=null;const tt={...t,b};
  for(const cd of cand.slice(0,quick?5:14)){for(const dp of quick?[0,.12]:[0,.12,-.08]){const p=clamp(cd.p+dp,.15,1),{S,ev}=runShot(b,cd.a,p),nt=rules(tt,s,ev,S);
    const sc=(nt.t===s&&!nt.h?100:0)+(nt.w===s?1000:nt.w>=0?-1000:0)-(nt.h?60:0)+cd.sc;if(!best||sc>best.sc)best={a:cd.a,p,sc}}}
  if(!best||best.sc<-50){// safety: hit the nearest legal ball softly
    let nb=null,nd=1e9;for(const i of tg){const d=Math.hypot(b[i][0]-c[0],b[i][1]-c[1]);if(d<nd){nd=d;nb=i}}
    if(nb!=null)best={a:Math.atan2(b[nb][1]-c[1],b[nb][0]-c[0]),p:.4,sc:-40}}
  return best||{a:Math.random()*7,p:.5,sc:-99};
}
function botShot(){
  const t=tb();let b=t.b,best=null,cue=null;
  if(t.h){// ball in hand: try straight-in spots behind its balls
    const s=t.t,mine=t.g[s];let left=0;for(let i=1;i<16;i++)if(b[i][2]&&grpOf(i)===mine)left++;
    const spots=[];
    for(let i=1;i<16;i++){if(!b[i][2])continue;const gg=grpOf(i);if(!(mine?(left===0?gg==='8':gg===mine):gg!=='8'))continue;
      for(const[px,py]of POCK){const dx=px-b[i][0],dy=py-b[i][1],dl=Math.hypot(dx,dy);for(const d of[80,150]){const x=b[i][0]-dx/dl*(BR*2+d),y=b[i][1]-dy/dl*(BR*2+d);
        if(x<BR+2||x>TL-BR-2||y<BR+2||y>TWD-BR-2)continue;if(b.some((q,k)=>k&&q[2]&&Math.hypot(q[0]-x,q[1]-y)<BR*2+2))continue;spots.push({x,y,sc:-dl/400-d/300})}}}
    spots.sort((u,v)=>v.sc-u.sc);
    for(const sp of spots.slice(0,6)){const bb=withCue(b,[sp.x,sp.y]),pl=botPlan(bb,0,true);if(!best||pl.sc>best.sc){best=pl;cue=[sp.x,sp.y]}}
    if(cue)b=withCue(b,cue);
  }
  if(!cue)best=botPlan(b);
  const err=(1-bskill)*.1;return{a:best.a+(Math.random()-.5)*err,p:clamp(best.p*(1+(Math.random()-.5)*(1-bskill)*.3),.1,1),cue};
}
let bskill=.8,botT=0;
function placeCue(x,y){
  const t=tb();x=clamp(x,BR+1,TL-BR-1);y=clamp(y,BR+1,TWD-BR-1);
  for(let i=1;i<16;i++)if(t.b[i][2]&&Math.hypot(t.b[i][0]-x,t.b[i][1]-y)<BR*2+1)return false;
  place={x,y,n:t.n};return true;
}
let V={ox:0,oy:0,s:1};
const MSG={grp:'Gruppo scelto',again:'Tocca ancora',pass:'Cambio turno',cue:'Fallo: bilia bianca in buca',miss:'Fallo: nessuna bilia colpita',wrong:'Fallo: prima bilia sbagliata','8sp':'Il nero torna al suo posto','8ok':'Nero in buca!','8ko':'Nero in buca troppo presto'};
const GAME={dbg:{get anim(){return anim},rules,runShot,rack,botShot,botPlan,cueXY,placeCue,shoot,aim:()=>aim,set skill(v){bskill=v}},
  max:2,goal:1,bots:true,local:true,localBots:false,countMs:1200,endMs:2600,pubMs:90,noRoundScore:false,
  fill(){return 2},minNet:2,
  blurb:'Biliardo con le bilie mochi: Fragole contro Mirtilli, e per ultimo la Liquirizia. Chi la manda in buca al momento giusto vince.',
  soloLabel:'Sfida un bot',hint:'Invio per giocare · trascina indietro dalla bilia per tirare, come una fionda',
  pauseText:'Le bilie aspettano ferme sul panno.',
  mInit(){return{tb:null,shot:null}},
  reset(){anim=null;lastShot=0;myShot=null;place=null;aim={a:Math.PI,p:.55,placing:false}},
  roundInit(){bskill=.5+Math.random()*.3;M.tb={b:rack(),t:0,g:['',''],h:0,n:0,w:-1,m:''};M.shot=null},
  onRound(){anim=null;lastShot=M.tb?M.tb.n:0;myShot=null;place=null;aim={a:0,p:.75,placing:false};botT=1.2},
  director(){const t=tb();if(t&&t.w>=0&&!anim)return{win:M.sl[t.w]};if(mode==='net'&&!M.sl.some(id=>present(id)&&!id.startsWith('bot')))return{win:null,final:true,champ:'none'};return null},
  update(dt,run){
    if(anim){anim.acc+=Math.min(dt,.05);let k=0;while(anim.acc>=HS&&k<200){stepSim(anim.S,anim.ev);anim.acc-=HS;k++;for(const i of anim.ev.pot.slice(anim.potSeen||0)){sfx('pot');const p=anim.S[i];burst(V.ox+p.x*V.s,V.oy+p.y*V.s,BCOL(i).b,10,180)}anim.potSeen=anim.ev.pot.length}
      if((anim.ev.hits||0)>(anim.hitSeen||0)){sfx('click');anim.hitSeen=anim.ev.hits}
      if(!moving(anim.S)){anim=null;myShot=null;const t=tb();if(t&&t.m)note2(MSG[t.m]||'')}}
    const t=tb();if(!t||!run)return;
    // replay a shot made by someone else
    if(M.shot&&M.shot.n>lastShot&&!anim){const sh=M.shot;startAnim(sh.init,sh.cx,sh.cy,sh.a,sh.p,sh.n)}
    if(anim||t.w>=0)return;
    const id=M.sl[t.t];
    if(id&&id.startsWith('bot')&&director()){botT-=dt;if(botT<=0){botT=1.4;aimFromBot(botShot())}}
    if(myTurn()){
      const r=(keys.slow?.35:1.4)*dt;if(keys.L)aim.a-=r;if(keys.R)aim.a+=r;if(keys.U)aim.p=clamp(aim.p+dt*.6,.05,1);if(keys.D)aim.p=clamp(aim.p-dt*.6,.05,1)}
  },
  draw(g,t){drawTable(g,t)},
  mine(){return myShot?[myShot]:[]},
  apply(e,pid){
    // the host takes a shot from the player whose turn it is
    if(!director()||mode!=='net'||e.r!==M.rd)return;const t=tb();if(!t||t.w>=0)return;
    if(e.i!==M.sl[t.t]||e.i!==pid||e.n!==t.n+1)return;
    const nt=validTb(e.tb);if(!nt)return;
    const cx_=t.h?num(e.cx,BR,TL-BR,t.b[0][0]):t.b[0][0],cy_=t.h?num(e.cy,BR,TWD-BR,t.b[0][1]):t.b[0][1];
    M.shot={n:nt.n,s:t.t,a:num(e.a,-10,10,0),p:num(e.p,0,1,.5),cx:cx_,cy:cy_,init:withCue(t.b,[cx_,cy_])};M.tb=nt;publish(true);
  },
  adopt(m,old){
    const nt=validTb(m.tb);M.tb=nt||(old&&old.tb)||null;
    const sh=m.shot;if(sh&&typeof sh==='object'&&Array.isArray(sh.init)){const init=validTb({b:sh.init,t:0,g:['',''],n:0,w:-1});M.shot=init?{n:num(sh.n,0,1e6,0)|0,s:num(sh.s,0,1,0)|0,a:num(sh.a,-10,10,0),p:num(sh.p,0,1,.5),cx:num(sh.cx,-20,TL+20,0),cy:num(sh.cy,-20,TWD+20,0),init:init.b}:null}else M.shot=null;
    // my own shot is already playing: do not replay it
    if(M.shot&&anim&&anim.n===M.shot.n)lastShot=M.shot.n;
    if(M.shot&&myShot&&M.shot.n>=myShot.n){lastShot=Math.max(lastShot,M.shot.n);myShot=null}
  },
  scoreText(id){const t=tb(),s=M.sl.indexOf(id);if(!t||s<0)return'';const gg=t.g[s];if(!gg)return'—';let n=0;for(let i=1;i<16;i++)if(grpOf(i)===gg&&t.b[i][2])n++;return GNAME[gg]+' '+n},
  roundLine(){const t=tb();if(!t||!M.sl.length)return'Fragole contro Mirtilli, poi il nero.';return t.w>=0?'':'Tocca a '+who(M.sl[t.t])+(t.h?' · bilia in mano':'')},
  key(e,down){
    const map={ArrowLeft:'L',KeyA:'L',ArrowRight:'R',KeyD:'R',ArrowUp:'U',KeyW:'U',ArrowDown:'D',KeyS:'D',ShiftLeft:'slow',ShiftRight:'slow'};
    const k=map[e.code];
    if(k){const t=tb();if(down&&aim.placing&&t&&myTurn()){const st=e.shiftKey?3:12;const dx=k==='L'?-st:k==='R'?st:0,dy=k==='U'?-st:k==='D'?st:0;if(dx||dy){const c=cueXY();placeCue(c[0]+dx,c[1]+dy)}return true}keys[k]=down?1:0;return true}
    if((e.code==='Space'||e.code==='Enter')&&down&&!e.repeat){if(aim.placing){aim.placing=false;return true}shoot();return true}
    if(e.code==='KeyH'&&down){const t=tb();if(t&&t.h&&myTurn())aim.placing=true;return true}
    return false;
  },
  blur(){for(const k in keys)keys[k]=0;drag=null},
  pad(a,down){if(a==='S'){if(down){if(aim.placing)aim.placing=false;else shoot()}}else keys[a]=down?1:0},
  pointer(type,x,y){
    const t=tb();if(!t||!myTurn())return;const wx=(x-V.ox)/V.s,wy=(y-V.oy)/V.s,c=cueXY();
    if(type==='pointerdown'){
      if(t.h&&(aim.placing||Math.hypot(wx-c[0],wy-c[1])<BR*2.5)){aim.placing=true;placeCue(wx,wy);drag={place:true};return}
      drag={x,y,moved:false};
    }else if(type==='pointermove'){
      if(drag&&drag.place){placeCue(wx,wy);return}
      if(drag){const dx=drag.x-x,dy=drag.y-y,l=Math.hypot(dx,dy);if(l>10){drag.moved=true;aim.a=Math.atan2(dy,dx);aim.p=clamp(l/(V.s*320),.05,1)}}
      else if(!coarse)aim.a=Math.atan2(wy-c[1],wx-c[0]);
    }else if(type==='pointerup'){
      if(drag&&drag.place){drag=null;aim.placing=false;return}
      if(drag&&drag.moved)shoot();else if(drag)aim.a=Math.atan2(wy-c[1],wx-c[0]);
      drag=null;
    }else drag=null;
  },
  sfx(k,a){
    if(k==='cue')tone(160+(a||.5)*120,.08,'triangle',.08,0,.5);
    else if(k==='click')tone(900+Math.random()*300,.03,'square',.025);
    else if(k==='pot')[392,523].forEach((f,i)=>tone(f,.12,'triangle',.05,i*.06));
  }
};
function aimFromBot(sh){const t=tb();const s=t.t,b0=sh.cue||t.b[0],bb=withCue(t.b,b0);const{S,ev}=runShot(bb,sh.a,sh.p),nt=rules({...t,b:bb},s,ev,S);M.shot={n:nt.n,s,a:sh.a,p:sh.p,cx:b0[0],cy:b0[1],init:bb};M.tb=nt;startAnim(bb,b0[0],b0[1],sh.a,sh.p,nt.n);publish(true)}
function validTb(x){
  if(!x||typeof x!=='object'||!Array.isArray(x.b)||x.b.length!==16)return null;
  const b=x.b.map(a=>Array.isArray(a)?[num(a[0],-40,TL+40,0),num(a[1],-40,TWD+40,0),a[2]?1:0]:[0,0,0]);
  const g=Array.isArray(x.g)?x.g.slice(0,2).map(v=>v==='p'||v==='b'?v:''):['',''];while(g.length<2)g.push('');
  return{b,t:num(x.t,0,1,0)|0,g,h:x.h?1:0,n:num(x.n,0,1e6,0)|0,w:x.w===0||x.w===1?x.w:-1,m:typeof x.m==='string'&&MSG[x.m]?x.m:''};
}
function who(id){const n=nameOf(id);return n==='Tu'||(mode!=='local'&&localIds.includes(id))?'te':n}
let noteMsg='',noteT=0;function note2(s){noteMsg=s;noteT=performance.now()}
function drawBall(g,x,y,r,i,t){
  const C=BCOL(i),gr=g.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r);gr.addColorStop(0,C.l);gr.addColorStop(.6,C.b);gr.addColorStop(1,C.d);
  g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.strokeStyle='rgba(43,24,70,.6)';g.lineWidth=Math.max(1,r*.08);g.stroke();
  if(i===8){g.fillStyle='#fff6fb';g.beginPath();g.arc(x,y+r*.05,r*.42,0,7);g.fill();g.fillStyle='#2b1846';g.font=`700 ${r*.62}px Fredoka,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('8',x,y+r*.08)}
  else face(g,x,y+r*.08,r*.62,((t+i*.7)%4.6)<.12?1:0);
}
function drawTable(g,t){
  const pad=40,s=Math.min((W-pad*2)/(TL+80),(H-pad*2)/(TWD+80)),ox=(W-TL*s)/2,oy=(H-TWD*s)/2+10;V={ox,oy,s};
  const X=x=>ox+x*s,Y=y=>oy+y*s;
  rr(g,X(-44),Y(-44),(TL+88)*s,(TWD+88)*s,30*s);g.fillStyle='#ff8cc0';g.fill();
  rr(g,X(-36),Y(-36),(TL+72)*s,(TWD+72)*s,24*s);g.fillStyle='#d1609a';g.fill();
  for(const[px,py]of[[TL*.25,-24],[TL*.75,-24],[TL*.25,TWD+24],[TL*.75,TWD+24],[-24,TWD/2],[TL+24,TWD/2]]){g.fillStyle='#fff6fb';g.beginPath();g.arc(X(px),Y(py),3.5*s,0,7);g.fill()}
  rr(g,X(-14),Y(-14),(TL+28)*s,(TWD+28)*s,14*s);g.fillStyle='#4fcf9a';g.fill();
  rr(g,X(0),Y(0),TL*s,TWD*s,8*s);g.fillStyle='#6fe0b0';g.fill();
  g.strokeStyle='rgba(255,255,255,.35)';g.lineWidth=2*s;g.beginPath();g.moveTo(X(TL*.25),Y(0));g.lineTo(X(TL*.25),Y(TWD));g.stroke();
  for(const[px,py,pr]of POCK){g.fillStyle='#2b1846';g.beginPath();g.arc(X(px),Y(py),pr*s,0,7);g.fill()}
  const T_=tb();
  const balls=anim?anim.S.map(a=>[a.x,a.y,a.on?1:0]):T_?withCue(T_.b,cueXY()):rack();if(T_&&!anim&&!T_.b[0][2])balls[0][2]=0;
  for(let i=15;i>=0;i--){const b=balls[i];if(b&&b[2]){g.fillStyle='rgba(43,24,70,.25)';g.beginPath();g.ellipse(X(b[0])+2*s,Y(b[1])+3*s,BR*s,BR*s*.8,0,0,7);g.fill()}}
  for(let i=15;i>=0;i--){const b=balls[i];if(b&&b[2])drawBall(g,X(b[0]),Y(b[1]),BR*s,i,t)}
  // aim: dotted line to the first ball, its path, the cue stick pulled back with the power
  const me=myTurn();
  if(me&&T_&&!aim.placing){const c=cueXY(),dx=Math.cos(aim.a),dy=Math.sin(aim.a);
    let hit=null,ht=1e9;for(let i=1;i<16;i++){const b=T_.b[i];if(!b[2])continue;const fx_=b[0]-c[0],fy=b[1]-c[1],pr=fx_*dx+fy*dy;if(pr<=0)continue;const perp=fx_*dy-fy*dx;if(Math.abs(perp)>=BR*2)continue;const tt=pr-Math.sqrt(4*BR*BR-perp*perp);if(tt<ht){ht=tt;hit=i}}
    const L=hit!=null?ht:900;g.setLineDash([6,6]);g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=2;g.beginPath();g.moveTo(X(c[0]),Y(c[1]));g.lineTo(X(c[0]+dx*L),Y(c[1]+dy*L));g.stroke();g.setLineDash([]);
    if(hit!=null){const gx=c[0]+dx*L,gy=c[1]+dy*L,b=T_.b[hit],nx=b[0]-gx,ny=b[1]-gy,nl=Math.hypot(nx,ny);g.strokeStyle='rgba(255,255,255,.7)';g.beginPath();g.arc(X(gx),Y(gy),BR*s,0,7);g.stroke();g.strokeStyle=BCOL(hit).b;g.lineWidth=3;g.beginPath();g.moveTo(X(b[0]),Y(b[1]));g.lineTo(X(b[0]+nx/nl*90),Y(b[1]+ny/nl*90));g.stroke()}
    const back=(16+aim.p*60)*s,len=300*s;g.save();g.translate(X(c[0]),Y(c[1]));g.rotate(aim.a);g.lineCap='round';g.strokeStyle='#b9824a';g.lineWidth=7*s;g.beginPath();g.moveTo(-back,0);g.lineTo(-back-len,0);g.stroke();g.strokeStyle='#fff6fb';g.lineWidth=7*s;g.beginPath();g.moveTo(-back,0);g.lineTo(-back-14*s,0);g.stroke();g.restore();
    // power bar
    const bw=Math.min(260,W*.4);rr(g,W/2-bw/2,H-26,bw,12,6);g.fillStyle='rgba(43,24,70,.5)';g.fill();rr(g,W/2-bw/2,H-26,bw*aim.p,12,6);g.fillStyle=aim.p>.8?'#ff8cc0':'#ffd84a';g.fill();
  }
  if(me&&T_&&T_.h&&!anim){bigText(g,aim.placing?'Metti la bianca dove vuoi, poi spazio':'Bilia in mano: trascina la bianca (o H)',W/2,26,Math.min(20,W/34),'#fff6fb')}
  else if(T_&&M.ph==='run'&&!anim&&T_.w<0){const id=M.sl[T_.t];bigText(g,'Tocca a '+who(id),W/2,26,Math.min(22,W/30),PAL[T_.t].b)}
  if(noteMsg&&performance.now()-noteT<1800){g.globalAlpha=1-(performance.now()-noteT)/1800;bigText(g,noteMsg,W/2,H/2,Math.min(34,W/18),'#ffd84a');g.globalAlpha=1}
}
