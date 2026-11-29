/* ======================================================================================================
   KWPairs: candy tiles stacked in layers. Take away two free tiles with the same picture until the
   board is empty. A tile is free when nothing lies on it and its left or its right side is open.
   Every deal is built backwards (reverse play: pairs are put down on places that would both be free
   at that moment), so every deal can be cleared. Solo is endless; races (local and online) give the
   same seed, so the same three deals, to everybody.
   Coordinates are half-units: a tile covers X..X+2 and Y..Y+2 on layer z, one layer has one parity.
   ====================================================================================================== */
const RACE=[2,4,6],RACE_MS=420000,MAXC=9,MAXR=7,INK='#2b1846';
const LIP=['#b9a3ea','#ff9fca','#7fdcb5','#ffd76a','#8fd0ff'];
function mul(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function hs(a,b){let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+0x632be5ab,0xc2b2ae35);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;h=Math.imul(h,0x297a2d39);h^=h>>>15;return h>>>0}
function mix(rng,a){for(let i=a.length-1;i>0;i--){const j=rng()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a}

/* ---------- pictures: 33 kinds, the first 12 very different from each other ---------- */
function el(g,x,y,rx,ry,a=0){g.beginPath();g.ellipse(x,y,rx,ry,a,0,7)}
function ci(g,x,y,r){g.beginPath();g.arc(x,y,r,0,7)}
function fs(g,c){g.fillStyle=c;g.fill();g.stroke()}
function shine(g,x,y,r){g.fillStyle='rgba(255,255,255,.7)';el(g,x,y,r,r*.55,-.6);g.fill()}
function blob(g,cs,col){const lw=g.lineWidth;g.lineWidth=lw*2;for(const c of cs){ci(g,c[0],c[1],c[2]);g.stroke()}g.fillStyle=col;for(const c of cs){ci(g,c[0],c[1],c[2]);g.fill()}g.lineWidth=lw}
function starP(g,x,y,r,ri){g.beginPath();for(let k=0;k<10;k++){const a=-Math.PI/2+k*Math.PI/5,q=k%2?r*ri:r;g.lineTo(x+Math.cos(a)*q,y+Math.sin(a)*q)}g.closePath()}
function heartP(g,x,y,r){g.beginPath();g.moveTo(x,y+r*.85);g.bezierCurveTo(x-r*1.5,y-r*.1,x-r*.75,y-r*1.25,x,y-r*.45);g.bezierCurveTo(x+r*.75,y-r*1.25,x+r*1.5,y-r*.1,x,y+r*.85);g.closePath()}
function lineC(g,col,w,f){g.save();g.strokeStyle=col;g.lineWidth=w;g.beginPath();f();g.stroke();g.restore()}
const starS=col=>(g,r)=>{g.lineJoin='round';starP(g,0,r*.1,r*1.02,.5);fs(g,col);face(g,0,r*.2,r*.34)};
const heartS=col=>(g,r)=>{heartP(g,0,r*.12,r*.98);fs(g,col);shine(g,-r*.4,-r*.3,r*.2)};
const mochiS=(col,mood,front,back)=>(g,r)=>{if(back)back(g,r);el(g,0,r*.14,r*.9,r*.74);fs(g,col);face(g,0,r*.22,r*.5,mood);if(front)front(g,r)};
const SYM=[
  /* fragola */(g,r)=>{g.beginPath();g.moveTo(0,r*.95);g.bezierCurveTo(-r*1.1,r*.35,-r*.95,-r*.62,0,-r*.48);g.bezierCurveTo(r*.95,-r*.62,r*1.1,r*.35,0,r*.95);fs(g,'#ff5f7e');
    g.fillStyle='#ffe9a0';for(const[a,b]of[[-.42,-.12],[0,-.08],[.42,-.12],[-.22,.24],[.22,.24],[0,.56]]){el(g,a*r,b*r,r*.06,r*.09);g.fill()}
    el(g,-r*.27,-r*.58,r*.27,r*.12,-.35);fs(g,'#4fc98a');el(g,r*.27,-r*.58,r*.27,r*.12,.35);fs(g,'#4fc98a');el(g,0,-r*.68,r*.12,r*.22);fs(g,'#4fc98a')},
  /* stella */starS('#ffd84a'),
  /* cuore */heartS('#ff8cc0'),
  /* mochi menta */mochiS('#6fe0b0',0,(g,r)=>{el(g,r*.2,-r*.66,r*.3,r*.13,-.5);fs(g,'#36a878')}),
  /* ciambella */(g,r)=>{ci(g,0,0,r*.92);fs(g,'#e8b07a');g.beginPath();for(let k=0;k<=18;k++){const a=k/18*Math.PI*2,q=r*(.76+(k%2?-.07:.03));g.lineTo(Math.cos(a)*q,Math.sin(a)*q)}g.closePath();fs(g,'#ff9fca');
    ci(g,0,0,r*.27);fs(g,'#fdf0f6');const cs=['#ffd84a','#6fe0b0','#7cc8ff','#fff6fb'];
    for(let k=0;k<8;k++){const a=k/8*Math.PI*2+.3,q=r*.53;lineC(g,cs[k%4],r*.1,()=>{g.moveTo(Math.cos(a)*q,Math.sin(a)*q);g.lineTo(Math.cos(a+.25)*q*1.08,Math.sin(a+.25)*q*1.08)})}},
  /* luna */(g,r)=>{g.save();g.rotate(-.55);const R1=r*.92,R2=r*.76,d=r*.46,x=(d*d+R1*R1-R2*R2)/(2*d),y=Math.sqrt(Math.max(0,R1*R1-x*x)),t=Math.atan2(y,x),p=Math.atan2(y,x-d);
    g.beginPath();g.arc(0,0,R1,t,2*Math.PI-t,false);g.arc(d,0,R2,-p,p,true);g.closePath();fs(g,'#ffd84a');g.restore();
    g.fillStyle='#ffd84a';starP(g,r*.5,-r*.42,r*.2,.45);g.fill();g.stroke()},
  /* ciliegie */(g,r)=>{lineC(g,'#36a878',r*.1,()=>{g.moveTo(-r*.38,r*.2);g.quadraticCurveTo(-r*.2,-r*.4,r*.12,-r*.78);g.moveTo(r*.42,r*.12);g.quadraticCurveTo(r*.32,-r*.4,r*.12,-r*.78)});
    el(g,r*.44,-r*.7,r*.28,r*.13,-.3);fs(g,'#6fe0b0');ci(g,-r*.4,r*.45,r*.37);fs(g,'#ff4f6a');ci(g,r*.42,r*.38,r*.37);fs(g,'#ff4f6a');shine(g,-r*.52,r*.32,r*.1);shine(g,r*.3,r*.25,r*.1)},
  /* nuvola */(g,r)=>{blob(g,[[-r*.48,r*.16,r*.38],[0,-r*.14,r*.5],[r*.48,r*.13,r*.38],[0,r*.26,r*.4]],'#cfe9ff');face(g,0,r*.12,r*.4,1)},
  /* lecca-lecca */(g,r)=>{g.fillStyle='#fff6fb';rr(g,-r*.09,r*.15,r*.18,r*.85,r*.07);g.fill();g.stroke();ci(g,0,-r*.22,r*.64);fs(g,'#7cc8ff');
    lineC(g,'#fff6fb',r*.13,()=>{for(let a=0;a<4.2*Math.PI;a+=.25){const q=r*.05+a*r*.04;g.lineTo(Math.cos(a)*q,-r*.22+Math.sin(a)*q)}})},
  /* fiore */(g,r)=>{const cs=[];for(let k=0;k<5;k++){const a=-Math.PI/2+k*Math.PI*2/5;cs.push([Math.cos(a)*r*.5,Math.sin(a)*r*.5+r*.04,r*.36])}blob(g,cs,'#c9a8ff');ci(g,0,r*.04,r*.28);fs(g,'#ffd84a');face(g,0,r*.06,r*.22)},
  /* limone */(g,r)=>{el(g,r*.62,-r*.6,r*.24,r*.11,-.8);fs(g,'#4fc98a');g.save();g.rotate(-.35);el(g,-r*.82,0,r*.12,r*.1);fs(g,'#ffe066');el(g,r*.82,0,r*.12,r*.1);fs(g,'#ffe066');el(g,0,0,r*.82,r*.6);fs(g,'#ffe066');g.restore();shine(g,-r*.3,-r*.25,r*.2)},
  /* gelato */(g,r)=>{g.beginPath();g.moveTo(-r*.5,-r*.02);g.lineTo(r*.5,-r*.02);g.lineTo(0,r*.98);g.closePath();fs(g,'#f0b86e');
    g.save();g.clip();lineC(g,'#c98a4a',r*.06,()=>{for(let k=-3;k<=3;k++){g.moveTo(k*r*.28-r,-r*.1);g.lineTo(k*r*.28+r,r*1.1);g.moveTo(k*r*.28+r,-r*.1);g.lineTo(k*r*.28-r,r*1.1)}});g.restore();
    blob(g,[[0,-r*.36,r*.5],[-r*.4,-r*.08,r*.24],[r*.4,-r*.08,r*.24],[0,-r*.06,r*.3]],'#ffd6ea');ci(g,r*.05,-r*.88,r*.14);fs(g,'#ff4f6a')},
  /* caramella */(g,r)=>{for(const k of[-1,1]){g.beginPath();g.moveTo(k*r*.38,0);g.lineTo(k*r*.95,-r*.42);g.lineTo(k*r*.95,r*.42);g.closePath();fs(g,'#ffd84a')}el(g,0,0,r*.56,r*.44);fs(g,'#ff8cc0');
    g.save();el(g,0,0,r*.56,r*.44);g.clip();lineC(g,'#fff6fb',r*.12,()=>{for(let k=-2;k<=2;k++){g.moveTo(k*r*.3-r*.3,-r*.5);g.lineTo(k*r*.3+r*.3,r*.5)}});g.restore();el(g,0,0,r*.56,r*.44);g.stroke()},
  /* cupcake */(g,r)=>{g.beginPath();g.moveTo(-r*.62,r*.08);g.lineTo(r*.62,r*.08);g.lineTo(r*.45,r*.94);g.lineTo(-r*.45,r*.94);g.closePath();fs(g,'#7cc8ff');
    lineC(g,'#d8efff',r*.07,()=>{for(let k=-2;k<=2;k++){g.moveTo(k*r*.22,r*.18);g.lineTo(k*r*.17,r*.86)}});blob(g,[[-r*.38,-r*.02,r*.32],[r*.38,-r*.02,r*.32],[0,-r*.28,r*.42]],'#fff6fb');ci(g,0,-r*.78,r*.15);fs(g,'#ff4f6a')},
  /* uva */(g,r)=>{lineC(g,'#36a878',r*.1,()=>{g.moveTo(0,-r*.55);g.lineTo(r*.08,-r*.9)});el(g,r*.36,-r*.72,r*.26,r*.12,-.3);fs(g,'#6fe0b0');
    for(const[a,b]of[[-.38,-.32],[0,-.36],[.38,-.32],[-.2,.02],[.2,.02],[0,.36]]){ci(g,a*r,b*r,r*.24);fs(g,'#b393ff');shine(g,a*r-r*.08,b*r-r*.08,r*.06)}},
  /* anguria */(g,r)=>{g.beginPath();g.arc(0,-r*.28,r*.96,0,Math.PI,false);g.closePath();fs(g,'#4fc98a');g.beginPath();g.arc(0,-r*.28,r*.76,0,Math.PI,false);g.closePath();fs(g,'#ff6b81');
    g.fillStyle=INK;for(const[a,b]of[[-.38,-.05],[0,.12],[.38,-.05],[-.15,.3],[.17,.3]]){el(g,a*r,b*r,r*.05,r*.08);g.fill()}},
  /* goccia */(g,r)=>{g.beginPath();g.moveTo(0,-r*.98);g.bezierCurveTo(r*.3,-r*.5,r*.78,-r*.05,r*.78,r*.3);g.arc(0,r*.3,r*.78,0,Math.PI,false);g.bezierCurveTo(-r*.78,-r*.05,-r*.3,-r*.5,0,-r*.98);g.closePath();fs(g,'#7cc8ff');face(g,0,r*.36,r*.42)},
  /* quadrifoglio */(g,r)=>{lineC(g,'#36a878',r*.12,()=>{g.moveTo(0,0);g.quadraticCurveTo(r*.15,r*.6,r*.4,r*.95)});for(let k=0;k<4;k++){g.save();g.rotate(k*Math.PI/2+Math.PI/4);heartP(g,0,-r*.5,r*.42);fs(g,'#4fc98a');g.restore()}ci(g,0,0,r*.1);g.fillStyle='#36a878';g.fill()},
  /* fungo */(g,r)=>{g.fillStyle='#fff1dc';rr(g,-r*.3,-r*.05,r*.6,r*.95,r*.22);g.fill();g.stroke();g.beginPath();g.moveTo(-r*.95,r*.12);g.quadraticCurveTo(-r*.98,-r*.88,0,-r*.88);g.quadraticCurveTo(r*.98,-r*.88,r*.95,r*.12);g.closePath();fs(g,'#ff6b81');
    g.fillStyle='#fff6fb';for(const[a,b,c]of[[-.45,-.3,.15],[.1,-.55,.13],[.5,-.22,.16],[-.05,-.12,.1]]){ci(g,a*r,b*r,c*r);g.fill()}face(g,0,r*.5,r*.24)},
  /* macaron */(g,r)=>{el(g,0,r*.32,r*.86,r*.36);fs(g,'#ffb3d1');g.fillStyle='#fff6fb';rr(g,-r*.78,-r*.12,r*1.56,r*.26,r*.12);g.fill();g.stroke();el(g,0,-r*.3,r*.86,r*.38);fs(g,'#ffb3d1');shine(g,-r*.35,-r*.42,r*.18)},
  /* biscotto */(g,r)=>{ci(g,0,0,r*.9);fs(g,'#e3a868');g.fillStyle='#6b3f2a';for(const[a,b]of[[-.4,-.35],[.25,-.45],[.45,.1],[-.1,.05],[-.45,.35],[.15,.48]]){el(g,a*r,b*r,r*.12,r*.09,a);g.fill()}},
  /* arancia */(g,r)=>{ci(g,0,0,r*.92);fs(g,'#ffa347');ci(g,0,0,r*.74);g.fillStyle='#ffd08a';g.fill();lineC(g,'#ffa347',r*.08,()=>{for(let k=0;k<6;k++){const a=k*Math.PI/3;g.moveTo(0,0);g.lineTo(Math.cos(a)*r*.72,Math.sin(a)*r*.72)}});ci(g,0,0,r*.1);g.fillStyle='#fff6fb';g.fill()},
  /* mochi rosa, fiocco */mochiS('#ff8cc0',0,(g,r)=>{for(const k of[-1,1]){g.beginPath();g.moveTo(r*.45,-r*.6);g.lineTo(r*.45+k*r*.3,-r*.84);g.lineTo(r*.45+k*r*.3,-r*.36);g.closePath();fs(g,'#ff4f9a')}ci(g,r*.45,-r*.6,r*.09);fs(g,'#ff4f9a')}),
  /* mochi giallo, germoglio */mochiS('#ffd84a',1,(g,r)=>{lineC(g,'#36a878',r*.09,()=>{g.moveTo(0,-r*.58);g.lineTo(0,-r*.82)});el(g,-r*.17,-r*.86,r*.18,r*.09,.4);fs(g,'#6fe0b0');el(g,r*.17,-r*.86,r*.18,r*.09,-.4);fs(g,'#6fe0b0')}),
  /* mochi azzurro, orecchie da gatto */mochiS('#7cc8ff',0,null,(g,r)=>{for(const k of[-1,1]){g.beginPath();g.moveTo(k*r*.25,-r*.45);g.lineTo(k*r*.62,-r*.95);g.lineTo(k*r*.78,-r*.25);g.closePath();fs(g,'#7cc8ff')}}),
  /* mochi lilla, antenna */mochiS('#c9a8ff',0,(g,r)=>{lineC(g,INK,r*.08,()=>{g.moveTo(0,-r*.6);g.lineTo(0,-r*.82)});g.fillStyle='#ffd84a';starP(g,0,-r*.88,r*.2,.45);g.fill();g.stroke()}),
  /* mochi pesca, orecchie da coniglio */mochiS('#ffab76',0,null,(g,r)=>{for(const k of[-1,1]){el(g,k*r*.32,-r*.62,r*.14,r*.38,k*.2);fs(g,'#ffab76')}}),
  /* stelle */starS('#ff8cc0'),starS('#7cc8ff'),starS('#6fe0b0'),
  /* cuori */heartS('#c9a8ff'),heartS('#6fe0b0'),heartS('#7cc8ff')
];
const SYMN=SYM.length,DIST=12;
const FC=new Map();
function faceImg(k,tw,th){
  const key=k+'|'+Math.round(tw*4)+'|'+dpr;let c=FC.get(key);if(c)return c;if(FC.size>500)FC.clear();
  c=document.createElement('canvas');c.width=Math.ceil(tw*dpr);c.height=Math.ceil(th*dpr);const g=c.getContext('2d');g.scale(dpr,dpr);
  const gr=g.createLinearGradient(0,0,0,th);gr.addColorStop(0,'#fffaf4');gr.addColorStop(1,'#ffe3f0');rr(g,.5,.5,tw-1,th-1,tw*.2);g.fillStyle=gr;g.fill();g.strokeStyle='rgba(43,24,70,.4)';g.lineWidth=1;g.stroke();
  g.translate(tw/2,th/2);g.lineJoin='round';g.lineCap='round';g.strokeStyle=INK;const r=Math.min(tw*.37,th*.31);g.lineWidth=Math.max(1,r*.09);
  if(SYM[k])SYM[k](g,r);FC.set(key,c);return c;
}

/* ---------- levels ---------- */
function spec(L){const N=Math.min(144,24+8*(L-1));return{N,Z:Math.min(5,2+Math.floor((L-1)/3)),K:Math.min(SYMN,Math.max(6,Math.round(N/4)+Math.floor((L-1)/3)))}}
const RACE_TOT=RACE.reduce((s,L)=>s+spec(L).N,0);
const pk=(z,X,Y)=>z*10000+X*100+Y;
/* the shape: a symmetric base, layers on top that are fully supported, then trimmed or grown to N */
function shape(rng,N,Z){
  const fz=[1,1,.68,.54,.46,.41][Z],A=N*fz;
  const C=clamp(Math.round(Math.sqrt(A*1.45)),4,MAXC),R=clamp(Math.ceil(A/C)+(rng()<.5?1:0),3,MAXR);
  const T=[],at=new Map(),mir=X=>2*C-2-X;
  const add=(z,X,Y)=>{const k=pk(z,X,Y);if(at.has(k))return false;const t={z,X,Y};at.set(k,t);T.push(t);return true};
  const del=t=>{at.delete(pk(t.z,t.X,t.Y));T.splice(T.indexOf(t),1)};
  const cov=(z,x,y)=>at.has(pk(z,x,y))||at.has(pk(z,x-1,y))||at.has(pk(z,x,y-1))||at.has(pk(z,x-1,y-1));
  const sup=(z,X,Y)=>z===0?X>=0&&Y>=0&&X<=2*C-2&&Y<=2*R-2:cov(z-1,X,Y)&&cov(z-1,X+1,Y)&&cov(z-1,X,Y+1)&&cov(z-1,X+1,Y+1);
  const off=[[0,0]];for(let z=1;z<Z;z++)off.push([rng()<.6?1:0,rng()<.6?1:0]);
  // base rows: symmetric widths, sometimes a hole in the middle; often mirrored top to bottom too
  const vs=rng()<.6,half=C/2,rows=[];let w=half*(.65+rng()*.35);
  for(let r=0;r<R;r++){if(vs&&r>=Math.ceil(R/2)){rows.push(rows[R-1-r]);continue}const hole=w>2&&rng()<.2?1:0;rows.push([w,hole]);w=clamp(w+(rng()-.5)*1.8,1.2,half)}
  for(let r=0;r<R;r++)for(let c=0;c<C;c++){const d=Math.abs(c+.5-half);if(d<rows[r][0]&&d>=rows[r][1]*.6)add(0,2*c,2*r)}
  for(let z=1;z<Z;z++){const[ox,oy]=off[z];
    for(let Y=oy;Y<=2*R-2;Y+=2)for(let X=ox;X<=mir(X);X+=2)if(sup(z,X,Y)&&sup(z,mir(X),Y)&&rng()<.84){add(z,X,Y);add(z,mir(X),Y)}}
  const above=t=>{for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++)if(at.has(pk(t.z+1,t.X+dx,t.Y+dy)))return true;return false};
  const end=t=>!at.has(pk(t.z,t.X-2,t.Y))||!at.has(pk(t.z,t.X+2,t.Y));
  const wpick=(l,wf)=>{let s=0;const ws=l.map(t=>{const v=wf(t);s+=v;return v});let x=rng()*s;for(let i=0;i<l.length;i++){x-=ws[i];if(x<=0)return l[i]}return l[l.length-1]};
  let guard=0;
  while(T.length>N&&guard++<600){
    const top=T.filter(t=>!above(t));if(!top.length)return null;
    const t=wpick(top,t=>(1+t.z*1.6)*(end(t)?3:1));del(t);
    const m=at.get(pk(t.z,mir(t.X),t.Y));if(m&&T.length>N&&!above(m))del(m);
  }
  while(T.length<N&&guard++<1200){
    const cs=[];
    for(let z=0;z<Z;z++){const[ox,oy]=off[z];for(let Y=oy;Y<=2*R-2;Y+=2)for(let X=ox;X<=2*C-2;X+=2){
      if(at.has(pk(z,X,Y))||!sup(z,X,Y))continue;
      if(z===0&&!(at.has(pk(0,X-2,Y))||at.has(pk(0,X+2,Y))||at.has(pk(0,X,Y-2))||at.has(pk(0,X,Y+2))))continue;
      cs.push({z,X,Y})}}
    if(!cs.length)return null;
    const c=wpick(cs,c=>c.z===0?2:1);add(c.z,c.X,c.Y);
    if(T.length<N&&mir(c.X)!==c.X&&sup(c.z,mir(c.X),c.Y))add(c.z,mir(c.X),c.Y);
  }
  return T.length===N?T:null;
}
function flatT(n){const cols=Math.min(MAXC,Math.max(2,Math.ceil(Math.sqrt(n*1.5)))),rows=Math.ceil(n/cols),T=[];let k=n;
  for(let r=0;r<rows;r++){const c=Math.min(cols,Math.ceil(k/(rows-r)));for(let j=0;j<c;j++)T.push({z:0,X:cols-c+2*j,Y:2*r});k-=c}return T}
