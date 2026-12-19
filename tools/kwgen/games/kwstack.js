/* ======================================================================================================
   KWStack: a layer cake built one slice at a time. A slice slides left and right over the cake: press to drop it.
   What sticks out falls off, so the next slice is narrower. A perfect drop keeps the width, three in a row make it grow.
   First to 30 layers wins the round; if everybody misses, the highest cake wins.
   Every player has their own column; world x 0..TW, y grows upwards, layer k sits between k*LH and (k+1)*LH (k=0 is the plate).
   ====================================================================================================== */
const TW=200,LH=20,W0=130,GOAL=30,PERF=3.5,SPAN=30,GROW=3;
const SPONGE=['#ffe3b3','#fff1d6','#f6c58f','#ffe9c7'];
const P=new Map();
const press=[0,0];
const spd=h=>Math.min(300,105+7*h);
function newP(id,i){
  const a=(TW-W0)/2;
  return{id,slot:i,kind:kindOf(id),st:[[a,a+W0]],sx:-SPAN,dir:1,out:false,ft:0,lt:0,k:0,skill:.6,tg:null,cr:[],camY:0,pop:0,lastT:0,fast:false};
}
const top=p=>p.st[p.st.length-1];
const hOf=p=>p.st.length-1;
function nextSlice(p){const[a,b]=top(p),w=b-a;p.dir=hOf(p)%2?-1:1;p.sx=p.dir>0?-SPAN:TW+SPAN-w;p.tg=null}
function slide(p,dt){
  const[a,b]=top(p),w=b-a,lo=-SPAN,hi=TW+SPAN-w;
  p.sx+=p.dir*spd(hOf(p))*dt;
  if(p.sx>hi){p.sx=hi-(p.sx-hi);p.dir=-1}else if(p.sx<lo){p.sx=lo+(lo-p.sx);p.dir=1}
}
function drop(p){
  const[a,b]=top(p),w=b-a,x0=p.sx,x1=p.sx+w,me=p.kind==='me';
  let na=Math.max(a,x0),nb=Math.min(b,x1);
  if(nb-na<=.5){p.cr.push({a:x0,b:x1,y:(hOf(p)+1)*LH,vy:0,vx:p.dir*40,r:0});p.out=true;p.lt=performance.now();if(me)sfx('miss');publish(true);return}
  if(Math.abs(x0-a)<=PERF){na=a;nb=b;p.k++;if(p.k>=3){na=Math.max(0,na-GROW);nb=Math.min(TW,nb+GROW)}p.pop=1;if(me)sfx('perfect',p.k)}
  else{p.k=0;if(x0<a)p.cr.push({a:x0,b:a,y:(hOf(p)+1)*LH,vy:0,vx:-60,r:0});else p.cr.push({a:b,b:x1,y:(hOf(p)+1)*LH,vy:0,vx:60,r:0});p.pop=.5;if(me)sfx('drop',hOf(p))}
  p.st.push([Math.round(na*10)/10,Math.round(nb*10)/10]);p.lt=performance.now();
  if(hOf(p)>=GOAL){p.ft=Math.max(1,performance.now()-runAt);if(me)sfx('finish')}
  else nextSlice(p);
  if(mode==='solo'&&me){const h=hOf(p);if(h>best){best=h;store.set(SLUG+'-best',best)}}
  publish(true);
}
/* bot: picks where it wants the slice to land and drops when the slice gets there. The error is a timing error,
   so it grows with the speed of the slice, and shrinks with skill */
