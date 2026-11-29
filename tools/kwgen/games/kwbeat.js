/* ======================================================================================================
   KWBeat: four lanes of arrows fall on a beat that is generated from a seed together with the song.
   Hit each arrow when it crosses the line. Everybody plays the same song; the best score wins the round.
   The drum beat always plays (it is the clock you play to); «Musica» adds bass and pads on top.
   ====================================================================================================== */
const LANES=4,WIN=[.05,.1,.15],PTS=[300,200,100],JUDGE=['Perfetto!','Ottimo','Bene','Mancato'],AHEAD=1.7;
const LCOL=[{b:'#ff8cc0',d:'#d1609a',l:'#ffd6ea'},{b:'#6fe0b0',d:'#36a878',l:'#d2f9e9'},{b:'#ffd84a',d:'#d9a800',l:'#fff3bd'},{b:'#7cc8ff',d:'#3f8fcf',l:'#d8efff'}];
const ROT=[Math.PI,Math.PI/2,-Math.PI/2,0];          // ← ↓ ↑ →
function mul(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
let SONG=null;                       // {bpm,sp,notes:[{t,l}],len,root,sc,prog}
const PL=new Map();                  // id -> player state
/* the chart: 32 bars, denser and busier as the song goes on; lanes follow a little melody */
function makeSong(seed){
  const r=mul(seed),bpm=112+Math.floor(r()*26),sp=60/bpm/4,notes=[],SC=[[0,2,4,7,9],[0,3,5,7,10],[0,2,4,5,7,9,11]][Math.floor(r()*3)];
  let lane=Math.floor(r()*4),lastT=-1;
  const BARS=32,lead=2;
  for(let bar=0;bar<BARS;bar++){
    const sec=Math.floor(bar/8),pat=Math.floor(r()*4);
    for(let s=0;s<16;s++){
      const t=(lead*16+bar*16+s)*sp;let on=false;
      if(s%4===0)on=sec>0||s%8===0||r()<.6;
      else if(s%2===0)on=sec>=1&&r()<(sec===1?.35:sec===2?.55:.7);
      else on=sec>=2&&r()<(sec===2?.08:.18)&&t-lastT>=sp*1.5;
      if(pat===3&&bar%4===3&&s>=12)on=s%2===0;
      if(!on)continue;
      const step=[-1,1,1,2,0,-2][Math.floor(r()*6)];lane=((lane+step)%4+4)%4;
      notes.push({t,l:lane});lastT=t;
      if(sec>=2&&s%8===0&&r()<.3){notes.push({t,l:(lane+2)%4})}
    }
  }
  return{bpm,sp,notes,len:(lead*16+BARS*16)*sp+sp*8,root:57+Math.floor(r()*7),sc:SC,prog:[0,3,4,2].map(x=>x%SC.length)};
}
function newPl(id,i){return{id,slot:i,kind:kindOf(id),score:0,combo:0,maxc:0,hits:[0,0,0,0],ni:0,j:[],fb:null,fbT:0,flash:[0,0,0,0],lastT:0,sig:0,acc:.9}}
const songT=()=>(performance.now()-runAt)/1000;
function judge(p,k,err,quiet){
  const a=Math.abs(err);let g=3;for(let i=0;i<3;i++)if(a<=WIN[i]){g=i;break}
  p.hits[g]++;
  if(g<3){p.combo++;p.maxc=Math.max(p.maxc,p.combo);p.score+=Math.round(PTS[g]*(1+Math.min(p.combo,50)/50))}else p.combo=0;
  p.fb=g;p.fbT=performance.now();
  if(!quiet&&p.kind==='me'&&g<3)hitSound(SONG.notes[k].l,k);
}
function press(p,lane,tms){
  if(!p||!SONG||!live())return;
  p.flash[lane]=performance.now();
  const t=(tms-runAt)/1000;let best=-1,bd=1e9;
  for(let k=p.ni;k<SONG.notes.length;k++){const n=SONG.notes[k];if(n.t-t>WIN[2])break;if(p.j[k]||n.l!==lane)continue;const d=Math.abs(n.t-t);if(d<bd&&d<=WIN[2]){bd=d;best=k}}
  if(best>=0){p.j[best]=1;judge(p,best,SONG.notes[best].t-t)}
}
/* sound: drums are scheduled ahead on the audio clock; the melody note of each arrow plays when you hit it */
let sched=0;
function hz(m){return 440*Math.pow(2,(m-69)/12)}
function noteMidi(l,k){const S=SONG,bar=Math.floor(SONG.notes[k].t/(S.sp*16)),ch=S.prog[bar%4],sc=S.sc,d=ch+[0,1,2,4][l],o=Math.floor(d/sc.length);return S.root+12+sc[d%sc.length]+12*o}
function hitSound(l,k){if(!ac||muted)return;tone(hz(noteMidi(l,k)),.22,'triangle',.07);tone(hz(noteMidi(l,k))*2,.1,'square',.015)}
function drums(){
  if(!SONG)return;
  if(!ac||muted||!live()){sched=Math.max(sched,Math.ceil(Math.max(0,songT())/SONG.sp));return}
  const t=songT(),S=SONG;
  while(sched*S.sp<t+.15&&sched*S.sp<S.len){const when=sched*S.sp-t,s=sched%16,bar=Math.floor(sched/16);
    if(when>=-.02){
      if(s%4===0)tone(150,.16,'sine',.25,Math.max(0,when),.32);
      if(s%2===0)tone(6000,.03,'square',.008,Math.max(0,when));
      if(s===4||s===12)tone(220,.09,'triangle',.06,Math.max(0,when),.5);
      if(musicOn){const ch=S.prog[bar%4],sc=S.sc;
        if(s%4===0)tone(hz(S.root-12+sc[ch%sc.length]),.2,'sawtooth',.03,Math.max(0,when));
        if(s===0)for(const k of[0,2,4])tone(hz(S.root+sc[(ch+k)%sc.length]+12*Math.floor((ch+k)/sc.length)),S.sp*14,'triangle',.018,Math.max(0,when))}
    }
    sched++}
}
const inp=[];
const GAME={dbg:{get PL(){return PL},get SONG(){return SONG},get t(){return songT()}},
  max:4,goal:2,bots:true,local:true,localBots:true,countMs:3000,endMs:3200,pubMs:120,ownMusic:true,
  fill(){return mode==='solo'?2:mode==='local'?2:2},
  blurb:'Le frecce cadono a ritmo: premile quando passano sulla linea. La canzone nasce ogni volta nuova, e vince il punteggio più alto.',
  soloLabel:'Sfida un bot',hint:'Invio per giocare · tasti ← ↓ ↑ → oppure D F J K',
  pauseText:'Il ritmo aspetta, tieni il tempo col piede.',
  mInit(){return{seed:1}},
  reset(){PL.clear();SONG=null},
  roundInit(){M.seed=1+rnd(2147483646)},
  onRound(){SONG=makeSong(M.seed);sched=0;PL.clear();M.sl.forEach((id,i)=>{const p=newPl(id,i);if(p.kind==='bot'){p.acc=.82+Math.random()*.12;p.sig=.035+Math.random()*.04}PL.set(id,p)})},
  director(){
    if(SONG&&songT()>SONG.len+1){let w=null,bs=-1;for(const p of PL.values())if(present(p.id)&&p.score>bs){bs=p.score;w=p.id}return{win:w}}
    return null;
  },
  update(dt,run){
    if(!SONG)return;
    if(run){drums();const t=songT();
      for(const p of PL.values()){
        if(p.kind==='remote')continue;
        if(p.kind==='bot'){
          while(p.ni<SONG.notes.length&&SONG.notes[p.ni].t<=t){const k=p.ni;if(!p.j[k]){p.j[k]=1;const miss=Math.random()>p.acc;judge(p,k,miss?.3:(Math.random()-.5)*2*p.sig*1.6,true);if(!miss)p.flash[SONG.notes[k].l]=performance.now()}p.ni++}
        }else{
          while(p.ni<SONG.notes.length&&(p.j[p.ni]||SONG.notes[p.ni].t<t-WIN[2])){if(!p.j[p.ni]){p.j[p.ni]=1;judge(p,p.ni,1)}p.ni++}
        }
      }
    }
  },
  draw(g,t){
    const views=localIds.filter(id=>PL.has(id)).map(id=>PL.get(id));
    const n=Math.max(1,views.length),vw=W/n;
    if(!views.length){drawLanes(g,null,0,0,W,H,t);return}
    views.forEach((p,k)=>{drawLanes(g,p,k*vw,0,vw,H,t);if(k){g.fillStyle='#2b1846';g.fillRect(k*vw-2,0,4,H)}});
  },
  mine(){return[...PL.values()].filter(p=>p.kind!=='remote').map(p=>({i:p.id,r:M.rd,sc:p.score,c:p.combo,m:p.maxc,h:p.hits}))},
  apply(e){
    const p=PL.get(e.i);if(!p||p.kind!=='remote'||e.r!==M.rd)return;
    p.lastT=performance.now();p.score=num(e.sc,0,1e8,0)|0;p.combo=num(e.c,0,1e5,0)|0;p.maxc=num(e.m,0,1e5,0)|0;
    if(Array.isArray(e.h)&&e.h.length===4)p.hits=e.h.map(v=>num(v,0,1e5,0)|0);
  },
  adopt(m){M.seed=num(m.seed,1,2147483647,1)|0},
  // host hand-over: bots go on from the note that is playing now
  hostChange(h){if(!SONG)return;const t=songT();for(const p of PL.values())if(String(p.id).startsWith('bot')){p.kind=kindOf(p.id);
    if(p.kind==='bot'){if(p.sig==null)p.sig=.05;if(!(p.acc<1))p.acc=.88;p.ni=0;while(p.ni<SONG.notes.length&&SONG.notes[p.ni].t<=t){p.j[p.ni]=1;p.ni++}}}},
  scoreText(id){const p=PL.get(id),s=M.sc[id]||0;return(p?p.score+' ':'')+'★'.repeat(s)+'☆'.repeat(Math.max(0,GAME.goal-s))},
  roundLine(){return SONG?'Canzone '+M.rd+' · '+SONG.bpm+' bpm · vince chi fa '+GAME.goal+' canzoni':'Vince chi fa '+GAME.goal+' canzoni su 3.'},
  overText(){const ids=M.sl;return[M.champ&&M.champ!=='none'?(localIds.includes(M.champ)&&mode!=='local'?'Hai vinto!':'Vince '+nameOf(M.champ)+'!'):'Pareggio',ids.map(id=>{const p=PL.get(id);return nameOf(id)+' '+(M.sc[id]||0)+(p?' (combo '+p.maxc+')':'')}).join(' · ')]},
  key(e,down){
    if(!down)return['ArrowLeft','ArrowDown','ArrowUp','ArrowRight','KeyA','KeyS','KeyW','KeyD','KeyF','KeyJ','KeyK'].includes(e.code);
    if(e.repeat)return true;
    const L=mode==='local';
    const map=L?{KeyA:[0,0],KeyS:[0,1],KeyW:[0,2],KeyD:[0,3],ArrowLeft:[1,0],ArrowDown:[1,1],ArrowUp:[1,2],ArrowRight:[1,3]}
               :{ArrowLeft:[0,0],ArrowDown:[0,1],ArrowUp:[0,2],ArrowRight:[0,3],KeyD:[0,0],KeyF:[0,1],KeyJ:[0,2],KeyK:[0,3],KeyA:[0,0],KeyS:[0,1],KeyW:[0,2]};
    const k=map[e.code];if(!k)return false;
    press(PL.get(localIds[k[0]]),k[1],e.timeStamp||performance.now());return true;
  },
  pad(a,down){if(down)press(PL.get(localIds[0]),+a,performance.now())},
  pointer(type,x,y,e){
    if(type!=='pointerdown')return;
    const n=Math.max(1,localIds.length),vw=W/n,k=Math.min(n-1,Math.floor(x/vw)),p=PL.get(localIds[k]);if(!p||!p._v)return;
    const v=p._v,lane=Math.floor((x-v.x0)/v.lw);if(lane>=0&&lane<4)press(p,lane,e.timeStamp||performance.now());
  },
  sfx(k){}
};
function arrow(g,x,y,r,rot,col,dark,alpha=1){
  g.save();g.translate(x,y);g.rotate(rot);g.globalAlpha=alpha;
  g.beginPath();g.moveTo(r*.95,0);g.lineTo(r*.05,-r*.85);g.lineTo(r*.05,-r*.38);g.lineTo(-r*.85,-r*.38);g.lineTo(-r*.85,r*.38);g.lineTo(r*.05,r*.38);g.lineTo(r*.05,r*.85);g.closePath();
  g.fillStyle=col;g.fill();g.lineJoin='round';g.lineWidth=Math.max(1.5,r*.12);g.strokeStyle=dark;g.stroke();
  g.restore();
}
function drawLanes(g,p,vx,vy,vw,vh,t){
  const lw=Math.min(90,(vw-60)/4),x0=vx+(vw-lw*4)/2,hitY=vy+vh*.8,pps=(vh*.75)/AHEAD,r=lw*.36;
  if(p)p._v={x0,lw};
  g.save();g.beginPath();g.rect(vx,vy,vw,vh);g.clip();
  const gr=g.createLinearGradient(0,vy,0,vy+vh);gr.addColorStop(0,'#3d2563');gr.addColorStop(1,'#2b1846');g.fillStyle=gr;g.fillRect(vx,vy,vw,vh);
  // beat pulse
  const st=SONG&&p?songT():t,beat=SONG?((st/(SONG.sp*4))%1+1)%1:0,pulse=SONG&&live()?Math.max(0,1-beat*4):0;
  for(let l=0;l<4;l++){const C=LCOL[l],fl=p?Math.max(0,1-(performance.now()-p.flash[l])/180):0;
    rr(g,x0+l*lw+4,vy+10,lw-8,vh-20,16);g.fillStyle=`rgba(255,255,255,${.04+fl*.12})`;g.fill();
    arrow(g,x0+(l+.5)*lw,hitY,r*(1+pulse*.08+fl*.15),ROT[l],fl>0?C.b:'rgba(255,255,255,.18)',fl>0?C.d:'rgba(255,255,255,.55)')}
  g.strokeStyle='rgba(255,255,255,.25)';g.lineWidth=2;g.beginPath();g.moveTo(x0,hitY+r*1.3);g.lineTo(x0+lw*4,hitY+r*1.3);g.stroke();
  if(SONG&&p){
    for(let k=Math.max(0,p.ni-4);k<SONG.notes.length;k++){const n=SONG.notes[k],dtn=n.t-st;if(dtn>AHEAD)break;if(p.j[k]||dtn<-.3)continue;
      const y=hitY-dtn*pps,C=LCOL[n.l];arrow(g,x0+(n.l+.5)*lw,y,r,ROT[n.l],C.b,C.d);
      // a little mochi face on each arrow
      face(g,x0+(n.l+.5)*lw,y+r*.05,r*.42,((t*3+k)%5)<.2?1:0)}
    // judgement and combo
    if(p.fb!=null&&performance.now()-p.fbT<600){const a=1-(performance.now()-p.fbT)/600;g.globalAlpha=a;bigText(g,JUDGE[p.fb],vx+vw/2,vy+vh*.42,Math.min(40,vw/10),['#ffd84a','#6fe0b0','#7cc8ff','#ff8cc0'][p.fb]);g.globalAlpha=1}
    if(p.combo>=5)bigText(g,p.combo+' combo',vx+vw/2,vy+vh*.5,Math.min(24,vw/16),'#fff6fb');
    bigText(g,String(p.score),vx+vw/2,vy+30,Math.min(30,vw/12),'#ffd84a');
    // song progress and the others' scores
    const pr=clamp(st/SONG.len,0,1);rr(g,vx+16,vy+vh-14,vw-32,6,3);g.fillStyle='rgba(255,255,255,.15)';g.fill();rr(g,vx+16,vy+vh-14,(vw-32)*pr,6,3);g.fillStyle='#ff8cc0';g.fill();
    let yy=vy+60;g.font='600 13px Fredoka,sans-serif';g.textAlign='left';g.textBaseline='middle';
    for(const o of PL.values()){if(o===p)continue;g.fillStyle=PAL[o.slot%4].b;g.beginPath();g.arc(vx+16,yy,5,0,7);g.fill();g.fillStyle='#efe6ff';g.fillText(nameOf(o.id)+' '+o.score,vx+26,yy);yy+=18}
  }else if(!SONG){
    // title screen: a few arrows drift down to show the idea
    for(let k=0;k<10;k++){const l=k%4,y=vy+((t*120+k*97)%(vh*.8)),C=LCOL[l];arrow(g,x0+(l+.5)*lw,y,r,ROT[l],C.b,C.d,.8)}
  }
  g.restore();
}
