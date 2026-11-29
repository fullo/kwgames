/* ======================================================================================================
   KWJump: a candy tower generated from a seed; everybody climbs the same tower, first to floor 100 wins.
   Running fast makes you jump higher (and bounce off the walls). Players are ghosts to each other.
   World: x 0..TW, y grows downwards, floor k sits at y=-k*FH.
   ====================================================================================================== */
const TW=480,FH=70,GOALF=60,PW=14,PH=30,GRAV=1800,VX=520,JUMP=640,RUNJ=.55;
const TIERS=[['#ffd6ea','#ff8cc0'],['#d2f9e9','#6fe0b0'],['#fff3bd','#ffd84a'],['#d8efff','#7cc8ff'],['#efe6ff','#b393ff']];
const SKY=[['#ffe9f3','#ffd0e6'],['#e3f6ff','#bfe3ff'],['#efe6ff','#cdb8ff'],['#3d2563','#6b4aa3'],['#1d1238','#3d2563']];
function hash(a,b){let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+0x632be5ab,0xc2b2ae35);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;h=Math.imul(h,0x297a2d39);h^=h>>>15;return(h>>>0)/4294967296}
function plat(k){
  if(k<=0||k%20===0||k===GOALF)return[0,TW];
  const w=(210-110*Math.min(1,k/GOALF))*(.75+.5*hash(M.seed,k*2));
  const x0=24+hash(M.seed,k*2+1)*(TW-48-w);return[x0,x0+w];
}
const P=new Map();
const inp=[{L:0,R:0,J:0},{L:0,R:0,J:0}];
function newP(id,i){return{id,slot:i,kind:kindOf(id),x:TW/2+(i-1.5)*60,y:0,vx:0,vy:0,ground:true,floor:0,best:0,ft:0,face:1,sq:0,camY:0,jumpHeld:false,lastT:0,think:0,tgt:null,coy:0}}
function stepP(p,dt,c){
  const acc=p.ground?2200:1300,want=(c.R?1:0)-(c.L?1:0);
  if(want){p.vx+=want*acc*dt;p.face=want}else if(p.ground){const f=1900*dt;p.vx=Math.abs(p.vx)<=f?0:p.vx-Math.sign(p.vx)*f}
  p.vx=clamp(p.vx,-VX,VX);
  p.coy=p.ground?.08:Math.max(0,p.coy-dt);
  if(c.J&&!p.jumpHeld&&p.coy>0){p.vy=-(JUMP+RUNJ*Math.abs(p.vx));p.ground=false;p.coy=0;p.sq=-.25;if(p.kind==='me')sfx('jump',Math.abs(p.vx)/VX)}
  // let go of the button early for a shorter hop
  if(!c.J&&p.vy<-300)p.vy+=GRAV*1.3*dt;
  p.jumpHeld=!!c.J;
  const py=p.y;p.vy=Math.min(p.vy+GRAV*dt,1500);p.x+=p.vx*dt;p.y+=p.vy*dt;
  if(p.x<PW){p.x=PW;p.vx=!p.ground&&Math.abs(p.vx)>220?Math.abs(p.vx)*.85:0;if(p.vx&&p.kind==='me')sfx('wall')}
  else if(p.x>TW-PW){p.x=TW-PW;p.vx=!p.ground&&Math.abs(p.vx)>220?-Math.abs(p.vx)*.85:0;if(p.vx&&p.kind==='me')sfx('wall')}
  p.ground=false;
  if(p.vy>=0){
    // every floor crossed this frame, highest first (feet moved from py down to p.y)
    const kHi=Math.floor(-py/FH+1e-9),kLo=Math.ceil(-p.y/FH-1e-9);
    for(let k=kHi;k>=Math.max(0,kLo);k--){const fy=-k*FH;if(py<=fy+.01&&p.y>=fy){const[a,b]=plat(k);if(p.x>=a-PW*.6&&p.x<=b+PW*.6){p.y=fy;p.vy=0;p.ground=true;if(p.floor!==k||p.sq>=0)p.sq=Math.min(.35,.1+(k-p.floor)*.05);if(k>p.best){p.best=k;if(p.kind==='me'&&k-p.floor>=3)sfx('combo',k-p.floor)}p.floor=k;break}}}
  }
  if(p.y>40){p.y=0;p.vy=0;p.ground=true;p.floor=0}
  p.sq*=Math.exp(-dt*10);
  if(!p.ft&&p.ground&&p.floor>=GOALF){p.ft=Math.max(1,performance.now()-runAt);if(p.kind==='me')sfx('finish');publish(true)}
}
/* bot: next platform up. If its own platform reaches under it, walk there and jump straight up; otherwise take a run-up
   and jump at the edge. In the air it steers to the middle of the target. Skill is how long it hesitates. */