function botCtl(p){
  if(!p.tg){const g=(Math.random()+Math.random()+Math.random()-1.5)*1.4;p.tg={e:Math.random()<.05+p.skill*.15?0:g*(.03+(1-p.skill)*.06)*spd(hOf(p)),prev:p.sx}}
  const t=top(p)[0]+p.tg.e,pv=p.tg.prev;p.tg.prev=p.sx;
  return(pv-t)*(p.sx-t)<=0&&pv!==p.sx;
}
let best=store.get(SLUG+'-best',0)|0;
const GAME={dbg:{get P(){return P},drop(id){const p=P.get(id);if(p&&!p.out&&!p.ft)drop(p)}},
  max:4,goal:2,bots:true,local:true,localBots:false,countMs:3000,endMs:2600,
  fill(){return coarse&&innerWidth<520?2:3},
  blurb:'Una torta a strati da costruire: la fetta scorre, tu la lasci cadere. Quello che sporge cade giù. Chi arriva per primo a 30 strati vince.',
  soloLabel:'Gioca contro i bot',hint:'Invio per giocare · spazio o un tocco per lasciare la fetta',
  pauseText:'La torta aspetta, la panna non si scioglie.',
  mInit(){return{}},
  reset(){P.clear()},
  roundInit(){},
  onRound(){P.clear();press[0]=press[1]=0;M.sl.forEach((id,i)=>{const p=newP(id,i);p.skill=.35+Math.random()*.35;P.set(id,p)})},
  director(){
    const all=M.sl.map(id=>P.get(id)).filter(p=>p&&present(p.id));
    const fin=all.filter(p=>p.ft>0).sort((a,b)=>a.ft-b.ft);
    if(fin.length)return{win:fin[0].id};
    if(mode==='net'&&!M.sl.some(id=>present(id)&&!id.startsWith('bot')))return{win:null,final:true,champ:'none'};
    if(all.length&&all.every(p=>p.out)){
      const s=all.slice().sort((a,b)=>hOf(b)-hOf(a)||a.lt-b.lt);
      if(s.length>1&&hOf(s[0])===hOf(s[1])&&Math.abs(s[0].lt-s[1].lt)<1)return{win:null};
      return{win:s[0].id};
    }
    return null;
  },
  update(dt,run){
    // offline, once every human is out the bots go on at triple speed
    const ff=mode!=='net'&&run&&localIds.length>0&&localIds.every(id=>{const p=P.get(id);return!p||p.out||p.ft});
    for(const p of P.values()){
      p.pop=Math.max(0,p.pop-dt*3);
      for(let i=p.cr.length-1;i>=0;i--){const c=p.cr[i];c.vy-=900*dt;c.y+=c.vy*dt;c.a+=c.vx*dt;c.b+=c.vx*dt;c.r+=c.vx*.02*dt;if(c.y<-30*LH)p.cr.splice(i,1)}
      if(p.out||p.ft)continue;
      if(p.kind==='remote'){if(run)slide(p,dt);continue}
      if(!run)continue;
      if(p.kind==='bot'){const n=ff?3:1;p.fast=ff;for(let j=0;j<n&&!p.out&&!p.ft;j++){slide(p,dt);if(botCtl(p))drop(p)}continue}
      slide(p,dt);
      const li=localIds.indexOf(p.id);if(li>=0&&press[li]){press[li]=0;drop(p)}
    }
    if(!run)press[0]=press[1]=0;
  },
  draw(g,t){
    if(!M.sl.length||!P.size){const w=Math.min(W,440);drawCol(g,demoP(t),(W-w)/2,w,t,true);return}
    const ids=M.sl.filter(id=>P.has(id)),n=ids.length,cw=W/n;
    ids.forEach((id,k)=>{drawCol(g,P.get(id),k*cw,cw,t,false);if(k){g.fillStyle='#2b1846';g.fillRect(k*cw-2,0,4,H)}});
    const anyFast=[...P.values()].some(p=>p.fast&&!p.out&&!p.ft);
    if(anyFast&&live())bigText(g,'Avanti veloce ▸▸',W/2,H-22,Math.max(14,Math.min(22,W/34)),'#ffd84a');
  },
  mine(){return[...P.values()].filter(p=>p.kind!=='remote').map(p=>({i:p.id,r:M.rd,s:p.st.flat(),x:Math.round(p.sx*10)/10,d:p.dir,o:p.out?1:0,ft:Math.round(p.ft),lt:Math.round(p.lt-runAt),k:p.k}))},
  apply(e){
    const p=P.get(e.i);if(!p||p.kind!=='remote'||e.r!==M.rd)return;
    p.lastT=performance.now();
    if(Array.isArray(e.s)&&e.s.length>=2){
      const st=[];for(let i=0;i+1<e.s.length&&st.length<=GOAL;i+=2){const a=num(e.s[i],-SPAN,TW+SPAN,0),b=num(e.s[i+1],-SPAN,TW+SPAN,0);if(b>a)st.push([a,b])}
      if(st.length){if(st.length>p.st.length)p.pop=1;p.st=st}
    }
    p.sx=num(e.x,-SPAN-TW,TW+SPAN,p.sx);p.dir=e.d<0?-1:1;
    const wasOut=p.out;p.out=!!e.o;if(p.out&&!wasOut){const[a,b]=top(p);p.cr.push({a:p.sx,b:p.sx+(b-a),y:(hOf(p)+1)*LH,vy:0,vx:p.dir*40,r:0})}
    p.ft=num(e.ft,0,1e8,0);p.lt=runAt+num(e.lt,-1e8,1e8,0);p.k=num(e.k,0,99,0)|0;
  },
  adopt(){},
  // host hand-over: bots go on from where the new host last saw them
  hostChange(){for(const p of P.values())if(String(p.id).startsWith('bot')){p.kind=kindOf(p.id);p.tg=null;if(p.skill==null)p.skill=.6}},
  out(id){const p=P.get(id);return!!(p&&p.out)},
  scoreText(id){const s=M.sc[id]||0,p=P.get(id);return'★'.repeat(s)+'☆'.repeat(Math.max(0,GAME.goal-s))+(p?' · '+hOf(p):'')},
  roundLine(){const r=mode==='solo'&&best?' · record '+best+' strati':'';return(M.rd?'Round '+M.rd+' · primo a '+GOAL+' strati · vince chi fa '+GAME.goal+' round':'Primo a '+GOAL+' strati. Vince chi fa '+GAME.goal+' round.')+r},
  shift(d){for(const p of P.values())if(p.lt)p.lt+=d},
  key(e,down){
    const L=mode==='local';
    const map=L?{KeyW:0,KeyS:0,Space:0,ArrowUp:1,ArrowDown:1,Enter:1}:{Space:0,ArrowDown:0,ArrowUp:0,KeyW:0,KeyS:0,Enter:0};
    const k=map[e.code];if(k==null)return false;if(down&&!e.repeat)press[k]=1;return true;
  },
  blur(){press[0]=press[1]=0},
  pad(a,down){if(a==='X'&&down)press[0]=1},
  pointer(type,x){
    if(type!=='pointerdown')return;
    if(mode==='local'&&M.sl.length){const id=M.sl[Math.floor(clamp(x/(W/M.sl.length),0,M.sl.length-1))],i=localIds.indexOf(id);if(i>=0)press[i]=1}
    else press[0]=1;
  },
  sfx(k,a){
    if(k==='drop')tone(300+Math.min(30,a)*14,.08,'triangle',.05,0,.7);
    else if(k==='perfect')[784,988,1175,1319].slice(0,Math.min(4,1+a)).forEach((f,i)=>tone(f,.09,'triangle',.05,i*.05));
    else if(k==='miss')[392,330,262].forEach((f,i)=>tone(f,.14,'square',.035,i*.09));
    else if(k==='finish')[523,659,784,1047,1319].forEach((f,i)=>tone(f,.12,'triangle',.05,i*.08));
  }
};
function slice(g,x,y,w,h,s,k,C,glow){
  // sponge, a cream line in the player's colour and a few sprinkles
  rr(g,x,y,w,h,Math.min(5*s,h/2));g.fillStyle=SPONGE[k%SPONGE.length];g.fill();g.strokeStyle='#2b1846';g.lineWidth=Math.max(1,1.3*s);g.stroke();
  rr(g,x+1,y+1,w-2,h*.42,Math.min(4*s,h/3));g.fillStyle=glow?'#fff':C.b;g.fill();
  g.fillStyle=glow?'#fff':C.l;rr(g,x+3,y+2,w-6,h*.16,h*.08);g.fill();
  for(let i=0;i<Math.floor(w/(12*s));i++){const sx=x+6*s+i*12*s+((k*5)%7)*s*.5;g.fillStyle=PAL[(i+k)%4].d;g.fillRect(sx,y+h*.62,Math.max(1,3*s),Math.max(1,1.8*s))}
}
function drawCol(g,p,cx0,cw,t,demo){
  const C=PAL[p.slot%4],mine=localIds.includes(p.id);
  const s=Math.min((cw-14)/(TW+2*SPAN),H/(LH*17)),ox=cx0+(cw-TW*s)/2,h=hOf(p);
  const want=Math.max(0,(h+2)*LH-(H*.55)/s);p.camY+=(want-p.camY)*.1;
  const base=H-34,Y=y=>base-(y-p.camY)*s,X=x=>ox+x*s;
  g.save();g.beginPath();g.rect(cx0,0,cw,H);g.clip();
  const gr=g.createLinearGradient(0,0,0,H);const f=clamp(h/GOAL,0,1);
  gr.addColorStop(0,f>.66?'#efe6ff':f>.33?'#e3f6ff':'#ffe9f3');gr.addColorStop(1,mine?C.l:'#fff6fb');g.fillStyle=gr;g.fillRect(cx0,0,cw,H);
  // stripes going up with the cake so the climb shows
  g.fillStyle='rgba(43,24,70,.05)';const off=((p.camY*s)%(60*s)+60*s)%(60*s);for(let yy=-60*s+off;yy<H;yy+=60*s)g.fillRect(cx0,yy,cw,22*s);
  // finish line
  const gy=Y((GOAL+1)*LH),hd=demo?0:Math.max(14,Math.min(26,cw/11))*4.3;if(gy>-10&&gy<H){g.fillStyle='#ffd84a';for(let x=cx0;x<cx0+cw;x+=16){g.fillRect(x,gy-3,8,6)}g.font=`700 ${Math.max(11,12*s)}px Fredoka,sans-serif`;g.textAlign='center';g.textBaseline='bottom';g.fillStyle='#2b1846';if(gy>hd+14)g.fillText('Traguardo: '+GOAL+' strati',cx0+cw/2,gy-5)}
  // plate
  const pl=Y(LH);g.fillStyle='rgba(43,24,70,.2)';g.beginPath();g.ellipse(X(TW/2),Y(0)+5*s,(W0/2+26)*s,7*s,0,0,7);g.fill();
  g.fillStyle='#fff';g.beginPath();g.ellipse(X(TW/2),Y(0),(W0/2+24)*s,7*s,0,0,7);g.fill();g.strokeStyle='#2b1846';g.lineWidth=Math.max(1,1.4*s);g.stroke();
  // layers on screen
  const k0=Math.max(1,Math.floor(p.camY/LH)-2),k1=Math.min(h,Math.ceil((p.camY+H/s)/LH)+1);
  for(let k=k0;k<=k1;k++){const[a,b]=p.st[k];const sq=k===h?p.pop*.18:0;slice(g,X(a)-sq*6*s,Y((k+1)*LH)+sq*4*s,(b-a)*s+sq*12*s,LH*s-sq*4*s,s,k,C,k===h&&p.pop>.6&&p.k>0)}
  // falling crumbs
  for(const c of p.cr){g.save();const cxm=X((c.a+c.b)/2),cym=Y(c.y)+LH*s/2;g.translate(cxm,cym);g.rotate(c.r);slice(g,-(c.b-c.a)*s/2,-LH*s/2,(c.b-c.a)*s,LH*s,s,h+1,C,false);g.restore()}
  // the sliding slice, with a face
  if(!p.out&&!p.ft){const[a,b]=top(p),w=b-a,yy=Y((h+2)*LH)-6*s+Math.sin(t*6)*1.5*s;
    g.globalAlpha=running()||demo?1:.6;slice(g,X(p.sx),yy,w*s,LH*s,s,h+1,C,false);
    face(g,X(p.sx+w/2),yy+LH*s*.58,Math.max(4,Math.min(LH*s*.85,w*s*.3)),p.k>0?1:0,p.dir);g.globalAlpha=1;
    // a thin guide down to the cake
    g.strokeStyle='rgba(43,24,70,.18)';g.setLineDash([3,4]);g.lineWidth=1;g.beginPath();g.moveTo(X(p.sx),yy+LH*s);g.lineTo(X(p.sx),Y((h+1)*LH));g.moveTo(X(p.sx+w),yy+LH*s);g.lineTo(X(p.sx+w),Y((h+1)*LH));g.stroke();g.setLineDash([])}
  // header
  if(!demo){const sz=Math.max(14,Math.min(26,cw/11));
    bigText(g,nameOf(p.id)+(mine&&mode==='net'?' (tu)':''),cx0+cw/2,sz*.9,sz*.8,C.b);
    bigText(g,h+' / '+GOAL,cx0+cw/2,sz*2.1,sz,'#fff');
    if(p.k>=2&&!p.out&&!p.ft)bigText(g,'Perfetto ×'+p.k,cx0+cw/2,sz*3.2,sz*.7,'#ffd84a');
    if(p.ft)bigText(g,'Torta pronta!',cx0+cw/2,H*.3,Math.min(44,cw/7),'#ffd84a');
    else if(p.out)bigText(g,'Caduta! '+h+' strati',cx0+cw/2,H*.3,Math.min(36,cw/9),'#ff8cc0');}
  g.restore();
}
let demo=null,demoT=0;
function demoP(t){
  if(!demo||demo.out||hOf(demo)>=GOAL-1){demo=newP('demo',0);demo.kind='bot';demo.skill=.8;nextSlice(demo)}
  const dt=Math.min(.05,Math.max(0,t-demoT));demoT=t;
  slide(demo,dt);if(botCtl(demo)){const[a,b]=top(demo),x0=demo.sx,w=b-a;let na=Math.max(a,x0),nb=Math.min(b,x0+w);if(Math.abs(x0-a)<=PERF){na=a;nb=b}if(nb-na<=.5)demo.out=true;else{demo.st.push([na,nb]);nextSlice(demo)}}
  return demo;
}
