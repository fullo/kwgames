/* ======================================================================================================
   KWBrick: a candy brick breaker. Paddles at the bottom, mochi balls, a wall of sweets generated for every level.
   One team: from 1 to 4 paddles on the same field, lives in common. The director (offline the browser, online the host)
   runs the whole world in S; online it is packed into M.w, and the others only move their own paddle.
   World: x 0..FW, y 0..FH growing downwards; brick (r,c) sits at x=c*BW, y=BY+r*BH.
   ====================================================================================================== */
const FW=520,FH=660,BC=13,BW=40,BH=20,BY=78,PY=FH-50,PT=16,BR=7,MAXB=12;
// capsules: letter, name, colour
const CAPS={L:['Larga','#7cc8ff'],T:['Tre palline','#ffd84a'],C:['Colla','#6fe0b0'],R:['Raggi','#ff8cc0'],P:['Piano','#b393ff'],F:['Fuoco','#ff9a4a'],H:['Vita','#ff5c8a']};
const CW=[['L',18],['T',16],['C',12],['R',13],['P',12],['F',8],['H',4]];
const BCOL=[['#ff8cc0','#d1609a','#ffd6ea'],['#6fe0b0','#36a878','#d2f9e9'],['#ffd84a','#d9a800','#fff3bd'],['#7cc8ff','#3f8fcf','#d8efff'],['#b393ff','#7b5cc9','#efe6ff'],['#ffab6b','#d97a36','#ffe3cc']];
const METAL=9,BOMB=8;
function hash(a,b){let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+0x632be5ab,0xc2b2ae35);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;h=Math.imul(h,0x297a2d39);h^=h>>>15;return(h>>>0)/4294967296}

/* ---------- levels: a shape on the left half, mirrored; harder sweets, sugar blocks and bombs grow with the level ---------- */
const SHAPES=[
  ()=>true,                                                        // full wall
  (r,c,R)=>6-c<=(r+1)*7/R,                                         // pyramid
  (r,c,R)=>Math.abs(r-(R-1)/2)/(R/2)+(6-c)/7<=1.05,                // diamond
  (r,c)=>r%2===0||c%3===0,                                         // stripes and pillars
  (r,c)=>(r+c)%2===0,                                              // chessboard
  (r,c,R)=>r===0||r===R-1||c===0||c===6&&r%2===0||c===3,           // frames
  (r,c,R,h)=>h(300+r*7+c)<.68,                                     // sprinkles
  (r,c,R)=>{const y=r/(R-1),x=(6-c)/6;return y>.15+.6*x*x&&y<.6+.45*x*x||r===0&&c%2===0}, // a big smile
  (r,c,R)=>c%2===1||r===Math.floor(R/2),                           // columns with a bridge
];
function genLevel(seed,lv){
  const h=k=>hash(seed+lv*7919,k);
  const R=Math.min(11,4+Math.floor((lv+1)/2));
  const sh=lv===1?0:lv===2?1:1+Math.floor(h(1)*(SHAPES.length-1));
  const hard=Math.min(.6,(lv-1)*.07),hard3=Math.min(.35,Math.max(0,(lv-4)*.04)),metal=lv>=3?Math.min(.12,.03+lv*.007):0,bomb=lv>=2?.05:0;
  const B=new Array(R*BC).fill(0);
  for(let r=0;r<R;r++){let mt=0;
    for(let c=0;c<=6;c++){
      if(!SHAPES[sh](r,c,R,h))continue;
      const x=h(100+r*BC+c);let v=1;
      if(x<metal&&r<R-1&&mt<2&&c!==6){v=METAL;mt++}
      else if(x<metal+bomb)v=BOMB;
      else if(h(500+r*BC+c)<hard)v=h(700+r*BC+c)<hard3?(lv>=10&&h(900+r)<.3?4:3):2;
      B[r*BC+c]=v;B[r*BC+12-c]=v;
    }}
  if(B.filter(v=>v&&v!==METAL).length<12)for(let i=0;i<B.length;i++)if(!B[i])B[i]=1;
  return{R,B,ci:Math.floor(h(2)*6)};
}