function build(T){
  T=T.map(t=>({z:t.z,X:t.X,Y:t.Y})).sort((a,b)=>a.z-b.z||a.Y-b.Y||a.X-b.X);
  const n=T.length,ix=new Map();T.forEach((t,i)=>ix.set(pk(t.z,t.X,t.Y),i));
  const ab=[],un=[],lf=[],rt=[];for(let i=0;i<n;i++){ab.push([]);un.push([]);lf.push([]);rt.push([])}
  T.forEach((t,i)=>{for(let dy=-1;dy<=1;dy++){
    for(let dx=-1;dx<=1;dx++){const j=ix.get(pk(t.z+1,t.X+dx,t.Y+dy));if(j!=null){ab[i].push(j);un[j].push(i)}}
    const l=ix.get(pk(t.z,t.X-2,t.Y+dy));if(l!=null)lf[i].push(l);const r=ix.get(pk(t.z,t.X+2,t.Y+dy));if(r!=null)rt[i].push(r)}});
  return{pos:T,n,ab,un,lf,rt,alive:new Uint8Array(n).fill(1),sym:new Int8Array(n).fill(-1),sol:[]};
}
/* reverse play over the tiles set in m: a row of tiles fills as one growing run, a tile goes down only
   when everything under it is down, and the two tiles of a pair must both be free when they land */
