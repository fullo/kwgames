/* ======================================================================================================
   KWBlaster: a candy cart rides on rails through a frosting jungle, a cookie factory, a jelly harbour and a
   marshmallow valley. Grumpy gummy robots peek out from behind things and throw slow sugar pellets: aim the
   crosshair and pop them (and their pellets) into confetti with the sprinkle blaster. Do not hit the mochi.
   The stage (camera, robots, pellets, balloons, hearts, scores) belongs to the director. Every player moves
   their own crosshair and sends where they shot; the director resolves the hits.
   View: angular coordinates u=x/z, v=y/z seen from the camera, the same on every screen. Each screen picks its
   own scale F so that the box u in [-VU,VU], v in [VT,VB] is always visible, whatever its shape.
   World: z grows ahead along the rails, the rails sway sideways with pathX(z), the camera sits at height CH.
   ====================================================================================================== */
const VU=.56,VT=-.42,VB=.58,CH=.9,CLIP=8,RELOAD=.8,FGAP=.12,RGAP=.075,LEN=46,BAND=16,HMAX=9;
function mulb(a){a>>>=0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
const pathX=z=>1.1*Math.sin(z*.085)+.45*Math.sin(z*.21+1);
const pathS=z=>.0935*Math.cos(z*.085)+.0945*Math.cos(z*.21+1);
const lerp=(a,b,k)=>a+(b-a)*k,ease=k=>k*k*(3-2*k),r4=x=>Math.round(x*1e4)/1e4;
const hid=(o,k,v)=>Object.defineProperty(o,k,{value:v,writable:true,enumerable:false,configurable:true});
/* motion state of an entity: published (rounded) so that a new host can carry on after a hand-over */
function mkQ(q){return hid(q,'toJSON',function(){const o={};for(const k in this){const v=this[k];o[k]=typeof v==='number'?Math.round(v*1000)/1000:v}return o})}
const THEMES=[
  {n:'Giungla di glassa',sky:'#ff8cc0',sun:'#fff3bd',far:'#36a878',far2:'#6fe0b0',g0:'#2f6b52',g1:'#4fcf9a',bed:'#ffd6ea',sl:'#ff8cc0',rail:'#fff6fb',props:['tree','cupcake','gum']},
  {n:'Fabbrica di biscotti',sky:'#ffb36b',sun:'#ffd84a',far:'#4a2e75',far2:'#6b4aa3',g0:'#5a3a2a',g1:'#b9824a',bed:'#6b4aa3',sl:'#ffd84a',rail:'#cfc3e6',props:['crate','stack','oven']},
  {n:'Porto di gelatina',sky:'#7cc8ff',sun:'#fff6fb',far:'#2a5c9e',far2:'#d8efff',g0:'#24507f',g1:'#5fa8e8',bed:'#cfc3e6',sl:'#9d86d6',rail:'#fff6fb',props:['barrel','box','post']},
  {n:'Valle di marshmallow',sky:'#e8d8ff',sun:'#ffd6ea',far:'#9d86d6',far2:'#fff6fb',g0:'#8f7bc4',g1:'#f3ecff',bed:'#ffd6ea',sl:'#ff8cc0',rail:'#ff8cc0',props:['mallow','hut','cane']}];
const PROPS={tree:{w:1,h:2.3,host:1},cupcake:{w:1,h:1,host:1},gum:{w:1.1,h:.85,host:1},
  crate:{w:1,h:.95,host:1},stack:{w:.9,h:1.25,host:1},oven:{w:1.3,h:1.9,host:1},
  barrel:{w:.85,h:1.05,host:1},box:{w:1.1,h:.85,host:1},post:{w:.45,h:1.6,host:0},
  mallow:{w:.9,h:1.15,host:1},hut:{w:1.5,h:1.1,host:1},cane:{w:.4,h:2,host:0}};
/* robots by kind: 0 Gommo (peeks out), 1 Saltino (jumps out), 2 Volo (flies), 3 Corazzato (helmet, two hits); 5 mochi; 9 boss */
const RB={0:{w:.5,h:.62,r:.36,c:'#ff9d5c',d:'#d9733a',pts:100},1:{w:.5,h:.6,r:.36,c:'#b48cff',d:'#7d5bd0',pts:110},2:{w:.48,h:.42,r:.33,c:'#5fd0c8',d:'#2f9a92',pts:120},3:{w:.52,h:.64,r:.37,c:'#ffcf4a',d:'#c99a10',pts:150},
  5:{w:.56,h:.56,r:.3},9:{w:1.7,h:1.5,r:.95,c:'#ff5c7a',d:'#c23a5a',pts:1000}};
const PC=[['#ff8cc0','#d1609a','#ffd6ea'],['#6fe0b0','#36a878','#d2f9e9'],['#ffd84a','#d9a800','#fff3bd'],['#7cc8ff','#3f8fcf','#d8efff'],['#cfc3e6','#9d86d6','#f3ecff']];
const PKN=['un cuore in più','sciroppo: raffica!','una bomba di coriandoli'];
/* ---------- stages: props and spawn plan from the seed ---------- */
const STG=new Map();
function stageOf(sd,sg,n){const k=sd+':'+sg+':'+n;let s=STG.get(k);if(!s){if(STG.size>8)STG.clear();s=genStage(sd,sg,n);STG.set(k,s)}return s}
function genStage(sd,sg,n){
  const R=mulb(Math.imul(sd,7)+Math.imul(sg,104729)+n*31),ti=(sg-1)%THEMES.length,th=THEMES[ti],props=[];
  for(let Z=2.5;Z<LEN+34;Z+=1.25+R()*1.15)for(const sd_ of[-1,1]){
    if(R()<.74&&!(sg%3===0&&Z>LEN-1&&Z<LEN+14)){const k=th.props[R()*th.props.length|0],D=PROPS[k],sc=.85+R()*.35,off=sd_*(1.15+R()*1.6);
      props.push({k,X:pathX(Z)+off,Z:Z+R()*.5,w:D.w*sc,h:D.h*sc,c:R()*3|0,o:off,host:D.host})}
    if(R()<.55){const k=th.props[R()*th.props.length|0],D=PROPS[k],sc=1+R()*.6,off=sd_*(3.2+R()*3.5);
      props.push({k,X:pathX(Z)+off,Z:Z+R(),w:D.w*sc,h:D.h*sc,c:R()*3|0,o:off,host:0})}
  }
  const hosts=[];props.forEach((p,i)=>{if(p.host&&p.Z>9.5&&p.Z<LEN+1)hosts.push(i)});
  const shuf=a=>{for(let i=a.length-1;i>0;i--){const j=R()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};shuf(hosts);
  const pf=1+.4*(n-1),nr=Math.min(36,Math.round((7+2.6*sg)*pf)),nm=Math.min(4,1+(sg>>1)),np=2+(sg%2);
  const kinds=[0,0];if(sg>=2)kinds.push(1);if(sg>=3||(ti===2&&sg>=2))kinds.push(2);if(sg>=4)kinds.push(3);
  const list=shuf([...Array(nr).fill('r'),...Array(nm).fill('m'),...Array(np).fill('p')]),plan=[];
  if(hosts.length)list.forEach((t,i)=>{
    const pi=hosts[i%hosts.length],p=props[pi],pass=Math.floor(i/hosts.length);
    const trig=Math.max(4.4,6.8+R()*2.6-pass*2.4),d=(p.o>0?-1:1)*(R()<.82?1:-1),it={t,pi,trig,d,at:p.Z-trig};
    if(t==='r'){const k=kinds[R()*kinds.length|0];it.k=k;it.how=k===1?'jump':k===2?'fly':(p.h<1.3&&R()<.35?'up':'side');it.oy=1.25+R()*.7}
    else if(t==='m'){it.k=5;it.how=R()<.45?'run':'side'}
    else{const r=R();it.k=r<.4?0:r<.75?1:2}
    plan.push(it)});
  plan.sort((a,b)=>a.at-b.at);
  return{props,plan,th,ti};
}
/* ---------- camera and projection ---------- */
function camAt(cz){return{x:pathX(cz),sl:pathS(cz),b:.025*Math.sin(cz*2.3)}}
function prj(X,Y,Z,cz,c){const z=Z-cz;if(z<.15)return null;return{u:(X-c.x)/z-c.sl,v:(CH+c.b-Y)/z,z}}
function pelPos(p){const z=lerp(p.z0,.7,p.t);return{u:lerp(p.u0,p.u1,p.t),v:lerp(p.v0,p.v1,p.t),z}}
const spT=sg=>Math.min(2.05,1.1+.075*(sg-1)),pelT=sg=>Math.max(1.5,2.75-.09*(sg-1));
/* ---------- the stage, director side (pure functions of B, also used by the simulator) ---------- */
const XH={};          // id -> last known crosshair [u,v], to aim the pellets near the players
function newB(sd,ids){const n=Math.max(1,Math.min(4,ids.length)),B={sd,sg:1,cz:0,sp:0,sub:0,ct:0,ts:0,hp:4+n,gr:0,hu:0,bz:0,n,bn:0,nid:1,pi:0,msg:'',mt:0,en:[],pe:[],pk:[],p:{}};
  ids.forEach(id=>B.p[id]={sc:0,po:0,cb:0,rf:0,bm:1,mh:0});return B}
function say(B,m){B.msg=m;B.mt=2}
function add(P,v){P.sc=Math.max(0,Math.round(P.sc+v))}
function spawn(B,S,it){
  const p=S.props[it.pi];if(!p)return;
  if(it.t==='p'){const e={i:B.nid++,k:it.k,X:p.X,Y:p.h*.3,Z:p.Z+.15,s:0,t:0,w:0,by:''};e.q=mkQ({bx:p.X,by:p.h*.3});B.pk.push(e);return}
  const k=it.k,D=RB[k],q={how:it.how,bx:p.X,bz:p.Z+.15,ox:p.X+it.d*(p.w/2+D.w*.5),oy:0,oz:p.Z+.15,em:.4,age:0,hv:0,rx:0,d:it.d,f:0,ft:0,gap:1,stay:2.2};
  if(it.how==='up'){q.ox=p.X+(Math.random()-.5)*p.w*.3;q.oy=p.h-.08}
  else if(it.how==='jump'){q.ox=p.X+it.d*(p.w/2+.4);q.oz=p.Z-.7;q.em=.65}
  else if(it.how==='fly'){q.ox=p.X+it.d*.5;q.oy=it.oy;q.em=.8}
  else if(it.how==='run'){q.oz=p.Z-.5}
  if(k===5){q.em=.35;q.stay=it.how==='run'?3.2:2.3}
  else{const sg=B.sg;q.f=1+(sg>=3)+(sg>=7)+(sg>=12);q.ft=Math.max(.4,.95-.04*sg)+Math.random()*.35;q.gap=Math.max(.65,1.15-.04*sg);q.stay=q.ft+(q.f-1)*q.gap+.6}
  const e={i:B.nid++,k,X:q.bx,Y:0,Z:q.bz,a:0,s:1,t:0,h:k===3?2:1,hm:k===3?2:1,d:it.d,by:''};e.q=mkQ(q);place(e,B);B.en.push(e);
}
function place(e,B){
  const q=e.q,a=ease(e.a);
  if(e.k===9){if(B.sp>0||e.s===1)e.Z=B.cz+7;e.X=pathX(e.Z)+Math.sin(q.age*.55)*1.5;e.Y=.45+Math.sin(q.age*1.5)*.22+(1-a)*3.5;return}
  if(q.how==='up'){e.X=q.ox;e.Y=q.oy*a;e.Z=q.bz}
  else if(q.how==='jump'){e.X=lerp(q.bx,q.ox,e.a);e.Z=lerp(q.bz,q.oz,e.a);e.Y=Math.sin(Math.PI*e.a)*1.1}
  else if(q.how==='fly'){e.X=lerp(q.bx,q.ox+Math.sin(q.hv*1.3)*.7*q.d,a);e.Y=lerp(.25,q.oy+Math.sin(q.age*2.4)*.15,a);e.Z=q.bz}
  else if(q.how==='run'){e.X=e.s===1?lerp(q.bx,q.ox,a):q.ox+q.rx;e.Z=e.s===1?lerp(q.bz,q.oz,a):q.oz;e.Y=e.s===2?Math.abs(Math.sin(q.age*9))*.08:0}
  else{e.X=lerp(q.bx,q.ox,a);e.Y=0;e.Z=q.bz}
}
function fire(B,e,du,u1,v1){
  const c=camAt(B.cz),D=RB[e.k],r=prj(e.X+(du||0),e.Y+D.h*(e.k===9?.45:.45),e.Z,B.cz,c);if(!r)return;
  if(u1===undefined){const ids=Object.keys(B.p),x=XH[ids[Math.random()*ids.length|0]]||[0,.12];
    u1=clamp(lerp((Math.random()-.5)*.7,x[0],.45),-.55,.55);v1=clamp(lerp(-.05+Math.random()*.35,x[1],.45),-.3,.45)}
  B.pe.push({i:B.nid++,u0:r4(r.u),v0:r4(r.v),z0:r4(r.z),u1:r4(u1),v1:r4(v1),t:0,d:r4(pelT(B.sg)*(e.k===9?1.1:.7+.3*Math.min(1,r.z/8))),s:0,w:0});
}
function spawnBoss(B){
  const hm=Math.round((16+8*(B.bn-1))*(1+.45*(B.n-1))),e={i:B.nid++,k:9,X:pathX(B.cz+7),Y:4,Z:B.cz+7,a:0,s:1,t:0,h:hm,hm,d:1,by:''};
  e.q=mkQ({age:0,ft:2.4,mt:5,em:1.6,how:'boss'});place(e,B);B.en.push(e);
}
function minion(B,b,d){
  const q={how:'fly',bx:b.X,bz:b.Z-.4,ox:b.X+d*1.4,oy:1.1+Math.random()*.6,oz:b.Z-.4,em:.8,age:0,hv:0,rx:0,d,f:2,ft:1.3,gap:1.2,stay:3.8};
  const e={i:B.nid++,k:2,X:b.X,Y:.25,Z:q.bz,a:0,s:1,t:0,h:1,hm:1,d,by:''};e.q=mkQ(q);place(e,B);B.en.push(e);
}
function stepBoss(B,e,dt){
  const q=e.q;
  if(e.s===1){e.a=Math.min(1,e.a+dt/q.em);if(e.a>=1){e.s=2;e.t=0}}
  else if(e.s===2){q.ft-=dt;q.mt-=dt;
    if(q.ft<=0){const n=Math.min(7,2+B.bn);for(let i=0;i<n;i++)fire(B,e,(i%2?.6:-.6),clamp(-.45+.9*i/(n-1)+(Math.random()-.5)*.08,-.55,.55),.02+Math.random()*.32);q.ft=Math.max(1.45,3.1-.25*B.bn)}
    if(q.mt<=0){q.mt=7.5;if(B.en.filter(x=>x.k===2&&x.s<4).length<3)for(const d of[-1,1])minion(B,e,d)}}
  else if(e.s===4){if(e.t>1.5){e.dead=1;clearStage(B)}return}
  place(e,B);
}
function stepEn(B,dt){
  for(const e of B.en.slice()){const q=e.q;e.t+=dt;q.age+=dt;
    if(e.k===9){stepBoss(B,e,dt);continue}
    if(e.s===1){e.a=Math.min(1,e.a+dt/q.em);if(e.a>=1){e.s=2;e.t=0}}
    else if(e.s===2){if(q.how==='fly')q.hv+=dt;if(q.how==='run')q.rx+=q.d*.95*dt;
      const r=prj(e.X,e.Y,e.Z,B.cz,camAt(B.cz)),edge=!r||Math.abs(r.u)>VU-.03;
      if(e.k!==5&&q.f>0&&!edge){q.ft-=dt;if(q.ft<=0){fire(B,e,q.d*.15);q.f--;q.ft=q.gap}}
      if(e.t>=q.stay||e.Z-B.cz<3.1||(edge&&e.t>.4)){e.s=3;e.t=0}}
    else if(e.s===3){e.a=Math.max(0,e.a-dt/q.em);if(e.a<=0)e.dead=1}
    else if(e.s===4){if(e.t>.6)e.dead=1}
    else if(e.s===5){if(e.t>1){e.s=3;e.t=0}}
    if(e.s!==4)place(e,B);
    if(e.Z-B.cz<1.4)e.dead=1;
  }
  B.en=B.en.filter(e=>!e.dead);
}
function stepPe(B,dt){
  for(const p of B.pe){
    if(p.s===0){p.t+=dt/p.d;if(p.t>=1){p.t=1;p.w=0;
      if(B.gr<=0&&B.sub!==2){p.s=2;B.hp=Math.max(0,B.hp-1);B.hu++;B.gr=.85;for(const id in B.p)B.p[id].cb=0}else p.s=1}}
    else{p.w+=dt;if(p.w>(p.s===2?.55:.25))p.dead=1}
  }
  B.pe=B.pe.filter(p=>!p.dead);
}
function stepPk(B,dt){
  for(const e of B.pk){e.t+=dt;
    if(e.s===0){e.Y=e.q.by+e.t*.42;e.X=e.q.bx+Math.sin(e.t*2)*.18;if(e.Y>3.4||e.Z-B.cz<2.4)e.dead=1}
    else{e.w+=dt;if(e.w>.5)e.dead=1}}
  B.pk=B.pk.filter(e=>!e.dead);
}
function clearStage(B){
  B.sub=2;B.ct=3;
  for(const e of B.en)if(e.s<4){e.s=3;e.t=0}
  for(const p of B.pe)if(p.s===0){p.s=1;p.w=0}
  for(const id in B.p)add(B.p[id],50*B.sg);
}
function nextStage(B){B.sg++;B.cz=0;B.sp=.3;B.sub=0;B.pi=0;B.ts=0;B.en=[];B.pe=[];B.pk=[]}
function stepStage(B,dt){
  const S=stageOf(B.sd,B.sg,B.n);B.ts+=dt;if(B.gr>0)B.gr=Math.max(0,B.gr-dt);if(B.mt>0)B.mt=Math.max(0,B.mt-dt);
  for(const id in B.p){const p=B.p[id];if(p.rf>0)p.rf=Math.max(0,p.rf-dt)}
  if(B.sub===0){
    B.sp+=(spT(B.sg)-B.sp)*Math.min(1,dt*1.2);B.cz+=B.sp*dt;
    while(B.pi<S.plan.length&&S.plan[B.pi].at<=B.cz)spawn(B,S,S.plan[B.pi++]);
    if(B.cz>=LEN){if(B.sg%3===0){B.sub=1;B.bn=B.sg/3|0;spawnBoss(B)}else clearStage(B)}
  }else if(B.sub===1){B.sp=Math.max(0,B.sp-dt*1.4);B.cz+=B.sp*dt}
  else{B.sp+=(.7-B.sp)*Math.min(1,dt);B.cz+=B.sp*dt;B.ct-=dt;if(B.ct<=0){nextStage(B);return}}
  stepEn(B,dt);stepPe(B,dt);stepPk(B,dt);
}
/* the nearest thing under the shot: pellets, balloons, mochi, robots, boss */
function pick(B,u,v,tol){
  const c=camAt(B.cz);let best=null,bz=1e9;
  const test=(o,typ,pu,pv,pz,r)=>{if(pz<bz&&Math.hypot(u-pu,v-pv)<=r+tol){best={o,typ};bz=pz}};
  for(const p of B.pe)if(p.s===0){const q=pelPos(p);test(p,'pe',q.u,q.v,q.z,Math.max(.09/q.z,.016))}
  for(const e of B.pk)if(e.s===0){const r=prj(e.X,e.Y+.25,e.Z,B.cz,c);if(r)test(e,'pk',r.u,r.v-.2/r.z,r.z,.38/r.z)}
  for(const e of B.en){
    if(e.s===4||(e.k===9?e.a<.6:e.a<.35))continue;
    const D=RB[e.k],r=prj(e.X,e.Y+D.h*.5,e.Z,B.cz,c);if(r)test(e,'en',r.u,r.v,r.z,D.r/r.z)}
  return best;
}
function shoot(B,id,u,v,tol){
  const P=B.p[id];if(!P||B.sub===2&&!B.pk.length&&!B.pe.length)return null;
  const h=pick(B,u,v,tol);if(!h){P.cb=0;return null}
  const o=h.o,mul=(1+.15*(B.sg-1))*(1+.1*Math.min(P.cb,10));
  if(h.typ==='pe'){o.s=1;o.w=0;add(P,20)}
  else if(h.typ==='pk'){o.s=1;o.w=0;o.by=id;
    if(o.k===0)B.hp=Math.min(HMAX,B.hp+1);else if(o.k===1)P.rf=7;else P.bm=Math.min(3,P.bm+1);say(B,'Hai preso '+PKN[o.k])}
  else if(o.k===5){if(o.s!==5){o.s=5;o.t=0;B.hp=Math.max(0,B.hp-1);B.hu++;B.gr=Math.max(B.gr,.5);P.mh++;P.cb=0;add(P,-150);say(B,'Non i mochi! Un cuore in meno')}}
  else if(o.k===9){o.h--;add(P,10);if(o.h<=0){o.h=0;o.s=4;o.t=0;o.by=id;P.po++;add(P,1000*B.bn);for(const k in B.p)if(k!==id)add(B.p[k],300);B.hp=Math.min(HMAX,B.hp+1);say(B,'Gran Gommoso scoppiato! Un cuore in più')}}
  else{o.h--;if(o.h>0){add(P,30)}else{o.s=4;o.t=0;o.by=id;P.po++;add(P,Math.round(RB[o.k].pts*mul/10)*10);P.cb++}}
  return h;
}
function bomb(B,id){
  const P=B.p[id];if(!P||P.bm<=0||B.sub===2)return false;P.bm--;B.bz++;
  for(const e of B.en){if(e.k===5||e.s===4)continue;
    if(e.k===9){if(e.s===2){e.h=Math.max(1,e.h-8)}continue}
    if(e.a>.1){e.s=4;e.t=0;e.by=id;P.po++;add(P,RB[e.k].pts)}}
  for(const p of B.pe)if(p.s===0){p.s=1;p.w=0}
  say(B,'Bomba di coriandoli!');return true;
}
/* ---------- auto-aim bot, for the tests and for the simulator ---------- */
function botAct(B,P,dt,cz,mem){
  const c=camAt(cz),out={f:0,r:0,b:0};let tg=null,bs=-1;
  for(const p of B.pe)if(p.s===0&&p.t>.12){const q=pelPos(p),sc=2+p.t;if(sc>bs){bs=sc;tg={u:q.u,v:q.v,r:Math.max(.09/q.z,.016),id:'p'+p.i}}}
  for(const e of B.en){if(e.k===5||e.s===4||e.s===3||(e.k===9?e.s!==2:e.a<.5))continue;
    const D=RB[e.k],r=prj(e.X,e.Y+D.h*.5,e.Z,cz,c);if(!r||Math.abs(r.u)>1.1)continue;const sc=1.5-r.z*.05;if(sc>bs){bs=sc;tg={u:r.u,v:r.v,r:D.r/r.z,id:'e'+e.i}}}
  for(const e of B.pk)if(e.s===0){const r=prj(e.X,e.Y+.25,e.Z,cz,c);if(!r)continue;const sc=.9+(B.hp<3&&e.k===0?1.5:0);if(sc>bs){bs=sc;tg={u:r.u,v:r.v-.2/r.z,r:.3/r.z,id:'k'+e.i}}}
  if(P.am<=0&&P.rl<=0)out.r=1;
  if(B.hp<=2&&B.pe.filter(p=>p.s===0&&p.t>.4).length>=3)out.b=1;
  if(!tg){if(P.am<CLIP&&P.rl<=0)out.r=1;P.u+=(0-P.u)*Math.min(1,dt*2);P.v+=(.12-P.v)*Math.min(1,dt*2);mem.tg=null;return out}
  if(mem.tg!==tg.id){mem.tg=tg.id;mem.re=mem.react}
  if(mem.re>0){mem.re-=dt;return out}
  const du=tg.u-P.u,dv=tg.v-P.v,d=Math.hypot(du,dv),st=Math.min(d,mem.spd*dt);if(d>1e-6){P.u+=du/d*st;P.v+=dv/d*st}
  if(Math.hypot(tg.u-P.u,tg.v-P.v)<tg.r*.6){const h=pick(B,P.u,P.v,0);if(!(h&&h.typ==='en'&&h.o.k===5))out.f=1}
  return out;
}
function sim(seed,secs,n,skill){
  n=n||1;skill=skill||1;const ids=Array.from({length:n},(_,i)=>'sim'+i),B=newB(seed,ids),dt=1/60;
  const P=ids.map(()=>({u:0,v:.1,am:CLIP,rl:0,gap:0})),mem=ids.map(()=>({react:.25/skill,spd:2.4*skill,tg:null,re:0}));
  let t=0,maxEn=0,maxPe=0,shots=0,bad=0,lastSg=1,bombs=0;const stages=[];
  while(t<secs&&B.hp>0){
    ids.forEach((id,i)=>{const p=P[i];p.gap-=dt;if(p.rl>0){p.rl-=dt;if(p.rl<=0)p.am=CLIP}XH[id]=[p.u,p.v];
      const a=botAct(B,p,dt,B.cz,mem[i]);
      if(a.r&&p.rl<=0&&p.am<CLIP)p.rl=RELOAD;
      if(a.b&&bomb(B,id))bombs++;
      if(a.f&&p.rl<=0&&p.gap<=0){const rap=B.p[id].rf>0;if(rap||p.am>0){if(!rap)p.am--;p.gap=rap?RGAP:FGAP;shoot(B,id,p.u,p.v,.006);shots++}}});
    stepStage(B,dt);t+=dt;
    maxEn=Math.max(maxEn,B.en.length);maxPe=Math.max(maxPe,B.pe.length);
    if(B.sg!==lastSg){stages.push([lastSg,+t.toFixed(1),B.hp]);lastSg=B.sg}
    for(const e of B.en)if(!isFinite(e.X+e.Y+e.Z+e.a))bad++;
    for(const p of B.pe)if(!isFinite(p.t+p.u0+p.v0+p.z0))bad++;
    if(!isFinite(B.cz+B.sp))bad++;
  }
  ids.forEach(id=>delete XH[id]);
  return{seed,sg:B.sg,hp:B.hp,t:+t.toFixed(1),hurts:B.hu,shots,bombs,maxEn,maxPe,bad,stages,json:JSON.stringify(B).length,p:ids.map(id=>B.p[id])};
}
/* ---------- this browser: crosshairs, ammo, input ---------- */
const LP={},KEY=[{L:0,R:0,U:0,D:0},{L:0,R:0,U:0,D:0}],OX={},LN={},LB={},DS={};
let VW={F:300,cx:0,hz:0},VZ=0,ADT=0,SHK=0,best=store.get('kwblaster-best',null),HUDR=null;
if(!best||typeof best!=='object')best={sc:0,sg:0};
const FL={h:0,b:0},BAN={a:'',b:'',t0:0,d:0},CF=[],DM={cz:0,sg:1},SEEN=new Map(),WS={sg:0,sub:-1,hu:0,bz:0};let fireSnd=0;
const MEM={react:.18,spd:2.6,tg:null,re:0};
function newLP(){return{u:0,v:.1,am:CLIP,rl:0,gap:0,hk:0,hm:0,n:0,sh:[],b:0,src:'m',off:0,kt:0,need:0}}
function lp(id){return LP[id]||(LP[id]=newLP())}
function viewCalc(){const F=Math.max(40,Math.min(W/(2*VU),H/(VB-VT)));return{F,cx:W/2,hz:H/2-F*(VB+VT)/2}}
const toX=u=>VW.cx+u*VW.F,toY=v=>VW.hz+v*VW.F;
function inBand(P){const x=toX(P.u),y=toY(P.v);return P.off||x<BAND||x>W-BAND||y<BAND||y>H-BAND}
function startReload(P){if(P.am<CLIP&&P.rl<=0){P.rl=RELOAD;sfx('reload')}}
function tolOf(P){return(P.src==='t'?24:P.src==='k'?9:5)/VW.F}
function tryFire(id){
  const B=M.bs,P=lp(id);if(!B||!live()||P.rl>0||P.gap>0)return;
  if(inBand(P)){startReload(P);return}
  const rap=B.p[id]&&B.p[id].rf>0;
  if(!rap){if(P.am<=0){sfx('empty');P.need=1.5;return}P.am--}
  P.gap=rap?RGAP:FGAP;sfx('shot');sprinkle(toX(P.u),toY(P.v),slotOf(id));
  if(director())shoot(B,id,P.u,P.v,tolOf(P));
  else{P.n++;P.sh.push([P.n,r4(P.u),r4(P.v),r4(tolOf(P))]);if(P.sh.length>8)P.sh.shift();publish(true)}
}
function bombReq(id){const B=M.bs;if(!B||!live())return;const p=B.p[id];if(!p||p.bm<=0){sfx('empty');return}
  if(director())bomb(B,id);else{lp(id).b++;publish(true)}}
cv.addEventListener('contextmenu',e=>e.preventDefault());
cv.addEventListener('pointerleave',e=>{if(e.pointerType==='mouse'&&localIds[0]&&LP[localIds[0]])LP[localIds[0]].off=1});
/* ---------- effects ---------- */
function sprinkle(x,y,sl){const cols=['#ffd84a','#7cc8ff','#6fe0b0','#ff8cc0','#fff6fb'];for(let i=0;i<(RM?3:7);i++){const a=Math.random()*7,v=60+Math.random()*120;CF.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,r:a,vr:0,c:cols[(i+sl)%5],l:.35,w:7,h:2.4,g:0})}}
function confetti(x,y,n,sz){const cols=['#ff8cc0','#6fe0b0','#ffd84a','#7cc8ff','#e8d8ff','#fff6fb'];n=RM?Math.ceil(n/3):n;
  for(let i=0;i<n;i++){const a=Math.random()*7,v=(80+Math.random()*260)*sz;CF.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-120*sz,r:Math.random()*7,vr:(Math.random()-.5)*16,c:cols[i%6],l:1+Math.random()*.5,w:(5+Math.random()*5)*Math.min(2,sz),h:(3+Math.random()*3)*Math.min(2,sz),g:1})}}