/* ---------- state ---------- */
let S=null;                       // the world: on the director it is the truth, elsewhere a copy from the host
const LP=[{x:FW/2,vx:0,tx:null,lc:0,hold:0},{x:FW/2,vx:0,tx:null,lc:0,hold:0}];   // this browser's paddles
const inp=[{L:0,R:0,A:0},{L:0,R:0,A:0}];
const RP=new Map();               // the other players' paddles: id -> {x,tx,lc}
let VIEW={s:1,ox:0,oy:0},lastB=null,lastLv=-1,lastK=null,FL={},best=store.get('kwbrick-best',{pt:0,lv:0});
let tipT=0,banner={t:0,s:''};
function freshS(seed,lv){const L=genLevel(seed,lv);return{mt:M.mt,seed,lv,lf:3,R:L.R,B:L.B,ci:L.ci,balls:[],caps:[],shots:[],pe:{},slow:0,fire:0,hits:0,pt:{},over:0,done:0,quiet:0,k:[0,0,0,0,0,0,0]}}
function baseW(){return M.sl.length>2?74:88}
function padW(id){const e=S&&S.pe[id];return baseW()*(e&&e.w>0?1.55:1)}
function padX(id){const k=localIds.indexOf(id);if(k>=0)return LP[k].x;const r=RP.get(id);return r?r.x:null}
function pads(){
  if(mode==='idle')return[{id:'demo',x:demoX,w:88,slot:0}];
  const out=[];M.sl.forEach((id,i)=>{if(mode==='net'&&!present(id))return;let x=padX(id);
    // someone who has not sent a position yet starts in the middle
    if(x==null){if(mode!=='net')return;RP.set(id,{x:FW/2,tx:FW/2,lc:null});x=FW/2}
    out.push({id,x,w:padW(id),slot:i})});return out;
}
function speed(){return Math.min(480,300+S.lv*9)*(1+Math.min(.2,S.hits*.002))*(S.slow>0?.7:1)}
function score(slot,n){const id=M.sl[slot];if(!id||mode==='idle')return;S.pt[id]=(S.pt[id]||0)+n}
function serve(){
  const ps=pads();S.balls=[];
  for(const p of ps.slice(0,4))S.balls.push({x:p.x,y:PY-BR-1,vx:0,vy:0,st:p.id,off:(Math.random()-.5)*p.w*.4,o:p.slot,t:6});
  if(!S.balls.length)S.balls.push({x:FW/2,y:FH*.6,vx:80,vy:-speed(),st:'',off:0,o:0,t:0});
}
function launch(b,p){const sp=speed(),a=clamp(b.off/(p.w/2),-1,1)*.7+(Math.random()-.5)*.1;b.st='';b.vx=sp*Math.sin(a);b.vy=-sp*Math.cos(a);b.y=PY-BR-1;S.k[6]++}
// the launch button: lets go of the balls stuck on this paddle, otherwise shoots with «Raggi»
function act(id){
  if(!S||!live())return;
  const p=pads().find(q=>q.id===id);if(!p)return;
  let any=false;for(const b of S.balls)if(b.st===id){launch(b,p);any=true}
  if(any)return;
  const e=S.pe[id];if(e&&e.l>0&&e.cd<=0){e.cd=.28;S.shots.push({x:p.x-p.w/2+8,y:PY-4,o:p.slot},{x:p.x+p.w/2-8,y:PY-4,o:p.slot});S.k[4]++}
}
function press(k){LP[k].lc++;const id=localIds[k];if(id&&director())act(id)}