function rfill(lv,m,kinds,rng){
  const n=lv.n,seg=new Int16Array(n).fill(-1),si=new Int16Array(n);let ns=0,left=0;
  for(let i=0;i<n;i++)if(m[i]){left++;if(!lv.lf[i].some(j=>m[j])){let k=i,c=0;while(k!=null){seg[k]=ns;si[k]=c++;const r=lv.rt[k].find(j=>m[j]);k=r===undefined?null:r}ns++}}
  const lo=new Int16Array(ns).fill(-1),hi=new Int16Array(ns).fill(-1),pl=new Uint8Array(n),ord=[];
  if(left%2||kinds.length*2!==left)return null;
  while(left>0){
    const c=[];
    for(let i=0;i<n;i++)if(m[i]&&!pl[i]&&lv.un[i].every(j=>!m[j]||pl[j])){const s=seg[i];if(lo[s]<0||si[i]===lo[s]-1||si[i]===hi[s]+1)c.push(i)}
    if(c.length<2)return null;
    const ok=(a,b)=>{const sa=seg[a];if(sa!==seg[b])return true;if(lo[sa]<0)return Math.abs(si[a]-si[b])===1;return(si[a]===lo[sa]-1&&si[b]===hi[sa]+1)||(si[b]===lo[sa]-1&&si[a]===hi[sa]+1)};
    let got=null;
    for(let t=0;t<30&&!got;t++){const a=c[rng()*c.length|0],b=c[rng()*c.length|0];if(a!==b&&ok(a,b))got=[a,b]}
    if(!got)for(let x=0;x<c.length&&!got;x++)for(let y=x+1;y<c.length;y++)if(ok(c[x],c[y])){got=[c[x],c[y]];break}
    if(!got)return null;
    for(const i of got){pl[i]=1;const s=seg[i];if(lo[s]<0)lo[s]=hi[s]=si[i];else{lo[s]=Math.min(lo[s],si[i]);hi[s]=Math.max(hi[s],si[i])}}
    ord.push(got);left-=2;
  }
  const sym=new Int8Array(n).fill(-1);ord.forEach((p,k)=>{sym[p[0]]=sym[p[1]]=kinds[k]});
  return{sym,sol:ord.reverse()};
}
function pickKinds(rng,N,K){
  const ord=mix(rng,[...Array(DIST).keys()]).concat(mix(rng,[...Array(SYMN-DIST).keys()].map(k=>k+DIST))).slice(0,K),P=N/2,out=[];
  for(let k=0;k<P;k++)out.push(ord[k%K]);return mix(rng,out);
}
const LVC=new Map();
function genLevel(seed,L){
  const key=seed+':'+L;if(LVC.has(key))return LVC.get(key);if(LVC.size>40)LVC.clear();
  const sp=spec(L);let lv=null;
  for(let t=0;t<80&&!lv;t++){const rng=mul(hs(seed,L*131+t)),T=shape(rng,sp.N,sp.Z);if(!T)continue;const b=build(T),ks=pickKinds(rng,sp.N,sp.K);
    for(let u=0;u<30;u++){const f=rfill(b,b.alive,mix(rng,ks.slice()),rng);if(f){b.sym=f.sym;b.sol=f.sol;lv=b;break}}}
  if(!lv){const rng=mul(hs(seed,L));lv=build(flatT(sp.N));for(let u=0;u<200;u++){const f=rfill(lv,lv.alive,pickKinds(rng,sp.N,sp.K),rng);if(f){lv.sym=f.sym;lv.sol=f.sol;break}}}
  lv.L=L;lv.N=sp.N;LVC.set(key,lv);return lv;
}
function cloneLv(lv){return Object.assign({},lv,{alive:Uint8Array.from(lv.alive),sym:Int8Array.from(lv.sym),sol:lv.sol.slice()})}
function isFree(lv,i,a){a=a||lv.alive;if(!a[i])return false;for(const j of lv.ab[i])if(a[j])return false;let l=false,r=false;for(const j of lv.lf[i])if(a[j])l=true;for(const j of lv.rt[i])if(a[j])r=true;return!(l&&r)}
function aliveN(lv){let c=0;for(let i=0;i<lv.n;i++)c+=lv.alive[i];return c}
function freePairs(lv){const by=new Map(),out=[];for(let i=0;i<lv.n;i++)if(isFree(lv,i)){const k=lv.sym[i];if(!by.has(k))by.set(k,[]);by.get(k).push(i)}
  for(const l of by.values())for(let x=0;x<l.length;x++)for(let y=x+1;y<l.length;y++)out.push([l[x],l[y]]);return out}