function stepCF(dt){for(let i=CF.length-1;i>=0;i--){const q=CF[i];q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=q.g*320*dt;q.vx*=Math.pow(.2,dt);if(q.g)q.vy*=Math.pow(.5,dt);q.r+=q.vr*dt;q.l-=dt;if(q.l<=0)CF.splice(i,1)}if(CF.length>500)CF.splice(0,CF.length-500)}
function drawCF(g){for(const q of CF){g.globalAlpha=Math.min(1,q.l*2);g.fillStyle=q.c;g.save();g.translate(q.x,q.y);g.rotate(q.r);g.fillRect(-q.w/2,-q.h/2,q.w,q.h);g.restore()}g.globalAlpha=1}
function banner(a,b,d){BAN.a=a;BAN.b=b;BAN.d=d;BAN.t0=Math.max(performance.now(),runAt)}
function scrOf(e,cz){const r=prj(e.X,e.Y+RB[e.k].h*.5,e.Z,cz,camAt(cz));return r?[toX(r.u),toY(r.v),VW.F/r.z]:null}
/* sounds and confetti come from what the stage shows, the same way on the director and on the clients */
function watch(B,cz){
  const fresh=WS.sg===0,now=performance.now();
  if(B.sg!==WS.sg){WS.sg=B.sg;const S=stageOf(B.sd,B.sg,B.n);banner('Livello '+B.sg,S.th.n+(B.sg%3===0?' · arriva il capo':''),2.6)}
  if(B.sub!==WS.sub){if(!fresh&&B.sub===1){banner('Arriva il Gran Gommoso!','Colpiscilo finché scoppia',2.6);sfx('boss')}
    if(!fresh&&B.sub===2){banner('Livello superato!','+'+50*B.sg+' punti a testa',2.4);sfx('clear')}WS.sub=B.sub}
  if(B.hu!==WS.hu){if(B.hu>WS.hu&&!fresh){FL.h=1;SHK=.35;sfx('hurt')}WS.hu=B.hu}
  if(B.bz!==WS.bz){if(B.bz>WS.bz&&!fresh){FL.b=1;sfx('bomb')}WS.bz=B.bz}
  for(const e of B.en){const k='e'+e.i,pv=SEEN.get(k),st=e.s*1000+e.h;
    if(pv!==undefined){const ps=Math.floor(pv/1000);
      if(e.s===4&&ps!==4){const s=scrOf(dsp(e),cz);if(s)confetti(s[0],s[1],e.k===9?90:26,clamp(s[2]/120,.5,2.2));sfx(e.k===9?'bigpop':'pop');if(e.k===9&&s)burst(s[0],s[1],'#ff8cc0',30,500)}
      else if(e.s===5&&ps!==5){sfx('sad');const s=scrOf(dsp(e),cz);if(s)burst(s[0],s[1]-s[2]*.3,'#7cc8ff',8,150)}
      else if(e.h<pv%1000&&e.s!==4){sfx(e.k===9?'bhit':'helmet')}}
    SEEN.set(k,st)}
  for(const p of B.pe){const k='p'+p.i,pv=SEEN.get(k);
    if(pv===undefined&&p.s===0&&!fresh&&now>fireSnd){fireSnd=now+90;sfx('fire')}
    if(pv===0&&p.s===1){const q=pelPos(p);confetti(toX(q.u),toY(q.v),6,.4);sfx('ppop')}
    SEEN.set(k,p.s)}
  for(const e of B.pk){const k='k'+e.i,pv=SEEN.get(k);
    if(pv===0&&e.s===1){const r=prj(e.X,e.Y,e.Z,cz,camAt(cz));if(r)burst(toX(r.u),toY(r.v),'#ffd84a',14,260);sfx('pick')}
    SEEN.set(k,e.s)}
  if(SEEN.size>400){const keep=new Set([...B.en.map(e=>'e'+e.i),...B.pe.map(p=>'p'+p.i),...B.pk.map(e=>'k'+e.i)]);for(const k of[...SEEN.keys()])if(!keep.has(k))SEEN.delete(k)}
}
function dsp(e){return director()?e:(DS[e.i]||e)}
/* ---------- network validation ---------- */
const QN={bx:[-99,99],bz:[-10,300],ox:[-99,99],oy:[-5,20],oz:[-10,300],em:[.1,3],age:[0,1e4],hv:[0,1e4],rx:[-50,50],d:[-1,1],f:[0,9],ft:[-5,20],gap:[.1,9],stay:[0,60],mt:[-5,30],by:[-5,20]};
function vQ(x,e){const q={how:e.k===9?'boss':'side',bx:e.X,bz:e.Z,ox:e.X,oy:e.Y,oz:e.Z,em:.4,age:0,hv:0,rx:0,d:e.d||1,f:0,ft:1,gap:1,stay:1,mt:5,by:e.Y};
  if(x&&typeof x==='object'){if(['side','up','jump','fly','run','boss'].includes(x.how))q.how=x.how;for(const k in QN)q[k]=num(x[k],QN[k][0],QN[k][1],q[k])}
  if(e.k===9)q.how='boss';return mkQ(q)}