/* ---------- simulation (director only) ---------- */
function hitBrick(i,slot,dmg){
  const v=S.B[i];if(!v)return;
  if(v===METAL){S.k[5]++;return}
  S.hits++;S.quiet=0;
  if(v===BOMB){
    S.B[i]=0;score(slot,50);drop(i);
    const r=Math.floor(i/BC),c=i%BC;
    for(let dr=-1;dr<=1;dr++)for(let dc=-1;dc<=1;dc++){const rr_=r+dr,cc=c+dc;if(rr_<0||rr_>=S.R||cc<0||cc>=BC)continue;const j=rr_*BC+cc,w=S.B[j];
      if(!w||w===METAL)continue;if(w===BOMB)hitBrick(j,slot,99);else{S.B[j]=0;score(slot,20)}}
  }else{const nv=Math.max(0,v-dmg);S.B[i]=nv;score(slot,10);if(!nv){score(slot,20);drop(i)}}
  if(!S.B.some(x=>x&&x!==METAL))S.done=1;
}
function drop(i){
  if(mode==='idle'||S.caps.length>=4||Math.random()>.14)return;
  let t=Math.random()*CW.reduce((a,w)=>a+w[1],0),k='L';for(const w of CW){t-=w[1];if(t<=0){k=w[0];break}}
  if(k==='H'&&S.lf>=6)k='T';
  S.caps.push({x:(i%BC+.5)*BW,y:BY+(Math.floor(i/BC)+.5)*BH,k});
}
function take(k,id){
  const e=S.pe[id]||(S.pe[id]={w:0,g:0,l:0,cd:0});
  if(k==='L')e.w=20;else if(k==='C')e.g=20;else if(k==='R')e.l=15;else if(k==='P')S.slow=12;else if(k==='F')S.fire=8;else if(k==='H')S.lf=Math.min(9,S.lf+1);
  else if(k==='T'){const sp=speed(),add=[];
    for(const b of S.balls){if(S.balls.length+add.length>=MAXB)break;
      const vx=b.st?0:b.vx,vy=b.st?-sp:b.vy;
      for(const a of[-.4,.4])if(S.balls.length+add.length<MAXB)add.push({x:b.x,y:b.st?PY-BR-2:b.y,vx:vx*Math.cos(a)-vy*Math.sin(a),vy:vx*Math.sin(a)+vy*Math.cos(a),st:'',off:0,o:b.o,t:0})}
    S.balls.push(...add)}
}
function brickTouch(b){
  const c0=Math.max(0,Math.floor((b.x-BR)/BW)),c1=Math.min(BC-1,Math.floor((b.x+BR)/BW)),r0=Math.max(0,Math.floor((b.y-BR-BY)/BH)),r1=Math.min(S.R-1,Math.floor((b.y+BR-BY)/BH));
  let hit=null,bd=BR*BR;
  for(let r=r0;r<=r1;r++)for(let c=c0;c<=c1;c++){if(!S.B[r*BC+c])continue;
    const x=c*BW,y=BY+r*BH,px=clamp(b.x,x,x+BW),py=clamp(b.y,y,y+BH),d=(b.x-px)**2+(b.y-py)**2;if(d<bd||(d===0&&!hit)){bd=d;hit=[r*BC+c,px,py]}}
  if(!hit)return;
  const[i,px,py]=hit,through=S.fire>0&&S.B[i]!==METAL;
  if(!through){
    let nx=b.x-px,ny=b.y-py;if(!nx&&!ny)ny=-Math.sign(b.vy)||1;
    if(Math.abs(nx)>Math.abs(ny)){b.vx=Math.sign(nx)*Math.abs(b.vx);b.x=px+Math.sign(nx)*BR}else{b.vy=Math.sign(ny)*Math.abs(b.vy);b.y=py+Math.sign(ny)*BR}
  }
  hitBrick(i,b.o,through?99:1);
}
function jitter(b){const a=(Math.random()-.5)*.08,c=Math.cos(a),s=Math.sin(a),vx=b.vx;b.vx=vx*c-b.vy*s;b.vy=vx*s+b.vy*c}
function sim(dt){
  const ps=pads(),sp=speed();
  S.quiet+=dt;
  for(const e of Object.values(S.pe)){e.w=Math.max(0,e.w-dt);e.g=Math.max(0,e.g-dt);e.l=Math.max(0,e.l-dt);e.cd=Math.max(0,e.cd-dt)}
  S.slow=Math.max(0,S.slow-dt);S.fire=Math.max(0,S.fire-dt);
  for(let i=S.balls.length-1;i>=0;i--){const b=S.balls[i];
    if(b.st){const p=ps.find(q=>q.id===b.st);
      if(!p){b.st='';b.vx=0;b.vy=-sp;continue}
      b.off=clamp(b.off,-p.w/2+4,p.w/2-4);b.x=p.x+b.off;b.y=PY-BR-1;b.t-=dt;if(b.t<=0)launch(b,p);continue}
    let m=Math.hypot(b.vx,b.vy)||1;b.vx=b.vx/m*sp;b.vy=b.vy/m*sp;
    if(Math.abs(b.vy)<sp*.28){b.vy=(Math.sign(b.vy)||-1)*sp*.28;b.vx=(Math.sign(b.vx)||1)*Math.sqrt(sp*sp-b.vy*b.vy)}
    // still nothing broken after a while: nudge the angle so a ball does not loop forever between sugar blocks
    if(S.quiet>12){const a=(Math.random()<.5?-1:1)*(.2+Math.random()*.15),c=Math.cos(a),s_=Math.sin(a),vx=b.vx;b.vx=vx*c-b.vy*s_;b.vy=vx*s_+b.vy*c;if(i===0)S.quiet=8}
    const n=Math.ceil(sp*dt/4),sd=dt/n;let gone=false;
    for(let k=0;k<n&&!gone;k++){
      const oy=b.y;b.x+=b.vx*sd;b.y+=b.vy*sd;
      if(b.x<BR){b.x=BR;b.vx=Math.abs(b.vx);jitter(b);S.k[1]++}else if(b.x>FW-BR){b.x=FW-BR;b.vx=-Math.abs(b.vx);jitter(b);S.k[1]++}
      if(b.y<BY-24+BR){b.y=BY-24+BR;b.vy=Math.abs(b.vy);jitter(b);S.k[1]++}
      if(b.y-BR<BY+S.R*BH&&b.y+BR>BY)brickTouch(b);
      if(b.vy>0&&oy+BR<=PY+5&&b.y+BR>=PY){
        for(const p of ps)if(Math.abs(b.x-p.x)<=p.w/2+BR*.8){
          const rel=clamp((b.x-p.x)/(p.w/2),-1,1),a=rel*1.05;b.vx=sp*Math.sin(a);b.vy=-sp*Math.cos(a);b.y=PY-BR;b.o=p.slot;S.k[0]++;
          const e=S.pe[p.id];if(e&&e.g>0&&mode!=='idle'){b.st=p.id;b.off=b.x-p.x;b.t=3}
          break}
        if(b.st)break;
      }
      if(b.y>FH+BR*2){S.balls.splice(i,1);gone=true}
    }
  }
  for(let i=S.caps.length-1;i>=0;i--){const c=S.caps[i];c.y+=140*dt;
    const p=c.y+8>=PY&&c.y-8<=PY+PT?ps.find(q=>Math.abs(c.x-q.x)<q.w/2+14):null;
    if(p){take(c.k,p.id);score(p.slot,30);S.k[3]++;S.caps.splice(i,1)}else if(c.y>FH+20)S.caps.splice(i,1)}
  for(let i=S.shots.length-1;i>=0;i--){const s=S.shots[i];s.y-=720*dt;
    const r=Math.floor((s.y-BY)/BH),c=Math.floor(s.x/BW);
    if(r>=0&&r<S.R&&c>=0&&c<BC&&S.B[r*BC+c]){hitBrick(r*BC+c,s.o,1);S.shots.splice(i,1)}else if(s.y<BY-24)S.shots.splice(i,1)}
  if(!S.balls.length&&!S.done){
    if(mode==='idle'){serve();for(const b of S.balls)if(b.st)launch(b,ps[0]);return}
    S.lf--;S.k[2]++;S.caps=[];S.shots=[];S.pe={};S.slow=0;S.fire=0;
    if(S.lf<=0)S.over=1;else{serve();banner={t:1.6,s:S.lf===1?'Ultima vita!':'Ancora '+S.lf+' vite'}}
  }
}

