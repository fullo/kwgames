/* ======================================================================================================
   KWSky: a mochi with a little jetpack flies over a chequered candy plain that scrolls into the distance.
   Pseudo-3D world: x left/right (the mochi stays in -1..1), y height (ground at 0), z distance ahead of the
   mochi plane (z=0); the camera sits CD behind that plane. Bubbles fly forward along z, enemies come from far.
   The director owns the world S (stages, enemies, star pellets, obstacles, bubbles, hearts, score). Every
   browser moves its own mochi, checks its own dodges and sends position, new bubbles and a hit counter;
   online the host spawns those bubbles in its world, resolves the pops and keeps the hearts.
   ====================================================================================================== */
const CD=3,ZFAR=38,ZFOG=26,ZSHOT=32,VSHOT=30,PR=.07,PSPD=1.7,YMIN=.06,YMAX=1.45,COOL=.15,TZ=1.6,TX=.5,HEARTS=3,MAXSH=10;
const PTS=[100,150,120,1500,200];
function mul32(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hsh(a,b){let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+0x632be5ab,0xc2b2ae35);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;h=Math.imul(h,0x297a2d39);h^=h>>>15;return h>>>0}
const hexc=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
const PALS=[
  {sky:['#3d2563','#ff9cc8'],gr:['#ffe0ee','#ff9cc8'],fog:'#ffc2dc',hill:'#8a5ab8',sun:'#fff3bd'},
  {sky:['#2b1846','#7ee6bc'],gr:['#dcfbee','#7ee6bc'],fog:'#b5f0d6',hill:'#3f8f7a',sun:'#fff6fb'},
  {sky:['#4a2e75','#ffe07a'],gr:['#fff6cc','#ffd84a'],fog:'#ffeaa0',hill:'#c9785a',sun:'#fff6fb'},
  {sky:['#2b1846','#8fd0ff'],gr:['#e0f2ff','#8fd0ff'],fog:'#bfe3ff',hill:'#4a6fc0',sun:'#fff3bd'},
  {sky:['#1d1238','#d9c8ff'],gr:['#f0e8ff','#c3adff'],fog:'#e0d4ff',hill:'#6b4aa3',sun:'#ffd6ea'},
  {sky:['#120a24','#5a3d8a'],gr:['#5a3d8a','#7b5cb0'],fog:'#4a2e75',hill:'#2b1846',sun:'#fff6fb',night:1}
].map(p=>Object.assign(p,{_:{s0:hexc(p.sky[0]),s1:hexc(p.sky[1]),g0:hexc(p.gr[0]),g1:hexc(p.gr[1]),fog:hexc(p.fog),hill:hexc(p.hill),sun:hexc(p.sun)}}));
const CANDY=[{b:'#ff8cc0',d:'#d1609a',l:'#ffd6ea'},{b:'#6fe0b0',d:'#36a878',l:'#d2f9e9'},{b:'#ffd84a',d:'#d9a800',l:'#fff3bd'},{b:'#7cc8ff',d:'#3f8fcf',l:'#d8efff'},{b:'#c3adff',d:'#8a6ad0',l:'#efe6ff'},{b:'#ffb38a',d:'#e07a4a',l:'#ffe3d2'}];
const r2=v=>Math.round(v*100)/100,r3=v=>Math.round(v*1000)/1000;
/* ---------- state ---------- */
let S=null;                 // the world: authoritative on the director, a view of the host's world elsewhere
let me={};                  // mochi moved by this browser: id -> {x,y,vx,vy,cool,q,hits,inv,shots,sent,ck}
let view={};                // mochi moved elsewhere, smoothed: id -> {x,y,tx,ty}
const inp=[{L:0,R:0,U:0,D:0,F:0},{L:0,R:0,U:0,D:0,F:0}];
const ptr={on:0,x:0,y:0};
const lastH={},lastQ={};
let deco=[],decoD=0,camF={x:0,y:.8},CAM=null,seenEv=0,flash=0,shake=0,newBest=false,demo=null,scroll=0,popT=0;
let best=store.get('kwsky-best',null);if(!best||typeof best!=='object')best={sc:0,st:0};best={sc:num(best.sc,0,1e9,0)|0,st:num(best.st,0,1e5,0)|0};
function newS(seed){return{seed,st:0,sp:9,T:0,t:0,d:0,ph:'go',pa:0,pp:0,palT:1,bn:'',bt:0,sc:0,eid:0,nid:1,en:[],ob:[],pe:[],sh:[],pl:{},ev:[],plan:[],wi:0,obT:2.5,boss:null,bo:0,rng:mul32(seed),clrT:0,view:false,ct:0}}
function newMe(slot){return{x:[-.35,.35,-.7,.7][slot%4],y:.75,vx:0,vy:0,cool:0,q:0,hits:0,inv:0,shots:[],sent:[],ck:new Set(),f:0}}
function posOf(id){return me[id]||view[id]||null}
function alivePl(id){const p=S&&S.pl[id];return!!(p&&p.hp>0)}
/* ---------- camera and projection (only for drawing; the world logic never looks at it) ---------- */
function camFor(fx_,fy_){
  const port=W<H*.95,KX=port?.55:.3,KY=.25,TL=.4,CY0=1.35;
  // one mochi per screen: the camera follows it, so it can be bigger; two on one screen: both must fit
  const G=Math.max(30,localIds.length>1&&mode==='local'?Math.min(.46*W,.53*H):Math.min(.44*W/(1-KX),.62*H));
  const cx_=KX*fx_,cy_=CY0+KY*(fy_-.8),HOR=.6*H-(CY0-.8)*G+(cy_-CY0)*G*TL;
  return{G,F:G*CD,cx:cx_,cy:cy_,HOR};
}
function prj(c,x,y,z){const d=z+CD;if(d<.3)return null;const k=c.F/d;return{x:W/2+(x-c.cx)*k,y:c.HOR-(y-c.cy)*k,k}}
function focus(over,ox,oy){
  let n=0,x=0,y=0;
  for(const id of localIds){const m=me[id];if(!m)continue;const px=id===over?ox:m.x,py=id===over?oy:m.y;x+=px;y+=py;n++}
  return n?[x/n,y/n]:[0,.8];
}
// screen point -> where the mochi must be so that it shows up under the pointer (the camera follows it a bit)
function unproj(id,sx,sy){
  const m=me[id];let x=m.x,y=m.y;
  for(let i=0;i<5;i++){const f=focus(id,x,y),c=camFor(f[0],f[1]);x=clamp(c.cx+(sx-W/2)/c.G,-1,1);y=clamp(c.cy-(sy-c.HOR)/c.G,YMIN,YMAX)}
  return[x,y];
}
/* ---------- the world, director side ---------- */
function ev(ty,x,y,z,c){S.eid++;S.ev.push({id:S.eid,ty,x,y,z,c:c|0});if(S.ev.length>16)S.ev.shift()}
function banner(s,t){S.bn=s;S.bt=t}
function addEn(o){const e=Object.assign({id:S.nid++,a:0,st:0,b:0,vx:0,vy:0,vz:0,sh:0,mhp:o.hp},o);S.en.push(e);return e}
function addOb(k,x,z,h,s,c){S.ob.push({id:S.nid++,k,x,z,h,s,c:c==null?Math.floor(S.rng()*6):c})}
function shuffle(a,r){for(let i=a.length-1;i>0;i--){const j=Math.floor(r()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function planStage(st,r){
  const out=[];
  if(st%4===0){out.push({t:1.2,ty:'obs',s:Math.floor(r()*1e9)},{t:4.5,ty:'obs',s:Math.floor(r()*1e9)},{t:7.5,ty:'boss'});return out}
  const kinds=st===1?['jel','sau']:st===2?['sau','can']:st===3?['jel','sau','can']:shuffle(['jel','sau','can'],r).slice(0,2+(r()<.5?1:0));
  const n=Math.min(13,6+st),gap=Math.max(2.1,3.3-.12*st);let t=1.6;
  for(let i=0;i<n;i++){const ty=i%3===2&&r()<.7?'obs':kinds[Math.floor(r()*kinds.length)];out.push({t,ty,s:Math.floor(r()*1e9)});t+=gap*(ty==='obs'?.7:1)*(.85+r()*.3)}
  return out;
}
function nextStage(){
  S.st++;S.t=0;S.wi=0;S.sp=Math.min(16,9+.55*(S.st-1));
  const r=mul32(hsh(S.seed,S.st*7+1));
  let p=Math.floor(r()*PALS.length);if(S.st>1&&p===S.pa)p=(p+1+Math.floor(r()*(PALS.length-1)))%PALS.length;
  S.pp=S.st>1?S.pa:p;S.pa=p;S.palT=S.st>1?0:1;
  S.boss=null;S.plan=planStage(S.st,mul32(hsh(S.seed,S.st*7+2)));S.ph=S.st%4===0?'boss':'go';
  banner('Tappa '+S.st,S.st===1?2.5:2.2);
  if(S.st>1)for(const id in S.pl){const q=S.pl[id];if(q.hp<=0&&present(id)){q.hp=1;const o=posOf(id);if(o)ev(7,o.x,o.y,0,M.sl.indexOf(id))}}
}
function clearStage(){S.ph='clr';S.clrT=2.6;const b=300*S.st;S.sc+=b;banner('Tappa superata! +'+b,2.3);ev(4,0,1,10,0)}
function pickTarget(){
  const ids=M.sl.filter(id=>alivePl(id)&&present(id)&&posOf(id));if(!ids.length)return null;
  return posOf(ids[Math.floor(S.rng()*ids.length)]);
}
function fire(e,n,spr){
  if(S.pe.length>=48)return;const tg=pickTarget();if(!tg)return;
  const T=clamp(e.z/(4.5+.25*S.st),1.2,3.2);
  for(let i=0;i<n;i++){const off=(i-(n-1)/2)*spr,tx=clamp(tg.x+off,-1.1,1.1),ty=clamp(tg.y+off*.3,0,YMAX);
    S.pe.push({id:S.nid++,x:e.x,y:e.y,z:e.z,vx:(tx-e.x)/T,vy:(ty-e.y)/T,vz:-e.z/T})}
}
function spawnWave(w){
  const r=mul32(w.s||1),st=S.st;
  if(w.ty==='jel'){
    const n=2+(r()<.35+st*.05?1:0)+(st>=6?1:0),hz=8+r()*3;
    for(let i=0;i<n;i++){const hx=(n===1?0:-.75+1.5*i/(n-1))+(r()-.5)*.2,hy=.4+r()*.95;
      addEn({k:0,x:hx,y:hy+.6,z:ZFAR+i*1.5,hp:st>=7?2:1,r:.13,c:Math.floor(r()*6),p:{hx,hy,hz:hz+(r()-.5)*2,hold:3.2+r()*1.5,ph:r()*6,ft:.6+r()*1.2}})}
  }else if(w.ty==='sau'){
    const n=5+Math.floor(r()*3),shape=Math.floor(r()*4),oy=.35+r()*.9,ox=(r()-.5)*.8,A=.25+r()*.45,wv=.7+r()*.8,ph=r()*6,c=Math.floor(r()*6);
    for(let i=0;i<n;i++){const u=i-(n-1)/2;let dx=0,dy=0,dz=0;
      if(shape===0){dx=u*.22;dz=Math.abs(u)*1.2}else if(shape===1)dx=u*.24;else if(shape===2)dz=i*1.6;else{const a=i/n*Math.PI*2;dx=Math.cos(a)*.35;dy=Math.sin(a)*.3}
      addEn({k:1,x:ox+dx,y:oy+dy,z:ZFAR+dz,hp:1,r:.14,c,p:{ox:ox+dx,oy:oy+dy,A,w:wv,ph:ph+(shape===2?i*.5:0),fz:r()<.25+st*.04?10+r()*8:-99}})}
  }else if(w.ty==='can'){
    const tg=r()<.5?pickTarget():null,n=6+Math.floor(r()*3),cx_=tg?clamp(tg.x,-.8,.8):(r()-.5)*1.1,cy_=tg?clamp(tg.y,.4,1.2):.5+r()*.6,R=.25+r()*.25,wv=(r()<.5?-1:1)*(1.6+r()*1.2),c=Math.floor(r()*6);
    for(let i=0;i<n;i++)addEn({k:2,x:cx_,y:cy_,z:ZFAR+i*1.1,hp:1,r:.1,c,p:{cx:cx_,cy:cy_,R,w:wv,ph:i*.9}});
  }else if(w.ty==='obs'){obsPattern(r,st);S.obT=Math.max(S.obT,2.2)}
  else if(w.ty==='boss')spawnBoss();
}
function obsPattern(r,st){
  const kind=Math.floor(r()*3),c=Math.floor(r()*6);
  if(kind===0){const gx=(r()-.5)*1.4;for(let i=0;i<9;i++){const x=-1.2+.3*i;if(Math.abs(x-gx)<.28)continue;addOb(1,x,ZFAR,1.75,.13,c)}}
  else if(kind===1){const n=4+Math.min(3,st>>1);let side=r()<.5?-1:1;for(let i=0;i<n;i++){addOb(0,side*(.25+r()*.55),ZFAR+i*3.2,.7+r()*.7,.15+r()*.05);side=-side}}
  else for(let i=0;i<6;i++)addOb(1,(r()-.5)*2.2,ZFAR+r()*6,.25+r()*.5,.1+r()*.05,c);
}
function randomOb(){
  const r=S.rng;
  if(r()<.6)addOb(0,(r()-.5)*2.2,ZFAR,.4+r()*.9,.13+r()*.06);
  else addOb(1,(r()-.5)*2.2,ZFAR,r()<.15*Math.min(1,S.st/4)?1.75:.3+r()*.8,.1+r()*.05);
}
function spawnBoss(){
  const st=S.st,n=Math.min(14,7+2*Math.floor(st/4));
  const h=addEn({k:3,x:0,y:1.1,z:ZFAR,hp:8+st,r:.27,c:0,p:{}});
  S.boss={h:h.id,hist:[],a:0,ent:1,ft:2.5,sf:1.5,n};
  for(let i=0;i<n;i++)addEn({k:4,x:0,y:1.1,z:ZFAR+.1,hp:2+Math.floor(st/8),r:.19,c:i%6,p:{i}});
  banner('Arriva il Serpentone!',2.4);ev(5,0,1,ZFAR,0);
}
function stepBoss(dt){
  const B=S.boss;if(!B)return;const h=S.en.find(e=>e.id===B.h);if(!h){S.boss=null;return}
  B.a+=dt;const a=B.a,tx=.8*Math.sin(.9*a),ty=.85+.45*Math.sin(1.45*a+1),tz=9+2*Math.sin(.55*a);
  if(B.ent){h.z-=10*dt;const k=Math.min(1,dt*2);h.x+=(tx-h.x)*k;h.y+=(ty-h.y)*k;if(h.z<=tz)B.ent=0}
  else{const k=Math.min(1,dt*3);h.x+=(tx-h.x)*k;h.y+=(ty-h.y)*k;h.z+=(tz-h.z)*k}
  const L=B.hist[0];if(!L||Math.hypot(h.x-L[0],h.y-L[1],(h.z-L[2])*.5)>.03){B.hist.unshift([h.x,h.y,h.z]);if(B.hist.length>500)B.hist.pop()}
  const segs=S.en.filter(e=>e.k===4&&!e.dead).sort((p,q)=>p.p.i-q.p.i);
  // body: segment j sits (j+1)*SP behind the head, measured along the path the head took
  const SP=.34,k=Math.min(1,dt*10),place=(e,q)=>{e.x+=(q[0]-e.x)*k;e.y+=(q[1]-e.y)*k;e.z+=(q[2]-e.z)*k};
  let acc=0,j=0,prev=[h.x,h.y,h.z];
  for(let i=0;i<B.hist.length&&j<segs.length;i++){const q=B.hist[i];acc+=Math.hypot(q[0]-prev[0],q[1]-prev[1],(q[2]-prev[2])*.5);prev=q;while(j<segs.length&&acc>=(j+1)*SP){place(segs[j],q);j++}}
  for(;j<segs.length;j++)place(segs[j],prev);
  h.sh=segs.length?1:0;
  if(!B.ent){
    B.ft-=dt;if(B.ft<=0){fire(h,3+(S.st>=8?2:0),.22);B.ft=Math.max(1.5,2.8-.08*S.st)}
    B.sf-=dt;if(B.sf<=0&&segs.length){fire(segs[Math.floor(S.rng()*segs.length)],1,0);B.sf=1.1+S.rng()*.8}
  }
}
function bossDown(h){
  S.boss=null;const b=1500+100*S.st;S.sc+=b-PTS[3];ev(6,h.x,h.y,h.z,0);
  for(const id of M.sl){const q=S.pl[id];if(q&&q.hp>0&&q.hp<HEARTS){q.hp++;const o=posOf(id);if(o)ev(7,o.x,o.y,0,M.sl.indexOf(id))}}
  for(const e of S.en)if(e.k===4)e.dead=1;
  clearStage();
}
function stepEn(e,dt){
  const p=e.p;e.a+=dt;
  if(e.k===0){
    if(e.st===0){e.z-=(S.sp*.55+4)*dt;const k=Math.min(1,dt*1.5);e.x+=(p.hx-e.x)*k;e.y+=(p.hy-e.y)*k;if(e.z<=p.hz){e.st=1;e.b=0}}
    else if(e.st===1){e.b+=dt;const k=Math.min(1,dt*4);e.x+=(p.hx+.22*Math.sin(1.3*e.b+p.ph)-e.x)*k;e.y+=(p.hy+.1*Math.sin(2.2*e.b+p.ph)-e.y)*k;e.z+=(p.hz+.4*Math.sin(.9*e.b)-e.z)*k;
      p.ft-=dt;if(p.ft<=0){fire(e,S.st>=5&&S.rng()<.3?2:1,.25);p.ft=Math.max(.9,2.3-.1*S.st)*(.8+S.rng()*.4)}if(e.b>p.hold)e.st=2}
    else{e.y+=1.3*dt;e.z+=3*dt;if(e.y>2.6)e.dead=1}
  }else if(e.k===1){
    e.z-=(S.sp+2)*dt;e.x=p.ox+p.A*Math.sin(p.w*e.a+p.ph);e.y=p.oy+.15*Math.sin(1.7*e.a+p.ph);
    if(p.fz>0&&e.z<p.fz){fire(e,1,0);p.fz=-99}if(e.z<-1.5)e.dead=1;
  }else if(e.k===2){
    e.z-=(S.sp*.8+3)*dt;const an=p.ph+p.w*e.a;e.x=p.cx+p.R*Math.cos(an);e.y=p.cy+p.R*.8*Math.sin(an);if(e.z<-1.5)e.dead=1;
  }
}
function obDist(o,x,y){
  const dx=Math.abs(x-o.x);
  if(o.k===1)return y<o.h?dx-o.s:Math.hypot(Math.max(0,dx-o.s),y-o.h);
  return Math.min(Math.hypot(x-o.x,y-o.h)-o.s,y<o.h?dx-.03:9);
}
function hitEn(e,s){
  if(e.k===3&&e.sh){ev(2,s.x,s.y,e.z,0);return}
  e.hp--;
  if(e.hp>0){ev(2,s.x,s.y,e.z,e.c);return}
  e.dead=1;S.sc+=PTS[e.k];const q=S.pl[s.o];if(q)q.po++;
  ev(0,e.x,e.y,e.z,e.c);
  if(e.k===3)bossDown(e);
}
function stepWorld(dt){
  S.T+=dt;S.t+=dt;
  while(S.wi<S.plan.length&&S.t>=S.plan[S.wi].t){spawnWave(S.plan[S.wi]);S.wi++}
  if(S.ph==='go'){if(S.wi>=S.plan.length&&!S.en.length&&S.t>(S.plan.length?S.plan[S.plan.length-1].t:0)+2)clearStage()}
  else if(S.ph==='clr'){S.clrT-=dt;if(S.clrT<=0)nextStage()}
  S.obT-=dt;if(S.obT<=0&&S.ph!=='clr'){randomOb();S.obT=Math.max(.6,1.5-.06*S.st)*(S.boss?1.8:1)*(.7+S.rng()*.6)}
  for(const e of S.en){const px=e.x,py=e.y,pz=e.z;if(e.k<3)stepEn(e,dt);e._p=[px,py,pz]}
  stepBoss(dt);
  for(const e of S.en){e.vx=(e.x-e._p[0])/dt;e.vy=(e.y-e._p[1])/dt;e.vz=(e.z-e._p[2])/dt}
  for(const p of S.pe){p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}
  S.pe=S.pe.filter(p=>p.z>-1.2);
  for(const o of S.ob)o.z-=S.sp*dt;
  S.ob=S.ob.filter(o=>o.z>-1);
  for(let i=S.sh.length-1;i>=0;i--){
    const s=S.sh[i],z0=s.z;s.z+=VSHOT*dt;let hit=false;
    for(const e of S.en){if(e.dead||e.z<z0-.6||e.z>s.z+.6)continue;if(Math.hypot(e.x-s.x,e.y-s.y)<e.r+.05){hitEn(e,s);hit=true;break}}
    if(!hit)for(const o of S.ob){if(o.z<z0-.3||o.z>s.z+.3)continue;if(obDist(o,s.x,s.y)<.02){hit=true;ev(3,s.x,s.y,o.z,0);break}}
    if(hit||s.z>ZSHOT)S.sh.splice(i,1);
  }
  S.en=S.en.filter(e=>!e.dead);
  if(S.bt>0)S.bt-=dt;
}
function applyHit(id){
  const p=S.pl[id];if(!p||p.hp<=0)return;GAME.dbg.hits++;
  if(!GAME.dbg.god)p.hp--;
  const o=posOf(id);if(o)ev(1,o.x,o.y,0,M.sl.indexOf(id));
}
/* ---------- every browser: its own mochi ---------- */
function checkHit(m){
  if(m.inv>0)return false;const ck=m.ck;if(ck.size>600)ck.clear();
  for(const p of S.pe){if(p.z>.12||p.z<-.25||ck.has(p.id))continue;ck.add(p.id);if(Math.hypot(p.x-m.x,p.y-m.y)<.05+PR*.75)return'pe'}
  for(const o of S.ob){if(o.z>.15||o.z<-.8||ck.has(o.id))continue;ck.add(o.id);if(obDist(o,m.x,m.y)<PR*.7)return'ob'}
  for(const e of S.en){if((e.k!==1&&e.k!==2)||e.z>.2||e.z<-.8||ck.has(e.id))continue;ck.add(e.id);if(Math.hypot(e.x-m.x,e.y-m.y)<e.r*.8+PR*.7)return'en'}
  return false;
}
function hurt(id,m){
  m.inv=1.4;m.hits++;flash=.5;shake=.3;sfx('hurt');
  if(CAM&&!GAME.dbg.quiet){const p=prj(CAM,m.x,m.y,0);if(p)burst(p.x,p.y,'#ff5c9a',10,220)}
  if(director())applyHit(id);
}
function shoot(id,m){
  m.q++;const s={o:id,q:m.q,x:m.x,y:m.y-.01,z:.15};
  if(director()){if(S.sh.filter(x=>x.o===id).length<MAXSH)S.sh.push(s)}
  else{if(m.shots.length<MAXSH)m.shots.push(Object.assign(s,{seen:0}));m.sent.push([m.q,r3(s.x),r3(s.y)]);if(m.sent.length>6)m.sent.shift()}
  if(!GAME.dbg.quiet)sfx('shot');
}
function control(id,i,dt,run){
  const m=me[id];m.inv=Math.max(0,m.inv-dt);
  if(!run||!alivePl(id)){m.vx*=.85;m.vy*=.85;m.f=0;if(!alivePl(id)&&S&&S.pl[id])m.y=Math.max(YMIN+.1,m.y-.15*dt);return}
  let tx=null,ty=null,fire_=false,sp=PSPD*1.25;
  if(GAME.dbg.auto){const a=autoCtl(m);tx=a[0];ty=a[1];fire_=true;sp=PSPD}
  else if(i===0&&ptr.on){[tx,ty]=unproj(id,ptr.x,ptr.y);fire_=true}
  if(tx!==null){const dx=tx-m.x,dy=ty-m.y,d=Math.hypot(dx,dy),f=d>.001?Math.min(sp,d*10)/d:0,k=Math.min(1,dt*14);m.vx+=(dx*f-m.vx)*k;m.vy+=(dy*f-m.vy)*k}
  else{const I=inp[i];let ax=I.R-I.L,ay=I.U-I.D;const l=Math.hypot(ax,ay)||1;ax/=l;ay/=l;const k=Math.min(1,dt*10);m.vx+=(ax*PSPD-m.vx)*k;m.vy+=(ay*PSPD-m.vy)*k;fire_=!!I.F}
  m.x=clamp(m.x+m.vx*dt,-1,1);m.y=clamp(m.y+m.vy*dt,YMIN,YMAX);if(Math.abs(m.x)>=1)m.vx=0;if(m.y<=YMIN||m.y>=YMAX)m.vy=0;
  m.cool-=dt;m.f=fire_?1:0;if(fire_&&m.cool<=0){m.cool=COOL;shoot(id,m)}
}
/* the auto-pilot used by the tests: score a grid of nearby spots (danger from what is about to reach the
   mochi plane, distance to the enemy it aims at) and fly to the best one, firing all the time */
function autoTarget(m){
  let b=null,bc=1e9;const B=S.en.some(e=>e.k===4);
  for(const e of S.en){if(e.z<1.5||e.z>26||(e.k===0&&e.st===2)||(e.k===3&&B))continue;const c=e.z*.15+Math.hypot(e.x-m.x,e.y-m.y)*2;if(c<bc){bc=c;b=e}}
  if(!b)return null;const tt=b.z/(VSHOT+Math.max(0,-b.vz));return[b.x+b.vx*tt,b.y+b.vy*tt];
}
function autoCtl(m){
  const tg=autoTarget(m);let bx=m.x,by=m.y,bc=1e9;
  for(let ix=-4;ix<=4;ix++)for(let iy=-4;iy<=4;iy++){
    const x=clamp(m.x+ix*.11,-1,1),y=clamp(m.y+iy*.11,YMIN,YMAX);let c=Math.hypot(x-m.x,y-m.y)*.3+Math.abs(x)*.05+Math.abs(y-.8)*.05;
    if(tg)c+=Math.hypot(x-tg[0],y-tg[1])*1.2;
    for(const id in me){const o=me[id];if(o!==m){const d=Math.hypot(x-o.x,y-o.y);if(d<.25)c+=(.25-d)*6}}
    for(const p of S.pe){if(p.vz>=0||p.z<-.1)continue;const tc=p.z/-p.vz;if(tc>1.3)continue;const d=Math.hypot(x-p.x-p.vx*tc,y-p.y-p.vy*tc);if(d<.2)c+=(.2-d)*40*(1.5-tc)}
    for(const o of S.ob){if(o.z<-.2||o.z/S.sp>1)continue;const d=obDist(o,x,y);if(d<PR+.1)c+=(PR+.1-d)*40+3}
    for(const e of S.en){if((e.k!==1&&e.k!==2)||e.z<-.2)continue;const tc=e.z/Math.max(1,-e.vz);if(tc>1)continue;const d=Math.hypot(x-e.x-e.vx*tc,y-e.y-e.vy*tc);if(d<e.r+.15)c+=(e.r+.15-d)*30}
    if(c<bc){bc=c;bx=x;by=y}
  }
  return[bx,by];
}
/* ---------- client view: dead reckoning between two snapshots ---------- */
function extrapolate(dt){
  S.ct+=dt;
  for(const e of S.en){e.x+=e.vx*dt;e.y+=e.vy*dt;e.z+=e.vz*dt}
  for(const p of S.pe){p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt}
  for(const o of S.ob)o.z-=S.sp*dt;
  for(const s of S.sh)s.z+=VSHOT*dt;
  if(S.bt>0)S.bt-=dt;
}
function stepMyShots(dt){for(const id in me){const m=me[id];for(const s of m.shots)s.z+=VSHOT*dt;m.shots=m.shots.filter(s=>s.z<ZSHOT)}}
// what a new host needs to keep each enemy on its path (see hostChange)
const PK=[['hx','hy','hz','hold','ph','ft'],['ox','oy','A','w','ph','fz'],['cx','cy','R','w','ph'],[],['i']];
function pP(e){const k=PK[e.k].map(n=>r2(e.p[n]));if(e.k<3)k.push(r2(e.a),r2(e.b));return k}
function uP(e,a){const ks=PK[e.k],p={};ks.forEach((n,i)=>{p[n]=num(a[i],-999,999,0)});e.p=p;if(e.k<3){e.a=num(a[ks.length],0,1e5,0);e.b=num(a[ks.length+1],0,1e5,0)}}
function pack(){
  return{sd:S.seed,st:S.st,sp:r2(S.sp),T:r2(S.T),pa:S.pa,ph:S.ph,bn:S.bn,bt:r2(Math.max(0,S.bt)),sc:S.sc,eid:S.eid,
    en:S.en.map(e=>[e.id,e.k,r2(e.x),r2(e.y),r2(e.z),r2(e.vx),r2(e.vy),r2(e.vz),e.hp,e.c,e.sh?1:0,e.mhp,e.k===0?e.st:0,pP(e)]),
    t:r2(S.t),wi:S.wi,obT:r2(S.obT),clrT:r2(S.clrT),bo:S.boss?[r2(S.boss.a),S.boss.ent,r2(S.boss.ft),r2(S.boss.sf)]:0,
    ob:S.ob.map(o=>[o.id,o.k,r2(o.x),r2(o.z),r2(o.h),r2(o.s),o.c]),
    pe:S.pe.map(p=>[p.id,r2(p.x),r2(p.y),r2(p.z),r2(p.vx),r2(p.vy),r2(p.vz)]),
    sh:S.sh.map(s=>[M.sl.indexOf(s.o),s.q,r2(s.x),r2(s.y),r2(s.z)]),
    pl:Object.fromEntries(Object.entries(S.pl).map(([k,p])=>[k,[p.hp,p.po,p.lq||0]])),
    ev:S.ev.map(e=>[e.id,e.ty,r2(e.x),r2(e.y),r2(e.z),e.c])};
}
const AR=(v,n)=>Array.isArray(v)?v.slice(0,n).filter(Array.isArray):[];
function unpack(k){
  const sd=num(k.sd,1,2147483647,1)|0,T=num(k.T,0,1e7,0);
  if(!S||!S.view||S.seed!==sd){S=newS(sd);S.view=true;S.ct=T;seenEv=num(k.eid,0,1e9,0)|0}
  const err=T-S.ct;if(err>0||err<-.6)S.ct=T;else S.ct+=err*.05;
  const ex=clamp(S.ct-T,0,.5);
  const pa=num(k.pa,0,PALS.length-1,0)|0;if(pa!==S.pa){S.pp=S.st?S.pa:pa;S.pa=pa;S.palT=S.st?0:1}
  S.st=num(k.st,0,1e5,0)|0;S.sp=num(k.sp,0,30,9);S.ph=['go','boss','clr'].includes(k.ph)?k.ph:'go';S.sc=num(k.sc,0,1e9,0)|0;S.eid=num(k.eid,0,1e9,0)|0;
  S.bn=str(k.bn,40);S.bt=num(k.bt,0,5,0);S.t=num(k.t,0,1e5,0)+ex;S.wi=num(k.wi,0,99,0)|0;S.obT=num(k.obT,-5,10,1);S.clrT=num(k.clrT,-5,10,0);
  S.bo=Array.isArray(k.bo)?k.bo.map(v=>num(v,-10,1e5,0)):0;
  S.en=AR(k.en,60).map(a=>{const e={id:num(a[0],0,1e9,0)|0,k:num(a[1],0,4,0)|0,x:num(a[2],-5,5,0),y:num(a[3],-2,5,0),z:num(a[4],-3,60,0),vx:num(a[5],-50,50,0),vy:num(a[6],-50,50,0),vz:num(a[7],-50,50,0),hp:num(a[8],0,99,1)|0,c:num(a[9],0,5,0)|0,sh:a[10]?1:0,mhp:num(a[11],1,99,1)|0,st:num(a[12],0,2,0)|0,r:.1};
    uP(e,Array.isArray(a[13])?a[13]:[]);e.r=[.13,.14,.1,.27,.19][e.k];e.x+=e.vx*ex;e.y+=e.vy*ex;e.z+=e.vz*ex;e.a=S.ct;return e});
  S.ob=AR(k.ob,40).map(a=>({id:num(a[0],0,1e9,0)|0,k:num(a[1],0,1,0)|0,x:num(a[2],-3,3,0),z:num(a[3],-3,60,0)-S.sp*ex,h:num(a[4],0,3,1),s:num(a[5],.01,.5,.1),c:num(a[6],0,5,0)|0}));
  S.pe=AR(k.pe,60).map(a=>{const p={id:num(a[0],0,1e9,0)|0,x:num(a[1],-5,5,0),y:num(a[2],-2,5,0),z:num(a[3],-3,60,0),vx:num(a[4],-20,20,0),vy:num(a[5],-20,20,0),vz:num(a[6],-40,20,0)};p.x+=p.vx*ex;p.y+=p.vy*ex;p.z+=p.vz*ex;return p});
  S.sh=AR(k.sh,50).map(a=>({o:M.sl[num(a[0],-1,7,-1)|0]||'',q:num(a[1],0,1e9,0)|0,x:num(a[2],-2,2,0),y:num(a[3],-1,3,0),z:num(a[4],-1,40,0)+VSHOT*ex}));
  S.pl={};if(k.pl&&typeof k.pl==='object')for(const id of M.sl){const a=k.pl[id];if(Array.isArray(a))S.pl[id]={hp:num(a[0],0,HEARTS,0)|0,po:num(a[1],0,1e6,0)|0,lq:num(a[2],0,1e9,0)|0}}
  S.ev=AR(k.ev,20).map(a=>({id:num(a[0],0,1e9,0)|0,ty:num(a[1],0,9,0)|0,x:num(a[2],-5,5,0),y:num(a[3],-2,5,0),z:num(a[4],-3,60,0),c:num(a[5],0,9,0)|0}));
  S.boss=S.en.some(e=>e.k===3)?1:null;
  // my own bubbles: the host has seen them (listed) or has used them up (not listed any more, or older than its last)
  const m=me[myId],pl=S.pl[myId];
  if(m&&pl){const mine_=new Set(S.sh.filter(s=>s.o===myId).map(s=>s.q));
    m.shots=m.shots.filter(s=>{if(mine_.has(s.q)){s.seen=1;return true}return!(s.seen||s.q<=pl.lq)})}
}
/* ---------- side scenery, local only ---------- */
function addDeco(z){
  const r=Math.random(),side=Math.random()<.5?-1:1;
  if(r<.42)deco.push({k:0,x:side*(1.5+Math.random()*3.5),y:0,z,h:.7+Math.random()*1.3,s:.2+Math.random()*.12,c:rnd(6)});
  else if(r<.72)deco.push({k:2,x:side*(1.4+Math.random()*4),y:0,z,s:.18+Math.random()*.2,c:rnd(6)});
  else if(r<.92)deco.push({k:3,x:(Math.random()-.5)*10,y:1.9+Math.random()*1.6,z,s:.35+Math.random()*.3});
  else deco.push({k:3,x:(Math.random()-.5)*2,y:.3+Math.random()*1.2,z,s:.2+Math.random()*.1,soft:1});
}
function prefill(){deco=[];for(let z=0;z<ZFAR;z+=1.3)addDeco(z)}
function stepDeco(dt,sp){
  for(const o of deco){const z0=o.z;o.z-=sp*dt;
    if(o.soft&&z0>0&&o.z<=0&&CAM&&!GAME.dbg.quiet)for(const id of localIds){const m=me[id];if(m&&Math.hypot(m.x-o.x,m.y-o.y)<o.s+PR){const p=prj(CAM,o.x,o.y,0);if(p)burst(p.x,p.y,'#fff6fb',6,120)}}}
  deco=deco.filter(o=>o.z>-2.5);decoD+=sp*dt;while(decoD>1.3){decoD-=1.3;addDeco(ZFAR)}
}
/* ---------- events -> confetti and sounds, on every browser ---------- */
function events(){
  if(!S)return;
  for(const e of S.ev){if(e.id<=seenEv)continue;seenEv=e.id;if(GAME.dbg.quiet)continue;
    const p=CAM&&prj(CAM,e.x,e.y,Math.max(0,e.z)),sc=p?clamp(p.k/150,.4,1.6):1;
    if(e.ty===0){if(p)burst(p.x,p.y,CANDY[e.c%6].b,14,260*sc);if(popT<=0){sfx('pop');popT=.04}}
    else if(e.ty===1){if(!localIds.includes(M.sl[e.c])&&p)burst(p.x,p.y,'#ff5c9a',8,160)}
    else if(e.ty===2){if(p)burst(p.x,p.y,'#fff6fb',4,90*sc);sfx('tink')}
    else if(e.ty===3){if(p)burst(p.x,p.y,'#fff6fb',3,60*sc);sfx('block')}
    else if(e.ty===4)sfx('stage');
    else if(e.ty===5)sfx('boss');
    else if(e.ty===6){if(p)for(let i=0;i<5;i++)burst(p.x+(Math.random()-.5)*80,p.y+(Math.random()-.5)*60,CANDY[i].b,18,320);sfx('big')}
    else if(e.ty===7){if(p)burst(p.x,p.y,'#ff8cc0',10,140);sfx('heart')}
  }
}
/* ---------- drawing ---------- */
let palK=1,PW_=null;
function pc(key,a){const A=PALS[PW_.pp]._[key],B=PALS[PW_.pa]._[key],t=palK;const r=A[0]+(B[0]-A[0])*t|0,g=A[1]+(B[1]-A[1])*t|0,b=A[2]+(B[2]-A[2])*t|0;return a==null?'rgb('+r+','+g+','+b+')':'rgba('+r+','+g+','+b+','+a+')'}
function drawSky(g,c,w,t){
  const hor=clamp(c.HOR,0,H);
  if(hor>0){const gr=g.createLinearGradient(0,0,0,hor);gr.addColorStop(0,pc('s0'));gr.addColorStop(1,pc('s1'));g.fillStyle=gr;g.fillRect(0,0,W,hor+1)}
  const night=(PALS[w.pa].night?palK:0)+(PALS[w.pp].night?1-palK:0);
  if(night>.05){g.fillStyle='rgba(255,246,251,'+(.8*night)+')';for(let i=0;i<40;i++){const x=((hsh(i,3)%1000)/1000*W*1.4-c.cx*20+W*2)%W,y=(hsh(i,5)%1000)/1000*hor*.85;g.fillRect(x,y,2,2)}}
  // a sleepy sun (or moon)
  const sr=Math.min(W,H)*.065,sx=W*.8-c.cx*c.G*.05,sy=hor-Math.max(sr*1.6,H*.15);
  if(sy>-sr){g.fillStyle=pc('sun',.35);g.beginPath();g.arc(sx,sy,sr*1.35,0,7);g.fill();g.fillStyle=pc('sun');g.beginPath();g.arc(sx,sy,sr,0,7);g.fill();face(g,sx,sy+sr*.1,sr*.6,1)}
  // far clouds
  g.fillStyle='rgba(255,246,251,.3)';
  for(let i=0;i<4;i++){const cw=W*.16+i*14,x=((i*W*.37+t*(6+i*3)-c.cx*c.G*.08)%(W+cw*2)+W+cw*2)%(W+cw*2)-cw,y=hor*(.18+.17*i);cloud(g,x,y,cw*.5)}
  // candy hills on the horizon
  for(let L=0;L<2;L++){const hw=W*(.2-.06*L)+40,off=((-c.cx*c.G*(.05+.06*L))%hw+hw)%hw;g.fillStyle=L?pc('hill'):pc('fog');
    g.beginPath();g.moveTo(-10,hor+2);for(let x=-hw*2+off,i=0;x<W+hw*2;x+=hw,i++){const rr_=hw*(.55+.25*((hsh(i+L*50,9)%100)/100));g.arc(x,hor+rr_*.55,rr_,Math.PI,0)}g.lineTo(W+10,hor+2);g.closePath();g.fill()}
}
function cloud(g,x,y,r){g.beginPath();g.arc(x,y,r,0,7);g.arc(x+r*.9,y+r*.15,r*.75,0,7);g.arc(x-r*.9,y+r*.2,r*.7,0,7);g.arc(x+r*.3,y-r*.45,r*.6,0,7);g.fill()}
function drawGround(g,c,w){
  const top=c.HOR;if(top>=H)return;
  g.fillStyle=pc('g0');g.fillRect(0,Math.max(0,top),W,H-top);
  const zN=Math.max(-CD+.35,c.F*c.cy/Math.max(1,H-top)-CD),d=w.d;
  const k0=Math.floor((zN+d)/TZ),k1=Math.ceil((ZFOG+d)/TZ);
  g.beginPath();
  for(let k=k0;k<k1;k++){
    const z1=Math.max(k*TZ-d,zN),z2=Math.min((k+1)*TZ-d,ZFOG);if(z2<=z1)continue;
    const d1=z1+CD,d2=z2+CD,y1=top+c.cy*c.F/d1,y2=top+c.cy*c.F/d2,f1=c.F/d1,f2=c.F/d2;
    let j0=Math.floor((c.cx-(W/2+20)/f1)/TX);const j1=Math.ceil((c.cx+(W/2+20)/f1)/TX);if(((j0+k)&1)===0)j0++;
    for(let j=j0;j<j1;j+=2){const xl=j*TX-c.cx,xr=xl+TX;g.moveTo(W/2+xl*f1,y1);g.lineTo(W/2+xr*f1,y1);g.lineTo(W/2+xr*f2,y2);g.lineTo(W/2+xl*f2,y2);g.closePath()}
  }
  g.fillStyle=pc('g1');g.fill();
  const yF=top+c.cy*c.F/(ZFOG+CD),yM=top+c.cy*c.F/(ZFOG*.4+CD);
  g.fillStyle=pc('fog');g.fillRect(0,top,W,yF-top+1);
  const gr=g.createLinearGradient(0,yF,0,yM);gr.addColorStop(0,pc('fog',1));gr.addColorStop(1,pc('fog',0));g.fillStyle=gr;g.fillRect(0,yF,W,yM-yF);
}
function shadowAt(g,c,x,z,r){const p=prj(c,x,0,z);if(!p||p.y>H+20)return;g.beginPath();g.ellipse(p.x,p.y,r*p.k,r*p.k*.28,0,0,7);g.fill()}
function star(g,x,y,r,rot){g.beginPath();for(let i=0;i<10;i++){const a=rot+i*Math.PI/5,q=i%2?r*.45:r;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.closePath()}
function dLolli(g,c,o,t){
  const b=prj(c,o.x,0,o.z),tp=prj(c,o.x,o.h,o.z);if(!b)return;const r=o.s*tp.k,C=CANDY[o.c%6];
  if(tp.x<-r-20||tp.x>W+r+20)return;
  g.strokeStyle='#fff6fb';g.lineWidth=Math.max(1,.05*b.k);g.lineCap='round';g.beginPath();g.moveTo(b.x,b.y);g.lineTo(tp.x,tp.y);g.stroke();
  g.fillStyle=C.b;g.beginPath();g.arc(tp.x,tp.y,r,0,7);g.fill();
  if(r>5){g.strokeStyle=C.l;g.lineWidth=r*.16;g.beginPath();const rot=t*1.5+o.x*3;for(let a=0;a<=12.6;a+=.45){const q=r*.86*a/12.6;g.lineTo(tp.x+Math.cos(a+rot)*q,tp.y+Math.sin(a+rot)*q)}g.stroke()}
  g.strokeStyle='rgba(43,24,70,.4)';g.lineWidth=Math.max(1,r*.08);g.beginPath();g.arc(tp.x,tp.y,r,0,7);g.stroke();
}
function dPillar(g,c,o,t){
  const b=prj(c,o.x,0,o.z),tp=prj(c,o.x,o.h,o.z);if(!b)return;const w=o.s*b.k*(1+.04*Math.sin(t*6+o.id)),C=CANDY[o.c%6];
  if(b.x<-w-10||b.x>W+w+10)return;
  rr(g,b.x-w,tp.y-w*.7,w*2,b.y-tp.y+w*.7,w*.95);g.fillStyle=C.b;g.globalAlpha*=.92;g.fill();g.globalAlpha/=.92;
  g.strokeStyle=C.d;g.lineWidth=Math.max(1,w*.12);g.stroke();
  g.fillStyle='rgba(255,255,255,.4)';rr(g,b.x-w*.62,tp.y-w*.1,w*.32,Math.max(0,b.y-tp.y-w*.5),w*.16);g.fill();
  if(w>7)face(g,b.x,tp.y+w*.45,w*.6,0);
}
function dDeco(g,c,o,t){
  if(o.k===0){dLolli(g,c,o,t);return}
  const p=prj(c,o.x,o.y,o.z);if(!p)return;const r=o.s*p.k;if(p.x<-r*2||p.x>W+r*2)return;
  if(o.k===2){const C=CANDY[o.c%6];g.fillStyle=C.b;g.beginPath();g.ellipse(p.x,p.y,r,r*.85,0,Math.PI,0);g.closePath();g.fill();g.fillStyle=C.l;for(let i=0;i<3;i++){g.beginPath();g.arc(p.x+(i-1)*r*.4,p.y-r*(.35+(i&1)*.2),r*.09,0,7);g.fill()}}
  else{g.globalAlpha*=clamp((o.z-1)/9,0,1);g.fillStyle=o.soft?'rgba(255,246,251,.5)':'rgba(255,246,251,.6)';cloud(g,p.x,p.y,r)}
}
function dJelly(g,p,r,e,t){
  const C=CANDY[e.c%6],wob=Math.sin(t*5+e.id)*.07;
  g.strokeStyle=C.d;g.lineWidth=Math.max(1,r*.13);g.lineCap='round';
  for(let i=0;i<4;i++){const x0=p.x+(-.6+.4*i)*r;g.beginPath();g.moveTo(x0,p.y);for(let s=1;s<=4;s++)g.lineTo(x0+Math.sin(t*6+i+s)*r*.16,p.y+s*r*.24);g.stroke()}
  g.fillStyle=C.b;g.globalAlpha*=.92;g.beginPath();g.ellipse(p.x,p.y,r*(1+wob),r*(.9-wob),0,Math.PI,0);for(let i=0;i<4;i++){const q=r*(1+wob)/4;g.arc(p.x+r*(1+wob)-q-i*2*q,p.y,q,0,Math.PI)}g.closePath();g.fill();g.globalAlpha/=.92;
  g.fillStyle='rgba(255,255,255,.35)';g.beginPath();g.ellipse(p.x-r*.4,p.y-r*.55,r*.22,r*.12,-.5,0,7);g.fill();
  if(r>5)face(g,p.x,p.y-r*.32,r*.5,e.hp<e.mhp?2:0);
}
function dSaucer(g,p,r,e,t){
  const C=CANDY[e.c%6];
  g.fillStyle=C.b;g.beginPath();g.ellipse(p.x,p.y-r*.12,r*.6,r*.55,0,Math.PI,0);g.fill();
  g.fillStyle='#e8b97a';g.beginPath();g.ellipse(p.x,p.y,r*1.3,r*.4,0,0,7);g.fill();g.strokeStyle='#b9824a';g.lineWidth=Math.max(1,r*.08);g.stroke();
  g.fillStyle='#6b3f2a';for(let i=0;i<5;i++){const a=t*3+i*1.257+e.id;g.beginPath();g.ellipse(p.x+Math.cos(a)*r*.9,p.y+Math.sin(a)*r*.2,r*.12,r*.08,0,0,7);g.fill()}
  if(r>5)face(g,p.x,p.y-r*.32,r*.4,0);
}
function dCandy(g,p,r,e,t){
  const C=CANDY[e.c%6];g.save();g.translate(p.x,p.y);g.rotate(Math.sin(t*3+e.id)*.6);
  g.fillStyle=C.l;for(const s of[-1,1]){g.beginPath();g.moveTo(s*r*.6,0);g.lineTo(s*r*1.55,-r*.6);g.lineTo(s*r*1.55,r*.6);g.closePath();g.fill()}
  g.fillStyle=C.b;g.beginPath();g.arc(0,0,r*.8,0,7);g.fill();g.strokeStyle=C.d;g.lineWidth=Math.max(1,r*.1);g.stroke();g.restore();
  if(r>5)face(g,p.x,p.y,r*.5,0);
}
function dMac(g,p,r,e,t){
  const C=CANDY[e.c%6],head=e.k===3;
  if(head&&e.sh){g.fillStyle='rgba(255,246,251,.85)';for(let i=0;i<8;i++){const a=t*1.6+i*Math.PI/4;star(g,p.x+Math.cos(a)*r*1.45,p.y+Math.sin(a)*r*1.2,r*.16,t*3);g.fill()}}
  if(head){g.fillStyle='#ffd84a';for(const s of[-1,1]){g.save();g.translate(p.x+s*r*.45,p.y-r*.75);g.rotate(s*.4);rr(g,-r*.1,-r*.35,r*.2,r*.4,r*.1);g.fill();g.restore()}}
  g.fillStyle=C.b;g.beginPath();g.ellipse(p.x,p.y-r*.3,r,r*.42,0,0,7);g.fill();g.beginPath();g.ellipse(p.x,p.y+r*.3,r,r*.42,0,0,7);g.fill();
  g.fillStyle='#fff6fb';rr(g,p.x-r*.92,p.y-r*.13,r*1.84,r*.26,r*.13);g.fill();
  g.strokeStyle=C.d;g.lineWidth=Math.max(1,r*.07);g.beginPath();g.ellipse(p.x,p.y-r*.3,r,r*.42,0,0,7);g.stroke();
  if(head&&r>5)face(g,p.x,p.y-r*.32,r*.5,e.sh?1:0);
  else if(r>6&&e.hp<e.mhp){g.fillStyle='rgba(43,24,70,.5)';g.beginPath();g.arc(p.x-r*.3,p.y-r*.3,r*.08,0,7);g.arc(p.x+r*.3,p.y-r*.3,r*.08,0,7);g.fill()}
}
// the mochi seen from behind: it looks where it flies, into the screen
function dMochi(g,x,y,r,C,tilt,t,mood,firing){
  g.save();g.translate(x,y);g.rotate(tilt);
  const ol='#2b1846',lw=Math.max(1.2,r*.09),sway=Math.sin(t*9),lean=clamp(tilt*2.5,-1,1),D=C.d||C.b;
  // little hands at the sides
  for(const s_ of[-1,1]){g.fillStyle=C.b;g.beginPath();g.ellipse(s_*r*.97,r*.22-s_*lean*r*.06,r*.2,r*.16,s_*.4,0,7);g.fill();g.strokeStyle=ol;g.lineWidth=lw*.8;g.stroke()}
  // body
  const gr=g.createRadialGradient(-r*.3,-r*.45,r*.1,0,0,r*1.1);gr.addColorStop(0,C.l||'#fff');gr.addColorStop(.55,C.b);gr.addColorStop(1,D);
  g.fillStyle=gr;g.beginPath();g.ellipse(0,0,r,r*.92,0,0,7);g.fill();
  // cheeks peeking out at the sides, so you can tell it looks away
  g.save();g.beginPath();g.ellipse(0,0,r,r*.92,0,0,7);g.clip();g.fillStyle='rgba(255,120,180,.7)';
  for(const s_ of[-1,1]){g.beginPath();g.ellipse(s_*r*.97-lean*r*.12,-r*.02,r*.13,r*.1,0,0,7);g.fill()}g.restore();
  g.strokeStyle=ol;g.lineWidth=lw;g.beginPath();g.ellipse(0,0,r,r*.92,0,0,7);g.stroke();
  // a leaf on top of the head
  g.save();g.translate(r*.02,-r*.88);g.rotate(-.45+sway*.08);g.fillStyle='#4fcf9a';g.beginPath();g.ellipse(r*.2,0,r*.24,r*.11,0,0,7);g.fill();g.strokeStyle=ol;g.lineWidth=lw*.7;g.stroke();
  g.strokeStyle='#36a878';g.lineWidth=lw*.5;g.beginPath();g.moveTo(r*.02,0);g.lineTo(r*.36,0);g.stroke();g.restore();
  // backpack straps over the shoulders, then the small candy jetpack low on the back
  const jx=-lean*r*.06;
  g.strokeStyle=D;g.lineWidth=lw*1.6;g.lineCap='round';for(const s_ of[-1,1]){g.beginPath();g.moveTo(jx+s_*r*.3,r*.15);g.quadraticCurveTo(s_*r*.5,-r*.45,s_*r*.82,-r*.42);g.stroke()}
  rr(g,jx-r*.46,r*.08,r*.92,r*.66,r*.22);g.fillStyle='#e8d8ff';g.fill();g.strokeStyle=ol;g.lineWidth=lw*.8;g.stroke();
  g.fillStyle='#fff6fb';rr(g,jx-r*.36,r*.15,r*.24,r*.1,r*.05);g.fill();
  g.fillStyle=C.b;heart(g,jx,r*.42,r*.16);
  for(const s_ of[-1,1]){g.fillStyle='#6b4aa3';rr(g,jx+s_*r*.24-r*.12,r*.7,r*.24,r*.16,r*.06);g.fill()}
  // flames under the backpack, coming towards us
  for(const s_ of[-1,1]){const tx=-lean*r*.06+s_*r*.24,fl=r*(.38+.18*Math.sin(t*40+s_*2)),y0=r*.84;
    g.fillStyle='#ffd84a';g.beginPath();g.moveTo(tx-r*.13,y0);g.quadraticCurveTo(tx,y0+fl*1.9,tx+r*.13,y0);g.fill();
    g.fillStyle='#ff8cc0';g.beginPath();g.moveTo(tx-r*.07,y0);g.quadraticCurveTo(tx,y0+fl*1.05,tx+r*.07,y0);g.fill()}
  if(mood===1){g.fillStyle='rgba(255,246,251,.9)';g.beginPath();g.arc(-r*.72,-r*.5,r*.09,0,7);g.fill()}
  // the bubble about to leave, just above the head
  if(firing){g.fillStyle='rgba(255,255,255,.75)';g.beginPath();g.arc(0,-r*1.12,r*.16,0,7);g.fill();g.strokeStyle=C.b;g.lineWidth=lw*.6;g.stroke()}
  g.restore();
}
function drawWorld(g,c,t){
  const w=S||demo,L=[];
  for(const o of deco)L.push([o.z,0,o]);
  if(S){
    for(const o of S.ob)L.push([o.z,1,o]);
    for(const e of S.en)if(e.z<ZFAR+1)L.push([e.z,2,e]);
    for(const p of S.pe)L.push([p.z,3,p]);
    for(const s of S.sh)if(director()||s.o!==myId)L.push([s.z,4,s]);
    for(const id in me)for(const s of me[id].shots)L.push([s.z,4,s]);
    for(const id of M.sl)if(posOf(id))L.push([0,5,id]);
  }else L.push([0,6,null]);
  // shadows on the ground first
  g.fillStyle='rgba(43,24,70,.16)';
  for(const it of L){const o=it[2];if(it[1]===2)shadowAt(g,c,o.x,o.z,o.r*1.1);else if(it[1]===3)shadowAt(g,c,o.x,o.z,.05);else if(it[1]===5){const m=posOf(o);shadowAt(g,c,m.x,0,PR*1.3)}}
  // where my bubbles go: a dotted line towards the horizon
  if(S)for(const id of localIds){const m=me[id];if(!m||!alivePl(id))continue;const C=PAL[M.sl.indexOf(id)%4];g.fillStyle=C.d;
    for(let z=3,i=0;z<=19;z+=4,i++){const p=prj(c,m.x,m.y,z);if(!p)continue;g.globalAlpha=.7-i*.11;g.beginPath();g.arc(p.x,p.y,Math.max(2,.024*p.k),0,7);g.fill()}g.globalAlpha=1}
  L.sort((a,b)=>b[0]-a[0]);
  for(const[z,ty,o]of L){
    const fade=z>ZFAR-4?clamp((ZFAR+1-z)/5,0,1):1;if(fade<=0)continue;g.globalAlpha=fade;
    if(ty===0)dDeco(g,c,o,t);
    else if(ty===1){if(o.k===0)dLolli(g,c,o,t);else dPillar(g,c,o,t)}
    else if(ty===2){const p=prj(c,o.x,o.y,o.z);if(!p)continue;const r=o.r*p.k;if(p.x<-r*2||p.x>W+r*2)continue;
      if(o.k===0)dJelly(g,p,r,o,t);else if(o.k===1)dSaucer(g,p,r,o,t);else if(o.k===2)dCandy(g,p,r,o,t);else dMac(g,p,r,o,t)}
    else if(ty===3){const p=prj(c,o.x,o.y,o.z);if(!p)continue;const r=Math.max(2,.055*p.k);star(g,p.x,p.y,r,t*4+o.id);g.fillStyle='#ffd84a';g.fill();g.strokeStyle='#2b1846';g.lineWidth=Math.max(1,r*.15);g.stroke();g.fillStyle='#fff6fb';g.beginPath();g.arc(p.x,p.y,r*.22,0,7);g.fill()}
    else if(ty===4){const p=prj(c,o.x,o.y,o.z);if(!p)continue;const r=Math.max(2,.045*p.k),C=PAL[Math.max(0,M.sl.indexOf(o.o))%4];
      g.fillStyle='rgba(255,255,255,.45)';g.beginPath();g.arc(p.x,p.y,r,0,7);g.fill();g.strokeStyle=C.b;g.lineWidth=Math.max(1,r*.22);g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(p.x-r*.35,p.y-r*.35,r*.25,0,7);g.fill()}
    else if(ty===5)drawPlayer(g,c,o,t);
    else if(ty===6){const p=prj(c,camF.x,.75+Math.sin(t*2)*.05,0);if(p)dMochi(g,p.x,p.y,PR*1.15*p.k,PAL[0],Math.sin(t)*.15,t,0,false)}
  }
  g.globalAlpha=1;
}
function drawPlayer(g,c,id,t){
  const m=posOf(id),loc=!!me[id],i=M.sl.indexOf(id),C=PAL[i%4],p=prj(c,m.x,m.y,0);if(!p)return;
  const r=PR*1.15*p.k,out=S.pl[id]&&S.pl[id].hp<=0;
  const vx=loc?m.vx:(m.tx-m.x)*8,tilt=clamp(-vx*.18,-.4,.4);
  if(out){g.globalAlpha=.6;g.fillStyle='#fff6fb';cloud(g,p.x,p.y+r*.9,r*.7)}
  else if(loc&&m.inv>0&&((t*12)|0)%2)g.globalAlpha=.35;
  dMochi(g,p.x,p.y,r,C,out?0:tilt,t,out?1:0,loc?m.f:m.f);
  g.globalAlpha=1;
  if(out)bigText(g,'z',p.x+r*1.1,p.y-r*1.1-Math.sin(t*2)*4,Math.max(12,r*.8),'#fff6fb');
  if(mode==='net'||mode==='local'){const s=mode==='local'?String(i+1):localIds.includes(id)?'tu':nameOf(id);
    g.font=`700 ${Math.max(11,Math.min(16,r*.55))}px Fredoka,sans-serif`;g.textAlign='center';g.textBaseline='bottom';g.lineJoin='round';g.lineWidth=3;g.strokeStyle='#2b1846';g.strokeText(s,p.x,p.y-r*1.15);g.fillStyle=C.l;g.fillText(s,p.x,p.y-r*1.15)}
}
function hud(g,t){
  const fs=Math.round(clamp(Math.min(W,H)/26,13,19));
  M.sl.forEach((id,i)=>{const q=S.pl[id];if(!q)return;const x=10,y=10+fs*.75+i*fs*1.55;
    g.fillStyle='rgba(43,24,70,.45)';rr(g,x-4,y-fs*.68,fs*4.85,fs*1.36,fs*.68);g.fill();
    g.fillStyle=PAL[i%4].b;g.beginPath();g.arc(x+fs*.5,y,fs*.48,0,7);g.fill();face(g,x+fs*.5,y,fs*.3,q.hp>0?0:1);
    for(let h=0;h<HEARTS;h++){g.fillStyle=h<q.hp?'#ff5c9a':'rgba(255,246,251,.3)';heart(g,x+fs*1.55+h*fs*1.05,y+fs*.05,fs*.42)}});
  bigText(g,'Tappa '+S.st,W/2,fs*1.1,fs*1.2,'#fff6fb');
  bigText(g,String(S.sc),W/2,fs*2.4,fs*1.05,'#ffd84a');
  if(mode==='solo'){g.font=`600 ${fs*.8}px Fredoka,sans-serif`;g.textAlign='right';g.textBaseline='top';g.lineJoin='round';g.lineWidth=3;g.strokeStyle='#2b1846';const s='Record '+Math.max(best.sc,0);g.strokeText(s,W-10,10);g.fillStyle='#fff6fb';g.fillText(s,W-10,10)}
  const h=S.en.find(e=>e.k===3);
  if(h){const bw=Math.min(260,W*.42),bx=W/2-bw/2,by=fs*3.25,segs=S.en.filter(e=>e.k===4).length;
    rr(g,bx,by,bw,fs*.55,fs*.28);g.fillStyle='rgba(43,24,70,.55)';g.fill();
    rr(g,bx,by,bw*clamp(h.hp/h.mhp,0,1),fs*.55,fs*.28);g.fillStyle=h.sh?'#cfc3e6':'#ff8cc0';g.fill();
    if(segs){g.font=`600 ${fs*.7}px Fredoka,sans-serif`;g.textAlign='center';g.textBaseline='top';g.lineWidth=3;g.strokeStyle='#2b1846';const s='Coda: '+segs;g.strokeText(s,W/2,by+fs*.7);g.fillStyle='#fff6fb';g.fillText(s,W/2,by+fs*.7)}}
  if(S.bt>0&&S.bn){g.globalAlpha=clamp(S.bt*1.5,0,1);bigText(g,S.bn,W/2,H*.27,Math.min(W/(S.bn.length*.55+2),42),'#fff6fb');g.globalAlpha=1}
}
/* ---------- game ---------- */
const GAME={dbg:{dMochi,get S(){return S},get me(){return me},get view(){return view},auto:false,god:false,quiet:false,hits:0,why:{},scr(x,y){const p=CAM&&prj(CAM,x,y,0);return p?[p.x,p.y]:[0,0]},hurt(id){const m=me[id];if(m){m.inv=0;hurt(id,m)}},stage(n){S.st=n-1;S.en=[];S.pe=[];S.boss=null;nextStage()},prof:{n:0,u:0,d:0,mx:0},planStage,pack,obDist,
    sim(seed,secs,god){// runs the world fast with the auto-pilot flying the mochi of this browser
      const ids=M.sl.filter(id=>localIds.includes(id));S=newS(seed);ids.forEach(id=>{S.pl[id]={hp:HEARTS,po:0,lq:0};me[id]=newMe(M.sl.indexOf(id))});nextStage();
      const D=GAME.dbg;D.auto=true;D.god=!!god;D.hits=0;D.why={};D.quiet=true;let err=null,n=0,mxPe=0,mxEn=0,mxSz=0,hitSt=[];const t0=performance.now();
      try{for(;n<secs*60;n++){GAME.update(1/60,true);mxPe=Math.max(mxPe,S.pe.length);mxEn=Math.max(mxEn,S.en.length);if(n%120===0)mxSz=Math.max(mxSz,JSON.stringify(pack()).length);
        hitSt[S.st]=D.hits;if(!god&&!ids.some(id=>S.pl[id].hp>0))break}}catch(e){err=String(e)+' '+(e.stack||'').slice(0,300)}
      D.quiet=false;D.auto=false;D.god=false;
      return{seed,st:S.st,sc:S.sc,hits:D.hits,secs:Math.round(n/60),ms:+((performance.now()-t0)/Math.max(1,n)).toFixed(3),mxPe,mxEn,mxSz,err,why:JSON.stringify(D.why),hp:ids.map(id=>S.pl[id].hp),po:ids.map(id=>S.pl[id].po)};
    }},
  max:4,goal:1,bots:false,local:true,localBots:false,countMs:2500,endMs:1800,pubMs:70,noRoundScore:true,minNet:2,
  fill(){return 1},
  blurb:'Un mochi con lo zaino a razzo vola su una pianura di caramelle. Scoppia meduse di gelatina e dischi di biscotto, schiva stelline e lecca-lecca.',
  soloLabel:'Vola da solo',localLabel:'In due sullo stesso PC',netLabel:'Squadra in rete',
  hint:'Invio per giocare · frecce per volare · tieni premuto spazio per le bolle',
  pauseText:'Il mochi si riposa su una nuvola.',
  mInit(){return{sk:null}},
  reset(){S=null;me={};view={};ptr.on=0;flash=0;for(const k in lastH)delete lastH[k];for(const k in lastQ)delete lastQ[k]},
  roundInit(){S=newS(1+rnd(2147483646));M.sl.forEach(id=>{S.pl[id]={hp:HEARTS,po:0,lq:0}});newBest=false;nextStage()},
  onRound(){me={};view={};localIds.forEach(id=>{if(M.sl.includes(id))me[id]=newMe(M.sl.indexOf(id))});for(const k in lastH)delete lastH[k];for(const k in lastQ)delete lastQ[k];
    if(director())seenEv=0;ptr.on=0;flash=0;prefill();const f=focus();camF={x:f[0],y:f[1]}},
  director(){
    if(!S)return null;
    if(!M.sl.some(id=>present(id)&&alivePl(id))){if(mode==='solo'&&S.sc>best.sc){best={sc:S.sc,st:S.st};store.set('kwsky-best',best);newBest=true}return{win:null,final:true,champ:'team'}}
    return null;
  },
  update(dt,run){
    const t0=performance.now();
    flash=Math.max(0,flash-dt*1.5);shake=Math.max(0,shake-dt);popT-=dt;
    const w=S||demo||(demo={pa:rnd(PALS.length),pp:0,d:0,sp:8});if(w===demo)demo.pp=demo.pa;
    const moving=S&&(M.ph==='count'||M.ph==='run');scroll+=((S?moving?1:0:1)-scroll)*Math.min(1,dt*2);
    const sp=(S?S.sp:8)*scroll;w.d+=sp*dt;stepDeco(dt,sp);
    if(S){
      localIds.forEach((id,i)=>{if(me[id])control(id,mode==='local'?i:0,dt,run)});
      if(director()){if(run)stepWorld(dt)}else if(M.ph==='run')extrapolate(dt);
      if(run)for(const id in me){const m=me[id],h=alivePl(id)&&checkHit(m);if(h){GAME.dbg.why[h]=(GAME.dbg.why[h]||0)+1;hurt(id,m)}}
      if(!director())stepMyShots(dt);
      for(const id in view){const v=view[id],k=Math.min(1,dt*12);v.x+=(v.tx-v.x)*k;v.y+=(v.ty-v.y)*k}
      S.palT=Math.min(1,S.palT+dt/1.5);
      if(director()&&mode==='net')M.sk=pack();
    }
    const f=focus(),k=Math.min(1,dt*5);camF.x+=(f[0]-camF.x)*k;camF.y+=(f[1]-camF.y)*k;
    if(W)CAM=camFor(camF.x,camF.y);
    events();
    const P_=GAME.dbg.prof;P_.u+=performance.now()-t0;
  },
  draw(g,t){
    const t0=performance.now();
    PW_=S||demo||{pa:0,pp:0,d:0};palK=S?S.palT:1;
    const c=CAM=camFor(camF.x,camF.y);
    g.save();if(shake>0&&!RM)g.translate((Math.random()-.5)*shake*18,(Math.random()-.5)*shake*18);
    drawSky(g,c,PW_,t);drawGround(g,c,PW_);drawWorld(g,c,t);
    g.restore();
    if(S)hud(g,t);
    if(flash>0){g.fillStyle='rgba(255,92,154,'+(flash*.4)+')';g.fillRect(0,0,W,H)}
    const P_=GAME.dbg.prof,d=performance.now()-t0;P_.d+=d;P_.n++;P_.mx=Math.max(P_.mx,d);
  },
  mine(){
    if(mode!=='net'||!S)return[];const m=me[myId];if(!m)return[];
    return[{k:'p',i:myId,r:M.rd,x:r3(m.x),y:r3(m.y),f:m.f,h:m.hits,q:m.sent.slice(-6)}];
  },
  apply(e,pid){
    if(!e||e.k!=='p'||e.i!==pid||pid===myId||e.r!==M.rd||!M.sl.includes(pid))return;
    const x=num(e.x,-1,1,0),y=num(e.y,YMIN,YMAX,.8);
    const v=view[pid]||(view[pid]={x,y,tx:x,ty:y,f:0});v.tx=x;v.ty=y;v.f=e.f?1:0;v.h=num(e.h,0,1e6,0)|0;
    if(!director()||!S||S.view)return;
    const q=S.pl[pid];if(!q)return;
    const h=num(e.h,0,1e6,0)|0;if(lastH[pid]==null)lastH[pid]=0;let n=0;while(lastH[pid]<h&&n<3){lastH[pid]++;n++;applyHit(pid)}lastH[pid]=Math.max(lastH[pid],h);
    if(Array.isArray(e.q))for(const a of e.q.slice(0,8)){
      if(!Array.isArray(a))continue;const sq=num(a[0],0,1e9,0)|0;if(sq<=(lastQ[pid]||0))continue;lastQ[pid]=sq;
      if(q.hp<=0||S.sh.filter(s=>s.o===pid).length>=MAXSH)continue;
      S.sh.push({o:pid,q:sq,x:num(a[1],-1,1,v.x),y:num(a[2],0,YMAX,v.y),z:2});
    }
    q.lq=lastQ[pid]||0;
  },
  // the host left (tab hidden): this browser takes over the world it last received and carries on
  hostChange(now){
    if(!S||!['count','run','end'].includes(M.ph)){if(S&&!now){S.view=true;S.ct=S.T}return}
    if(!now){S.view=true;S.ct=S.T;return}
    if(!S.view)return;
    S.view=false;S.T=S.ct;S.rng=mul32(hsh(S.seed,(S.eid+7)*131));
    S.plan=S.st?planStage(S.st,mul32(hsh(S.seed,S.st*7+2))):[];S.wi=Math.min(S.wi,S.plan.length);
    for(const e of S.en){e.dead=0;if(!e.p)e.p={};if(e.k===4&&e.p.i==null)e.p.i=0}
    const h=S.en.find(e=>e.k===3);
    if(h){const b=Array.isArray(S.bo)?S.bo:[0,0,2,1.5],segs=S.en.filter(e=>e.k===4).sort((p,q)=>p.p.i-q.p.i);
      S.boss={h:h.id,a:b[0],ent:b[1]?1:0,ft:b[2],sf:b[3],n:segs.length,hist:[[h.x,h.y,h.z]].concat(segs.map(e=>[e.x,e.y,e.z]))}}
    else S.boss=null;
    S.nid=Math.max(S.nid,...S.en.map(e=>e.id+1),...S.ob.map(o=>o.id+1),...S.pe.map(p=>p.id+1),1);
    for(const id of M.sl){const q=S.pl[id];if(!q)continue;lastQ[id]=q.lq||0;lastH[id]=view[id]&&view[id].h||0}
    // my own bubbles still in flight go into the world
    for(const id in me){const m=me[id];for(const sh of m.shots)if(!S.sh.some(x=>x.o===id&&x.q===sh.q))S.sh.push({o:id,q:sh.q,x:sh.x,y:sh.y,z:sh.z});m.shots=[];m.sent=[]}
    S.sh=S.sh.filter(x=>x.o);
  },
  adopt(m){M.sk=null;if(m&&m.sk&&typeof m.sk==='object')unpack(m.sk)},
  scoreText(id){const q=S&&S.pl[id];if(!q)return'';return'♥'.repeat(q.hp)+'♡'.repeat(Math.max(0,HEARTS-q.hp))+' '+q.po},
  out(id){return!!(S&&S.pl[id]&&S.pl[id].hp<=0)},
  roundLine(){if(!S)return'Ognuno ha 3 cuori. Dopo i cuori, i nemici scoppiati.';return'Tappa '+S.st+' · '+S.sc+' punti'+(mode==='solo'?' · record '+best.sc:' · dopo i cuori, i nemici scoppiati')},
  endText(){return'Fine del volo!'},
  overText(){if(!S)return null;
    return[mode==='solo'&&newBest?'Nuovo record!':'Fine del volo','Tappa '+S.st+' · '+S.sc+' punti'+(mode==='solo'?' · record '+best.sc:' · scoppiati: '+M.sl.map(id=>nameOf(id)+' '+((S.pl[id]||{}).po||0)).join(', '))]},
  key(e,down){
    const L=mode==='local';
    const map=L?{KeyA:[0,'L'],KeyD:[0,'R'],KeyW:[0,'U'],KeyS:[0,'D'],Space:[0,'F'],KeyX:[0,'F'],KeyF:[0,'F'],ArrowLeft:[1,'L'],ArrowRight:[1,'R'],ArrowUp:[1,'U'],ArrowDown:[1,'D'],Enter:[1,'F'],NumpadEnter:[1,'F'],ShiftRight:[1,'F'],Numpad0:[1,'F']}
               :{ArrowLeft:[0,'L'],KeyA:[0,'L'],ArrowRight:[0,'R'],KeyD:[0,'R'],ArrowUp:[0,'U'],KeyW:[0,'U'],ArrowDown:[0,'D'],KeyS:[0,'D'],Space:[0,'F'],KeyX:[0,'F'],Enter:[0,'F'],KeyJ:[0,'F']};
    const k=map[e.code];if(!k)return false;inp[k[0]][k[1]]=down?1:0;return true;
  },
  blur(){for(const c of inp){c.L=c.R=c.U=c.D=c.F=0}ptr.on=0},
  pad(a,down){if(a in inp[0])inp[0][a]=down?1:0},
  pointer(type,x,y,e){
    if(type==='pointerdown')ptr.on=1;else if(type==='pointerup'||type==='pointercancel')ptr.on=0;
    ptr.x=x;ptr.y=y-(e&&e.pointerType==='touch'?Math.min(70,H*.09):0);
  },
  sfx(k){
    if(k==='shot')tone(1100,.05,'sine',.016,0,1.5);
    else if(k==='pop'){tone(700,.08,'triangle',.05,0,1.7);tone(1050,.07,'triangle',.035,.05)}
    else if(k==='tink')tone(1900,.05,'square',.012);
    else if(k==='block')tone(380,.04,'sine',.02,0,.7);
    else if(k==='hurt'){tone(420,.3,'sawtooth',.045,0,.35);tone(300,.25,'triangle',.05,.08,.5)}
    else if(k==='stage')[523,659,784,1047].forEach((f,i)=>tone(f,.12,'triangle',.05,i*.07));
    else if(k==='boss')[196,233,196,175].forEach((f,i)=>tone(f,.22,'sawtooth',.03,i*.18,.9));
    else if(k==='big')[784,988,1175,1568,1175,1568].forEach((f,i)=>tone(f,.12,'triangle',.05,i*.06));
    else if(k==='heart')[880,1175].forEach((f,i)=>tone(f,.12,'sine',.05,i*.08));
  }
};