function botCtl(p,dt){
  const c={L:0,R:0,J:0};
  if(p.ground&&(!p.tgt||p.tgt.k!==p.floor+1)){const k=Math.min(GOALF,p.floor+1),[a,b]=plat(k);p.tgt={k,a,b};p.wait=(1-p.skill)*(.2+Math.random()*.5)}
  const t=p.tgt;if(!t)return c;
  const mid=(t.a+t.b)/2;
  // steer by wanted speed, so it brakes before the spot instead of swinging around it
  const go=(goal,gain,dead)=>{const want=clamp((goal-p.x)*gain,-VX,VX);if(p.vx<want-dead)c.R=1;else if(p.vx>want+dead)c.L=1};
  if(p.ground){
    const[a0,b0]=plat(p.floor),lo=Math.max(a0,t.a)+14,hi=Math.min(b0,t.b)-14;
    if(lo<=hi){
      const goal=clamp(mid,lo,hi);go(goal,5,40);
      if(Math.abs(goal-p.x)<14){p.wait-=dt;if(p.wait<=0&&Math.abs(p.vx)<220)c.J=1}
    }else{
      const dir=Math.sign(mid-p.x);if(dir>0)c.R=1;else c.L=1;
      const edge=dir>0?b0-p.x:p.x-a0;if(edge<Math.abs(p.vx)*.07+6)c.J=1;
    }
  }else{
    // above the target: aim for its middle; still below its height: keep the speed that carries it there
    const above=p.y< -t.k*FH;if(above||Math.abs(p.vx)<120)go(clamp(mid,t.a+20,t.b-20),3,30);c.J=p.vy<0?1:0;
  }
  return c;
}
const GAME={dbg:{get P(){return P}},
  max:4,goal:2,bots:true,local:true,localBots:true,countMs:3000,endMs:2600,
  fill(){return 4},
  blurb:'Una torre di dolci sempre nuova: chi arriva per primo al piano 60 vince. Più corri, più salti in alto.',
  soloLabel:'Corri contro i bot',hint:'Invio per giocare · rimbalza sui muri per salire più in fretta',
  pauseText:'La torre aspetta, i biscotti non scappano.',
  mInit(){return{seed:1}},
  reset(){P.clear()},
  roundInit(){M.seed=1+rnd(2147483646)},
  onRound(){P.clear();M.sl.forEach((id,i)=>{const p=newP(id,i);p.skill=.45+Math.random()*.35;P.set(id,p)})},
  director(){
    const fin=[...P.values()].filter(p=>p.ft>0&&present(p.id)).sort((a,b)=>a.ft-b.ft);
    if(fin.length)return{win:fin[0].id};
    if(mode==='net'&&!M.sl.some(id=>present(id)&&!id.startsWith('bot')))return{win:null,final:true,champ:'none'};
    return null;
  },
  update(dt,run){
    for(const p of P.values()){
      if(p.kind==='remote'){p.x+=p.vx*dt;if(!p.ground){p.y+=p.vy*dt;p.vy=Math.min(p.vy+GRAV*dt,1500)}continue}
      let c={L:0,R:0,J:0};
      if(run&&!p.ft){if(p.kind==='bot')c=botCtl(p,dt);else c=inp[localIds.indexOf(p.id)]||inp[0]}
      stepP(p,dt,c);
    }
  },
  draw(g,t){
    const ids=localIds.filter(id=>P.has(id));
    const views=ids.length?ids.map(id=>P.get(id)):[demoP(t)];
    const n=views.length,vw=W/n;
    views.forEach((p,k)=>{drawView(g,p,k*vw,0,vw,H,t,n);if(k)g.fillStyle='#2b1846',g.fillRect(k*vw-2,0,4,H)});
  },
  mine(){return[...P.values()].filter(p=>p.kind!=='remote').map(p=>({i:p.id,r:M.rd,x:Math.round(p.x),y:Math.round(p.y),vx:Math.round(p.vx),vy:Math.round(p.vy),g:p.ground?1:0,f:p.floor,b:p.best,ft:Math.round(p.ft),fc:p.face}))},
  apply(e){
    const p=P.get(e.i);if(!p||p.kind!=='remote'||e.r!==M.rd)return;
    p.lastT=performance.now();p.x=num(e.x,0,TW,p.x);p.y=num(e.y,-GOALF*FH-200,100,p.y);p.vx=num(e.vx,-VX,VX,0);p.vy=num(e.vy,-2000,2000,0);
    p.ground=!!e.g;p.floor=num(e.f,0,GOALF,0)|0;p.best=num(e.b,0,GOALF,0)|0;p.ft=num(e.ft,0,1e8,0);p.face=e.fc<0?-1:1;
  },
  adopt(m){M.seed=num(m.seed,1,2147483647,1)|0},
  // host hand-over: bots go on from where the new host last saw them
  hostChange(h){for(const p of P.values())if(String(p.id).startsWith('bot')){p.kind=kindOf(p.id);if(p.skill==null)p.skill=.6}},
  scoreText(id){const s=M.sc[id]||0;return'★'.repeat(s)+'☆'.repeat(Math.max(0,GAME.goal-s))},
  roundLine(){return M.rd?'Round '+M.rd+' · al piano '+GOALF+' · vince chi fa '+GAME.goal+' round':'Primo al piano '+GOALF+'. Vince chi fa '+GAME.goal+' round.'},
  shift(d){for(const p of P.values())if(p.ft)p.ft+=0},
  key(e,down){
    const L=mode==='local';
    const map=L?{KeyA:[0,'L'],KeyD:[0,'R'],KeyW:[0,'J'],Space:[0,'J'],ArrowLeft:[1,'L'],ArrowRight:[1,'R'],ArrowUp:[1,'J'],Enter:[1,'J']}
               :{ArrowLeft:[0,'L'],KeyA:[0,'L'],ArrowRight:[0,'R'],KeyD:[0,'R'],ArrowUp:[0,'J'],KeyW:[0,'J'],Space:[0,'J']};
    const k=map[e.code];if(!k)return false;inp[k[0]][k[1]]=down?1:0;return true;
  },
  blur(){for(const c of inp){c.L=c.R=c.J=0}},
  pad(a,down){inp[0][a]=down?1:0},
  sfx(k,a){
    if(k==='jump')tone(380+a*300,.12,'square',.03,0,1.6);
    else if(k==='wall')tone(240,.06,'triangle',.04,0,1.4);
    else if(k==='combo')[659,784,988].slice(0,Math.min(3,a-1)).forEach((f,i)=>tone(f,.1,'triangle',.05,i*.06));
    else if(k==='finish')[523,659,784,1047,1319].forEach((f,i)=>tone(f,.12,'triangle',.05,i*.08));
  }
};
function drawView(g,me,vx,vy,vw,vh,t,nv){
  const s=Math.min((vw-24)/TW,vh/(FH*6.2)),ox=vx+(vw-TW*s)/2;
  if(me.camY==null)me.camY=me.y;me.camY+=(me.y-me.camY)*.12;
  const cy=me.camY,Y=y=>vy+vh*.66+(y-cy)*s,X=x=>ox+x*s;
  g.save();g.beginPath();g.rect(vx,vy,vw,vh);g.clip();
  // sky changes with height
  const h=clamp(-cy/FH/GOALF,0,1)*(SKY.length-1),i0=Math.floor(h),f=h-i0,c0=SKY[i0],c1=SKY[Math.min(SKY.length-1,i0+1)];
  const gr=g.createLinearGradient(0,vy,0,vy+vh);gr.addColorStop(0,f<.5?c0[1]:c1[1]);gr.addColorStop(1,f<.5?c0[0]:c1[0]);g.fillStyle=gr;g.fillRect(vx,vy,vw,vh);
  if(h>2.2){g.fillStyle='rgba(255,246,251,.8)';for(let i=0;i<40;i++){const sx=vx+hash(i,7)*vw,sy=vy+((hash(i,9)*vh+cy*.05)%vh+vh)%vh;g.fillRect(sx,sy,2,2)}}
  // tower walls with candy stripes
  for(const[wx,ww]of[[ox-14*s,14*s],[ox+TW*s,14*s]]){g.fillStyle='#fff6fb';g.fillRect(wx,vy,ww,vh);g.fillStyle='#ff8cc0';const off=((-cy*s)%(40*s)+40*s)%(40*s);for(let yy=vy-40*s+off;yy<vy+vh;yy+=40*s){g.beginPath();g.moveTo(wx,yy);g.lineTo(wx+ww,yy+14*s);g.lineTo(wx+ww,yy+26*s);g.lineTo(wx,yy+12*s);g.fill()}}
  // floors on screen
  const kTop=Math.ceil((cy+(vh*.66)/s)/FH)+1,kBot=Math.floor((cy-(vh*.34)/s)/FH)-1;
  const kmin=Math.max(0,Math.floor(-(cy+vh*.34/s)/FH)-1),kmax=Math.min(GOALF,Math.ceil(-(cy-vh*.66/s)/FH)+1);
  for(let k=kmin;k<=kmax;k++){const[a,b]=plat(k),y=Y(-k*FH),tc=TIERS[Math.floor(k/15)%TIERS.length];
    rr(g,X(a),y,(b-a)*s,13*s,6*s);g.fillStyle=k===GOALF?'#ffd84a':tc[1];g.fill();
    rr(g,X(a)+2*s,y+2*s,(b-a)*s-4*s,5*s,3*s);g.fillStyle=k===GOALF?'#fff6b0':tc[0];g.fill();
    if(k%10===0&&k>0){g.font=`700 ${Math.max(11,15*s)}px Fredoka,sans-serif`;g.textAlign='left';g.textBaseline='bottom';g.fillStyle='#2b1846';g.globalAlpha=.55;g.fillText(k===GOALF?'Traguardo!':String(k),X(Math.max(a,0))+6*s,y-4*s);g.globalAlpha=1}}
  // players: the one this view follows on top, the others as ghosts
  const all=[...P.values()].sort((a,b)=>(a===me)-(b===me));
  for(const p of all)drawJumper(g,p,X(p.x),Y(p.y),s,t,p===me||me.id==='demo'?1:.45);
  // progress bar
  const bx=vx+vw-16,by0=vy+24,bh=vh-48;rr(g,bx-4,by0,8,bh,4);g.fillStyle='rgba(43,24,70,.35)';g.fill();
  for(const p of P.values()){const yy=by0+bh*(1-Math.min(1,p.best/GOALF));g.fillStyle=PAL[p.slot%4].b;g.beginPath();g.arc(bx,yy,p===me?7:5,0,7);g.fill();g.strokeStyle='#2b1846';g.lineWidth=1.5;g.stroke()}
  // floor counter
  if(me.id!=='demo'){bigText(g,'Piano '+me.floor,vx+vw/2,vy+26,Math.max(18,Math.min(30,vw/18)),'#fff');if(me.ft)bigText(g,'Arrivato!',vx+vw/2,vy+vh*.3,Math.min(48,vw/9),'#ffd84a')}
  g.restore();
}
function drawJumper(g,p,x,y,s,t,alpha){
  const C=PAL[p.slot%4],w=PW*1.15*s*(1+p.sq*.6),h=PH*s*(1-p.sq*.6);
  g.save();g.globalAlpha=alpha;
  g.fillStyle='rgba(43,24,70,.22)';g.beginPath();g.ellipse(x,y,w*.9,4*s,0,0,7);g.fill();
  // little feet
  g.fillStyle=C.d;const st=p.ground&&Math.abs(p.vx)>30?Math.sin(t*22)*4*s:0;
  g.beginPath();g.ellipse(x-w*.45+st,y-2*s,5*s,3.5*s,0,0,7);g.fill();g.beginPath();g.ellipse(x+w*.45-st,y-2*s,5*s,3.5*s,0,0,7);g.fill();
  const gr=g.createLinearGradient(0,y-h,0,y);gr.addColorStop(0,C.l);gr.addColorStop(.6,C.b);gr.addColorStop(1,C.d);
  g.fillStyle=gr;rr(g,x-w,y-h-3*s,w*2,h,w*.9);g.fill();g.strokeStyle='#2b1846';g.lineWidth=Math.max(1,1.6*s);g.stroke();
  face(g,x+p.face*2*s,y-h*.62-3*s,w*.75,p.vy<-200?1:0,p.face);
  g.restore();
}
let demo=null;
function demoP(t){
  if(!demo){demo={id:'demo',slot:0,x:TW/2,y:0,vx:0,vy:0,ground:true,floor:0,best:0,face:1,sq:0,camY:-FH*2}}
  if(!M.seed||M.seed===1)M.seed=7;
  demo.camY=-FH*2-((t*40)%(FH*20));demo.y=demo.camY;demo.x=TW/2+Math.sin(t)*120;demo.face=Math.cos(t)>0?1:-1;
  return demo;
}