/* ---------- network: the world travels in M.w; numbers are rounded to keep the message small ---------- */
const R1=v=>Math.round(v*10)/10;
function pack(){
  const pe={};for(const id in S.pe){const e=S.pe[id];if(e.w||e.g||e.l)pe[id]=[R1(e.w),R1(e.g),R1(e.l)]}
  return{s:S.seed,l:S.lv,f:S.lf,r:S.R,c:S.ci,b:S.B.join(''),a:S.balls.slice(0,MAXB).map(b=>[R1(b.x),R1(b.y),Math.round(b.vx),Math.round(b.vy),b.st?M.sl.indexOf(b.st):-1,R1(b.off),b.o]),
    q:S.caps.map(c=>[Math.round(c.x),Math.round(c.y),c.k]),z:S.shots.map(s=>[Math.round(s.x),Math.round(s.y)]),e:pe,sw:R1(S.slow),fi:R1(S.fire),h:S.hits,p:S.pt,o:S.over,d:S.done,k:S.k,mt:S.mt};
}
function unpack(w){
  if(!w||typeof w!=='object')return;
  const R=num(w.r,1,11,4)|0,bs=str(w.b,R*BC);if(bs.length!==R*BC)return;
  const n=S||{balls:[],caps:[],shots:[],pe:{},pt:{}};
  n.seed=num(w.s,1,2147483647,1)|0;n.lv=num(w.l,1,9999,1)|0;n.lf=num(w.f,0,9,0)|0;n.R=R;n.ci=num(w.c,0,5,0)|0;n.mt=num(w.mt,0,1e9,0)|0;
  n.B=[...bs].map(ch=>{const v=ch.charCodeAt(0)-48;return v>=0&&v<=9?v:0});
  const old=n.balls||[];
  n.balls=(Array.isArray(w.a)?w.a.slice(0,MAXB):[]).filter(Array.isArray).map((a,i)=>{const s=num(a[4],-1,7,-1)|0;
    return{x:num(a[0],-20,FW+20,FW/2),y:num(a[1],-20,FH+40,FH/2),vx:num(a[2],-900,900,0),vy:num(a[3],-900,900,0),st:s>=0&&M.sl[s]?M.sl[s]:'',off:num(a[5],-80,80,0),o:num(a[6],0,7,0)|0}});
  n.caps=(Array.isArray(w.q)?w.q.slice(0,8):[]).filter(Array.isArray).map(a=>({x:num(a[0],0,FW,0),y:num(a[1],-20,FH+40,0),k:CAPS[a[2]]?a[2]:'L'}));
  n.shots=(Array.isArray(w.z)?w.z.slice(0,24):[]).filter(Array.isArray).map(a=>({x:num(a[0],0,FW,0),y:num(a[1],-40,FH,0),o:0}));
  n.pe={};if(w.e&&typeof w.e==='object')for(const id of M.sl){const e=w.e[id];if(Array.isArray(e))n.pe[id]={w:num(e[0],0,30,0),g:num(e[1],0,30,0),l:num(e[2],0,30,0),cd:0}}
  n.slow=num(w.sw,0,30,0);n.fire=num(w.fi,0,30,0);n.hits=num(w.h,0,1e7,0)|0;
  n.pt={};if(w.p&&typeof w.p==='object')for(const id of M.sl)n.pt[id]=num(w.p[id],0,1e9,0)|0;
  n.over=w.o?1:0;n.done=w.d?1:0;n.quiet=0;
  n.k=Array.isArray(w.k)&&w.k.length===7?w.k.map(v=>num(v,0,1e9,0)|0):[0,0,0,0,0,0,0];
  S=n;
}
// between two messages from the host the balls keep flying on their own
function glide(dt){
  for(const b of S.balls){if(b.st){const x=padX(b.st);if(x!=null){b.x=x+b.off;b.y=PY-BR-1}continue}
    b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.x<BR){b.x=BR;b.vx=Math.abs(b.vx)}else if(b.x>FW-BR){b.x=FW-BR;b.vx=-Math.abs(b.vx)}if(b.y<BY-24+BR){b.y=BY-24+BR;b.vy=Math.abs(b.vy)}}
  for(const c of S.caps)c.y+=140*dt;for(const s of S.shots)s.y-=720*dt;
}

