/* ======================================================================================================
   KWFish: a fishing contest. Every mochi has a boat on the same pond: hold to let the hook sink, let go
   to reel it in. Fish count only once they are in the boat; a jellyfish makes you lose the whole catch.
   Fish swim along a path that depends only on the round seed and on the time, so every browser sees the
   same ones without sending them. Each browser moves its own boats and publishes the codes of the last
   fish it caught (fish number + lap): the others hide those fish until their next lap.
   Units: the pond is 100 wide and 70 deep; the water starts at SURF, the sand at BOT.
   ====================================================================================================== */
const PW=100,PH=70,SURF=16,BOT=63,LIMIT=75,EDGE=12,SPAN=PW+EDGE*2,MAXG=3,TRIS=3;
const VB=32,VBL=15,VSINK=27,VUP=36;
const TIP=SURF+1;                       // where the hook rests when it is reeled in
/* pt points, r size, y0-y1 depth, v0-v1 speed, w weight, n how many swim in the pond */
const KIND=[
  {pt:1,r:2.7,y0:23,y1:33,v0:8,v1:13,w:.06,n:7,c:['#ffb3d6','#e0559a']},
  {pt:2,r:3.3,y0:33,y1:45,v0:9,v1:15,w:.1,n:6,c:['#9ad8ff','#3f8fcf']},
  {pt:4,r:4.2,y0:46,y1:58,v0:7,v1:12,w:.17,n:4,c:['#a4f0cf','#36a878']},
  {pt:10,r:2.9,y0:50,y1:60,v0:21,v1:26,w:.12,n:1,c:['#ffe98a','#e0a800']},
  {pt:0,r:3,y0:38,y1:57,v0:3,v1:5,w:.2,n:2,c:['#b98a6a','#7d5638']},
  {pt:0,r:3.6,y0:29,y1:52,v0:4,v1:7,w:0,n:3,c:['#dcc4ff','#9a6fe0']}
];
const JELLY=5;
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const mix=(a,b)=>{let t=Math.imul(a^b*0x9E3779B1,0x85EBCA6B);t^=t>>>13;t=Math.imul(t,0xC2B2AE35);return((t^t>>>16)>>>0)/4294967296};
let FL=[],flSeed=-1;
function shoal(){
  const seed=M.seed||7;if(flSeed===seed)return FL;
  flSeed=seed;FL=[];const R=rng(seed);
  KIND.forEach((K,k)=>{for(let j=0;j<K.n;j++)FL.push({k,d:R()<.5?-1:1,v:K.v0+R()*(K.v1-K.v0),ph:(j+R()*.8)/K.n*SPAN,wb:R()*6})});
  return FL;
}
/* fish i at time t: place, direction, and a code that changes every time it crosses the pond */
function fishAt(i,t){
  const f=shoal()[i],K=KIND[f.k],q=f.ph+f.v*Math.max(0,t),lap=Math.floor(q/SPAN),u=q-lap*SPAN-EDGE;
  const y=K.y0+(K.y1-K.y0)*mix((flSeed^i*7919)|0,lap+1)+Math.sin(t*(f.k===JELLY?1.1:1.7)+f.wb)*(f.k===JELLY?3:.9);
  return{k:f.k,x:f.d>0?u:PW-u,y,d:f.d,code:i*1000+lap};
}
const gone=new Set();                   // codes of the fish already caught in this round
function laneT(){return(performance.now()-runAt)/1000}