function vEn(x){if(!x||typeof x!=='object')return null;const e=vEn0(x);e.q=vQ(x.q,e);return e}
function vEn0(x){const k=[0,1,2,3,5,9].includes(x.k)?x.k:0;
  return{i:num(x.i,0,1e9,0)|0,k,X:num(x.X,-99,99,0),Y:num(x.Y,-5,20,0),Z:num(x.Z,-10,300,0),a:num(x.a,0,1,0),s:num(x.s,0,5,0)|0,t:num(x.t,0,99,0),h:num(x.h,0,999,1)|0,hm:num(x.hm,1,999,1)|0,d:x.d<0?-1:1,by:str(x.by,12)}}
function vPe(x){if(!x||typeof x!=='object')return null;return{i:num(x.i,0,1e9,0)|0,u0:num(x.u0,-5,5,0),v0:num(x.v0,-5,5,0),z0:num(x.z0,.2,60,5),u1:num(x.u1,-2,2,0),v1:num(x.v1,-2,2,0),t:num(x.t,0,1,0),d:num(x.d,.5,6,2),s:num(x.s,0,2,0)|0,w:num(x.w,0,2,0)}}
function vPk(x){if(!x||typeof x!=='object')return null;const e={i:num(x.i,0,1e9,0)|0,k:num(x.k,0,2,0)|0,X:num(x.X,-99,99,0),Y:num(x.Y,-5,20,0),Z:num(x.Z,-10,300,0),s:num(x.s,0,1,0)|0,t:num(x.t,0,99,0),w:num(x.w,0,2,0),by:str(x.by,12)};
  const q=x.q&&typeof x.q==='object'?x.q:{};e.q=mkQ({bx:num(q.bx,-99,99,e.X),by:num(q.by,-5,20,e.Y-e.t*.42)});return e}