/* a depth-first solver: the safe move first (every tile left of a picture is free), then pairs that open
   the most (high layers, long rows); a memo of seen boards; a few restarts with shuffled ties */
function solve(lv,limit){
  const n=lv.n,sym=lv.sym;let total=0,cut=false;
  for(let run=0;run<6;run++){
    const a=Uint8Array.from(lv.alive),seen=new Set(),path=[],lim=run===0?limit*.4:limit*.12,jit=run?mul(run*7919+n):null;let nodes=0,left=0;cut=false;for(let i=0;i<n;i++)left+=a[i];
    const key=()=>{let s='';for(let i=0;i<n;i+=15){let v=0;for(let j=i;j<i+15&&j<n;j++)v=v*2+a[j];s+=String.fromCharCode(v+48)}return s};
    const row=i=>{let c=0,k=i;for(;;){const l=lv.lf[k].find(j=>a[j]);if(l===undefined)break;k=l;c++}k=i;for(;;){const r=lv.rt[k].find(j=>a[j]);if(r===undefined)break;k=r;c++}return c};
    const gain=i=>{let g=lv.pos[i].z*3+row(i);for(const j of lv.un[i])if(a[j])g+=2;return g+(jit?jit()*3:0)};
    /* dead end: a picture with only two tiles left where one must go before the other, directly or
       through a chain of tiles lying on top of each other (the two tiles of such a pair count as one) */
    const cp=new Int16Array(n),col=new Uint8Array(n),st=[];
    const dead=rem=>{
      const fst=new Map();for(let i=0;i<n;i++){cp[i]=i;col[i]=0;if(a[i]&&rem.get(sym[i])===2){const f=fst.get(sym[i]);if(f===undefined)fst.set(sym[i],i);else cp[i]=f}}
      const nb=(c,f)=>{for(const i of c===cp[c]?[c,...(pairOf.get(c)||[])]:[c])for(const j of lv.ab[i])if(a[j])f(cp[j])};
      const pairOf=new Map();for(let i=0;i<n;i++)if(a[i]&&cp[i]!==i)pairOf.set(cp[i],[i]);
      for(let s0=0;s0<n;s0++){if(!a[s0]||cp[s0]!==s0||col[s0])continue;st.length=0;st.push([s0,0]);col[s0]=1;
        while(st.length){const top=st[st.length-1],c=top[0];const ns=[];nb(c,x=>ns.push(x));
          if(top[1]>=ns.length){col[c]=2;st.pop();continue}const x=ns[top[1]++];if(x===c||col[x]===1)return true;if(!col[x]){col[x]=1;st.push([x,0])}}}
      return false;
    };
    const rec=()=>{
      if(left===0)return true;if(++nodes>lim){cut=true;return false}
      const k=key();if(seen.has(k))return false;seen.add(k);
      const fr=new Map(),rem=new Map();
      for(let i=0;i<n;i++)if(a[i]){const s=sym[i];rem.set(s,(rem.get(s)||0)+1);if(isFree(lv,i,a)){if(!fr.has(s))fr.set(s,[]);fr.get(s).push(i)}}
      if(dead(rem))return false;
      let mv=[];
      for(const[s,l]of fr){if(l.length<2)continue;if(l.length===rem.get(s)){mv=[[l[0],l[1]]];break}for(let x=0;x<l.length;x++)for(let y=x+1;y<l.length;y++)mv.push([l[x],l[y]])}
      if(mv.length>1){const sc=mv.map(p=>[gain(p[0])+gain(p[1]),p]);sc.sort((p,q)=>q[0]-p[0]);mv=sc.map(x=>x[1])}
      for(const[x,y]of mv){a[x]=a[y]=0;left-=2;path.push([x,y]);if(rec())return true;path.pop();a[x]=a[y]=1;left+=2;if(cut)return false}
      return false;
    };
    const ok=rec();total+=nodes;if(ok)return{ok,path,nodes:total,cut:false};if(!cut)return{ok:false,path:null,nodes:total,cut:false};
  }
  return{ok:false,path:null,nodes:total,cut:true};
}
function replay(lv,sol){const a=Uint8Array.from(lv.alive);for(const[x,y]of sol){if(lv.sym[x]!==lv.sym[y]||!isFree(lv,x,a)||!isFree(lv,y,a))return false;a[x]=a[y]=0}return a.every(v=>!v)}
/* shuffle the pictures that are left so that the board can be cleared again; if those places cannot
   take a clearable deal (a lone tower, say), the tiles are laid out flat */
function reshuffle(lv,rng){
  const cnt=new Map();for(let i=0;i<lv.n;i++)if(lv.alive[i])cnt.set(lv.sym[i],(cnt.get(lv.sym[i])||0)+1);
  const pairs=[];for(const[k,c]of cnt)for(let j=0;j<c/2;j++)pairs.push(k);
  for(let u=0;u<80;u++){const f=rfill(lv,lv.alive,mix(rng,pairs.slice()),rng);if(f){const o=cloneLv(lv);for(let i=0;i<lv.n;i++)if(lv.alive[i])o.sym[i]=f.sym[i];o.sol=f.sol;return o}}
  const nl=build(flatT(pairs.length*2));
  for(let u=0;u<200;u++){const f=rfill(nl,nl.alive,mix(rng,pairs.slice()),rng);if(f){nl.sym=f.sym;nl.sol=f.sol;break}}
  nl.L=lv.L;nl.N=lv.N;nl.flat=1;return nl;
}