/* ---- boats ---- */
const P=new Map(),pops=[];
const inp=[{l:0,r:0,a:0},{l:0,r:0,a:0}],fin={on:false,x:0,y:0};
function newP(id,i,n){const x=PW*(i+.5)/Math.max(1,n);return{id,slot:i,kind:kindOf(id),x,y:TIP,rx:x,ry:TIP,g:[],sc:0,zap:0,look:0,down:0,last:[],full:false,skill:.6,ai:null,dive:0,joy:0}}
const reel=p=>VUP*(1-Math.min(.62,p.g.reduce((s,k)=>s+KIND[k].w,0)));
function pop(x,y,s,c){pops.push({x,y,s,c,life:1.3})}
function cash(p){
  if(!p.g.length)return;
  const fish=p.g.filter(k=>KIND[k].pt>0),tris=fish.length===MAXG,n=fish.reduce((s,k)=>s+KIND[k].pt,0)+(tris?TRIS:0);
  p.sc+=n;p.g=[];p.full=false;p.joy=n?.9:0;
  pop(p.x,SURF-9,n?(tris?'Tris! +':'+')+n:'Uffa…',n?PAL[p.slot%4].b:'#d9c8ff');
  if(p.kind==='me'){sfx(n?'cash':'boot',n);if(n){const[sx,sy]=scr(p.x,SURF-3);burst(sx,sy,PAL[p.slot%4].b,6+Math.min(16,n*2),220)}}
}
function stepP(p,dt,t){
  if(p.joy>0)p.joy-=dt;
  let mx=0,down=0;
  if(p.kind==='bot'){const c=think(p,dt,t);mx=c.mx;down=c.a}
  else{
    const k=Math.max(0,localIds.indexOf(p.id)),c=inp[k];mx=c.r-c.l;down=c.a;
    if(k===0&&fin.on){const d=fin.x-p.x;mx=Math.abs(d)<.6?0:clamp(d/3,-1,1);down=fin.y>p.y+1?1:fin.y>p.y-1.5?-1:0}
  }
  if(mx)p.look=mx>0?1:-1;
  const wet=p.y>TIP+.5;
  p.x=clamp(p.x+mx*(wet?VBL:VB)*dt,4,PW-4);
  if(p.zap>0)p.zap-=dt;
  if(p.zap>0||p.full)down=0;
  p.down=down>0?1:0;
  // down 1 sinks, 0 reels in, -1 (finger held at that depth) stays
  if(down>0)p.y=Math.min(BOT-1,p.y+VSINK*dt);else if(!down)p.y=Math.max(TIP,p.y-reel(p)*dt);
  if(p.y<=TIP){cash(p);return}
  if(p.zap>0)return;
  for(let i=0;i<FL.length;i++){
    const f=fishAt(i,t),K=KIND[f.k];if(gone.has(f.code))continue;
    const dx=(f.x-p.x)/(K.r+1.2),dy=(f.y-p.y)/(K.r*.8+1.2);if(dx*dx+dy*dy>1)continue;
    if(f.k===JELLY){
      const lost=p.g.length;p.g=[];p.full=false;p.zap=1.1;
      pop(p.x,p.y-4,lost?'Scossa! Preda persa':'Scossa!','#e6d6ff');
      if(p.kind==='me'){sfx('zap');const[sx,sy]=scr(p.x,p.y);burst(sx,sy,'#dcc4ff',16,260)}
      return;
    }
    if(p.g.length>=MAXG)continue;
    gone.add(f.code);p.last.push(f.code);if(p.last.length>8)p.last.shift();
    p.g.push(f.k);p.full=p.g.length>=MAXG;
    if(p.kind==='me'){sfx('hook',f.k);const[sx,sy]=scr(p.x,p.y);burst(sx,sy,K.c[0],8,150)}
  }
}
/* bot: picks a fish, waits where it will pass, drops the hook a little early or late depending on its skill */
function think(p,dt,t){
  const a=p.ai||(p.ai={i:-1,code:-1,err:0,wait:.4,ty:0});
  if(a.wait>0){a.wait-=dt;return{mx:0,a:0}}
  const wet=p.y>TIP+.5;
  if(!wet){
    let f=a.i>=0?fishAt(a.i,t):null;
    if(!f||f.code!==a.code||gone.has(f.code)||f.x<2||f.x>PW-2){
      let best=-1,bv=-1;
      for(let i=0;i<FL.length;i++){
        const q=fishAt(i,t),K=KIND[q.k];if(!K.pt||gone.has(q.code))continue;
        const s=(q.y-TIP)/VSINK,x=q.x+q.d*FL[i].v*s;if(x<5||x>PW-5)continue;
        const v=(Math.sqrt(K.pt)+1)/(1.5+Math.abs(x-p.x)/VB+s*2)*(.5+Math.random());if(v>bv){bv=v;best=i}
      }
      if(best<0)return{mx:0,a:0};
      f=fishAt(best,t);a.i=best;a.code=f.code;a.err=(Math.random()-.5)*2*(1-p.skill)*20;
    }
    const s=(f.y-TIP)/VSINK,x=clamp(f.x+f.d*FL[a.i].v*s+a.err,4,PW-4),d=x-p.x;
    a.ty=f.y+1;
    if(Math.abs(d)<1.6){p.dive=1;return{mx:0,a:1}}
    return{mx:clamp(d/2,-1,1),a:0};
  }
  // most bots are happy with the first catch, so they seldom bring up three fish at once
  if(p.dive&&(p.y>=a.ty||p.g.length&&p.skill<.75)){p.dive=0;a.i=-1;a.wait=0}
  // a jellyfish close under the hook: the good ones stop in time
  if(p.dive)for(let i=0;i<FL.length;i++)if(FL[i].k===JELLY){const q=fishAt(i,t+.35);if(Math.abs(q.x-p.x)<5&&q.y>p.y&&q.y-p.y<10&&p.skill>.6){p.dive=0;a.i=-1}}
  if(!p.dive&&p.y<TIP+2)a.wait=1+Math.random()*(2.8-p.skill*2);
  return{mx:0,a:p.dive?1:0};
}