/* ---------- paddles of this browser ---------- */
function movePads(dt){
  localIds.forEach((id,k)=>{const p=LP[k],c=inp[k],w=padW(id),want=(c.R?1:0)-(c.L?1:0);
    if(want){p.tx=null;p.vx=clamp(p.vx+want*4200*dt,-640,640);if(Math.sign(p.vx)!==want)p.vx=want*120}
    else{p.vx=0;if(p.tx!=null){const d=p.tx-p.x,st=1800*dt;p.x+=Math.abs(d)<=st?d:Math.sign(d)*st}}
    p.x=clamp(p.x+p.vx*dt,w/2,FW-w/2);
    if(c.A){p.hold+=dt;if(p.hold>.3){p.hold=0;press(k)}}else p.hold=0;
  });
  for(const r of RP.values())r.x+=(r.tx-r.x)*Math.min(1,dt*14);
}
let demoX=FW/2;
function demoStep(dt){
  if(!S||S.lv!==3)S=freshS(7,3);
  if(S.done)S=freshS(7+rnd(99),3);
  const b=S.balls.filter(b=>!b.st).sort((a,c)=>c.y-a.y)[0];
  if(b){const goal=b.x+Math.sin(performance.now()/700)*26;demoX+=clamp(goal-demoX,-500*dt,500*dt);demoX=clamp(demoX,44,FW-44)}
  sim(dt);
}

/* ---------- what changed since the last frame: crumbs, flashes and sounds, the same on every screen ---------- */
function changes(){
  if(!S)return;
  const s=VIEW.s,X=x=>VIEW.ox+x*s,Y=y=>VIEW.oy+y*s,t=performance.now();
  if(lastB&&lastLv===S.lv&&lastB.length===S.B.length){
    let pops=0,hits=0;
    for(let i=0;i<S.B.length;i++){const a=lastB[i],b=S.B[i];if(a===b)continue;
      const cx_=(i%BC+.5)*BW,cy=BY+(Math.floor(i/BC)+.5)*BH;FL[i]=t;
      if(!b){pops++;burst(X(cx_),Y(cy),a===BOMB?'#ff9a4a':BCOL[(Math.floor(i/BC)+S.ci)%6][0],a===BOMB?18:9,a===BOMB?320:200)}else hits++}
    if(mode!=='idle'){if(pops>=3)sfx('boom');else if(pops)sfx('pop',S.hits);else if(hits)sfx('hit')}
  }
  if(lastK&&mode!=='idle'){const d=S.k.map((v,i)=>v-lastK[i]);
    if(d[0]>0)sfx('pad');if(d[1]>0)sfx('wall');if(d[2]>0)sfx('lost');if(d[3]>0)sfx('cap');if(d[4]>0)sfx('zap');if(d[5]>0)sfx('metal');if(d[6]>0)sfx('launch')}
  lastB=S.B.slice();lastLv=S.lv;lastK=S.k.slice();
}