function vB(x){
  if(!x||typeof x!=='object')return null;
  const B={sd:num(x.sd,1,2147483647,1)|0,sg:num(x.sg,1,999,1)|0,cz:num(x.cz,-1,LEN+80,0),sp:num(x.sp,0,5,0),sub:num(x.sub,0,2,0)|0,ct:num(x.ct,0,10,0),ts:num(x.ts,0,1e5,0),
    hp:num(x.hp,0,HMAX,0)|0,gr:num(x.gr,0,2,0),hu:num(x.hu,0,1e6,0)|0,bz:num(x.bz,0,1e6,0)|0,n:num(x.n,1,4,1)|0,bn:num(x.bn,0,999,0)|0,nid:num(x.nid,1,1e9,1)|0,pi:num(x.pi,0,1e4,0)|0,msg:str(x.msg,48),mt:num(x.mt,0,3,0),en:[],pe:[],pk:[],p:{}};
  if(Array.isArray(x.en))B.en=x.en.slice(0,80).map(vEn).filter(Boolean);
  if(Array.isArray(x.pe))B.pe=x.pe.slice(0,80).map(vPe).filter(Boolean);
  if(Array.isArray(x.pk))B.pk=x.pk.slice(0,12).map(vPk).filter(Boolean);
  if(x.p&&typeof x.p==='object')for(const k in x.p){const p=x.p[k];if(k.length<=12&&p&&typeof p==='object')B.p[k]={sc:num(p.sc,0,1e9,0)|0,po:num(p.po,0,1e6,0)|0,cb:num(p.cb,0,1e4,0)|0,rf:num(p.rf,0,10,0),bm:num(p.bm,0,3,0)|0,mh:num(p.mh,0,1e4,0)|0}}
  return B;
}
/* ---------- the game object ---------- */
function dbgSpawn(t,k,how,z){const B=M.bs;if(!B)return 0;const S=stageOf(B.sd,B.sg,B.n);let bi=-1,bd=9;
  S.props.forEach((p,i)=>{const d=Math.abs(p.Z-B.cz-(z||6.5));if(p.host&&Math.abs(p.o)<2.2&&d<bd){bd=d;bi=i}});if(bi<0)return 0;
  spawn(B,S,{t,pi:bi,k,how:how||'side',d:S.props[bi].o>0?-1:1,oy:1.5});return 1}