/* ---- view: the pond fills the well; sprites use one scale so fish are never stretched ---- */
const VIEW={sx:8,sy:8,oy:0,u:8};
function scr(x,y){return[x*VIEW.sx,VIEW.oy+y*VIEW.sy]}
function setView(){VIEW.sx=W/PW;VIEW.sy=Math.min(H/PH,VIEW.sx*1.55);VIEW.oy=H-PH*VIEW.sy;VIEW.u=Math.min(VIEW.sx*1.25,VIEW.sy)}

const GAME={dbg:{get P(){return P},get FL(){return FL},fishAt,gone,KIND,VIEW,get T(){return laneT()}},
  max:4,goal:2,bots:true,local:true,localBots:true,countMs:3000,endMs:2800,
  fill(){return 4},
  blurb:'Cala l\'amo, prendi fino a tre pesci e tirali in barca prima che una medusa ti rovini la pesca.',
  soloLabel:'Gara contro i bot',hint:'Invio per giocare · tieni premuto spazio per calare l\'amo',
  pauseText:'Anche i pesci si riposano.',
  mInit(){return{seed:7}},
  reset(){P.clear();gone.clear();pops.length=0;fin.on=false},
  roundInit(){M.seed=1+rnd(2147483646)},
  onRound(){P.clear();gone.clear();pops.length=0;shoal();M.sl.forEach((id,i)=>{const p=newP(id,i,M.sl.length);p.skill=.45+Math.random()*.4;P.set(id,p)})},
  director(){
    if(mode==='net'&&!M.sl.some(id=>present(id)&&!id.startsWith('bot')))return{win:null,final:true,champ:'none'};
    if(laneT()<LIMIT)return null;
    const ps=[...P.values()].filter(p=>present(p.id)),top=Math.max(0,...ps.map(p=>p.sc)),lead=ps.filter(p=>p.sc===top);
    return{win:top&&lead.length===1?lead[0].id:null};
  },
  shift(){fin.on=false},
  update(dt,run){
    const t=laneT();shoal();
    for(const p of P.values()){
      if(p.kind==='remote'){const k=Math.min(1,dt*14);p.rx+=(p.x-p.rx)*k;p.ry+=(p.y-p.ry)*k;if(p.joy>0)p.joy-=dt;continue}
      if(run)stepP(p,dt,t);
      p.rx=p.x;p.ry=p.y;
    }
    for(let i=pops.length-1;i>=0;i--){pops[i].life-=dt;pops[i].y-=dt*5;if(pops[i].life<=0)pops.splice(i,1)}
  },
  draw(g,t){
    setView();
    const T=M.sl.length?laneT():t;
    drawPond(g,t);
    // jellyfish last, so they are never hidden behind a fish
    shoal();
    const fs=FL.map((_,i)=>fishAt(i,Math.max(0,T))).filter(f=>!gone.has(f.code)).sort((a,b)=>a.k-b.k);
    for(const f of fs){const[x,y]=scr(f.x,f.y);drawFish(g,f.k,x,y,VIEW.u*KIND[f.k].r,f.d,t+f.code)}
    const all=[...P.values()].sort((a,b)=>localIds.includes(a.id)-localIds.includes(b.id));
    for(const p of all)drawBoat(g,p,t,localIds.includes(p.id)||!localIds.length?1:.6);
    for(const q of pops){const[x,y]=scr(q.x,q.y);g.globalAlpha=Math.min(1,q.life*2);const z=Math.max(15,VIEW.u*3);g.font=`700 ${z}px Fredoka,sans-serif`;const w=g.measureText(q.s).width/2+8;bigText(g,q.s,clamp(x,w,Math.max(w,W-w)),Math.max(z,y),z,q.c);g.globalAlpha=1}
    if(!M.sl.length){bigText(g,'KWFish',W/2,H*.16,Math.min(64,W*.12),'#ffd84a');return}
    if(M.ph==='run'&&T>0){
      const tl=Math.max(0,Math.ceil(LIMIT-T)),z=Math.max(15,Math.min(24,VIEW.u*2.6));
      bigText(g,'⏱ '+tl,W-z*2,z,z,tl<=10?'#ffd84a':'#fff');
    }
  },
  mine(){return[...P.values()].filter(p=>p.kind!=='remote').map(p=>({i:p.id,r:M.rd,x:Math.round(p.x*10)/10,y:Math.round(p.y*10)/10,s:p.sc,g:p.g,z:p.zap>0?1:0,lk:p.look,c:p.last}))},
  apply(e){
    if(e.r!==M.rd)return;
    const p=P.get(e.i);if(!p||p.kind!=='remote')return;
    p.x=num(e.x,0,PW,p.x);p.y=num(e.y,0,PH,p.y);p.zap=e.z?1:0;p.look=e.lk<0?-1:e.lk>0?1:0;
    const s=num(e.s,0,1e5,0)|0;if(s>p.sc&&p.sc>=0){pop(p.x,SURF-9,'+'+(s-p.sc),PAL[p.slot%4].b);p.joy=.9}p.sc=s;
    p.g=Array.isArray(e.g)?e.g.filter(k=>Number.isInteger(k)&&k>=0&&k<JELLY).slice(0,MAXG):[];p.full=p.g.length>=MAXG;
    if(Array.isArray(e.c)){p.last=e.c.slice(0,8).filter(c=>Number.isInteger(c)&&c>=0&&c<1e5);for(const c of p.last)gone.add(c)}
  },
  adopt(m){M.seed=num(m.seed,1,2147483647,7)|0},
  hostChange(){for(const p of P.values())if(String(p.id).startsWith('bot')){p.kind=kindOf(p.id);p.ai=null;p.dive=0;p.zap=0}},
  scoreText(id){const s=M.sc[id]||0,p=P.get(id);return(p?p.sc+' ':'')+'★'.repeat(s)+'☆'.repeat(Math.max(0,GAME.goal-s))},
  roundLine(){return M.rd?'Round '+M.rd+' · chi pesca più punti vince · '+GAME.goal+' round per la partita':'Pesca più punti di tutti. Vince chi fa '+GAME.goal+' round.'},
  key(e,down){
    const map=mode==='local'?{KeyA:[0,'l'],KeyD:[0,'r'],KeyS:[0,'a'],ArrowLeft:[1,'l'],ArrowRight:[1,'r'],ArrowDown:[1,'a']}
      :{ArrowLeft:[0,'l'],KeyA:[0,'l'],ArrowRight:[0,'r'],KeyD:[0,'r'],ArrowDown:[0,'a'],KeyS:[0,'a'],Space:[0,'a']};
    const k=map[e.code];if(!k)return e.code==='Space'||e.code==='ArrowUp';
    inp[k[0]][k[1]]=down?1:0;if(down&&k[0]===0)fin.on=false;return true;
  },
  blur(){for(const c of inp)c.l=c.r=c.a=0;fin.on=false},
  pad(a,down){inp[0][a.toLowerCase()]=down?1:0},
  // hold a finger (or the mouse) in the water: the boat goes above it and the hook sinks down to it
  pointer(type,x,y,e){
    if(type==='pointerdown'){if(mode==='local'&&e.pointerType==='mouse')return;fin.on=true;fin.id=e.pointerId}
    else if(!fin.on||e.pointerId!==fin.id)return;
    if(type==='pointerup'||type==='pointercancel'){fin.on=false;return}
    fin.x=x/VIEW.sx;fin.y=(y-VIEW.oy)/VIEW.sy;
  },
  sfx(k,a){
    if(k==='hook')tone([620,520,420,880,180][a]||500,.12,'triangle',.06,0,1.5);
    else if(k==='cash')(a>=10?[523,659,784,1047]:[587,784]).forEach((f,i)=>tone(f,.1,'triangle',.05,i*.06));
    else if(k==='boot')tone(200,.2,'triangle',.05,0,.6);
    else if(k==='zap'){tone(900,.12,'square',.03,0,.4);tone(700,.2,'sawtooth',.03,.1,.3)}
  }
};

