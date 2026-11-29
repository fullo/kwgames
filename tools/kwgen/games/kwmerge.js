/* ======================================================================================================
   KWMerge: drop mochi into a jar; two of the same size that touch merge into the next size up.
   Each jar runs its own physics (circles, a few substeps); online every browser publishes its jar.
   ====================================================================================================== */
const JW=320,JH=440,DL=78,DROPY=34,G_=980;
const RAD=[14,19,25,32,40,48,57,67,78,90,104];
const LCOL=['#ffb3d1','#ffd84a','#b8f0a8','#7cc8ff','#c9a8ff','#ff9f7a','#6fe0b0','#ff7fb6','#ffe08a','#9fd3ff','#fff6fb'];
const LNAME=['Mochi','Limoncino','Menta','Mirtillo','Lavanda','Pesca','Pistacchio','Fragola','Miele','Nuvola','Re Mochi'];
const STONE=-1,SR=13;
function mul(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function shade(hex,f){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const m=f<0?0:255,k=Math.abs(f);r=Math.round(r+(m-r)*k);g=Math.round(g+(m-g)*k);b=Math.round(b+(m-b)*k);return'rgb('+r+','+g+','+b+')'}
const B=new Map();          // id -> jar
let best=store.get('kwmerge-best',0);
const inp=[{L:0,R:0},{L:0,R:0}];
function jar(id,i){
  const r=mul(M.seed||1);
  const j={id,slot:i,kind:kindOf(id),balls:[],x:JW/2,cur:0,nxt:0,cd:0,score:0,alive:true,over:0,pend:0,sent:0,rng:r,uid:1,think:0,lastT:0,recv:{},merges:0};
  j.cur=pick(j);j.nxt=pick(j);return j;
}
function pick(j){return Math.floor(j.rng()*5)}
function addBall(j,x,y,l){const b={x,y,vx:0,vy:0,l,age:0,id:j.uid++};j.balls.push(b);return b}
const rOf=l=>l===STONE?SR:RAD[l];
function drop(j){
  if(!j.alive||j.cd>0||!live())return;
  const r=RAD[j.cur];j.x=clamp(j.x,r+2,JW-r-2);
  addBall(j,j.x+(j.rng()-.5)*1.2,DROPY,j.cur);j.cur=j.nxt;j.nxt=pick(j);j.cd=.55;
  if(j.kind==='me')sfx('drop');
  if(j.pend>0){const n=Math.min(6,j.pend);j.pend-=n;for(let k=0;k<n;k++)addBall(j,SR+4+(JW-2*SR-8)*((k+.5)/n)+(j.rng()-.5)*12,DROPY-20-k*4,STONE);if(j.kind==='me')sfx('stones')}
}
/* physics: a few substeps of gravity, walls and pairwise pushes; same size touching -> merge */
function phys(j,dt){
  const sub=4,h=dt/sub,bs=j.balls;
  for(let s=0;s<sub;s++){
    for(const b of bs){b.vy+=G_*h;b.x+=b.vx*h;b.y+=b.vy*h;b.vx*=.998;b.age+=h}
    for(let it=0;it<3;it++){
      for(const b of bs){const r=rOf(b.l);
        if(b.x<r){b.x=r;b.vx=Math.abs(b.vx)*.2}else if(b.x>JW-r){b.x=JW-r;b.vx=-Math.abs(b.vx)*.2}
        if(b.y>JH-r){b.y=JH-r;if(b.vy>0)b.vy=-b.vy*.1;b.vx*=.96}}
      for(let a=0;a<bs.length;a++){const p=bs[a],rp=rOf(p.l),mp=rp*rp;
        for(let c=a+1;c<bs.length;c++){const q=bs[c],rq=rOf(q.l),dx=q.x-p.x,dy=q.y-p.y,R=rp+rq;if(dx>R||dx<-R||dy>R||dy<-R)continue;
          const d2=dx*dx+dy*dy;if(d2>=R*R)continue;const d=Math.sqrt(d2)||.01,nx=dx/d,ny=dy/d,pen=R-d,mq=rq*rq,wa=mq/(mp+mq),wb=mp/(mp+mq);
          p.x-=nx*pen*wa;p.y-=ny*pen*wa;q.x+=nx*pen*wb;q.y+=ny*pen*wb;
          const rv=(q.vx-p.vx)*nx+(q.vy-p.vy)*ny;if(rv<0){const J=-1.1*rv;p.vx-=nx*J*wa;p.vy-=ny*J*wa;q.vx+=nx*J*wb;q.vy+=ny*J*wb}}}
    }
  }
  // merges: the pair closest to the bottom first, one merge per ball per frame
  const used=new Set();
  for(let a=0;a<bs.length;a++){const p=bs[a];if(p.l===STONE||used.has(p))continue;
    for(let c=a+1;c<bs.length;c++){const q=bs[c];if(q.l!==p.l||used.has(q))continue;
      const R=rOf(p.l)*2+1.5;if((q.x-p.x)**2+(q.y-p.y)**2<=R*R&&p.age>.04&&q.age>.04){used.add(p);used.add(q);merge(j,p,q);break}}}
  if(used.size)j.balls=bs.filter(b=>!used.has(b));
}
function merge(j,p,q){
  const L=p.l,x=(p.x+q.x)/2,y=(p.y+q.y)/2,pts=(L+1)*(L+2)/2;
  j.score+=L===RAD.length-1?100:pts;j.merges++;
  if(L<RAD.length-1){const b=addBall(j,x,y,L+1);b.vy=-40;b.age=0}
  // stones touching a merge crumble
  const rr_=rOf(Math.min(L+1,RAD.length-1))+SR+6;j.balls=j.balls.filter(b=>b.l!==STONE||(b.x-x)**2+(b.y-y)**2>rr_*rr_);
  if(mode!=='solo'&&L>=4){j.sent+=L-3}
  const v=view(j);if(v)burst(v.ox+x*v.s,v.oy+y*v.s,LCOL[Math.min(L+1,10)],8+L*2,160+L*30);
  if(j.kind==='me')sfx('merge',L);
}
function overLine(j){return j.balls.some(b=>b.age>1.2&&b.y-rOf(b.l)<DL&&Math.abs(b.vy)<60)}
/* bot: try drop columns, prefer landing on a ball of the same size, then low and to the sides */
function botPlan(j){
  let bestX=JW/2,bs=-1e9;const r=RAD[j.cur];
  for(let x=r+2;x<=JW-r-2;x+=8){
    let land=JH-r,touch=null;
    for(const b of j.balls){const rb=rOf(b.l),dx=Math.abs(b.x-x);if(dx>=r+rb)continue;const y=b.y-Math.sqrt((r+rb)**2-dx*dx);if(y<land){land=y;touch=b}}
    let sc=land*.6-Math.abs(x-JW/2)*.02;
    if(touch&&touch.l===j.cur)sc+=260+j.cur*30;else if(touch&&touch.l>=0&&Math.abs(touch.l-j.cur)===1)sc+=30;
    if(touch&&touch.l===STONE)sc-=40;
    if(land-r<DL+30)sc-=500;
    sc+=Math.random()*12;
    if(sc>bs){bs=sc;bestX=x}
  }
  return bestX;
}
function view(j){return j._v}
const GAME={dbg:{get B(){return B}},
  max:4,goal:1,bots:true,local:true,countMs:2000,endMs:2400,noRoundScore:true,
  fill(){return mode==='solo'?1:mode==='local'?2:2},
  blurb:'Fai cadere i mochi nel barattolo: due uguali che si toccano diventano uno più grande. Non superare la linea rossa.',
  soloLabel:'Gioca da solo',hint:'Invio per giocare · sul telefono trascina e alza il dito per lasciare',
  pauseText:'I mochi si sono addormentati nel barattolo.',
  mInit(){return{seed:1}},
  reset(){B.clear()},
  roundInit(){M.seed=1+rnd(2147483646)},
  onRound(){B.clear();M.sl.forEach((id,i)=>B.set(id,jar(id,i)))},
  director(){
    const js=M.sl.map(id=>B.get(id)).filter(Boolean),al=js.filter(j=>j.alive&&present(j.id));
    if(mode==='solo')return js[0]&&!js[0].alive?{final:true,win:null,champ:'none'}:null;
    if(al.length<=1){const w=al[0]||null;return{win:w?w.id:null,final:true,champ:w?w.id:'none'}}
    return null;
  },
  update(dt,run){
    for(const j of B.values()){
      if(j.kind==='remote')continue;
      if(run&&j.alive){
        j.cd=Math.max(0,j.cd-dt);
        if(j.kind==='me'){const k=localIds.indexOf(j.id),c=inp[k]||inp[0];j.x=clamp(j.x+((c.R?1:0)-(c.L?1:0))*300*dt,RAD[j.cur]+2,JW-RAD[j.cur]-2)}
        else if(j.kind==='bot'){j.think-=dt;if(j.tx==null)j.tx=botPlan(j);j.x+=clamp(j.tx-j.x,-260*dt,260*dt);if(j.think<=0&&Math.abs(j.x-j.tx)<2&&j.cd<=0){drop(j);j.tx=null;j.think=.7+Math.random()*.9}}
      }
      if(j.alive||j.balls.length)phys(j,dt);
      if(run&&j.alive){j.over=overLine(j)?j.over+dt:0;if(j.over>2.2){j.alive=false;if(j.kind==='me')sfx('lose');if(mode==='solo'&&j.score>best){best=j.score;store.set('kwmerge-best',best)}publish(true)}}
    }
    // garbage from the others (absolute counters, so nothing is lost)
    if(mode!=='solo'&&run)for(const j of B.values()){if(j.kind==='remote'||!j.alive)continue;
      for(const o of B.values()){if(o===j)continue;const was=j.recv[o.id]||0;if(o.sent>was){j.pend+=o.sent-was;j.recv[o.id]=o.sent}}}
  },
  draw(g,t){
    const ids=M.sl.length?M.sl:[];let js=ids.map(id=>B.get(id)).filter(Boolean);
    if(!js.length){js=[demoJar()]}
    const n=js.length,gap=26,top=74,s=Math.max(.3,Math.min((W-30-gap*(n-1))/(n*JW),(H-top-24)/JH)),tw=n*JW*s+gap*(n-1),x0=(W-tw)/2,y0=top+(H-top-24-JH*s)/2;
    js.forEach((j,k)=>{const ox=x0+k*(JW*s+gap),oy=y0;j._v={ox,oy,s};drawJar(g,j,ox,oy,s,t)});
  },
  mine(){return[...B.values()].filter(j=>j.kind!=='remote').map(j=>({i:j.id,r:M.rd,b:j.balls.slice(0,90).map(b=>[Math.round(b.x),Math.round(b.y),b.l]),x:Math.round(j.x),c:j.cur,n:j.nxt,sc:j.score,a:j.alive?1:0,sn:j.sent,p:j.pend}))},
  apply(e){
    const j=B.get(e.i);if(!j||j.kind!=='remote'||e.r!==M.rd)return;
    j.lastT=performance.now();
    if(Array.isArray(e.b))j.balls=e.b.slice(0,90).filter(a=>Array.isArray(a)&&a.length===3).map((a,k)=>({x:num(a[0],0,JW,0),y:num(a[1],-100,JH,0),l:a[2]===STONE?STONE:num(a[2],0,10,0)|0,vx:0,vy:0,age:2,id:k}));
    j.x=num(e.x,0,JW,j.x);j.cur=num(e.c,0,10,0)|0;j.nxt=num(e.n,0,10,0)|0;j.score=num(e.sc,0,1e7,0)|0;
    const wasA=j.alive;j.alive=!!e.a;if(wasA&&!j.alive)sfx('lose2');j.sent=Math.max(j.sent,num(e.sn,0,1e6,0)|0);j.pend=num(e.p,0,999,0)|0;
  },
  adopt(m){M.seed=num(m.seed,1,2147483647,1)|0},
  // host hand-over: the new host takes the bot jars from where it last saw them, stones already counted
  hostChange(h){for(const j of B.values()){if(!String(j.id).startsWith('bot'))continue;j.kind=kindOf(j.id);
    if(j.kind==='bot'){j.tx=null;j.think=.6;for(const b of j.balls){b.vx=b.vx||0;b.vy=b.vy||0;b.age=b.age||2}for(const o of B.values())if(o!==j)j.recv[o.id]=o.sent}}},
  scoreText(id){const j=B.get(id);return j?String(j.score):'0'},
  out(id){const j=B.get(id);return!!j&&!j.alive},
  roundLine(){return mode==='solo'?'Record: '+best:'Vince l\'ultimo barattolo che non trabocca.'},
  overText(){
    if(mode==='solo'){const j=B.get(localIds[0]);const sc=j?j.score:0;return[sc>=best&&sc>0?'Nuovo record!':'Barattolo pieno','Punti '+sc+' · record '+best]}
    return null;
  },
  noEndBanner:false,
  endText(){return mode==='solo'?'Barattolo pieno!':(M.win?(localIds.includes(M.win)&&mode==='net'?'Hai vinto!':nameOf(M.win)+' vince!'):'Pareggio!')},
  key(e,down){
    const L=mode==='local';
    const map=L?{KeyA:[0,'L'],KeyD:[0,'R'],KeyS:[0,'D'],KeyW:[0,'D'],Space:[0,'D'],ArrowLeft:[1,'L'],ArrowRight:[1,'R'],ArrowDown:[1,'D'],ArrowUp:[1,'D'],Enter:[1,'D']}
               :{ArrowLeft:[0,'L'],KeyA:[0,'L'],ArrowRight:[0,'R'],KeyD:[0,'R'],ArrowDown:[0,'D'],KeyS:[0,'D'],Space:[0,'D'],ArrowUp:[0,'D'],KeyW:[0,'D'],Enter:[0,'D']};
    const k=map[e.code];if(!k)return false;
    if(k[1]==='D'){if(down&&!e.repeat){const j=B.get(localIds[k[0]]);if(j)drop(j)}}else inp[k[0]][k[1]]=down?1:0;
    return true;
  },
  blur(){for(const c of inp){c.L=c.R=0}},
  pad(a,down){if(a==='D'){if(down){const j=B.get(localIds[0]);if(j)drop(j)}}else inp[0][a]=down?1:0},
  pointer(t,x,y){
    const j=B.get(localIds[mode==='local'?(x>W/2?1:0):0]);if(!j||!j._v)return;
    const v=j._v,wx=(x-v.ox)/v.s;
    if(t==='pointerdown'||t==='pointermove'){if(t==='pointerdown'||this._drag){j.x=clamp(wx,RAD[j.cur]+2,JW-RAD[j.cur]-2);this._drag=true}}
    else if(t==='pointerup'){if(this._drag)drop(j);this._drag=false}else this._drag=false;
  },
  sfx(k,a){
    if(k==='drop')tone(520,.06,'triangle',.04,0,.7);
    else if(k==='merge'){const f=[523,587,659,698,784,880,988,1047,1175,1319,1568][Math.min(10,a+1)];tone(f,.12,'square',.035);tone(f*1.5,.16,'triangle',.04,.05)}
    else if(k==='stones')tone(180,.18,'sine',.08,0,.6);
    else if(k==='lose')[392,330,262].forEach((f,i)=>tone(f,.2,'triangle',.06,i*.14));
    else if(k==='lose2')tone(300,.2,'triangle',.04,0,.6);
  }
};
function drawMochi(g,x,y,r,l,t,seed){
  if(l===STONE){g.fillStyle='#b9aecc';g.beginPath();g.arc(x,y,r,0,7);g.fill();g.fillStyle='#9a8fb2';g.beginPath();g.arc(x+r*.2,y+r*.25,r*.45,0,7);g.fill();g.strokeStyle='#2b1846';g.lineWidth=Math.max(1,r*.08);g.beginPath();g.arc(x,y,r,0,7);g.stroke();return}
  const c=LCOL[l],gr=g.createRadialGradient(x-r*.35,y-r*.4,r*.1,x,y,r);gr.addColorStop(0,shade(c,.55));gr.addColorStop(.6,c);gr.addColorStop(1,shade(c,-.18));
  g.fillStyle=gr;g.beginPath();g.arc(x,y,r,0,7);g.fill();g.strokeStyle='rgba(43,24,70,.55)';g.lineWidth=Math.max(1,r*.05);g.stroke();
  const blink=((t+seed*.37)%4.1)<.12;face(g,x,y+r*.05,r*.62,blink?1:0);
  if(l===10){g.fillStyle='#ffd84a';g.beginPath();g.moveTo(x-r*.4,y-r*.72);g.lineTo(x-r*.25,y-r*1.05);g.lineTo(x,y-r*.8);g.lineTo(x+r*.25,y-r*1.05);g.lineTo(x+r*.4,y-r*.72);g.closePath();g.fill()}
}
function drawJar(g,j,ox,oy,s,t){
  const P=PAL[j.slot%4];
  g.save();
  // name and score
  g.textBaseline='bottom';g.font=`700 ${Math.max(14,Math.min(20,18*s))}px Fredoka,sans-serif`;g.textAlign='left';g.fillStyle=P.b;g.fillText(nameOf(j.id)+(localIds.includes(j.id)&&mode==='net'?' (tu)':''),ox,oy-36);
  g.textAlign='right';g.fillStyle='#ffd84a';g.fillText(String(j.score),ox+JW*s,oy-36);
  // jar
  rr(g,ox-8*s,oy-8*s,(JW+16)*s,(JH+16)*s,22*s);g.fillStyle=j.alive?'#d9c8ff':'#8f80ad';g.fill();
  rr(g,ox,oy,JW*s,JH*s,16*s);g.fillStyle='#c4f5df';g.fill();
  g.save();rr(g,ox,oy,JW*s,JH*s,16*s);g.clip();
  g.fillStyle='#a6e8ca';for(let y=20;y<JH;y+=40)for(let x=20+(y/40%2)*20;x<JW;x+=40){g.beginPath();g.arc(ox+x*s,oy+y*s,2.2*s,0,7);g.fill()}
  // danger line
  const warn=j.over>0&&j.alive;g.strokeStyle=warn&&(t*6%1<.5)?'#ff2f6d':'rgba(255,92,150,.6)';g.lineWidth=3*s;g.setLineDash([10*s,8*s]);g.beginPath();g.moveTo(ox,oy+DL*s);g.lineTo(ox+JW*s,oy+DL*s);g.stroke();g.setLineDash([]);
  // aim guide and the mochi waiting to fall
  if(j.alive&&M.ph!=='end'){const r=RAD[j.cur];g.strokeStyle='rgba(43,24,70,.18)';g.lineWidth=2*s;g.beginPath();g.moveTo(ox+j.x*s,oy+(DROPY+r)*s);g.lineTo(ox+j.x*s,oy+JH*s);g.stroke();
    g.globalAlpha=j.cd>0?.5:1;drawMochi(g,ox+j.x*s,oy+DROPY*s,r*s,j.cur,t,99);g.globalAlpha=1}
  for(const b of j.balls)drawMochi(g,ox+b.x*s,oy+b.y*s,rOf(b.l)*s,b.l,t,b.id);
  g.restore();
  // next and pending clouds
  g.textBaseline='middle';g.textAlign='right';g.font=`600 ${Math.max(11,13*s)}px Fredoka,sans-serif`;g.fillStyle='#d9c8ff';g.fillText('dopo',ox+JW*s-26,oy-18);
  drawMochi(g,ox+JW*s-11,oy-18,9,j.nxt,t,7);
  for(let k=0;k<Math.min(8,j.pend);k++)drawMochi(g,ox+8+k*15,oy-18,6,STONE,t,0);
  if(!j.alive)bigText(g,'Pieno!',ox+JW*s/2,oy+JH*s*.45,Math.max(18,46*s),'#ff8cc0');
  g.restore();
}
let demo=null;
function demoJar(){
  if(!demo){demo={id:'demo',slot:0,balls:[],x:JW/2,cur:2,nxt:0,score:0,alive:true,over:0,pend:0};const lv=[6,4,4,3,2,5,1,0,3,2,1,0,7];let x=40;
    for(const l of lv){const r=RAD[l];demo.balls.push({x:clamp(x,r,JW-r),y:JH-r-(x>JW?60:0),l,id:demo.balls.length,vx:0,vy:0,age:2});x+=r*1.6;if(x>JW)x=30}
    for(let k=0;k<120;k++)phys(demo,1/60)}
  return demo;
}