/* ---------- boards ---------- */
const B=new Map();
let best=store.get('kwpairs-best',{s:0,l:0});if(!best||typeof best!=='object')best={s:0,l:0};
let finAt=0;
const race=()=>mode==='local'||mode==='net';
const lvOf=b=>race()?RACE[Math.min(b.ix,RACE.length-1)]:b.ix+1;
function newBoard(id,i){const b={id,slot:i,kind:'me',ix:0,sc:0,shuf:3,undo:[],sel:-1,cur:-1,kb:false,hint:null,hintT:0,lockT:0,lockS:0,st:'play',stT:0,t0:runAt,tEnd:0,stuck:false,done:0,ft:0,fl:[],wig:null,last:0,combo:0,rng:mul(hs(M.seed,i+77))};loadLevel(b);b.t0=runAt;return b}
function newBot(id,i){const n=spec(RACE[0]).N;return{id,slot:i,kind:'bot',ix:0,n,left:n,sc:0,done:0,ft:0,nt:runAt+1500+Math.random()*900,pace:2350*(.85+Math.random()*.3)}}
function newRemote(id,i){const n=spec(RACE[0]).N;return{id,slot:i,kind:'remote',ix:0,n,left:n,sc:0,done:0,ft:0,pace:String(id).startsWith('bot')?2350*(.85+Math.random()*.3):0}}
function loadLevel(b){const L=lvOf(b);b.lv=cloneLv(genLevel(M.seed,L));b.n=b.lv.N;b.left=aliveN(b.lv);b.undo=[];b.plan=null;b.sel=-1;b.hint=null;b.stuck=false;b.st='play';b.t0=performance.now();b.tEnd=0;b.cur=-1;fixCur(b)}
function progress(b){if(!b)return 0;if(b.done)return 1;let s=0;for(let k=0;k<b.ix&&k<RACE.length;k++)s+=spec(RACE[k]).N;return clamp((s+b.n-b.left)/RACE_TOT,0,1)}
function rank(){return M.sl.map(id=>B.get(id)).filter(Boolean).sort((a,b)=>(b.done-a.done)||(a.done&&b.done?a.ft-b.ft:0)||(progress(b)-progress(a))||(b.sc-a.sc))}
function canAct(b){return b&&b.kind==='me'&&live()&&b.st==='play'&&performance.now()>=b.lockT}
function afterChange(b){
  b.left=aliveN(b.lv);
  if(!b.left){levelClear(b);return}
  const was=b.stuck;b.stuck=freePairs(b.lv).length===0;if(b.stuck&&!was)sfx('stuck');
  fixCur(b);if(mode==='net')publish(true);
}
function tileXY(b,i){const v=b.v,p=b.lv.pos[i];if(!v)return[W/2,H/2];return[v.ox+p.X/2*v.tw-p.z*v.dep+v.tw/2,v.oy+p.Y/2*v.th-p.z*v.dep+v.th/2]}
function floatT(b,x,y,s,col){b.fl.push({x,y,s,col:col||'#ffd84a',t:performance.now()});if(b.fl.length>8)b.fl.shift()}
function tap(b,i){
  if(!canAct(b)||i<0||!b.lv.alive[i])return;const lv=b.lv;
  if(!isFree(lv,i)){b.wig={i,t:performance.now()};sfx('no');return}
  b.cur=i;
  if(b.sel<0){b.sel=i;sfx('pick');return}
  if(b.sel===i){b.sel=-1;sfx('unpick');return}
  if(lv.sym[b.sel]===lv.sym[i])takePair(b,b.sel,i);else{b.sel=i;sfx('pick')}
}
function takePair(b,x,y){
  const now=performance.now(),lv=b.lv;
  b.combo=now-b.last<3000?b.combo+1:0;b.last=now;
  const pts=10+Math.min(4,b.combo)*5;b.sc+=pts;
  b.undo.push({x,y,pts});lv.alive[x]=lv.alive[y]=0;b.sel=-1;b.hint=null;
  const col=PAL[b.slot%4].b;for(const i of[x,y]){const[px,py]=tileXY(b,i);burst(px,py,col,8,170)}
  const[px,py]=tileXY(b,y);floatT(b,px,py,'+'+pts);
  sfx('match',b.combo);afterChange(b);
}
function undo(b){
  if(!canAct(b)||!b.undo.length)return;const u=b.undo.pop(),lv=b.lv;
  lv.alive[u.x]=lv.alive[u.y]=1;b.sc=Math.max(0,b.sc-u.pts-(race()?0:5));b.sel=-1;b.hint=null;b.combo=0;b.cur=u.x;
  sfx('undo');afterChange(b);
}
function hint(b){
  if(!canAct(b)||b.stuck)return;
  // the plan from the deal (or from the last hint) still works if its pairs left cover the board and replay
  const lv=b.lv,pl=(b.plan||lv.sol).filter(q=>lv.alive[q[0]]&&lv.alive[q[1]]);let p=null,r={ok:false,cut:true};
  if(pl.length*2===b.left&&replay(lv,pl))p=pl[0];
  else{r=solve(lv,20000);if(r.ok){p=r.path[0];b.plan=r.path}}
  const fp=freePairs(lv);if(!p)p=fp[0];if(!p)return;
  const p0=pl.length*2===b.left&&pl[0]===p;b.hint=p;b.hintT=performance.now()+4500;b.sel=-1;sfx('hint');
  const[px,py]=tileXY(b,p[0]);
  if(race()){b.lockT=performance.now()+3000;b.lockS=3}else{b.sc=Math.max(0,b.sc-20);floatT(b,px,py,'−20','#ff8cc0')}
  if(!p0&&!r.ok&&!r.cut)b.msg={s:'Da qui non si chiude: usa Annulla',t:performance.now()+3500};
}
function doShuffle(b){
  if(!canAct(b)||!b.stuck)return;
  if(!race()){if(b.shuf<=0){b.st='over';b.tEnd=performance.now();saveBest(b);return}b.shuf--;b.sc=Math.max(0,b.sc-50);floatT(b,W/2,H/2,'−50','#ff8cc0')}
  else{b.lockT=performance.now()+5000;b.lockS=5}
  b.lv=reshuffle(b.lv,b.rng);b.plan=null;b.undo=[];b.sel=-1;b.hint=null;b.stuck=false;b.v=null;sfx('shuf');afterChange(b);
}
function levelClear(b){
  const now=performance.now();b.st='clear';b.stT=now;b.tEnd=now;b.sel=-1;b.hint=null;
  const sec=(now-b.t0)/1000,L=lvOf(b),bonus=50+10*L+Math.max(0,Math.round(b.n*3-sec))*2;b.sc+=bonus;b.bonus=bonus;
  if(!race()){if((b.ix+1)%2===0)b.shuf=Math.min(5,b.shuf+1);saveBest(b,L)}
  sfx('clear');if(mode==='net')publish(true);
}
function saveBest(b,L){const l=L||lvOf(b)-1;if(b.sc>best.s||l>best.l){best={s:Math.max(best.s,b.sc),l:Math.max(best.l,l)};store.set('kwpairs-best',best)}}
function nextLevel(b){
  b.ix++;
  if(race()&&b.ix>=RACE.length){b.ix=RACE.length;b.done=1;b.ft=Math.max(1,performance.now()-runAt);b.st='done';b.left=0;sfx('finish');publish(true);return}
  loadLevel(b);if(mode==='net')publish(true);
}
/* the keyboard cursor walks over free tiles only */
function cen(lv,i){const p=lv.pos[i];return[p.X+1-p.z*.24,(p.Y+1)*1.22-p.z*.24]}
function fixCur(b){
  const lv=b.lv;if(b.cur>=0&&isFree(lv,b.cur))return;
  const c=b.cur>=0?cen(lv,b.cur):[0,0];let bi=-1,bd=1e9;
  for(let i=0;i<lv.n;i++)if(isFree(lv,i)){const q=cen(lv,i),d=(q[0]-c[0])**2+(q[1]-c[1])**2;if(d<bd){bd=d;bi=i}}b.cur=bi;
}
function moveCur(b,dx,dy){
  b.kb=true;const lv=b.lv;if(b.cur<0||!isFree(lv,b.cur)){b.cur=-1;fixCur(b);return}
  // left and right walk the free tiles in reading order (so every tile can be reached), up and down jump by geometry
  if(dx){const fr=[];for(let i=0;i<lv.n;i++)if(isFree(lv,i))fr.push(i);const rk=i=>{const p=lv.pos[i];return Math.round(p.Y+1-p.z*.4)*1000+cen(lv,i)[0]};fr.sort((p,q)=>rk(p)-rk(q));
    const k=fr.indexOf(b.cur);if(fr.length>1){b.cur=fr[(k+dx+fr.length)%fr.length];sfx('tick')}return}
  const c=cen(lv,b.cur);let bi=-1,bc=1e9;
  for(let i=0;i<lv.n;i++){if(i===b.cur||!isFree(lv,i))continue;const q=cen(lv,i),vx=q[0]-c[0],vy=q[1]-c[1],al=vx*dx+vy*dy;if(al<=.3)continue;const pe=Math.abs(vx*dy-vy*dx),cost=al+pe*2.2;if(cost<bc){bc=cost;bi=i}}
  if(bi>=0){b.cur=bi;sfx('tick')}
}
function act(b,k,rep){
  if(!b||b.kind!=='me')return;
  const mv={U:[0,-1],D:[0,1],L:[-1,0],R:[1,0]}[k];
  if(mv){if(canAct(b))moveCur(b,mv[0],mv[1]);return}
  if(rep)return;
  if(k==='S'){if(b.stuck)doShuffle(b);else{b.kb=true;if(b.cur<0)fixCur(b);else tap(b,b.cur)}}
  else if(k==='H')hint(b);else if(k==='Z')undo(b);else if(k==='X')doShuffle(b);
}