/* ---- drawing ---- */
function drawPond(g,t){
  const top=VIEW.oy+SURF*VIEW.sy,sand=VIEW.oy+BOT*VIEW.sy,u=VIEW.u;
  let gr=g.createLinearGradient(0,0,0,top);gr.addColorStop(0,'#ffc4e0');gr.addColorStop(1,'#fff0d6');g.fillStyle=gr;g.fillRect(0,0,W,top+4);
  g.fillStyle='#ffe07a';g.beginPath();g.arc(W*.1,Math.max(top*.42,u*4),u*3.4,0,7);g.fill();face(g,W*.1,Math.max(top*.42,u*4),u*2.6,1);
  g.fillStyle='rgba(255,255,255,.85)';
  for(let k=0;k<3;k++){const x=((k*.37+.2)*W+t*(4+k*2))%(W+u*20)-u*10,y=top*(.2+.17*k);for(const[dx,dy,r]of[[-2.4,.3,1.5],[0,-.4,2.1],[2.5,.3,1.6]]){g.beginPath();g.arc(x+dx*u,y+dy*u,r*u,0,7);g.fill()}}
  gr=g.createLinearGradient(0,top,0,sand);gr.addColorStop(0,'#7fdcf0');gr.addColorStop(.5,'#4a9fdb');gr.addColorStop(1,'#4457b0');
  g.fillStyle=gr;g.beginPath();g.moveTo(0,H);g.lineTo(0,top);for(let x=0;x<=W+12;x+=12)g.lineTo(x,top+Math.sin(x*.03+t*1.6)*u*.35);g.lineTo(W+12,H);g.closePath();g.fill();
  g.strokeStyle='rgba(255,255,255,.75)';g.lineWidth=Math.max(2,u*.35);g.beginPath();for(let x=0;x<=W+12;x+=12)g.lineTo(x,top+Math.sin(x*.03+t*1.6)*u*.35);g.stroke();
  // rays of light and bubbles
  g.fillStyle='rgba(255,255,255,.06)';for(let k=0;k<4;k++){const x=W*(.1+.26*k)+Math.sin(t*.3+k)*u*2;g.beginPath();g.moveTo(x,top+4);g.lineTo(x+u*6,top+4);g.lineTo(x-u*4,sand);g.lineTo(x-u*14,sand);g.fill()}
  g.strokeStyle='rgba(255,255,255,.4)';g.lineWidth=1.5;
  for(let k=0;k<10;k++){const q=(t*.07*(1+k%3*.4)+k*.137)%1,x=W*((k*.381)%1)+Math.sin(t*2+k)*u*.6;g.beginPath();g.arc(x,sand-(sand-top)*q,u*(.35+k%3*.2),0,7);g.stroke()}
  // sand, weeds and corals
  for(let k=0;k<9;k++){const x=W*(.04+k*.118),h=u*(5+(k*37%5)),sw=Math.sin(t*1.2+k)*u*1.2;
    g.lineCap='round';g.lineWidth=u*(k%3?.9:1.2);g.strokeStyle=k%3===0?'#ff9fc4':k%3===1?'#5fd0a0':'#b393ff';
    g.beginPath();g.moveTo(x,sand+u);g.quadraticCurveTo(x-u,sand-h*.5,x+sw,sand-h);g.stroke();
    if(k%3===0){g.beginPath();g.moveTo(x,sand-h*.2);g.lineTo(x+u*2,sand-h*.7);g.moveTo(x,sand-h*.1);g.lineTo(x-u*2,sand-h*.6);g.stroke()}}
  g.fillStyle='#ffe3b0';g.beginPath();g.moveTo(0,H);for(let x=0;x<=W+20;x+=20)g.lineTo(x,sand+Math.sin(x*.012)*u*.7);g.lineTo(W+20,H);g.fill();
  g.fillStyle='rgba(217,160,90,.35)';for(let k=0;k<24;k++){g.beginPath();g.arc(W*((k*.271)%1),sand+u*(2+k*1.7%4),u*.25,0,7);g.fill()}
}
function drawFish(g,k,x,y,r,d,t){
  const C=KIND[k].c,ln=Math.max(1.2,r*.09);g.save();g.translate(x,y);g.strokeStyle='#2b1846';g.lineWidth=ln;g.lineJoin='round';
  if(k===JELLY){
    g.lineCap='round';g.strokeStyle=C[1];g.lineWidth=r*.13;
    for(let j=-2;j<=2;j++){g.beginPath();g.moveTo(j*r*.32,0);g.quadraticCurveTo(j*r*.32+Math.sin(t*3+j)*r*.3,r*.6,j*r*.32+Math.sin(t*3+j+1)*r*.25,r*1.15);g.stroke()}
    g.fillStyle='rgba(230,214,255,.25)';g.beginPath();g.arc(0,0,r*(1.25+.08*Math.sin(t*4)),0,7);g.fill();
    g.fillStyle=C[0];g.strokeStyle='#2b1846';g.lineWidth=ln;g.beginPath();g.moveTo(-r*.9,r*.15);g.bezierCurveTo(-r*.9,-r*1.25,r*.9,-r*1.25,r*.9,r*.15);g.quadraticCurveTo(r*.45,r*.42,0,r*.15);g.quadraticCurveTo(-r*.45,r*.42,-r*.9,r*.15);g.fill();g.stroke();
    face(g,0,-r*.22,r*.62);
    // little bolts, so it reads as a danger
    g.fillStyle='#ffd84a';for(const s of[-1,1]){g.save();g.translate(s*r*1.1,-r*.7);g.scale(r*.3,r*.3);g.beginPath();g.moveTo(.3,-1);g.lineTo(-.6,.2);g.lineTo(0,.2);g.lineTo(-.3,1);g.lineTo(.6,-.2);g.lineTo(0,-.2);g.closePath();g.fill();g.restore()}
    g.restore();return;
  }
  if(k===4){
    g.rotate(Math.sin(t)*.25);g.fillStyle=C[0];
    g.beginPath();g.moveTo(-r*.55,-r*.9);g.lineTo(r*.15,-r*.9);g.lineTo(r*.2,-r*.05);g.quadraticCurveTo(r,0,r,r*.6);g.lineTo(-r*.6,r*.6);g.closePath();g.fill();g.stroke();
    g.fillStyle=C[1];rr(g,-r*.68,r*.55,r*1.75,r*.25,r*.1);g.fill();g.stroke();rr(g,-r*.68,-r*1.05,r*.95,r*.28,r*.1);g.fill();g.stroke();
    face(g,-r*.12,r*.12,r*.42,2);g.restore();return;
  }
  g.scale(d,1);const w=Math.sin(t*9)*.3;
  g.fillStyle=C[1];g.beginPath();g.moveTo(-r*.75,0);g.lineTo(-r*1.45,-r*.55+w*r);g.quadraticCurveTo(-r*1.15,0,-r*1.45,r*.55+w*r);g.closePath();g.fill();g.stroke();
  g.beginPath();g.moveTo(-r*.35,-r*.55);g.quadraticCurveTo(-r*.1,-r*1.15,r*.4,-r*.55);g.fill();g.stroke();
  const gr=g.createLinearGradient(0,-r*.7,0,r*.7);gr.addColorStop(0,C[0]);gr.addColorStop(1,C[1]);g.fillStyle=gr;
  g.beginPath();g.ellipse(0,0,r,r*(k===2?.82:.68),0,0,7);g.fill();g.stroke();
  g.fillStyle='rgba(255,255,255,.4)';g.beginPath();g.ellipse(-r*.35,r*.12,r*.2,r*.12,.5+w,0,7);g.fill();
  face(g,r*.3,-r*.05,r*.6);
  if(k===3){g.fillStyle='#fff';for(let j=0;j<3;j++){const a=t*2+j*2.1,q=r*.14*(1+Math.sin(t*5+j*2));g.beginPath();g.arc(Math.cos(a)*r*1.3,Math.sin(a)*r,q,0,7);g.fill()}}
  g.restore();
}
function drawBoat(g,p,t,alpha){
  const u=VIEW.u,C=PAL[p.slot%4],[x,wy]=scr(p.rx,SURF),bob=Math.sin(t*2+p.slot*1.7)*u*.3,y=wy+bob-u*.4,[,hy]=scr(0,p.ry),zz=p.zap>0;
  g.save();g.globalAlpha=alpha;
  // line, hook and catch hang under the middle of the boat
  g.strokeStyle=zz&&Math.floor(t*16)%2?'#ffd84a':'#fff';g.lineWidth=Math.max(1.3,u*.2);g.beginPath();g.moveTo(x,y);g.lineTo(x,hy);g.stroke();
  p.g.forEach((k,j)=>{g.save();g.translate(x+(j-1)*u*1.5*(p.g.length>1?1:0),hy+u*2.6+(j%2)*u*1.3);g.rotate(k===4?0:-1.35+Math.sin(t*12+j)*.15);drawFish(g,k,0,0,u*KIND[k].r*.75,1,t);g.restore()});
  g.strokeStyle='#2b1846';g.lineWidth=u*.95;g.lineCap='round';
  const hook=()=>{g.beginPath();g.moveTo(x,hy-u*.8);g.lineTo(x,hy+u*.5);g.arc(x-u*.75,hy+u*.5,u*.75,0,Math.PI*.95);g.stroke()};
  hook();g.strokeStyle=C.b;g.lineWidth=u*.5;hook();
  // mochi, then the hull in front of it
  const mr=u*2.9,my=y-u*3.6-(p.joy>0?Math.abs(Math.sin(t*12))*u*1.4:0);
  let gr=g.createLinearGradient(0,my-mr,0,my+mr);gr.addColorStop(0,C.l);gr.addColorStop(.6,C.b);gr.addColorStop(1,C.d);
  g.fillStyle=gr;g.strokeStyle='#2b1846';g.lineWidth=Math.max(1.3,u*.3);g.beginPath();g.ellipse(x,my,mr,mr*.92,0,0,7);g.fill();g.stroke();
  face(g,x,my-mr*.05,mr*.8,zz?2:p.joy>0?1:0,p.look);
  // straw hat
  g.fillStyle='#ffe3a0';g.beginPath();g.ellipse(x,my-mr*.72,mr*.95,mr*.22,0,0,7);g.fill();g.stroke();g.beginPath();g.ellipse(x,my-mr*.82,mr*.5,mr*.42,0,Math.PI,0);g.closePath();g.fill();g.stroke();
  g.fillStyle='#fff6fb';g.beginPath();g.moveTo(x-u*5.4,y-u*1.7);g.quadraticCurveTo(x,y-u*.9,x+u*5.4,y-u*1.7);g.quadraticCurveTo(x+u*4.4,y+u*1.7,x+u*2.6,y+u*1.7);g.lineTo(x-u*2.6,y+u*1.7);g.quadraticCurveTo(x-u*4.4,y+u*1.7,x-u*5.4,y-u*1.7);g.closePath();g.fill();g.stroke();
  g.fillStyle=C.b;g.beginPath();g.moveTo(x-u*4.6,y-u*.1);g.quadraticCurveTo(x,y+u*.6,x+u*4.6,y-u*.1);g.lineTo(x+u*4.1,y+u*.75);g.quadraticCurveTo(x,y+u*1.3,x-u*4.1,y+u*.75);g.closePath();g.fill();
  g.restore();
}