const GAME={dbg:{get S(){return S},LP,RP,act},
  max:4,goal:1,bots:false,local:true,localBots:false,countMs:2000,endMs:2400,pubMs:60,noRoundScore:true,minNet:2,
  blurb:'Una paletta, una pallina mochi e un muro di dolcetti sempre nuovo. Rompili tutti e passa al livello dopo.',
  soloLabel:'Gioca da solo',localLabel:'In due sullo stesso PC',netLabel:'Squadra in rete',
  hint:'Invio per giocare · frecce, mouse o dito per la paletta · spazio lancia',
  pauseText:'I dolcetti restano al loro posto.',
  mInit(){return{}},
  reset(){S=null;RP.clear();lastB=null;lastK=null;FL={};banner={t:0,s:''};for(const p of LP){p.x=FW/2;p.vx=0;p.tx=null;p.lc=0;p.hold=0}for(const c of inp){c.L=c.R=c.A=0}},
  roundInit(){
    const fresh=!S||S.over||S.mt!==M.mt||M.rd===1||mode==='idle';
    if(fresh){S=freshS(1+rnd(2147483646),1);S.lf=2+Math.max(1,M.sl.length)}
    else{
      const bonus=100+20*S.lv;for(const id of M.sl)if(present(id))S.pt[id]=(S.pt[id]||0)+bonus;
      if(S.lv%5===0)S.lf=Math.min(9,S.lf+1);
      const L=genLevel(S.seed,S.lv+1);Object.assign(S,{lv:S.lv+1,R:L.R,B:L.B,ci:L.ci,caps:[],shots:[],pe:{},slow:0,fire:0,hits:0,done:0,quiet:0});
    }
    serve();
  },
  onRound(){fx.length=0;FL={};
    // every level starts with the paddles spread along the bottom
    localIds.forEach((id,k)=>{const i=Math.max(0,M.sl.indexOf(id));LP[k].x=FW*(i+1)/(M.sl.length+1);LP[k].tx=null;LP[k].vx=0});
    if(M.rd===1)tipT=8;if(S&&S.lv>1&&S.lv%5===1)banner={t:2.2,s:'Vita in più!'}},
  director(){
    if(!S)return null;
    if(mode==='net'&&!M.sl.some(id=>present(id)))return this.fin();
    if(S.over)return this.fin();
    if(S.done)return{win:null};
    return null;
  },
  fin(){if(mode==='solo'){const p=S.pt.p1||0;if(p>best.pt){best={pt:p,lv:S.lv};store.set('kwbrick-best',best)}}return{win:null,final:true,champ:'team'}},
  update(dt,run){
    if(mode==='idle'){demoStep(dt);changes();return}
    if(!S)return;
    if(M.ph==='count'||M.ph==='run')movePads(dt);
    tipT=Math.max(0,tipT-dt);banner.t=Math.max(0,banner.t-dt);
    if(director()){if(run)sim(dt);if(mode==='net')M.w=pack()}
    else if(run)glide(dt);
    changes();
  },
  draw(g,t){drawGame(g,t)},
  resize(){lastB=null},
  mine(){return localIds.map((id,k)=>({i:id,x:Math.round(LP[k].x),l:LP[k].lc}))},
  apply(e,pid){
    if(!e||e.i!==pid||localIds.includes(pid)||!M.sl.includes(pid))return;
    const x=num(e.x,0,FW,FW/2),l=num(e.l,0,1e9,0)|0;let r=RP.get(pid);
    if(!r){RP.set(pid,{x,tx:x,lc:l});return}
    r.tx=x;if(r.lc==null||l<r.lc)r.lc=l;else if(l>r.lc){r.lc=l;if(director())act(pid)}
  },
  adopt(m){if(m&&m.w)unpack(m.w)},
  hostChange(h){if(h&&S)S.quiet=0},
  out(id){return mode==='net'&&!present(id)},
  scoreText(id){return String(S&&S.pt[id]||0)},
  roundLine(){
    if(!S||mode==='idle')return'Rompi tutti i dolcetti per passare al livello dopo.';
    const tot=M.sl.reduce((a,id)=>a+(S.pt[id]||0),0);
    return'Livello '+S.lv+' · vite '+S.lf+(M.sl.length>1?' · squadra '+tot:'')+(mode==='solo'&&best.pt?' · record '+best.pt:'');
  },
  endText(){return S&&S.over?'Niente più vite':'Livello superato!'},
  overText(){
    if(!S)return null;
    const tot=M.sl.reduce((a,id)=>a+(S.pt[id]||0),0);
    if(mode==='solo')return['Fine partita','Livello '+S.lv+' · '+tot+' punti'+(best.pt===tot&&tot>0?' · nuovo record!':' · record '+best.pt)];
    return['Fine partita','Livello '+S.lv+' · squadra '+tot+' punti · '+M.sl.map(id=>nameOf(id)+' '+(S.pt[id]||0)).join(' · ')];
  },
  key(e,down){
    const L=mode==='local';
    const map=L?{KeyA:[0,'L'],KeyD:[0,'R'],KeyW:[0,'A'],Space:[0,'A'],ArrowLeft:[1,'L'],ArrowRight:[1,'R'],ArrowUp:[1,'A'],Enter:[1,'A']}
               :{ArrowLeft:[0,'L'],KeyA:[0,'L'],ArrowRight:[0,'R'],KeyD:[0,'R'],ArrowUp:[0,'A'],KeyW:[0,'A'],Space:[0,'A'],Enter:[0,'A']};
    const k=map[e.code];if(!k)return false;
    if(k[1]==='A'&&down&&!e.repeat&&!inp[k[0]].A)press(k[0]);
    inp[k[0]][k[1]]=down?1:0;return true;
  },
  blur(){for(const c of inp){c.L=c.R=c.A=0}},
  pad(a,down){if(a==='A'&&down&&!inp[0].A)press(0);inp[0][a]=down?1:0},
  pointer(t,x,y,e){
    if(!localIds.length||!(M.ph==='count'||M.ph==='run'))return;
    const fx_=(x-VIEW.ox)/VIEW.s;
    if(t==='pointerdown'){LP[0].tx=fx_;press(0)}
    else if(t==='pointermove'&&(e.pointerType==='mouse'||e.buttons))LP[0].tx=fx_;
  },
  sfx(k,a){
    if(k==='pad')tone(330,.07,'triangle',.06,0,1.5);
    else if(k==='wall')tone(520,.04,'sine',.03);
    else if(k==='pop')tone(660+((a||0)%8)*45,.09,'square',.035,0,1.3);
    else if(k==='hit')tone(440,.06,'triangle',.04,0,.8);
    else if(k==='metal')tone(1250,.06,'sine',.03,0,.95);
    else if(k==='boom'){tone(160,.3,'sawtooth',.05,0,.35);tone(90,.35,'triangle',.06,.02,.5)}
    else if(k==='cap')[784,988,1175].forEach((f,i)=>tone(f,.09,'triangle',.05,i*.05));
    else if(k==='zap')tone(1400,.08,'square',.025,0,.5);
    else if(k==='launch')tone(392,.1,'triangle',.05,0,1.6);
    else if(k==='lost')[392,330,262].forEach((f,i)=>tone(f,.14,'triangle',.05,i*.1));
  }
};