/* ---------- drawing ---------- */
function regions(){
  const ids=localIds.filter(id=>B.has(id)&&B.get(id).kind==='me');
  if(ids.length===2){const side=W>=H*1.1;return ids.map((id,k)=>({b:B.get(id),R:side?{x:k*W/2+4,y:4,w:W/2-8,h:H-8}:{x:4,y:k*H/2+4,w:W-8,h:H/2-8}}))}
  return ids.map(id=>({b:B.get(id),R:{x:4,y:4,w:W-8,h:H-8}}));
}
function fitV(lv,A){
  let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,zm=0;for(const p of lv.pos){x0=Math.min(x0,p.X);x1=Math.max(x1,p.X+2);y0=Math.min(y0,p.Y);y1=Math.max(y1,p.Y+2);zm=Math.max(zm,p.z)}
  const sx=(x1-x0)/2,sy=(y1-y0)/2,tw=Math.max(8,Math.min(A.w/(sx+.12*zm+.1),A.h/(sy*1.22+.12*zm+.14),76)),th=tw*1.22,dep=tw*.12;
  const tW=sx*tw+zm*dep+dep*.5,tH=sy*th+zm*dep+dep*.8;
  return{tw,th,dep,ox:A.x+(A.w-tW)/2+zm*dep-x0/2*tw,oy:A.y+(A.h-tH)/2+zm*dep-y0/2*th};
}
function keyLab(b,a){if(coarse)return'';const p=mode==='local'?localIds.indexOf(b.id):0;
  return({hint:['H','E','⇧'],undo:['Z','Q','⌫'],shuf:['X','Spazio','Invio']})[a][mode==='local'?p+1:0]}
function drawBoard(g,b,R,t){
  const now=performance.now(),lv=b.lv,rc=race(),col=PAL[b.slot%4];
  rr(g,R.x,R.y,R.w,R.h,18);g.fillStyle='rgba(255,246,251,.04)';g.fill();
  if(mode==='local'){g.strokeStyle=col.b;g.lineWidth=2;g.globalAlpha=.5;g.stroke();g.globalAlpha=1}
  const fz=clamp(Math.min(R.w/26,R.h/24),13,19);let y=R.y+8;
  // top line: level, time, points
  g.textBaseline='middle';g.font=`700 ${fz}px Fredoka,sans-serif`;
  const sec=Math.floor(((b.st==='play'&&!b.tEnd?now:b.tEnd||now)-b.t0)/1000),tm=Math.floor(Math.max(0,sec)/60)+':'+String(Math.max(0,sec)%60).padStart(2,'0');
  let lt=rc?'Livello '+Math.min(b.ix+1,RACE.length)+'/'+RACE.length:'Livello '+lvOf(b);
  if(mode==='local')lt=nameOf(b.id)+' · '+lt;
  g.textAlign='left';g.fillStyle=mode==='local'?col.b:'#fff6fb';g.fillText(lt,R.x+12,y+fz*.6);
  g.textAlign='right';g.fillStyle='#ffd84a';g.fillText(rc?tm:b.sc+' punti',R.x+R.w-12,y+fz*.6);
  if(!rc){g.textAlign='center';g.fillStyle='#e8d8ff';if(R.w>300)g.fillText(tm,R.x+R.w/2,y+fz*.6)}
  y+=fz*1.3+4;
  if(rc){drawTrack(g,R.x+14,y+9,R.w-28,b.id);y+=24}
  // buttons
  const side=R.w>R.h*1.5&&R.w>520,btns=[];
  const labs=[['hint','Aiuto'],['undo','Annulla'],['shuf',!rc&&b.stuck&&b.shuf<=0?'Fine':'Mescola'+(rc?'':' ('+b.shuf+')')]];
  let A;
  if(side){const bw=Math.min(132,R.w*.17),bh=46;labs.forEach((l,k)=>btns.push({a:l[0],s:l[1],x:R.x+R.w-bw-10,y:y+8+k*(bh+10),w:bw,h:bh}));A={x:R.x+8,y:y+4,w:R.w-bw-30,h:R.y+R.h-y-12}}
  else{const bh=clamp(R.h*.075,38,46),gp=8,bw=Math.min(150,(R.w-20-gp*2)/3),x0=R.x+(R.w-(bw*3+gp*2))/2;labs.forEach((l,k)=>btns.push({a:l[0],s:l[1],x:x0+k*(bw+gp),y:R.y+R.h-bh-8,w:bw,h:bh}));A={x:R.x+6,y:y+2,w:R.w-12,h:R.y+R.h-bh-18-y}}
  const v=fitV(lv,A);v.btns=btns;v.R=R;b.v=v;
  // tiles, layer by layer
  const hl=b.hint&&now<b.hintT?b.hint:null;if(b.hint&&now>=b.hintT)b.hint=null;
  const show=b.st==='play'||b.st==='clear'||b.st==='over';
  if(show)for(let i=0;i<lv.n;i++){
    if(!lv.alive[i])continue;const p=lv.pos[i];let x=v.ox+p.X/2*v.tw-p.z*v.dep,yy=v.oy+p.Y/2*v.th-p.z*v.dep;
    const fr=isFree(lv,i),sel=i===b.sel,rad=v.tw*.2;
    if(b.wig&&b.wig.i===i&&now-b.wig.t<320)x+=Math.sin((now-b.wig.t)/22)*v.tw*.07;
    if(sel)yy-=v.dep*.7;
    if(p.z>0){rr(g,x+v.dep*1.1,yy+v.dep*1.5,v.tw,v.th,rad);g.fillStyle='rgba(20,8,40,.22)';g.fill()}
    rr(g,x+v.dep*.45,yy+v.dep*.75,v.tw,v.th,rad);g.fillStyle=LIP[p.z%5];g.fill();g.strokeStyle='rgba(43,24,70,.5)';g.lineWidth=1;g.stroke();
    g.drawImage(faceImg(lv.sym[i],v.tw,v.th),x,yy,v.tw,v.th);
    if(!fr){rr(g,x,yy,v.tw,v.th,rad);g.fillStyle='rgba(52,30,88,.36)';g.fill()}
    if(sel){rr(g,x,yy,v.tw,v.th,rad);g.fillStyle='rgba(255,216,74,.3)';g.fill();g.strokeStyle='#ffd84a';g.lineWidth=Math.max(2.5,v.tw*.07);g.stroke()}
    if(hl&&(hl[0]===i||hl[1]===i)){rr(g,x-1,yy-1,v.tw+2,v.th+2,rad);g.strokeStyle='#6fe0b0';g.lineWidth=Math.max(2.5,v.tw*.08)*(1+.3*Math.sin(t*9));g.stroke()}
    if(b.kb&&i===b.cur){rr(g,x-3,yy-3,v.tw+6,v.th+6,rad+2);g.strokeStyle='#fff6fb';g.lineWidth=3;g.stroke();rr(g,x-1,yy-1,v.tw+2,v.th+2,rad);g.strokeStyle=col.d;g.lineWidth=2;g.stroke()}
  }
  // buttons
  for(const q of btns){
    const on=q.a==='hint'?b.st==='play'&&!b.stuck:q.a==='undo'?b.st==='play'&&b.undo.length>0:b.st==='play'&&b.stuck;
    const hot=q.a==='shuf'&&on;rr(g,q.x,q.y,q.w,q.h,q.h/2);
    g.fillStyle=hot?(Math.sin(t*6)>0?'#ff8cc0':'#ff6fae'):on?'#fff6fb':'#4a2e75';g.fill();
    if(on){g.fillStyle='rgba(0,0,0,.15)';rr(g,q.x+4,q.y+q.h-4,q.w-8,3,2);g.fill()}
    const kl=keyLab(b,q.a),fs2=clamp(q.h*.36,13,17);g.font=`700 ${fs2}px Fredoka,sans-serif`;g.textAlign='center';g.textBaseline='middle';
    const full=kl&&g.measureText(q.s+' · '+kl).width<q.w-14;
    g.fillStyle=hot?'#fff':on?INK:'#cfc3e6';g.fillText(full?q.s+' · '+kl:q.s,q.x+q.w/2,q.y+q.h/2+1);
  }
  // messages
  const cx_=A.x+A.w/2,cy_=A.y+A.h/2;
  if(b.stuck&&b.st==='play'){const s=!rc&&b.shuf<=0?'Nessuna coppia libera: Annulla o Fine':'Nessuna coppia libera: Mescola';
    g.font=`700 ${clamp(A.w/26,14,20)}px Fredoka,sans-serif`;const tw2=Math.min(A.w-10,g.measureText(s).width+36);rr(g,cx_-tw2/2,A.y+A.h-46,tw2,40,20);g.fillStyle='rgba(43,24,70,.88)';g.fill();g.strokeStyle='#ff8cc0';g.lineWidth=2;g.stroke();
    g.fillStyle='#fff6fb';g.textAlign='center';g.fillText(s,cx_,A.y+A.h-25,A.w-24)}
  if(b.msg&&now<b.msg.t){g.font=`700 ${clamp(A.w/28,13,18)}px Fredoka,sans-serif`;const tw2=Math.min(A.w-10,g.measureText(b.msg.s).width+30);rr(g,cx_-tw2/2,A.y+4,tw2,34,17);g.fillStyle='rgba(43,24,70,.88)';g.fill();g.fillStyle='#ffd84a';g.textAlign='center';g.fillText(b.msg.s,cx_,A.y+21,A.w-20)}
  if(now<b.lockT&&b.st==='play'){rr(g,A.x,A.y,A.w,A.h,16);g.fillStyle='rgba(43,24,70,.45)';g.fill();bigText(g,'Aspetta '+Math.ceil((b.lockT-now)/1000)+'…',cx_,cy_,clamp(A.w/12,20,40),'#cfc3e6')}
  if(b.st==='clear'){bigText(g,rc&&b.ix===RACE.length-1?'Finito!':'Livello superato!',cx_,cy_-14,clamp(A.w/13,20,44),'#ffd84a');bigText(g,'+'+b.bonus+' punti',cx_,cy_+clamp(A.w/14,18,36),clamp(A.w/22,15,26),'#fff6fb')}
  if(b.st==='done'){const pos=rank().indexOf(b)+1;bigText(g,'Arrivato!',cx_,cy_-10,clamp(A.w/11,22,48),'#ffd84a');bigText(g,pos?pos+'° posto':'',cx_,cy_+clamp(A.w/14,18,34),clamp(A.w/22,15,26),'#fff6fb');drawMochiFace(g,cx_,cy_-clamp(A.w/6,40,90),clamp(A.w/14,18,36),col.b,t)}
  if(b.st==='over')bigText(g,'Partita finita',cx_,cy_,clamp(A.w/13,20,44),'#ff8cc0');
  for(let i=b.fl.length-1;i>=0;i--){const f=b.fl[i],k=(now-f.t)/900;if(k>=1){b.fl.splice(i,1);continue}g.globalAlpha=1-k;bigText(g,f.s,f.x,f.y-k*40,clamp(v.tw*.5,14,24),f.col);g.globalAlpha=1}
}
function drawMochiFace(g,x,y,r,col,t){g.fillStyle=col;el(g,x,y,r*1.15,r);g.fill();g.strokeStyle=INK;g.lineWidth=2;g.stroke();face(g,x,y+r*.1,r*.7,(t%3)<.15?1:0)}
function drawTrack(g,x,y,w,meId){
  rr(g,x,y-4,w,8,4);g.fillStyle='rgba(207,195,230,.25)';g.fill();
  let s=0;g.fillStyle='#cfc3e6';for(let k=0;k<RACE.length;k++){s+=spec(RACE[k]).N;const fx_=x+w*s/RACE_TOT;rr(g,fx_-2,y-8,4,16,2);g.fill()}
  const ids=M.sl.slice().sort((a,b)=>(a===meId)-(b===meId));
  for(const id of ids){const b=B.get(id);if(!b)continue;const px=x+w*progress(b),c=PAL[slotOf(id)%4],r=id===meId?8:6;
    g.fillStyle=c.b;el(g,px,y,r*1.15,r);g.fill();g.strokeStyle=INK;g.lineWidth=1.5;g.stroke();if(r>6)face(g,px,y+1,r*.7,0)}
}
let demo=null;
function drawDemo(g,t){
  const now=performance.now();
  if(!demo||now>demo.t+1100){
    if(!demo||demo.k>=demo.lv.sol.length){demo={lv:cloneLv(genLevel(20261129,7)),k:0,t:now}}
    else{const[x,y]=demo.lv.sol[demo.k++];demo.lv.alive[x]=demo.lv.alive[y]=0;demo.t=now}
    if(demo.k>=demo.lv.sol.length-2)demo.k=demo.lv.sol.length;
  }
  const lv=demo.lv,v=fitV(lv,{x:20,y:20,w:W-40,h:H-40});
  for(let i=0;i<lv.n;i++){if(!lv.alive[i])continue;const p=lv.pos[i],x=v.ox+p.X/2*v.tw-p.z*v.dep,yy=v.oy+p.Y/2*v.th-p.z*v.dep,rad=v.tw*.2;
    if(p.z>0){rr(g,x+v.dep*1.1,yy+v.dep*1.5,v.tw,v.th,rad);g.fillStyle='rgba(20,8,40,.22)';g.fill()}
    rr(g,x+v.dep*.45,yy+v.dep*.75,v.tw,v.th,rad);g.fillStyle=LIP[p.z%5];g.fill();g.drawImage(faceImg(lv.sym[i],v.tw,v.th),x,yy,v.tw,v.th);
    if(!isFree(lv,i)){rr(g,x,yy,v.tw,v.th,rad);g.fillStyle='rgba(52,30,88,.36)';g.fill()}}
}