const GAME={dbg:{sim,spawn:dbgSpawn,stageOf,pick,shoot,botAct,newB,auto:false,get B(){return M.bs},get LP(){return LP},get VW(){return VW},get CF(){return CF},
    state(){const B=M.bs;return B&&{sg:B.sg,cz:+B.cz.toFixed(2),sub:B.sub,hp:B.hp,en:B.en.length,pe:B.pe.length,pk:B.pk.length,p:B.p}}},
  max:4,goal:1,bots:false,local:true,localBots:false,countMs:3000,endMs:2400,pubMs:70,noRoundScore:true,minNet:2,
  blurb:'Il carrello corre sui binari tra glassa, biscotti e gelatina. Fai scoppiare i robot di gomma e le loro palline di zucchero, ma non colpire i mochi.',
  soloLabel:'Gioca da solo',localLabel:'Due sullo stesso PC',netLabel:'Squadra in rete',
  hint:'Invio per giocare · mira col mouse o tocca lo schermo · R ricarica · B bomba',
  pauseText:'Il carrello si ferma, i robot aspettano.',
  mInit(){return{bs:null}},
  reset(){for(const k in LP)delete LP[k];for(const k in OX)delete OX[k];CF.length=0;SEEN.clear();WS.sg=0;WS.sub=-1;BAN.t0=0;FL.h=FL.b=0},
  roundInit(){M.bs=newB(1+rnd(2147483646),M.sl)},
  onRound(){
    for(const k in LP)delete LP[k];localIds.forEach(id=>lp(id));
    if(mode==='local'){LP.p1.u=-.2;LP.p2.u=.2}
    for(const k in LN)delete LN[k];for(const k in LB)delete LB[k];for(const k in DS)delete DS[k];
    SEEN.clear();CF.length=0;WS.sg=0;WS.sub=-1;WS.hu=M.bs?M.bs.hu:0;WS.bz=M.bs?M.bs.bz:0;VZ=M.bs?M.bs.cz:0;FL.h=FL.b=0;MEM.tg=null;
  },
  director(){const B=M.bs;if(!B)return null;
    if(B.hp<=0){if(mode==='solo'){const p=B.p.p1;if(p&&p.sc>best.sc){best={sc:p.sc,sg:B.sg};store.set('kwblaster-best',best)}}return{win:null,final:true,champ:'team'}}
    if(mode==='net'&&!M.sl.some(id=>present(id)))return{win:null,final:true,champ:'team'};
    return null},
  update(dt,run){
    VW=viewCalc();stepCF(dt);FL.h=Math.max(0,FL.h-dt*2.2);FL.b=Math.max(0,FL.b-dt*1.6);SHK=Math.max(0,SHK-dt);
    const B=M.bs;
    if(!B){DM.cz+=1.1*dt;if(DM.cz>LEN+6){DM.cz=0;DM.sg=DM.sg%4+1}return}
    const dir=director();
    // crosshairs moved here
    const umin=-VW.cx/VW.F,umax=(W-VW.cx)/VW.F,vmin=-VW.hz/VW.F,vmax=(H-VW.hz)/VW.F;
    localIds.forEach((id,i)=>{const P=lp(id),I=KEY[mode==='local'?i:0];
      const dx=I.R-I.L,dy=I.D-I.U;
      if(dx||dy){P.kt+=dt;const sp=.75+Math.min(1,P.kt*1.6)*.95,l=Math.hypot(dx,dy);P.u+=dx/l*sp*dt;P.v+=dy/l*sp*dt;P.src='k';P.off=0}else P.kt=0;
      P.u=clamp(P.u,umin+2/VW.F,umax-2/VW.F);P.v=clamp(P.v,vmin+2/VW.F,vmax-2/VW.F);
      P.gap-=dt;if(P.need>0)P.need-=dt;
      if(P.rl>0){P.rl-=dt;if(P.rl<=0){P.rl=0;P.am=CLIP;sfx('loaded')}}
      if(run&&inBand(P))startReload(P);
      if(run&&GAME.dbg.auto&&i===0){const a=botAct(B,P,dt,dir?B.cz:VZ,MEM);P.src='k';if(a.r)startReload(P);if(a.b)bombReq(id);if(a.f)tryFire(id)}
      if(run&&(P.hk||P.hm)&&B.p[id]&&B.p[id].rf>0&&P.gap<=0)tryFire(id);
      XH[id]=[P.u,P.v]});
    if(dir){if(run)stepStage(B,dt);VZ=B.cz}
    else{
      if(run)for(const p of B.pe)if(p.s===0)p.t=Math.min(1,p.t+dt/p.d);
      const tg=B.cz+(run&&B.sub!==1?B.sp*Math.min(.4,(performance.now()-ADT)/1000):0);
      VZ=Math.abs(tg-VZ)>3?tg:VZ+(tg-VZ)*Math.min(1,dt*6);
      const k=Math.min(1,dt*14);for(const e of B.en){const d=DS[e.i];if(!d||Math.abs(d.Z-e.Z)>2){DS[e.i]={X:e.X,Y:e.Y,Z:e.Z,k:e.k};continue}d.X+=(e.X-d.X)*k;d.Y+=(e.Y-d.Y)*k;d.Z+=(e.Z-d.Z)*k}
      if(Object.keys(DS).length>120){const ids=new Set(B.en.map(e=>String(e.i)));for(const i in DS)if(!ids.has(i))delete DS[i]}
    }
    watch(B,VZ);
  },
  draw(g,t){
    VW=viewCalc();const B=M.bs;
    g.save();if(SHK>0&&!RM)g.translate((Math.random()-.5)*SHK*18,(Math.random()-.5)*SHK*18);
    if(B)drawScene(g,B,director()?B.cz:VZ,t);else drawScene(g,{sd:7,sg:DM.sg,n:1,en:[],pe:[],pk:[],sub:0,ts:9,ct:9},DM.cz,t);
    drawCF(g);g.restore();
    if(B)drawHud(g,B,t);
  },
  mine(){if(mode!=='net'||!M.bs)return[];const P=LP[myId];if(!P)return[];
    return[{k:'x',i:myId,r:M.rd,u:r4(P.u),v:r4(P.v),n:P.n,sh:P.sh,b:P.b,rl:P.rl>0?1:0,am:P.am}]},
  apply(e,pid){
    if(!e||e.k!=='x'||e.i!==pid||pid===myId)return;
    const u=num(e.u,-4,4,0),v=num(e.v,-4,4,0);OX[pid]={u,v,at:performance.now(),rl:e.rl?1:0,n:num(e.n,0,1e7,0)|0,b:num(e.b,0,1e6,0)|0};XH[pid]=[u,v];
    if(!director()||mode!=='net'||e.r!==M.rd||!M.bs||!M.sl.includes(pid))return;
    const key=pid+'@'+M.rd;if(LN[key]==null)LN[key]=0;if(LB[key]==null)LB[key]=0;
    if(Array.isArray(e.sh))for(const s of e.sh.slice(-8)){if(!Array.isArray(s))continue;const n=num(s[0],0,1e7,0)|0;if(n<=LN[key])continue;LN[key]=n;
      if(live())shoot(M.bs,pid,num(s[1],-4,4,0),num(s[2],-4,4,0),num(s[3],0,.08,0)+.012)}
    const b=num(e.b,0,1e6,0)|0;let k=0;while(LB[key]<b&&k<3){LB[key]++;k++;if(live())bomb(M.bs,pid)}LB[key]=Math.max(LB[key],b);
  },
  adopt(m){M.bs=vB(m.bs);ADT=performance.now()},
  hostChange(h){
    if(h){// carry on from the last adopted stage: shots and bombs already counted by the old host are not replayed
      for(const pid in OX){const k=pid+'@'+M.rd;LN[k]=Math.max(LN[k]||0,OX[pid].n);LB[k]=Math.max(LB[k]||0,OX[pid].b)}
      const B=M.bs;if(B){B.nid=Math.max(B.nid,1+Math.max(0,...B.en.map(e=>e.i),...B.pe.map(p=>p.i),...B.pk.map(e=>e.i)));VZ=B.cz}
      for(const k in DS)delete DS[k];
    }else{VZ=M.bs?M.bs.cz:VZ;ADT=performance.now()}
  },
  scoreText(id){const p=M.bs&&M.bs.p[id];return p?p.sc+' · '+p.po+' pop':''},
  roundLine(){const B=M.bs;if(!B)return'Fai scoppiare i robot di gomma, lascia stare i mochi.';
    return'Livello '+B.sg+' · '+stageOf(B.sd,B.sg,B.n).th.n+(mode==='solo'?' · record '+best.sc:'')},
  endText(){return'Cuori finiti!'},
  overText(){const B=M.bs;if(!B)return null;
    if(mode==='solo'){const p=B.p.p1||{sc:0,po:0};return['Fine corsa: '+p.sc+' punti','Livello '+B.sg+' · '+p.po+' robot scoppiati · record '+best.sc]}
    let tot=0;const l=M.sl.map(id=>{const p=B.p[id]||{sc:0,po:0};tot+=p.sc;return nameOf(id)+' '+p.sc+' ('+p.po+' pop)'});
    return['La squadra arriva al livello '+B.sg,l.join(' · ')+' · totale '+tot]},
  key(e,down){
    const L=mode==='local';
    const map=L?{KeyA:[0,'L'],KeyD:[0,'R'],KeyW:[0,'U'],KeyS:[0,'D'],Space:[0,'F'],KeyR:[0,'r'],KeyB:[0,'b'],KeyQ:[0,'b'],
                  ArrowLeft:[1,'L'],ArrowRight:[1,'R'],ArrowUp:[1,'U'],ArrowDown:[1,'D'],Enter:[1,'F'],NumpadEnter:[1,'F'],ShiftRight:[1,'r'],Backspace:[1,'r'],Numpad0:[1,'r'],ControlRight:[1,'b'],Slash:[1,'b'],Period:[1,'b']}
               :{ArrowLeft:[0,'L'],KeyA:[0,'L'],ArrowRight:[0,'R'],KeyD:[0,'R'],ArrowUp:[0,'U'],KeyW:[0,'U'],ArrowDown:[0,'D'],KeyS:[0,'D'],Space:[0,'F'],Enter:[0,'F'],KeyF:[0,'F'],KeyR:[0,'r'],KeyB:[0,'b']};
    const k=map[e.code];if(!k)return false;const id=localIds[k[0]];if(!id)return true;const P=lp(id);
    if(k[1]==='F'){P.hk=down?1:0;if(down&&!e.repeat){P.src='k';tryFire(id)}}
    else if(k[1]==='r'){if(down&&!e.repeat&&live())startReload(P)}
    else if(k[1]==='b'){if(down&&!e.repeat)bombReq(id)}
    else KEY[k[0]][k[1]]=down?1:0;
    return true;
  },
  blur(){for(const c of KEY)c.L=c.R=c.U=c.D=0;for(const k in LP)LP[k].hk=LP[k].hm=0},
  pad(a,down){const id=localIds[0];if(!id||!down)return;if(a==='R'){if(live())startReload(lp(id))}else if(a==='B')bombReq(id)},
  pointer(type,x,y,e){
    const id=localIds[0];if(!id||!M.bs)return;const P=lp(id),touch=e.pointerType==='touch'||e.pointerType==='pen';
    const set=()=>{P.u=(x-VW.cx)/VW.F;P.v=(y-VW.hz)/VW.F;P.src=touch?'t':'m';P.off=0};
    if(type==='pointermove'){if(!touch||P.hm)set()}
    else if(type==='pointerdown'){
      if(e.button===2){if(live())startReload(P);return}
      if(touch&&HUDR&&x>=HUDR.x&&x<=HUDR.x+HUDR.w&&y>=HUDR.y&&y<=HUDR.y+HUDR.h){if(live())startReload(P);return}
      set();P.hm=1;tryFire(id)}
    else P.hm=0;
  },
  sfx(k){
    if(k==='shot'){tone(1250,.05,'triangle',.035,0,1.5);tone(1800,.03,'sine',.02,.02)}
    else if(k==='empty')tone(190,.05,'square',.03);
    else if(k==='reload'){tone(500,.05,'triangle',.04,0,.7);tone(700,.05,'triangle',.04,.12,1.2)}
    else if(k==='loaded')tone(900,.06,'triangle',.045,0,1.3);
    else if(k==='pop'){tone(520+Math.random()*220,.09,'sine',.07,0,2.2);tone(1400,.05,'triangle',.03,.04)}
    else if(k==='ppop')tone(1500,.04,'sine',.035,0,1.6);
    else if(k==='fire')tone(330,.07,'triangle',.022,0,1.4);
    else if(k==='hurt')tone(320,.22,'sawtooth',.045,0,.5);
    else if(k==='sad')[660,550,440].forEach((f,i)=>tone(f,.1,'triangle',.05,i*.1));
    else if(k==='pick')[784,988,1319].forEach((f,i)=>tone(f,.08,'triangle',.05,i*.06));
    else if(k==='bomb'){tone(140,.5,'sine',.12,0,.3);[1047,1319,1568,2093].forEach((f,i)=>tone(f,.08,'triangle',.04,.1+i*.06))}
    else if(k==='boss'){tone(110,.5,'square',.04,0,1.5);tone(165,.5,'square',.03,.25,1.5)}
    else if(k==='bigpop')[392,523,659,784,1047].forEach((f,i)=>tone(f,.14,'triangle',.06,i*.07));
    else if(k==='clear')[523,659,784,1047].forEach((f,i)=>tone(f,.12,'triangle',.05,i*.09));
    else if(k==='helmet')tone(900,.05,'square',.03,0,.7);
    else if(k==='bhit')tone(240+Math.random()*60,.05,'square',.025,0,.8);
  }
};
/* ---------- drawing ---------- */
function circ(g,x,y,r){g.beginPath();g.arc(x,y,Math.max(.5,r),0,7);g.fill()}
function ell(g,x,y,rx,ry){g.beginPath();g.ellipse(x,y,Math.max(.5,rx),Math.max(.5,ry),0,0,7);g.fill()}
function drawProp(g,p,x,y,s,t){
  const w=p.w*s,h=p.h*s;g.lineJoin='round';g.lineCap='round';
  switch(p.k){
  case'tree':{const C=PC[[1,0,4][p.c]],sw=w*.14,top=y-h,cr=w*.42;
    g.fillStyle='#fff6fb';rr(g,x-sw/2,top+cr,sw,h-cr,sw*.4);g.fill();g.fillStyle='#ff8cc0';for(let i=0;i<4;i++)g.fillRect(x-sw/2,top+cr+(h-cr)*(i+.4)/4,sw,(h-cr)/12);
    g.fillStyle=C[1];circ(g,x-cr*.55,top+cr*1.05,cr*.62);circ(g,x+cr*.55,top+cr*1.05,cr*.62);circ(g,x,top+cr*.7,cr*.8);
    g.fillStyle=C[0];circ(g,x-cr*.55,top+cr*.95,cr*.55);circ(g,x+cr*.55,top+cr*.95,cr*.55);circ(g,x,top+cr*.6,cr*.72);for(const k of[-.6,-.1,.45])ell(g,x+k*cr,top+cr*1.45,cr*.12,cr*.22);
    g.fillStyle='rgba(255,255,255,.45)';ell(g,x-cr*.3,top+cr*.3,cr*.26,cr*.12);
    if(s>14)for(let i=0;i<5;i++){g.fillStyle=['#ffd84a','#7cc8ff','#fff6fb'][i%3];g.fillRect(x+(i-2)*cr*.35,top+cr*(.55+(i%2)*.45),Math.max(1,cr*.13),Math.max(1,cr*.05))}break}
  case'cupcake':{const C=PC[[0,3,2][p.c]];
    g.fillStyle=C[2];g.beginPath();g.moveTo(x-w*.35,y);g.lineTo(x+w*.35,y);g.lineTo(x+w*.48,y-h*.45);g.lineTo(x-w*.48,y-h*.45);g.closePath();g.fill();
    g.strokeStyle=C[1];g.lineWidth=Math.max(1,w*.04);g.beginPath();for(let k=-2;k<=2;k++){g.moveTo(x+k*w*.14,y);g.lineTo(x+k*w*.19,y-h*.45)}g.stroke();
    g.fillStyle='#fff6fb';ell(g,x,y-h*.5,w*.53,h*.15);ell(g,x,y-h*.66,w*.41,h*.13);ell(g,x,y-h*.8,w*.27,h*.11);
    g.fillStyle=C[0];ell(g,x-w*.2,y-h*.47,w*.08,h*.05);ell(g,x+w*.25,y-h*.62,w*.07,h*.04);
    g.fillStyle='#ff5c7a';circ(g,x,y-h*.94,w*.1);g.fillStyle='rgba(255,255,255,.6)';circ(g,x-w*.03,y-h*.97,w*.03);break}
  case'gum':{const C=PC[[1,2,3][p.c]];
    g.fillStyle=C[0];g.beginPath();g.moveTo(x-w/2,y);g.quadraticCurveTo(x-w*.52,y-h*1.15,x,y-h);g.quadraticCurveTo(x+w*.52,y-h*1.15,x+w/2,y);g.closePath();g.fill();
    g.fillStyle=C[1];rr(g,x-w/2,y-h*.14,w,h*.14,h*.07);g.fill();
    g.fillStyle='rgba(255,255,255,.7)';if(s>10)for(let i=0;i<7;i++)circ(g,x+Math.sin(i*2.3)*w*.3,y-h*(.25+(i*.37%1)*.55),Math.max(.6,w*.025));
    g.fillStyle='rgba(255,255,255,.4)';ell(g,x-w*.18,y-h*.75,w*.12,h*.08);break}
  case'crate':{g.fillStyle='#b9824a';rr(g,x-w/2,y-h,w,h,w*.1);g.fill();g.fillStyle='#e8c39a';rr(g,x-w/2,y-h,w,h*.2,w*.1);g.fill();
    g.fillStyle='#9a6a38';g.fillRect(x-w/2,y-h*.42,w,h*.05);
    g.fillStyle='#d9a56a';circ(g,x,y-h*.48,w*.24);g.fillStyle='#6b3f22';for(const[a,b]of[[-.08,-.08],[.09,-.02],[-.02,.1],[.1,.12]])circ(g,x+a*w,y-h*.48+b*w,Math.max(.6,w*.035));break}
  case'stack':{for(let i=0;i<4;i++){const yy=y-h*(i+.5)/4;g.fillStyle=i%2?'#c98f55':'#b07440';ell(g,x,yy,w*.5,h*.11);g.fillStyle='#fff6fb';if(i<3)ell(g,x,yy-h*.12,w*.42,h*.035)}
    g.fillStyle='#6b3f22';for(const a of[-.2,.05,.25])circ(g,x+a*w,y-h*.9,Math.max(.6,w*.03));break}
  case'oven':{g.fillStyle='#9d86d6';rr(g,x-w*.12+w*.22,y-h,w*.24,h*.3,w*.04);g.fill();
    g.fillStyle='#cfc3e6';rr(g,x-w/2,y-h*.8,w,h*.8,w*.14);g.fill();g.fillStyle='#e8d8ff';rr(g,x-w/2,y-h*.8,w,h*.12,w*.1);g.fill();
    g.fillStyle='#3d2563';circ(g,x,y-h*.4,w*.27);g.fillStyle='#ffb36b';circ(g,x,y-h*.4,w*.22);g.fillStyle='#d9a56a';circ(g,x,y-h*.38,w*.12);
    g.fillStyle='rgba(255,246,251,.55)';for(let i=0;i<3;i++){const ph=(t*.5+i/3)%1;g.globalAlpha*=1;circ(g,x+w*.22+Math.sin(t+i)*w*.05,y-h-ph*h*.4,w*(.06+ph*.08))}break}
  case'barrel':{const C=PC[[3,0,1][p.c]];g.save();g.globalAlpha*=.88;g.fillStyle=C[0];rr(g,x-w/2,y-h,w,h,w*.3);g.fill();g.restore();
    g.fillStyle=C[2];ell(g,x,y-h+w*.08,w*.42,w*.1);g.fillStyle='#fff6fb';g.fillRect(x-w/2,y-h*.75,w,h*.06);g.fillRect(x-w/2,y-h*.3,w,h*.06);
    g.fillStyle='rgba(255,255,255,.4)';rr(g,x-w*.32,y-h*.85,w*.12,h*.65,w*.06);g.fill();break}
  case'box':{g.fillStyle='#9d86d6';rr(g,x-w/2,y-h,w,h,w*.06);g.fill();g.strokeStyle='#6b4aa3';g.lineWidth=Math.max(1,w*.05);
    g.beginPath();g.moveTo(x-w/2+w*.08,y-h+w*.08);g.lineTo(x+w/2-w*.08,y-w*.08);g.moveTo(x+w/2-w*.08,y-h+w*.08);g.lineTo(x-w/2+w*.08,y-w*.08);g.stroke();
    g.strokeRect(x-w/2+w*.05,y-h+w*.05,w-w*.1,h-w*.1);break}
  case'post':{g.fillStyle='#fff6fb';rr(g,x-w*.15,y-h*.85,w*.3,h*.85,w*.1);g.fill();g.fillStyle='#ff8cc0';g.fillRect(x-w*.15,y-h*.5,w*.3,h*.06);
    g.fillStyle='rgba(255,216,74,.3)';circ(g,x,y-h*.92,w*.55);g.fillStyle='#ffd84a';circ(g,x,y-h*.92,w*.28);break}
  case'mallow':{g.fillStyle='#e8d8ff';rr(g,x-w/2,y-h*.5,w,h*.5,w*.18);g.fill();g.fillStyle='#fff6fb';ell(g,x,y-h*.48,w*.5,h*.08);
    const C=PC[[0,1,3][p.c]];g.fillStyle=C[2];rr(g,x-w*.38,y-h,w*.76,h*.48,w*.15);g.fill();g.fillStyle='#fff6fb';ell(g,x,y-h*.97,w*.37,h*.07);break}
  case'hut':{g.fillStyle='#fff6fb';g.beginPath();g.ellipse(x,y,w/2,h,0,Math.PI,0);g.fill();g.strokeStyle='#e8d8ff';g.lineWidth=Math.max(1,w*.02);
    g.beginPath();for(const k of[.35,.68]){g.moveTo(x-w/2*Math.sqrt(1-k*k),y-h*k);g.lineTo(x+w/2*Math.sqrt(1-k*k),y-h*k)}g.stroke();
    g.fillStyle='#6b4aa3';g.beginPath();g.ellipse(x+w*.12,y,w*.13,h*.42,0,Math.PI,0);g.fill();break}
  case'cane':{g.lineWidth=Math.max(1.5,w*.45);g.strokeStyle='#fff6fb';g.beginPath();g.moveTo(x,y);g.lineTo(x,y-h*.8);g.arc(x+w*.6,y-h*.8,w*.6,Math.PI,0);g.stroke();
    g.setLineDash([w*.35,w*.35]);g.strokeStyle='#ff5c7a';g.stroke();g.setLineDash([]);break}
  }
}
function grumpy(g,x,y,w,s,hurt){
  const er=Math.max(1,s*.045),ex=w*.2;g.fillStyle='#2b1846';circ(g,x-ex,y,er);circ(g,x+ex,y,er);
  g.strokeStyle='#2b1846';g.lineWidth=Math.max(1,s*.03);g.lineCap='round';g.beginPath();
  g.moveTo(x-ex-er*1.6,y-er*2.2);g.lineTo(x-ex+er*1.2,y-er*1.2);g.moveTo(x+ex+er*1.6,y-er*2.2);g.lineTo(x+ex-er*1.2,y-er*1.2);g.stroke();
  g.beginPath();g.arc(x,y+er*3.2,er*1.4,Math.PI*1.15,Math.PI*1.85);g.stroke();
  g.fillStyle='rgba(255,100,160,.45)';ell(g,x-ex*1.6,y+er*1.6,er*1.1,er*.6);ell(g,x+ex*1.6,y+er*1.6,er*1.1,er*.6);
  if(hurt){g.fillStyle='#fff6fb';circ(g,x-ex+er*.3,y-er*.3,er*.35)}
}
function drawRobot(g,e,x,y,s,t){
  const D=RB[e.k],w=D.w*s,h=D.h*s,lw=Math.max(1,s*.025);
  if(e.k===9){drawBoss(g,e,x,y,s,t);return}
  const legH=e.k===2?0:s*.1,top=y-h,bh=h-legH;
  if(e.k===2){const pw=w*.9*Math.abs(Math.sin(t*25));g.fillStyle='#fff6fb';g.fillRect(x-pw/2,top-s*.1,pw,Math.max(1,s*.035));g.fillRect(x-s*.015,top-s*.1,Math.max(1,s*.03),s*.1)
    ;g.fillStyle='rgba(255,216,74,.6)';ell(g,x,y+s*.03,w*.18,s*.05+Math.sin(t*30)*s*.015)}
  else{g.fillStyle=D.d;if(e.k===1){g.strokeStyle=D.d;g.lineWidth=Math.max(1,s*.03);g.beginPath();for(const k of[-1,1]){const lx=x+k*w*.2;g.moveTo(lx,y-legH);for(let i=1;i<=4;i++)g.lineTo(lx+(i%2?k*w*.07:0),y-legH+legH*i/4)}g.stroke()}
    else{rr(g,x-w*.32,y-legH,w*.2,legH,s*.03);g.fill();rr(g,x+w*.12,y-legH,w*.2,legH,s*.03);g.fill()}
    g.strokeStyle=D.d;g.lineWidth=lw;g.beginPath();g.moveTo(x,top);g.lineTo(x,top-s*.12);g.stroke();g.fillStyle='#ffd84a';circ(g,x,top-s*.13,s*.045)}
  // arms, one holds the sugar tube
  g.fillStyle=D.d;rr(g,x-w*.62,top+bh*.45,w*.16,bh*.3,w*.08);g.fill();rr(g,x+w*.46,top+bh*.4,w*.16,bh*.3,w*.08);g.fill();
  g.fillStyle='#e8d8ff';rr(g,x+e.d*w*.5-w*.12,top+bh*.52,w*.24,w*.18,w*.06);g.fill();
  g.save();g.globalAlpha*=.95;g.fillStyle=D.c;rr(g,x-w/2,top,w,bh,Math.min(w,bh)*.32);g.fill();g.restore();
  g.strokeStyle=D.d;g.lineWidth=lw;rr(g,x-w/2,top,w,bh,Math.min(w,bh)*.32);g.stroke();
  g.fillStyle='rgba(255,255,255,.45)';ell(g,x-w*.22,top+bh*.18,w*.16,bh*.08);
  if(e.k===3&&e.h>=2){g.fillStyle='#e8d8ff';g.beginPath();g.ellipse(x,top+bh*.12,w*.56,bh*.4,0,Math.PI,0);g.fill();g.fillStyle='#9d86d6';g.fillRect(x-w*.56,top+bh*.08,w*1.12,Math.max(1,bh*.08));g.fillStyle='#fff6fb';circ(g,x-w*.2,top-bh*.12,Math.max(.8,w*.05))}
  grumpy(g,x,top+bh*.55,w,s,e.h<e.hm);
}
function drawBoss(g,e,x,y,s,t){
  const D=RB[9],w=D.w*s,h=D.h*s,top=y-h,lw=Math.max(1.5,s*.03),q=e.hm?e.h/e.hm:1;
  g.fillStyle='rgba(43,24,70,.25)';ell(g,x,y+s*(e.Y)+s*.05,w*.5,s*.12);
  // cannons
  for(const k of[-1,1]){g.fillStyle=D.d;rr(g,x+k*w*.5-(k<0?w*.22:0),top+h*.35,w*.22,h*.3,w*.06);g.fill();g.fillStyle='#e8d8ff';rr(g,x+k*w*.62-w*.09,top+h*.62,w*.18,w*.14,w*.05);g.fill();g.fillStyle='#2b1846';circ(g,x+k*w*.62,top+h*.69,w*.04)}
  g.save();g.globalAlpha*=.95;g.fillStyle=D.c;rr(g,x-w/2,top,w,h,w*.28);g.fill();g.restore();g.strokeStyle=D.d;g.lineWidth=lw;rr(g,x-w/2,top,w,h,w*.28);g.stroke();
  g.fillStyle='rgba(255,255,255,.4)';ell(g,x-w*.25,top+h*.15,w*.16,h*.07);
  // jelly crown
  g.fillStyle='#ffd84a';g.beginPath();g.moveTo(x-w*.3,top+h*.04);for(let i=0;i<=4;i++){const xx=x-w*.3+w*.15*i;g.lineTo(xx,top-h*(i%2?.08:.22))}g.lineTo(x+w*.3,top+h*.04);g.closePath();g.fill();
  g.fillStyle='#ff8cc0';circ(g,x,top-h*.1,w*.035);
  grumpy(g,x,top+h*.42,w*1.1,s*2.2,q<.5);
  if(q<.5){g.strokeStyle='rgba(43,24,70,.4)';g.lineWidth=lw;g.beginPath();g.moveTo(x+w*.2,top+h*.1);g.lineTo(x+w*.3,top+h*.25);g.lineTo(x+w*.24,top+h*.32);g.stroke()}
}
function drawMochi(g,e,x,y,s,t){
  const sc=e.s===3?.4+.6*e.a:1,r=.28*s*sc,cy=y-r;
  g.fillStyle='rgba(43,24,70,.25)';ell(g,x,y,r*.9,r*.25);
  const wave=e.s===2?Math.sin(t*9)*r*.25:0;g.fillStyle='#ffd6ea';circ(g,x-r*1.05,cy-r*.1+wave,r*.22);circ(g,x+r*1.05,cy-r*.1-wave,r*.22);
  g.fillStyle='#fff6fb';ell(g,x,cy,r,r*.9);g.strokeStyle='#ff8cc0';g.lineWidth=Math.max(1,s*.02);g.beginPath();g.ellipse(x,cy,r,r*.9,0,0,7);g.stroke();
  g.fillStyle='#ff8cc0';ell(g,x-r*.25,cy-r*.95,r*.25,r*.14);ell(g,x+r*.25,cy-r*.95,r*.25,r*.14);circ(g,x,cy-r*.95,r*.1);
  face(g,x,cy+r*.1,r*.8,e.s===5?1:0);
  if(e.s===5){g.fillStyle='#7cc8ff';for(const k of[-1,1])ell(g,x+k*r*.32,cy+r*.45+((t*2)%1)*r*.4,r*.07,r*.12)}
}
function drawPickup(g,e,x,y,s,t){
  const r=.22*s,by=y-r*2.4,al=e.s===1?Math.max(0,1-e.w*2):1;g.save();g.globalAlpha*=al;
  g.strokeStyle='#fff6fb';g.lineWidth=Math.max(1,s*.012);g.beginPath();g.moveTo(x,y-r*.6);g.quadraticCurveTo(x+r*.3,y-r*1.5,x,by+r*1.1);g.stroke();
  g.fillStyle=['#ff8cc0','#ffd84a','#7cc8ff'][e.k];ell(g,x,by,r,r*1.15);g.fillStyle='rgba(255,255,255,.5)';ell(g,x-r*.35,by-r*.4,r*.25,r*.18);
  if(e.k===0){g.fillStyle='#ff5c7a';heart(g,x,y,r*.7)}
  else if(e.k===1){g.fillStyle='#fff6fb';rr(g,x-r*.14,y-r*.85,r*.28,r*.3,r*.06);g.fill();g.fillStyle='#ff9d5c';rr(g,x-r*.42,y-r*.55,r*.84,r*1.1,r*.3);g.fill();g.fillStyle='#fff3bd';g.font=`700 ${Math.max(6,r*.8)}px Fredoka,sans-serif`;g.textAlign='center';g.textBaseline='middle';g.fillText('S',x,y+r*.05)}
  else{g.fillStyle='#3d2563';circ(g,x,y,r*.55);g.fillStyle='#ffd84a';circ(g,x+r*.42,y-r*.5,r*.15+Math.abs(Math.sin(t*12))*r*.08);g.fillStyle='#ff8cc0';circ(g,x-r*.18,y-r*.15,r*.12)}
  g.restore();
}
function drawPellet(g,p,x,y,r,t){
  if(p.s===2){g.save();g.globalAlpha*=Math.max(0,1-p.w*1.8);g.fillStyle='#fff3bd';for(let i=0;i<7;i++){const a=i*.9;circ(g,x+Math.cos(a)*r*1.2,y+Math.sin(a)*r*1.2,r*.45)}circ(g,x,y,r*1.4);g.restore();return}
  if(p.s===1){g.save();g.globalAlpha*=Math.max(0,1-p.w*4);g.strokeStyle='#fff6fb';g.lineWidth=2;g.beginPath();g.arc(x,y,r*(1+p.w*4),0,7);g.stroke();g.restore();return}
  g.fillStyle='rgba(255,243,189,.35)';circ(g,x,y,r*1.7);
  g.fillStyle='#fff6fb';circ(g,x,y,r);g.strokeStyle='#ffd84a';g.lineWidth=Math.max(1.5,r*.22);g.beginPath();g.arc(x,y,r*.85,0,7);g.stroke();
  g.fillStyle='#ff8cc0';circ(g,x-r*.3,y-r*.3,r*.22);g.fillStyle='#7cc8ff';circ(g,x+r*.32,y+r*.15,r*.16);
  if(p.t>.68){const k=(p.t-.68)/.32;g.strokeStyle=`rgba(255,92,122,${.4+.5*Math.abs(Math.sin(t*14))})`;g.lineWidth=Math.max(2,r*.15);g.beginPath();g.arc(x,y,r*(1.25+.25*k),0,7);g.stroke()}
}
function drawFar(g,ti,th,sl,t){
  const F=VW.F,hz=VW.hz,P=5.2,wr=a=>{a=((a%P)+P)%P;return a>P/2?a-P:a},X=a=>VW.cx+wr(a-sl)*F;
  if(ti===0){g.fillStyle=th.far;for(let i=0;i<10;i++)circ(g,X(i*.52),hz+F*.1,F*(.2+.07*(i%3)));
    for(let i=0;i<6;i++){const x=X(i*.87+.3),hh=F*(.18+.05*(i%2));g.fillStyle=th.far2;g.fillRect(x-F*.006,hz-hh,F*.012,hh);circ(g,x,hz-hh,F*.045)}}
  else if(ti===1){for(let i=0;i<9;i++){const x=X(i*.58),bw=F*.2,bh=F*(.1+.06*((i*7)%3));g.fillStyle=th.far;g.fillRect(x-bw/2,hz-bh,bw,bh);
      g.fillStyle=th.far2;g.fillRect(x+bw*.15,hz-bh-F*.08,F*.035,F*.08);g.fillStyle='rgba(255,216,74,.7)';for(let j=0;j<3;j++)g.fillRect(x-bw*.35+j*bw*.25,hz-bh*.6,F*.02,F*.025);
      g.fillStyle='rgba(255,246,251,.25)';for(let j=0;j<3;j++){const ph=(t*.25+j/3+i*.1)%1;circ(g,x+bw*.17+F*.02+ph*F*.04,hz-bh-F*.1-ph*F*.12,F*(.015+ph*.025))}}}
  else if(ti===2){for(let i=0;i<4;i++){const x=X(i*1.3+.4);if(i===1){g.fillStyle='#fff6fb';g.beginPath();g.moveTo(x-F*.03,hz);g.lineTo(x-F*.018,hz-F*.2);g.lineTo(x+F*.018,hz-F*.2);g.lineTo(x+F*.03,hz);g.fill();
        g.fillStyle='#ff8cc0';g.fillRect(x-F*.026,hz-F*.13,F*.052,F*.03);g.fillStyle='#ffd84a';circ(g,x,hz-F*.215,F*.022);
        const a=t*1.2;g.fillStyle='rgba(255,243,189,.18)';g.beginPath();g.moveTo(x,hz-F*.215);g.lineTo(x+Math.cos(a)*F*.6,hz-F*.215-F*.05);g.lineTo(x+Math.cos(a)*F*.6,hz-F*.215+F*.05);g.fill()}
      else{g.fillStyle=th.far2;g.beginPath();g.moveTo(x-F*.07,hz-F*.02);g.lineTo(x+F*.07,hz-F*.02);g.lineTo(x+F*.05,hz);g.lineTo(x-F*.05,hz);g.fill();g.fillRect(x-F*.004,hz-F*.1,F*.008,F*.08);
        g.beginPath();g.moveTo(x+F*.006,hz-F*.1);g.lineTo(x+F*.055,hz-F*.03);g.lineTo(x+F*.006,hz-F*.03);g.fill()}}}
  else{g.fillStyle=th.far;for(let i=0;i<8;i++){const x=X(i*.65);circ(g,x,hz+F*.05,F*(.17+.06*(i%3)))}g.fillStyle=th.far2;for(let i=0;i<8;i++){const x=X(i*.65);circ(g,x-F*.04,hz-F*(.08+.06*(i%3)),F*.05)}}
}
const SKS=Array.from({length:40},(_,i)=>[(i*.6180339)%1,((i*.37)%1)*.8,i%3]);
function drawScene(g,B,cz,t){
  const S=stageOf(B.sd,B.sg,B.n),th=S.th,ti=S.ti,F=VW.F,hz=VW.hz,c=camAt(cz);
  // sky, stars, sun, far layer
  const sk=g.createLinearGradient(0,0,0,Math.max(1,hz));sk.addColorStop(0,'#2b1846');sk.addColorStop(.55,'#4a2e75');sk.addColorStop(1,th.sky);g.fillStyle=sk;g.fillRect(0,0,W,hz+1);
  for(const[a,b,k]of SKS){const y=b*hz*.8;if(y>hz*.6)continue;g.globalAlpha=.35+.35*Math.sin(t*2+a*20);g.fillStyle='#fff6fb';circ(g,a*W,y,1+k*.6)}g.globalAlpha=1;
  const sx=VW.cx+(.32-c.sl)*F,sy=hz-F*.22;g.fillStyle=th.sun;g.globalAlpha=.25;circ(g,sx,sy,F*.11);g.globalAlpha=1;circ(g,sx,sy,F*.07);
  drawFar(g,ti,th,c.sl,t);
  // ground with bands that run towards us
  const gg=g.createLinearGradient(0,hz,0,H);gg.addColorStop(0,th.g0);gg.addColorStop(1,th.g1);g.fillStyle=gg;g.fillRect(0,hz,W,H-hz);
  const gy=z=>hz+(CH+c.b)/z*F;g.fillStyle='rgba(255,255,255,.07)';
  for(let Z=Math.floor(cz/2)*2;Z<cz+40;Z+=2){const z0=Z-cz,z1=z0+1;if(z1<.3)continue;const y0=gy(Math.max(.3,z0)),y1=gy(z1);g.fillRect(0,y1,W,y0-y1)}
  g.fillStyle='rgba(43,24,70,.18)';g.fillRect(0,hz,W,Math.max(2,F*.012));
  // the rails: bed, sleepers, two rails
  const ZR=[.35,.6,.9,1.3,1.8,2.5,3.3,4.3,5.5,7,9,11.5,14.5,18,23,29,36],pt=(X,Z)=>{const r=prj(X,0,Z,cz,c);return[VW.cx+r.u*F,hz+r.v*F]};
  g.fillStyle=th.bed;g.globalAlpha=.85;g.beginPath();ZR.forEach((z,i)=>{const p=pt(pathX(cz+z)-.85,cz+z);i?g.lineTo(p[0],p[1]):g.moveTo(p[0],p[1])});for(let i=ZR.length-1;i>=0;i--){const z=ZR[i],p=pt(pathX(cz+z)+.85,cz+z);g.lineTo(p[0],p[1])}g.fill();g.globalAlpha=1;
  g.fillStyle=th.sl;for(let Z=Math.ceil(cz+.4);Z<cz+30;Z++){const a=pt(pathX(Z)-.62,Z),b=pt(pathX(Z)+.62,Z),c2=pt(pathX(Z+.22)+.62,Z+.22),d=pt(pathX(Z+.22)-.62,Z+.22);g.globalAlpha=Z-cz>22?Math.max(0,(30-(Z-cz))/8):1;g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.lineTo(c2[0],c2[1]);g.lineTo(d[0],d[1]);g.fill()}g.globalAlpha=1;
  g.strokeStyle=th.rail;g.lineCap='round';for(const k of[-.42,.42])for(let i=0;i<ZR.length-1;i++){const z0=ZR[i],z1=ZR[i+1],a=pt(pathX(cz+z0)+k,cz+z0),b=pt(pathX(cz+z1)+k,cz+z1);g.lineWidth=Math.max(1,.06*F/((z0+z1)/2));g.beginPath();g.moveTo(a[0],a[1]);g.lineTo(b[0],b[1]);g.stroke()}
  // everything with a depth, far to near
  const L=[];
  for(const p of S.props){const z=p.Z-cz;if(z<.45||z>36)continue;const r=prj(p.X,0,p.Z,cz,c),x=VW.cx+r.u*F;if(Math.abs(x-W/2)>W/2+p.w*F/z)continue;L.push([z,0,p,x,hz+r.v*F])}
  for(const e0 of B.en){const e=director()?e0:Object.assign({},e0,DS[e0.i]?{X:DS[e0.i].X,Y:DS[e0.i].Y,Z:DS[e0.i].Z}:{});const r=prj(e.X,e.Y,e.Z,cz,c);if(!r||r.z>40)continue;L.push([r.z,1,e,VW.cx+r.u*F,hz+r.v*F])}
  for(const e of B.pk){const r=prj(e.X,e.Y,e.Z,cz,c);if(!r||r.z>40)continue;L.push([r.z,2,e,VW.cx+r.u*F,hz+r.v*F])}
  for(const p of B.pe){const q=pelPos(p);L.push([q.z,3,p,VW.cx+q.u*F,hz+q.v*F])}
  L.sort((a,b)=>b[0]-a[0]);
  for(const[z,k,o,x,y]of L){g.globalAlpha=z>24?Math.max(0,(36-z)/12):1;const s=F/z;
    if(k===0)drawProp(g,o,x,y,s,t);
    else if(k===1){if(o.s===4){const q=Math.min(1,o.t/.6),cy=y-RB[o.k].h*s*.5;g.globalAlpha*=1-q;g.strokeStyle='#fff6fb';g.lineWidth=Math.max(2,s*.05);g.beginPath();g.arc(x,cy,RB[o.k].r*s*(.6+q*1.2),0,7);g.stroke();g.globalAlpha=1;continue}
      if(o.k!==9&&o.Y<.06){g.fillStyle='rgba(43,24,70,.25)';ell(g,x,y,RB[o.k].w*s*.5,s*.07)}
      if(o.k===5)drawMochi(g,o,x,y,s,t);else drawRobot(g,o,x,y,s,t)}
    else if(k===2)drawPickup(g,o,x,y,s,t);
    else drawPellet(g,o,x,y,Math.max(5,.09*s),t);
  }
  g.globalAlpha=1;
  // the cart's front rim
  const rh=Math.max(18,F*.05),ry=H-rh;g.fillStyle='#d1609a';rr(g,-20,ry-4,W+40,rh+30,22);g.fill();g.fillStyle='#ff8cc0';rr(g,-20,ry,W+40,rh+30,22);g.fill();
  g.fillStyle='#ffd6ea';for(let x=24;x<W;x+=48)circ(g,x,ry+rh*.35,Math.max(2,rh*.09));
  // fades between stages
  let fd=0;if(B.sub===2&&B.ct<.5)fd=(.5-B.ct)/.5;if(B.sg>1&&B.sub===0&&B.ts<.5)fd=Math.max(fd,1-B.ts/.5);
  if(fd>0){g.globalAlpha=fd;g.fillStyle='#2b1846';g.fillRect(0,0,W,H);g.globalAlpha=1}
}
function crosshair(g,x,y,col,r,P,label,t,ghost){
  g.save();g.globalAlpha=ghost?.65:1;g.lineCap='round';
  for(const[lw,cl]of[[r*.42,'rgba(43,24,70,.55)'],[r*.2,col]]){g.strokeStyle=cl;g.lineWidth=lw;g.beginPath();g.arc(x,y,r,0,7);g.stroke();
    g.beginPath();for(const[a,b]of[[1,0],[-1,0],[0,1],[0,-1]]){g.moveTo(x+a*r*.55,y+b*r*.55);g.lineTo(x+a*r*1.45,y+b*r*1.45)}g.stroke()}
  g.fillStyle=col;circ(g,x,y,r*.16);
  if(P&&P.rl>0){g.strokeStyle='#fff6fb';g.lineWidth=r*.22;g.beginPath();g.arc(x,y,r*1.7,-Math.PI/2,-Math.PI/2+(1-P.rl/RELOAD)*Math.PI*2);g.stroke()}
  if(label){g.font=`700 ${Math.round(r*.8)}px Fredoka,sans-serif`;g.textAlign='left';g.textBaseline='bottom';g.lineWidth=3;g.strokeStyle='#2b1846';g.strokeText(label,x+r*1.1,y-r*1.1);g.fillStyle='#fff6fb';g.fillText(label,x+r*1.1,y-r*1.1)}
  if(P&&P.am<=0&&P.rl<=0&&Math.sin(t*10)>-.3)bigText(g,'Ricarica!',x,y+r*2.6,Math.max(13,r*.95),'#ffd84a');
  g.restore();
}
function drawHud(g,B,t){
  const F=VW.F,sz=clamp(F*.03,12,17),pd=10,now=performance.now();
  // hearts
  const hw=Math.max(1,B.hp)*sz*2.1+sz*.9;g.fillStyle='rgba(43,24,70,.6)';rr(g,pd,pd,hw,sz*2.5,sz*1.25);g.fill();
  for(let i=0;i<B.hp;i++){g.fillStyle=B.gr>0&&Math.sin(t*30)>0?'#fff6fb':'#ff8cc0';heart(g,pd+sz*1.45+i*sz*2.1,pd+sz*1.3,sz*.62)}
  // level and progress (or the boss)
  const narrow=W<620,cw=Math.min(W*.42,250),cxm=W/2,cy=narrow?pd+sz*3.2:pd;
  g.fillStyle='rgba(43,24,70,.6)';rr(g,cxm-cw/2,cy,cw,sz*2.5,sz*1.25);g.fill();
  const boss=B.en.find(e=>e.k===9);
  g.font=`700 ${Math.round(sz*.95)}px Fredoka,sans-serif`;g.textAlign='left';g.textBaseline='middle';g.fillStyle='#fff6fb';
  const lab=boss?'Gran Gommoso':'Livello '+B.sg;g.fillText(lab,cxm-cw/2+sz*.8,cy+sz*1.25);
  const bx=cxm-cw/2+sz*1.2+g.measureText(lab).width,bw=cxm+cw/2-sz*.9-bx,q=boss?boss.h/boss.hm:Math.min(1,B.cz/LEN);
  if(bw>10){rr(g,bx,cy+sz*.95,bw,sz*.6,sz*.3);g.fillStyle='rgba(255,246,251,.2)';g.fill();rr(g,bx,cy+sz*.95,Math.max(sz*.6,bw*q),sz*.6,sz*.3);g.fillStyle=boss?'#ff5c7a':'#6fe0b0';g.fill()}
  // scores of the players at this screen
  g.textAlign='right';g.textBaseline='top';
  localIds.forEach((id,i)=>{const p=B.p[id];if(!p)return;const s=String(p.sc);g.font=`700 ${Math.round(sz*1.6)}px Fredoka,sans-serif`;
    const y=pd+i*sz*2.1;g.lineWidth=4;g.strokeStyle='#2b1846';g.strokeText(s,W-pd,y);g.fillStyle=mode==='local'?PAL[i].b:'#ffd84a';g.fillText(s,W-pd,y)});
  // ammo, bombs and syrup on the rim
  HUDR=null;const rh=Math.max(18,F*.05),ry=H-rh;
  localIds.forEach((id,i)=>{const P=LP[id],p=B.p[id];if(!P||!p)return;const right=i===1,col=PAL[slotOf(id)].b;
    const pw=Math.max(5,sz*.42),ph=Math.min(rh*.62,sz*1.3),gp=pw*.65,tot=CLIP*(pw+gp)+sz*5,x0=right?W-pd-tot:pd,yy=ry+(rh-ph)/2+rh*.05;
    const rap=p.rf>0;
    g.fillStyle='rgba(43,24,70,.55)';rr(g,x0-sz*.4,yy-sz*.35,tot+sz*.4,ph+sz*.7,sz*.6);g.fill();
    for(let k=0;k<CLIP;k++){const on=rap||k<P.am;g.fillStyle=on?(rap?['#ffd84a','#ff8cc0','#7cc8ff'][(k+(t*8|0))%3]:col):'rgba(255,246,251,.18)';rr(g,x0+k*(pw+gp),yy,pw,ph,pw/2);g.fill()}
    if(P.rl>0){g.fillStyle='#fff6fb';rr(g,x0,yy+ph+1,CLIP*(pw+gp)*(1-P.rl/RELOAD),2.5,1);g.fill()}
    let bx=x0+CLIP*(pw+gp)+sz*.6;for(let k=0;k<3;k++){g.fillStyle=k<p.bm?'#fff6fb':'rgba(255,246,251,.18)';circ(g,bx+k*sz*1.3+sz*.5,yy+ph/2,sz*.48)}
    if(rap){g.font=`700 ${Math.round(sz*.85)}px Fredoka,sans-serif`;g.textAlign=right?'right':'left';g.textBaseline='bottom';g.lineWidth=3;g.strokeStyle='#2b1846';const s='Raffica '+Math.ceil(p.rf)+' s';g.strokeText(s,right?W-pd:pd,yy-sz*.5);g.fillStyle='#ffd84a';g.fillText(s,right?W-pd:pd,yy-sz*.5)}
    if(i===0)HUDR={x:x0-sz*.4,y:yy-sz*.8,w:tot+sz*.4,h:ph+sz*1.6};
  });
  // crosshairs: the other players first, then the ones at this screen
  const cr=clamp(F*.032,12,20);
  if(mode==='net')for(const pid in OX){const o=OX[pid];if(now-o.at>3000||!M.sl.includes(pid))continue;crosshair(g,toX(o.u),toY(o.v),PAL[slotOf(pid)%4].b,cr*.85,null,nameOf(pid),t,true)}
  localIds.forEach((id,i)=>{const P=LP[id];if(!P)return;crosshair(g,toX(P.u),toY(P.v),PAL[slotOf(id)%4].b,cr,P,mode==='local'?'G'+(i+1):'',t,false)});
  // banners and messages
  const age=(now-BAN.t0)/1000;if(BAN.t0&&age>=0&&age<BAN.d){const a=Math.min(1,age*4,(BAN.d-age)*3),fs=Math.min(W/12,44);g.globalAlpha=a;bigText(g,BAN.a,W/2,H*.3,fs,'#ffd84a');if(BAN.b)bigText(g,BAN.b,W/2,H*.3+fs*.95,fs*.5,'#fff6fb');g.globalAlpha=1}
  if(B.mt>0&&B.msg){g.globalAlpha=Math.min(1,B.mt*1.5);bigText(g,B.msg,W/2,H*.66,Math.min(W/20,24),'#fff6fb');g.globalAlpha=1}
  const P0=LP[localIds[0]];if(P0&&P0.need>0&&P0.am<=0){g.globalAlpha=Math.min(1,P0.need);bigText(g,P0.src==='t'?'Tocca ⟳ o i colpi per ricaricare':'R, tasto destro o mira fuori per ricaricare',W/2,H*.74,Math.min(W/26,19),'#ffd84a');g.globalAlpha=1}
  if(FL.h>0){g.fillStyle=`rgba(255,92,122,${FL.h*.28})`;g.fillRect(0,0,W,H)}
  if(FL.b>0){g.fillStyle=`rgba(255,246,251,${FL.b*.6})`;g.fillRect(0,0,W,H)}
}