/* ---------- drawing ---------- */
function brickFace(g,x,y,happy){
  g.fillStyle='#2b1846';g.strokeStyle='#2b1846';g.lineWidth=1.3;g.lineCap='round';
  if(happy){for(const k of[-1,1]){g.beginPath();g.moveTo(x+k*5-2,y);g.lineTo(x+k*5,y-2);g.lineTo(x+k*5+2,y);g.stroke()}}
  else for(const k of[-1,1]){g.beginPath();g.arc(x+k*5,y-1,1.4,0,7);g.fill()}
  g.beginPath();g.arc(x,y+1.5,2,.2,Math.PI-.2);g.stroke();
}
function drawBrick(g,i,v,t){
  const r=Math.floor(i/BC),c=i%BC,x=c*BW+1.5,y=BY+r*BH+1.5,w=BW-3,h=BH-3,fl=FL[i]&&t-FL[i]<220;
  if(v===METAL){
    rr(g,x,y,w,h,5);g.fillStyle='#d9d1ea';g.fill();g.save();g.clip();g.strokeStyle='#bdb2d6';g.lineWidth=4;
    for(let k=-h;k<w;k+=10){g.beginPath();g.moveTo(x+k,y+h);g.lineTo(x+k+h,y);g.stroke()}g.restore();
    rr(g,x,y,w,h,5);g.strokeStyle='#8f80b3';g.lineWidth=1.5;g.stroke();
    g.fillStyle='#8f80b3';for(const k of[5,w-5]){g.beginPath();g.arc(x+k,y+h/2,1.6,0,7);g.fill()}
    if(fl){rr(g,x,y,w,h,5);g.fillStyle='rgba(255,255,255,.6)';g.fill()}
    return;
  }
  if(v===BOMB){
    rr(g,x,y,w,h,7);g.fillStyle='#4a2e75';g.fill();g.strokeStyle='#2b1846';g.lineWidth=1.5;g.stroke();
    g.fillStyle='#2b1846';g.beginPath();g.arc(x+w/2,y+h/2+1,6.5,0,7);g.fill();
    g.strokeStyle='#ffd84a';g.lineWidth=1.5;g.beginPath();g.moveTo(x+w/2+4,y+h/2-4);g.quadraticCurveTo(x+w/2+8,y+h/2-8,x+w/2+11,y+h/2-6);g.stroke();
    const sp=.5+.5*Math.sin(t*12+i);g.fillStyle=sp>.5?'#ff9a4a':'#ffd84a';g.beginPath();g.arc(x+w/2+11,y+h/2-6,1.8+sp*1.4,0,7);g.fill();
    return;
  }
  const pal=BCOL[(r+S.ci)%6];
  if(v>=3){rr(g,x,y,w,h,6);g.fillStyle='#8a5a44';g.fill();
    g.fillStyle=v>=4?'#ffd84a':pal[0];rr(g,x+1,y+1,w-2,h*.45,5);g.fill();
    const cols=['#fff6fb','#7cc8ff','#6fe0b0','#ffd84a'];for(let k=0;k<5;k++){g.fillStyle=cols[(k+i)%4];g.fillRect(x+5+k*7.2,y+h-5-(k%2)*3,3,1.6)}}
  else if(v===2){rr(g,x,y,w,h,6);g.fillStyle=pal[1];g.fill();rr(g,x+2,y+2,w-4,h*.42,5);g.fillStyle=pal[0];g.fill();
    g.fillStyle='rgba(255,255,255,.5)';for(let k=0;k<3;k++){g.beginPath();g.arc(x+8+k*12,y+h*.42+2,2,0,Math.PI);g.fill()}}
  else{rr(g,x,y,w,h,6);g.fillStyle=pal[0];g.fill();rr(g,x+3,y+2,w-6,5,3);g.fillStyle=pal[2];g.fill()}
  rr(g,x,y,w,h,6);g.strokeStyle='rgba(43,24,70,.55)';g.lineWidth=1.3;g.stroke();
  if(v<3)brickFace(g,x+w/2,y+h/2+2,fl);
  if(fl){rr(g,x,y,w,h,6);g.fillStyle='rgba(255,255,255,.55)';g.fill()}
}
function drawPaddle(g,p,t,label){
  const C=PAL[p.slot%4],e=S.pe[p.id]||{},x=p.x-p.w/2;
  g.fillStyle='rgba(43,24,70,.18)';g.beginPath();g.ellipse(p.x,PY+PT+6,p.w*.5,4,0,0,7);g.fill();
  if(e.l>0){g.fillStyle='#4a2e75';for(const k of[x+4,x+p.w-12]){rr(g,k,PY-7,8,10,3);g.fill()}g.fillStyle='#ff8cc0';for(const k of[x+8,x+p.w-8]){g.beginPath();g.arc(k,PY-7,2,0,7);g.fill()}}
  const gr=g.createLinearGradient(0,PY,0,PY+PT);gr.addColorStop(0,C.l);gr.addColorStop(.55,C.b);gr.addColorStop(1,C.d);
  rr(g,x,PY,p.w,PT,PT/2);g.fillStyle=gr;g.fill();g.strokeStyle='#2b1846';g.lineWidth=1.8;g.stroke();
  if(e.g>0){g.fillStyle='#6fe0b0';rr(g,x+4,PY-2,p.w-8,5,2.5);g.fill();for(let k=0;k<3;k++){const dx=x+p.w*(.25+k*.25),d=3+2*Math.sin(t*3+k);g.beginPath();g.ellipse(dx,PY+PT+d,2.2,d,0,0,7);g.fill()}}
  face(g,p.x,PY+PT/2+1,9.5,0,0);
  if(label){g.font='600 12px Fredoka,sans-serif';g.textAlign='center';g.textBaseline='top';g.lineJoin='round';g.lineWidth=3;g.strokeStyle='#fff6fb';const ly=PY+PT+6+(p.slot%2)*13;g.strokeText(label,p.x,ly);g.fillStyle=C.d;g.fillText(label,p.x,ly)}
}
function drawGame(g,t){
  if(!S)return;
  const s=Math.min((W-12)/FW,(H-12)/FH),ox=(W-FW*s)/2,oy=(H-FH*s)/2;
  if(s!==VIEW.s||ox!==VIEW.ox)VIEW={s,ox,oy};
  g.save();g.translate(ox,oy);g.scale(s,s);
  // the field: a candy box with striped walls
  rr(g,-6,-6,FW+12,FH+12,24);g.fillStyle='#fff6fb';g.fill();
  rr(g,0,0,FW,FH,18);const bg=g.createLinearGradient(0,0,0,FH);bg.addColorStop(0,'#efe6ff');bg.addColorStop(1,'#ffe3f0');g.fillStyle=bg;g.fill();
  g.save();g.clip();
  g.fillStyle='rgba(179,147,255,.16)';for(let yy=BY-10;yy<FH;yy+=36)for(let xx=(yy/36%2)*18;xx<FW;xx+=36){g.beginPath();g.arc(xx,yy,4,0,7);g.fill()}
  g.fillStyle='#4a2e75';g.fillRect(0,0,FW,BY-26);
  g.fillStyle='#ff8cc0';for(let xx=-20;xx<FW;xx+=26){g.beginPath();g.moveTo(xx,BY-26);g.lineTo(xx+13,BY-26);g.lineTo(xx+23,BY-20);g.lineTo(xx+10,BY-20);g.fill()}
  // top bar: level, lives, effects
  g.textBaseline='middle';g.font='700 20px Fredoka,sans-serif';g.textAlign='left';g.fillStyle='#fff6fb';
  g.fillText(mode==='idle'?'KWBrick':'Livello '+S.lv,16,(BY-26)/2);
  g.fillStyle='#ff8cc0';const nl=Math.min(S.lf,9);for(let k=0;k<nl;k++)heart(g,FW-20-k*22,(BY-26)/2-1,7);
  const eff=[];if(S.fire>0)eff.push(['F',S.fire]);if(S.slow>0)eff.push(['P',S.slow]);
  eff.forEach(([k,v],j)=>{const x=FW/2-((eff.length-1)*70)/2+j*70;rr(g,x-32,(BY-26)/2-11,64,22,11);g.fillStyle=CAPS[k][1];g.fill();g.font='600 13px Fredoka,sans-serif';g.textAlign='center';g.fillStyle='#2b1846';g.fillText(CAPS[k][0]+' '+Math.ceil(v),x,(BY-26)/2+1)});
  // sweets
  for(let i=0;i<S.B.length;i++)if(S.B[i])drawBrick(g,i,S.B[i],t);
  // capsules
  for(const c of S.caps){const C=CAPS[c.k];rr(g,c.x-16,c.y-8,32,16,8);g.fillStyle=C[1];g.fill();g.strokeStyle='#2b1846';g.lineWidth=1.5;g.stroke();
    rr(g,c.x-13,c.y-6,26,4,2);g.fillStyle='rgba(255,255,255,.6)';g.fill();
    if(c.k==='H'){g.fillStyle='#fff';heart(g,c.x,c.y,5)}else bigText(g,c.k,c.x,c.y+1,13)}
  // shots
  g.fillStyle='#ff5c8a';for(const sh of S.shots){rr(g,sh.x-2,sh.y-8,4,12,2);g.fill()}
  // paddles
  const ps=pads();
  for(const p of ps)drawPaddle(g,p,t,mode==='net'||mode==='local'?nameOf(p.id):'');
  // balls
  for(const b of S.balls){
    if(S.fire>0){g.fillStyle='rgba(255,154,74,.35)';g.beginPath();g.arc(b.x,b.y,BR+5+Math.sin(t*20)*1.5,0,7);g.fill()}
    else if(!b.st){g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.arc(b.x-b.vx*.02,b.y-b.vy*.02,BR*.85,0,7);g.fill()}
    g.fillStyle=S.fire>0?'#ffd2a8':'#fff6fb';g.beginPath();g.arc(b.x,b.y,BR,0,7);g.fill();g.strokeStyle='#2b1846';g.lineWidth=1.5;g.stroke();
    g.fillStyle='#2b1846';for(const k of[-1,1]){g.beginPath();g.arc(b.x+k*2.4,b.y-.5,1,0,7);g.fill()}
    g.fillStyle='rgba(255,100,160,.6)';for(const k of[-1,1]){g.beginPath();g.arc(b.x+k*4.2,b.y+2,1.2,0,7);g.fill()}
  }
  g.restore();
  // words over the field
  const mine_=localIds.some(id=>S.balls.some(b=>b.st===id));
  if(mode!=='idle'&&live()&&mine_&&tipT>0)bigText(g,coarse?'Tocca per lanciare':'Spazio per lanciare',FW/2,PY-70,18,'#fff');
  if(banner.t>0)bigText(g,banner.s,FW/2,FH*.55,30,'#ffd84a');
  g.restore();
}