const GAME={
  max:4,goal:1,bots:true,local:true,localBots:false,countMs:3000,endMs:2600,noRoundScore:true,
  fill(){return mode==='net'?4:mode==='local'?2:1},
  blurb:'Tessere di caramella a strati: togli due tessere libere con lo stesso disegno finché il tavolo è vuoto. Ogni livello si può sempre finire.',
  soloLabel:'Gioca da solo',localLabel:'Gara in due sullo stesso PC',netLabel:'Gara in rete',
  hint:'Invio per giocare · tocca o clicca le tessere, oppure frecce e spazio',
  pauseText:'Le tessere aspettano, i mochi fanno un pisolino.',
  mInit(){return{seed:1,to:0}},
  reset(){B.clear();finAt=0},
  roundInit(){M.seed=1+rnd(2147483646);M.to=0},
  onRound(){B.clear();finAt=0;M.sl.forEach((id,i)=>{const k=kindOf(id);B.set(id,k==='me'?newBoard(id,i):k==='bot'?newBot(id,i):newRemote(id,i))})},
  director(now){
    if(mode==='solo'){const b=B.get(localIds[0]);return b&&b.st==='over'?{final:true,win:null,champ:'none'}:null}
    const rs=M.sl.map(id=>B.get(id)).filter(b=>b&&present(b.id));
    const fin=rs.filter(b=>b.done).sort((a,b)=>a.ft-b.ft);
    if(fin.length){if(!finAt)finAt=now;if(mode!=='net'||now-finAt>700)return{win:fin[0].id,final:true,champ:fin[0].id}}
    if(now-runAt>RACE_MS){M.to=1;const r=rank().filter(b=>present(b.id));const w=r[0];return{win:w?w.id:null,final:true,champ:w?w.id:'none'}}
    if(mode==='net'&&!rs.some(b=>!b.id.startsWith('bot')))return{win:null,final:true,champ:'none'};
    return null;
  },
  update(dt,run){
    const now=performance.now();
    for(const b of B.values()){
      if(b.kind==='me'){if(run&&b.st==='clear'&&now-b.stT>1700)nextLevel(b);if((M.ph==='end'||M.ph==='over')&&b.st==='play'&&!b.tEnd)b.tEnd=now}
      else if(b.kind==='bot'&&run&&!b.done&&now>=b.nt){
        b.left=Math.max(0,b.left-2);b.sc+=10;b.nt=now+b.pace*(.8+Math.random()*.4);
        if(!b.left){b.ix++;b.sc+=100;if(b.ix>=RACE.length){b.ix=RACE.length;b.done=1;b.ft=now-runAt}else{b.n=b.left=spec(RACE[b.ix]).N;b.nt+=1700}}
      }
    }
  },
  draw(g,t){
    const rg=regions();
    if(!rg.length){
      if(mode==='net'&&M.sl.length&&M.ph!=='lobby'){bigText(g,'Stai guardando la gara',W/2,H*.3,clamp(W/20,18,32),'#fff6fb');drawTrack(g,40,H*.5,W-80,'');return}
      drawDemo(g,t);return;
    }
    for(const{b,R}of rg)drawBoard(g,b,R,t);
    if(rg.length===2){g.fillStyle='#2b1846';if(W>=H*1.1)g.fillRect(W/2-2,0,4,H);else g.fillRect(0,H/2-2,W,4)}
  },
  /* host hand-over: the new host takes the bots over from where it last saw them (level, tiles left, points);
     the old host lets them go and from now on only shows what the new host publishes */
  hostChange(h){
    const now=performance.now();
    for(const b of B.values()){if(!String(b.id).startsWith('bot'))continue;
      if(h&&b.kind==='remote'){b.kind='bot';b.pace=b.pace||2350*(.85+Math.random()*.3);b.nt=now+b.pace*(.5+Math.random()*.5)}
      else if(!h&&b.kind==='bot')b.kind='remote'}
    finAt=0;if(h)publish(true);
  },
  resize(){FC.clear()},
  mine(){const o=[];for(const b of B.values())if(b.kind!=='remote')o.push({i:b.id,r:M.rd,x:b.ix,l:b.left,n:b.n,s:b.sc,d:b.done?1:0,f:Math.round(b.ft)});return o},
  apply(e,peer,fromHost){
    if(!e||typeof e.i!=='string')return;const b=B.get(e.i);if(!b||b.kind!=='remote'||e.r!==M.rd)return;
    if(e.i.startsWith('bot')?!fromHost:e.i!==peer)return;
    b.ix=num(e.x,0,RACE.length,0)|0;b.n=num(e.n,2,200,b.n)|0;b.left=num(e.l,0,b.n,b.n)|0;b.sc=num(e.s,0,1e7,0)|0;
    const was=b.done;b.done=e.d?1:0;b.ft=num(e.f,0,1e8,0);if(b.done&&!was)sfx('rival');
  },
  adopt(m){M.seed=num(m.seed,1,2147483647,1)|0;M.to=m.to?1:0},
  scoreText(id){const b=B.get(id);if(!b)return'0';if(!race())return String(b.sc);return b.done?'finito':Math.round(progress(b)*100)+'%'},
  roundLine(){return race()?'Gara: vince chi finisce per primo i '+RACE.length+' livelli (al massimo 7 minuti).':'Record: '+best.s+' punti · livello '+best.l},
  endText(){if(mode==='solo')return'Partita finita';const w=M.win;const pre=M.to?'Tempo! ':'';return w?pre+(localIds.includes(w)&&mode==='net'?'Hai vinto!':nameOf(w)+' vince!'):'Nessun vincitore'},
  overText(){
    if(mode==='solo'){const b=B.get(localIds[0]),sc=b?b.sc:0,L=b?lvOf(b):1;return[sc>=best.s&&sc>0?'Nuovo record!':'Partita finita','Livello '+L+' · '+sc+' punti · record '+best.s]}
    const c=M.champ,t=c&&c!=='none'?(localIds.includes(c)?(mode==='local'?'Vince '+nameOf(c)+'!':'Hai vinto!'):'Vince '+nameOf(c)):'Nessun vincitore';
    return[t,rank().map((b,k)=>(k+1)+'. '+nameOf(b.id)+' '+(b.done?'finito':Math.round(progress(b)*100)+'%')).join(' · ')];
  },
  shift(d){for(const b of B.values()){for(const k of['t0','tEnd','stT','lockT','hintT','nt','last'])if(b[k])b[k]+=d;if(b.wig)b.wig.t+=d}if(finAt)finAt+=d},
  key(e,down){
    const L=mode==='local';
    const P0=L?{KeyW:'U',KeyA:'L',KeyS:'D',KeyD:'R',Space:'S',KeyE:'H',KeyQ:'Z'}
              :{ArrowUp:'U',ArrowLeft:'L',ArrowDown:'D',ArrowRight:'R',KeyW:'U',KeyA:'L',KeyS:'D',KeyD:'R',Space:'S',Enter:'S',NumpadEnter:'S',KeyH:'H',KeyZ:'Z',Backspace:'Z',KeyX:'X'};
    const P1=L?{ArrowUp:'U',ArrowLeft:'L',ArrowDown:'D',ArrowRight:'R',Enter:'S',NumpadEnter:'S',ShiftRight:'H',Backspace:'Z'}:{};
    let k=P0[e.code],w=0;if(!k){k=P1[e.code];w=1}if(!k)return false;
    if(down)act(B.get(localIds[w]),k,e.repeat);
    return true;
  },
  pad(){},
  pointer(t,x,y){
    if(t!=='pointerdown')return;
    for(const{b}of regions()){const v=b.v;if(!v||x<v.R.x||x>v.R.x+v.R.w||y<v.R.y||y>v.R.y+v.R.h)continue;
      for(const q of v.btns)if(x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h){act(b,q.a==='hint'?'H':q.a==='undo'?'Z':'X',false);return}
      const lv=b.lv;if(b.st!=='play')return;
      for(let i=lv.n-1;i>=0;i--){if(!lv.alive[i])continue;const p=lv.pos[i],px=v.ox+p.X/2*v.tw-p.z*v.dep,py=v.oy+p.Y/2*v.th-p.z*v.dep;
        if(x>=px&&x<=px+v.tw&&y>=py&&y<=py+v.th){b.kb=false;tap(b,i);return}}
      if(b.sel>=0&&canAct(b)){b.sel=-1;sfx('unpick')}
      return;
    }
  },
  sfx(k,a){
    if(k==='pick')tone(660,.06,'triangle',.04);
    else if(k==='unpick')tone(520,.05,'triangle',.03,0,.8);
    else if(k==='tick')tone(880,.025,'sine',.02);
    else if(k==='match'){const f=[523,587,659,784,880][Math.min(4,a||0)];tone(f,.09,'triangle',.05);tone(f*1.5,.15,'sine',.04,.06)}
    else if(k==='no')tone(196,.08,'square',.02,0,.8);
    else if(k==='hint')[988,1319].forEach((f,i)=>tone(f,.08,'sine',.035,i*.07));
    else if(k==='undo')tone(440,.08,'triangle',.035,0,.7);
    else if(k==='shuf')for(let i=0;i<6;i++)tone(300+i*90,.05,'triangle',.03,i*.04);
    else if(k==='clear')[523,659,784,1047,1319].forEach((f,i)=>tone(f,.12,'triangle',.05,i*.07));
    else if(k==='stuck')tone(330,.22,'sine',.045,0,.75);
    else if(k==='finish')[659,784,988,1319].forEach((f,i)=>tone(f,.14,'triangle',.05,i*.09));
    else if(k==='rival')tone(440,.12,'triangle',.03,0,1.3);
  },
  dbg:{get B(){return B},faceImg,SYMN,genLevel,spec,solve,replay,freePairs,isFree,reshuffle,aliveN,RACE,
    /* generator check: n seeds at level L, each deal checked by replaying its own solution and by the solver */
    check(L,n,limit,s0){const st={L,n:0,N:spec(L).N,bad:0,replay:0,solver:0,cut:0,flat:0,maxZ:0,ms:0,nodes:0};const t0=performance.now();
      for(let s=0;s<n;s++){const seed=(s0||1000)+s*7919,lv=genLevel(seed,L);st.n++;if(lv.n!==st.N||lv.alive.some(v=>!v))st.bad++;
        if(replay(lv,lv.sol))st.replay++;const r=solve(lv,limit||50000);if(r.ok&&replay(lv,r.path))st.solver++;else if(r.cut)st.cut++;st.nodes+=r.nodes;
        st.maxZ=Math.max(st.maxZ,...lv.pos.map(p=>p.z));if(!lv.pos.some(p=>p.z>0))st.flat++}
      st.ms=Math.round(performance.now()-t0);return st},
    /* play n pairs on a board the way a player would (through tap) */
    play(id,n){const b=B.get(id);for(let k=0;k<n;k++){if(!b||b.st!=='play'||!b.left)break;const r=solve(b.lv,20000);const p=r.ok?r.path[0]:freePairs(b.lv)[0];if(!p)break;tap(b,p[0]);tap(b,p[1])}return b?b.left:-1},
    clear(id){return this.play(id,999)},
    /* take random free pairs until stuck or empty */
    random(id){const b=B.get(id);let k=0;while(b.st==='play'&&b.left&&!b.stuck&&k++<200){const fp=freePairs(b.lv);const p=fp[Math.random()*fp.length|0];tap(b,p[0]);tap(b,p[1])}return{left:b.left,stuck:b.stuck}},
    stress(n){const st={n:0,stuck:0,ok:0,flat:0,solver:0};for(let s=0;s<n;s++){const L=1+s%16,lv=cloneLv(genLevel(500+s,L)),rng=mul(s+1);
      for(let k=0;k<300;k++){const fp=freePairs(lv);if(!fp.length)break;const p=fp[rng()*fp.length|0];lv.alive[p[0]]=lv.alive[p[1]]=0}
      if(!aliveN(lv))continue;st.n++;if(freePairs(lv).length)continue;st.stuck++;const nl=reshuffle(lv,rng);if(nl.flat)st.flat++;
      if(aliveN(nl)===aliveN(lv)&&replay(nl,nl.sol))st.ok++;if(solve(nl,50000).ok)st.solver++}return st},
    tower(){const lv=build([{z:0,X:0,Y:0},{z:1,X:0,Y:0},{z:2,X:0,Y:0},{z:3,X:0,Y:0}]);lv.sym=Int8Array.from([0,1,1,0]);const nl=reshuffle(lv,mul(3));return{flat:nl.flat,n:nl.n,ok:replay(nl,nl.sol)}},
    go(id,ix){const b=B.get(id);b.ix=ix;loadLevel(b);return b.left},
    shuffle(id){doShuffle(B.get(id))},hint(id){hint(B.get(id))},undo(id){undo(B.get(id))},act(id,k){act(B.get(id),k,false)}
  }
};
