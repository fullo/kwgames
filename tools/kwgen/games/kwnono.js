/* ======================================================================================================
   KWNono: kawaii nonograms. The numbers next to each row and column give the runs of filled cells, in order;
   fill the right cells and a small pixel picture appears, coloured when it is done.
   Pictures are drawn from primitives (mochi, hearts, stars, candy, flowers...) with a seeded random and only
   + - * / sqrt, so every browser draws the same picture from the same seed. Each picture goes through a line
   solver (row/column DP: for each cell, can it be filled? can it be empty?). Only pictures that pure line logic
   solves to the end are used; if the solver gets stuck, a few undecided cells on the edge of the shape are flipped
   and it tries again, otherwise the next attempt. Line-solvable means unique, so no guessing is ever needed.
   Solo: endless levels 5x5 -> 15x15, progress saved. Local and online: a race on the same pictures.
   ====================================================================================================== */
const NN_RSEQ=[5,5,8,8,10],NN_GOAL=5,NN_LIM=480,NN_REV=2.1,NN_OOPS=1.4,NN_SIZES=[5,8,10,12,15];
const nnSize=lv=>lv<3?5:lv<7?8:lv<12?10:lv<18?12:15;
const NN_BOT={5:30,8:75,10:125,12:180,15:270};          // bot seconds per picture at skill 1
function nnMul(a){return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function nnHash(a,b,c){let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul((b|0)+0x632be5ab,0xc2b2ae35)^Math.imul((c|0)+0x27d4eb2f,0x165667b1);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>12;h=Math.imul(h,0x297a2d39);h^=h>>>15;return h>>>0}
function nnShade(hex,f){const n=parseInt(hex.slice(1),16);let r=n>>16,g=n>>8&255,b=n&255;const m=f<0?0:255,k=Math.abs(f);r=Math.round(r+(m-r)*k);g=Math.round(g+(m-g)*k);b=Math.round(b+(m-b)*k);return'rgb('+r+','+g+','+b+')'}

/* ---------- line solver ---------- */
// ln: 0 unknown, 1 filled, 2 empty. Writes the deduced line into out; false if the line has no solution.
const LS_F=new Uint8Array(17*10),LS_R=new Uint8Array(17*10),LS_E=new Int16Array(17),LS_D=new Int16Array(17),LS_C=new Uint8Array(16);
function lineSolve(cl,ln,n,out){
  const k=cl.length,K=k+1,F=LS_F,R=LS_R,E=LS_E,D=LS_D,CE=LS_C;
  E[0]=0;for(let i=0;i<n;i++)E[i+1]=E[i]+(ln[i]===2?1:0);
  for(let j=0;j<k;j++)F[n*K+j]=0;F[n*K+k]=1;
  // F(i,j): cells i.. can hold clues j..
  for(let i=n-1;i>=0;i--)for(let j=k;j>=0;j--){
    let ok=0;
    if(ln[i]!==1&&F[(i+1)*K+j])ok=1;
    else if(j<k){const e=i+cl[j];if(e<=n&&E[e]===E[i]){if(e===n)ok=F[n*K+j+1];else if(ln[e]!==1)ok=F[(e+1)*K+j+1]}}
    F[i*K+j]=ok;
  }
  if(!F[0])return false;
  R.fill(0,0,(n+1)*K);R[0]=1;CE.fill(0,0,n);D.fill(0,0,n+1);
  for(let i=0;i<n;i++)for(let j=0;j<=k;j++){
    if(!R[i*K+j])continue;
    if(ln[i]!==1&&F[(i+1)*K+j]){CE[i]=1;R[(i+1)*K+j]=1}
    if(j<k){const e=i+cl[j];if(e<=n&&E[e]===E[i]){
      if(e===n){if(F[n*K+j+1]){D[i]++;D[e]--;R[n*K+j+1]=1}}
      else if(ln[e]!==1&&F[(e+1)*K+j+1]){D[i]++;D[e]--;CE[e]=1;R[(e+1)*K+j+1]=1}}}
  }
  let a=0;for(let i=0;i<n;i++){a+=D[i];const f=a>0,em=CE[i];out[i]=f&&em?0:f?1:2}
  return true;
}
// whole grid, rows and columns in a queue until nothing changes. ord collects filled cells in the order found.
function solveGrid(N,rows,cols,ord){
  const g=new Uint8Array(N*N),dirty=new Uint8Array(2*N).fill(1),q=[],ln=new Uint8Array(N),out=new Uint8Array(N);let known=0,passes=0;
  for(let i=0;i<2*N;i++)q.push(i);
  while(q.length){const L=q.shift();dirty[L]=0;passes++;
    const isR=L<N,a=isR?L:L-N;
    for(let i=0;i<N;i++)ln[i]=g[isR?a*N+i:i*N+a];
    if(!lineSolve(isR?rows[a]:cols[a],ln,N,out))return{st:-1,g,known,passes};
    for(let i=0;i<N;i++)if(ln[i]===0&&out[i]){const idx=isR?a*N+i:i*N+a;g[idx]=out[i];known++;if(ord&&out[i]===1)ord.push(idx);
      const o=isR?N+i:i;if(!dirty[o]){dirty[o]=1;q.push(o)}}
  }
  return{st:known===N*N?1:0,g,known,passes};
}
function runsOf(a){const r=[];let c=0;for(const v of a){if(v)c++;else if(c){r.push(c);c=0}}if(c)r.push(c);return r}

/* ---------- pictures ---------- */
const COL={pink:'#ff8cc0',rose:'#ff6f91',mint:'#6fe0b0',leaf:'#4cc38a',yellow:'#ffd84a',sky:'#7cc8ff',lilac:'#cfc3e6',lav:'#b89cff',white:'#fff6fb',peach:'#ffb38a',orange:'#ffa24d',brown:'#c58b62',cream:'#ffeccc',red:'#ff5c7a',cheek:'#ff6fae',cone:'#f4b06a',wafer:'#d98a48'};
const pk=(r,a)=>a[Math.floor(r()*a.length)];
const ell=(cx,cy,rx,ry)=>(u,v)=>{const a=(u-cx)/rx,b=(v-cy)/ry;return a*a+b*b<=1};
const sq4=(cx,cy,rx,ry)=>(u,v)=>{let a=(u-cx)/rx,b=(v-cy)/ry;a*=a;b*=b;return a*a+b*b<=1};
const box=(x0,y0,x1,y1)=>(u,v)=>u>=x0&&u<=x1&&v>=y0&&v<=y1;
const poly=P=>(u,v)=>{let ins=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const xi=P[i][0],yi=P[i][1],xj=P[j][0],yj=P[j][1];if((yi>v)!==(yj>v)&&u<(xj-xi)*(v-yi)/(yj-yi)+xi)ins=!ins}return ins};
const seg=(x1,y1,x2,y2,w)=>(u,v)=>{const dx=x2-x1,dy=y2-y1,L=dx*dx+dy*dy;let t=L?((u-x1)*dx+(v-y1)*dy)/L:0;t=t<0?0:t>1?1:t;const ex=u-(x1+t*dx),ey=v-(y1+t*dy);return ex*ex+ey*ey<=w*w};
const hrt=(cx,cy,s)=>(u,v)=>{const X=(u-cx)/s,Y=-(v-cy)/s,a=X*X+Y*Y-1;return a*a*a-X*X*Y*Y*Y<=0};
// fixed direction tables (no trig at run time, so every engine rasterises the same way)
const D10X=[0,.587785,.951057,.951057,.587785,0,-.587785,-.951057,-.951057,-.587785],D10Y=[-1,-.809017,-.309017,.309017,.809017,1,.809017,.309017,-.309017,-.809017];
const DIR5=[[0,-1],[.951057,-.309017],[.587785,.809017],[-.587785,.809017],[-.951057,-.309017]];
const DIR6=[[0,-1],[.866025,-.5],[.866025,.5],[0,1],[-.866025,.5],[-.866025,-.5]];
const DIR4=[[0,-1],[1,0],[0,1],[-1,0]],DIR4D=[[.707107,-.707107],[.707107,.707107],[-.707107,.707107],[-.707107,-.707107]];
function kv(N){const c=new Uint8Array(N*N);const o={N,c,
  p(f,col){for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(f((x+.5)/N,(y+.5)/N,x,y))c[y*N+x]=col;return o},
  on(from,f,col){for(let y=0;y<N;y++)for(let x=0;x<N;x++)if(c[y*N+x]===from&&f((x+.5)/N,(y+.5)/N,x,y))c[y*N+x]=col;return o},
  g(x,y){return x<0||y<0||x>=N||y>=N?0:c[y*N+x]},
  s(x,y,v){if(x>=0&&y>=0&&x<N&&y<N)c[y*N+x]=v},
  row(v){return Math.round(v*N-.5)}};return o}
// eyes as holes (two cells tall from 12x12), cheeks in colour, a small mouth from 10x10
function kface(k,row,d,cheek,mouth){
  const N=k.N,l=Math.round((N-1)/2-d),r_=N-1-l;if(l<0||r_-l<2)return;
  const tall=N>=12;
  for(const x of[l,r_]){if(k.g(x,row))k.s(x,row,0);if(tall&&k.g(x,row-1))k.s(x,row-1,0)}
  if(cheek&&N>=8)for(const[x,dx]of[[l,-1],[r_,1]]){const xx=x+dx,yy=row+1;if(k.g(xx,yy))k.s(xx,yy,cheek)}
  if(mouth&&N>=10){const y=row+1,xs=N%2?[(N-1)/2]:[N/2-1,N/2];if(xs.every(x=>k.g(x,y)&&k.g(x,y+1)))for(const x of xs)k.s(x,y,0)}
}
function gMochi(N,r){
  const k=kv(N),b=pk(r,['pink','mint','yellow','sky','white','peach','lilac']);
  const cy=.57+r()*.07,rx=.4+r()*.09,ry=.3+r()*.09;
  k.p((r()<.5?sq4:ell)(.5,cy,rx,ry),1);
  const top=cy-ry,a=r();let nm='Mochi';
  if(a<.3&&N>=8){const ew=.1+r()*.05,h=.1+r()*.06;for(const s of[-1,1]){const bx=.5+s*rx*.58;k.p(poly([[bx-ew,top+.1],[bx+ew,top+.1],[bx+s*ew*.4,top-h]]),1)}nm='Mochi gatto'}
  else if(a<.55&&N>=8){k.p(seg(.5,top+.05,.5,top-.1,.45/N),3);k.p(ell(.5+.1,top-.1,.1,.05),3);nm='Mochi germoglio'}
  else if(a<.72&&N>=8){const y=top+.02;k.p(poly([[.5,y],[.32,y-.09],[.32,y+.09]]),4);k.p(poly([[.5,y],[.68,y-.09],[.68,y+.09]]),4);nm='Mochi col fiocco'}
  kface(k,k.row(cy-ry*.05),rx*N*(.36+r()*.12),2,r()<.8);
  return{c:k.c,pal:[0,COL[b],b==='pink'?'#ff5c9a':COL.cheek,COL.leaf,COL.rose],name:nm};
}
function gHeart(N,r){
  const k=kv(N),b=pk(r,['pink','rose','red','lav','peach']),s=.38+r()*.05,cy=.5+s*.12+r()*.03;
  k.p(hrt(.5,cy,s),1);let nm='Cuore';
  if(N>=8)k.on(1,ell(.5-s*.6,cy-s*.75,s*.2,s*.13),2);
  if(N>=10&&r()<.55){kface(k,k.row(cy-s*.1),N*s*.42,3,true);nm='Cuore contento'}
  return{c:k.c,pal:[0,COL[b],'#fff6fb',b==='pink'?'#ff5c9a':COL.cheek],name:nm};
}
function gStar(N,r){
  const k=kv(N),b=pk(r,['yellow','yellow','pink','sky','mint']),R=.5+r()*.04,ir=R*(.44+r()*.1),cy=.53;
  const P=[];for(let i=0;i<10;i++){const q=i%2?ir:R;P.push([.5+D10X[i]*q,cy+D10Y[i]*q])}
  k.p(poly(P),1);let nm='Stella';
  if(N>=10&&r()<.6){kface(k,k.row(cy),N*ir*.42,2,true);nm='Stellina'}
  return{c:k.c,pal:[0,COL[b],b==='pink'?'#ff5c9a':COL.cheek],name:nm};
}
function gCandy(N,r){
  const k=kv(N),b=pk(r,['pink','mint','sky','yellow','lav']),w=pk(r,['yellow','pink','mint','sky','lilac'].filter(x=>x!==b));
  if(r()<.55){
    const cr=.2+r()*.06,h=.16+r()*.12;
    k.p(poly([[.5,.5],[.03,.5-h],[.03,.5+h]]),3);k.p(poly([[.5,.5],[.97,.5-h],[.97,.5+h]]),3);k.p(ell(.5,.5,cr*1.25,cr),1);
    if(N>=8)k.on(1,(u,v,x,y)=>(x+y)%3===0,2);
    return{c:k.c,pal:[0,COL[b],'#fff6fb',COL[w]],name:'Caramella'};
  }
  const cyy=.36,R=.33+r()*.03;
  k.p(seg(.5,cyy,.5,.98,.5/N),3);k.p(ell(.5,cyy,R,R),1);
  if(N>=8)k.on(1,(u,v)=>{const d=Math.sqrt((u-.5)*(u-.5)+(v-cyy)*(v-cyy))/R;return Math.floor(d*3.2)%2===1},2);
  return{c:k.c,pal:[0,COL[b],COL[w],'#fff6fb'],name:'Lecca-lecca'};
}
function gFlower(N,r){
  const k=kv(N),pc=pk(r,['pink','sky','lav','white','peach','rose']),n=pk(r,[4,5,5,6]),D=n===4?(r()<.5?DIR4:DIR4D):n===5?DIR5:DIR6;
  const stem=N>=8,fy=stem?.37:.5,fr=stem?.35:.48,rp=fr*(.4+r()*.08),dp=fr-rp,rc=fr*(.3+r()*.08);
  if(stem){k.p(seg(.5,fy,.5,.99,.5/N),3);const ly=.72+r()*.1,s=r()<.5?-1:1;k.p(ell(.5+s*.16,ly,.15,.07),3);if(r()<.5)k.p(ell(.5-s*.16,ly+.08,.13,.06),3)}
  for(const[dx,dy]of D)k.p(ell(.5+dx*dp,fy+dy*dp,rp,rp),1);
  k.p(ell(.5,fy,rc,rc),2);
  return{c:k.c,pal:[0,COL[pc],COL.yellow,COL.leaf],name:pk(r,['Fiore','Fiorellino','Margherita'])};
}
function gMush(N,r){
  const k=kv(N),cc=pk(r,['red','rose','sky','lav','orange']),cb=.55+r()*.05,rx=.46+r()*.04,ry=.42+r()*.06;
  k.p(sq4(.5,cb+.2,.19+r()*.06,.24),2);
  k.p((u,v)=>v<=cb&&ell(.5,cb,rx,ry)(u,v),1);
  if(N>=8){const hole=r()<.5?0:3;for(const[sx,sy]of[[.5,cb-ry*.62],[.5-rx*.55,cb-ry*.25],[.5+rx*.55,cb-ry*.25]])k.on(1,ell(sx,sy,.075,.075),hole)}
  if(N>=10)kface(k,k.row(cb+.12),N*.08,0,false);
  return{c:k.c,pal:[0,COL[cc],COL.cream,'#fff6fb'],name:'Fungo'};
}
function gCloud(N,r){
  const k=kv(N),b=pk(r,['white','sky','lilac','white']),base=.72+r()*.08,j=()=>(r()-.5)*.05;
  const C=[[.28+j(),base-.12,.2],[.52+j(),base-.25,.27],[.75+j(),base-.12,.2]];
  k.p((u,v)=>v<=base+.02&&(box(.12,base-.16,.88,base+.02)(u,v)||C.some(c=>ell(c[0],c[1],c[2],c[2])(u,v))),1);
  let nm='Nuvoletta';
  if(N>=8)kface(k,k.row(base-.16),N*.14,2,false);
  if(N>=10&&r()<.5){const y=k.row(base+.12);for(let x=1;x<N-1;x+=3){k.s(x+(y%2),y,3);k.s(x+((y+1)%2)+1,y+2,3)}nm='Nuvola di pioggia'}
  return{c:k.c,pal:[0,COL[b],COL.cheek,COL.sky],name:nm};
}
function gIce(N,r){
  const k=kv(N),sc=pk(r,['pink','mint','white','yellow','lav','brown']),cy=.36,sr=.28+r()*.04;
  k.p(poly([[.5-sr*.92,cy+.12],[.5+sr*.92,cy+.12],[.5,.99]]),2);
  if(N>=10)k.on(2,(u,v,x,y)=>(x+y)%3===0,3);
  k.p(ell(.5,cy,sr,sr*.92),1);
  for(let i=-1;i<=1;i++)k.p(ell(.5+i*sr*.62,cy+sr*.72,sr*.22,sr*.3),1);
  if(N>=8&&r()<.6)k.p(ell(.5,cy-sr-.02,.08,.08),4);
  return{c:k.c,pal:[0,COL[sc],COL.cone,COL.wafer,COL.red],name:'Gelato'};
}
function gCherry(N,r){
  const k=kv(N),cr=.17+r()*.04,y=.74,tx=.52+r()*.08;
  k.p(seg(.3,y-cr*.5,tx,.12,.5/N),2);k.p(seg(.7,y-cr*.5,tx,.12,.5/N),2);
  k.p(ell(tx+.15,.12,.15,.07),3);
  k.p(ell(.3,y,cr,cr),1);k.p(ell(.7,y,cr,cr),1);
  if(N>=10){k.on(1,ell(.3-cr*.4,y-cr*.4,cr*.25,cr*.25),4);k.on(1,ell(.7-cr*.4,y-cr*.4,cr*.25,cr*.25),4)}
  return{c:k.c,pal:[0,COL.red,COL.brown,COL.leaf,'#ffd6ea'],name:'Ciliegie'};
}
function gHouse(N,r){
  const k=kv(N),wall=pk(r,['white','yellow','peach','mint']),roof=pk(r,['rose','sky','lav','brown']),ry=.42+r()*.06;
  if(N>=8&&r()<.5)k.p(box(.66,.08,.8,.34),3);
  k.p(box(.16,ry,.84,.99),1);k.p(poly([[.5,.03],[.99,ry+.03],[.01,ry+.03]]),2);
  k.p(box(.41,.72,.59,.99),0);
  if(N>=10){k.p(box(.21,ry+.13,.33,ry+.25),0);k.p(box(.67,ry+.13,.79,ry+.25),0)}
  return{c:k.c,pal:[0,COL[wall],COL[roof],COL.brown],name:'Casetta'};
}
function gFish(N,r){
  const k=kv(N),b=pk(r,['sky','peach','orange','pink','mint']),cx=.42,rx=.33+r()*.04,ry=.24+r()*.06;
  k.p(poly([[cx+rx*.7,.5],[.98,.5-ry*1.15],[.98,.5+ry*1.15]]),2);
  if(N>=8)k.p(poly([[cx-rx*.2,.5-ry*.8],[cx+rx*.35,.5-ry*.8],[cx+rx*.1,.5-ry*1.45]]),2);
  k.p(ell(cx,.5,rx,ry),1);
  if(N>=10)k.on(1,box(cx+.02,0,cx+.02+1/N,1),2);
  const ex=Math.round((cx-rx*.5)*N-.5),ey=k.row(.5-ry*.25);if(N>=8&&k.g(ex,ey))k.s(ex,ey,0);
  return{c:k.c,pal:[0,COL[b],COL.yellow],name:'Pesciolino'};
}
function gMoon(N,r){
  const k=kv(N),b=pk(r,['yellow','white','lilac']),R=.46,off=.2+r()*.08;
  k.p((u,v)=>ell(.5,.5,R,R)(u,v)&&!ell(.5+off,.5-off*.6,R*.85,R*.85)(u,v),1);
  if(N>=10){const x=N-2,y=N-3;if(!k.g(x,y)){k.s(x,y,2);k.s(x-1,y,2);k.s(x+1,y,2);k.s(x,y-1,2);k.s(x,y+1,2)}}
  return{c:k.c,pal:[0,COL[b],COL.yellow],name:'Luna'};
}
function gBlob(N,r){
  const k=kv(N),h=Math.ceil(N/2),a=pk(r,['pink','mint','sky','lav','yellow','peach']),b=pk(r,['pink','mint','sky','lav','yellow','peach'].filter(x=>x!==a));
  let g=new Uint8Array(N*N);
  for(let y=0;y<N;y++)for(let x=0;x<h;x++){const du=(x+.5)/N-.5,dv=(y+.5)/N-.5,p=.9-2.4*(du*du+dv*dv);if(r()<p){g[y*N+x]=1;g[y*N+N-1-x]=1}}
  for(let it=0;it<3;it++){const n=new Uint8Array(N*N);for(let y=0;y<N;y++)for(let x=0;x<N;x++){let c=0;for(let yy=y-1;yy<=y+1;yy++)for(let xx=x-1;xx<=x+1;xx++)if(xx>=0&&yy>=0&&xx<N&&yy<N)c+=g[yy*N+xx];n[y*N+x]=c>=5?1:0}g=n}
  const split=Math.floor(N*(.45+r()*.15));
  for(let i=0;i<N*N;i++)if(g[i])k.c[i]=(i/N|0)<split?1:2;
  if(N>=8)kface(k,k.row(.42),N*.16,3,false);
  return{c:k.c,pal:[0,COL[a],COL[b],COL.cheek],name:'Gelatina'};
}
function gBow(N,r){
  const k=kv(N),b=pk(r,['pink','rose','sky','lav','mint']),h=.28+r()*.06;
  k.p(poly([[.5,.5],[.03,.5-h],[.03,.5+h]]),1);k.p(poly([[.5,.5],[.97,.5-h],[.97,.5+h]]),1);
  if(N>=8){k.p(poly([[.46,.52],[.28,.97],[.4,.97],[.5,.62]]),1);k.p(poly([[.54,.52],[.72,.97],[.6,.97],[.5,.62]]),1)}
  if(N>=10){k.on(1,poly([[.38,.5],[.13,.5-h*.45],[.13,.5+h*.45]]),0);k.on(1,poly([[.62,.5],[.87,.5-h*.45],[.87,.5+h*.45]]),0)}
  k.p(ell(.5,.5,.1,.13),2);
  return{c:k.c,pal:[0,COL[b],COL.yellow],name:'Fiocco'};
}
// [generator, weight, smallest grid]
const GENS=[[gMochi,3,5],[gHeart,2,5],[gStar,2,5],[gCandy,2,5],[gFlower,2,5],[gMush,2,5],[gCloud,1.5,8],[gIce,2,5],[gCherry,1.5,8],[gHouse,1.5,5],[gFish,1.5,5],[gMoon,1,8],[gBlob,2,5],[gBow,1,5]];
function pickGen(r,N){const ok=GENS.filter(g=>N>=g[2]);let x=r()*ok.reduce((a,g)=>a+g[1],0);for(const g of ok){x-=g[1];if(x<0)return GENS.indexOf(g)}return 0}
function edgeCell(c,N,i){const x=i%N,y=i/N|0,f=c[i]?1:0;for(const[dx,dy]of[[1,0],[-1,0],[0,1],[0,-1]]){const xx=x+dx,yy=y+dy;const o=xx<0||yy<0||xx>=N||yy>=N?0:(c[yy*N+xx]?1:0);if(o!==f)return true}return false}
function nbCol(c,N,i){const x=i%N,y=i/N|0;for(const[dx,dy]of[[0,-1],[-1,0],[1,0],[0,1]]){const xx=x+dx,yy=y+dy;if(xx>=0&&yy>=0&&xx<N&&yy<N&&c[yy*N+xx])return c[yy*N+xx]}return 1}
function buildPz(N,pic,info){
  const sol=new Uint8Array(N*N);let tot=0;for(let i=0;i<N*N;i++)if(pic.c[i]){sol[i]=1;tot++}
  const rows=[],cols=[];for(let y=0;y<N;y++)rows.push(runsOf(sol.subarray(y*N,y*N+N)));
  for(let x=0;x<N;x++){const a=[];for(let y=0;y<N;y++)a.push(sol[y*N+x]);cols.push(runsOf(a))}
  const wU=c=>c.length?c.reduce((a,v)=>a+String(v).length*.33,0)+(c.length-1)*.3:.33;
  const rowU=Math.max(...rows.map(wU))+.75,colU=(Math.max(1,...cols.map(c=>c.length))-1)*.62+.95;
  const rs=rows.map(c=>c.reduce((a,v)=>a+v,0)),cs=cols.map(c=>c.reduce((a,v)=>a+v,0));
  return{N,sol,col:pic.c,pal:pic.pal,name:pic.name,rows,cols,rs,cs,total:tot,rowU,colU,ord:[],info};
}
function makePz(seed,k,N){
  for(let att=0;att<80;att++){
    const r=nnMul(nnHash(seed,k*37+N,att)),gi=pickGen(r,N),pic=GENS[gi][0](N,r),lim=Math.max(2,N>>1);
    for(let tw=0;;tw++){
      let tot=0;for(let i=0;i<N*N;i++)if(pic.c[i])tot++;
      const fr=tot/(N*N);if(fr<.28||fr>.88)break;
      const pz=buildPz(N,pic,{att,tw,gen:gi}),res=solveGrid(N,pz.rows,pz.cols,pz.ord);
      if(res.st===1)return pz;
      if(tw>=lim)break;
      // flip one undecided cell on the edge of the shape and try again
      let cand=[];for(let i=0;i<N*N;i++)if(res.g[i]===0&&edgeCell(pic.c,N,i))cand.push(i);
      if(!cand.length)for(let i=0;i<N*N;i++)if(res.g[i]===0)cand.push(i);
      if(!cand.length)break;
      const i=cand[Math.floor(r()*cand.length)];pic.c[i]=pic.c[i]?0:nbCol(pic.c,N,i);
    }
  }
  // never reached in the tests; a full square is always line-solvable
  const c=new Uint8Array(N*N).fill(1),pz=buildPz(N,{c,pal:[0,COL.pink],name:'Quadrotto'},{att:-1,tw:0,gen:-1});solveGrid(N,pz.rows,pz.cols,pz.ord);return pz;
}
const pzCache=new Map();
function genPz(seed,k,N){
  const key=seed+':'+k+':'+N;let p=pzCache.get(key);if(p)return p;
  p=makePz(seed,k,N);pzCache.set(key,p);if(pzCache.size>60)pzCache.delete(pzCache.keys().next().value);return p;
}

/* ---------- boards ---------- */
const Bd=new Map();
let nnKbd=false,nnDrag=null,raceCap=10;const nnHold=[null,null];
function nnLoadSv(){const s=store.get('kwnono-solo',null);return s&&typeof s==='object'?{seed:num(s.seed,0,2147483646,0)|0,lv:num(s.lv,0,1e5,0)|0,best:num(s.best,0,1e5,0)|0,tot:num(s.tot,0,1e7,0)|0,clean:num(s.clean,0,1e7,0)|0}:{seed:0,lv:0,best:0,tot:0,clean:0}}
let SV=nnLoadSv();
function nnSave(){store.set('kwnono-solo',SV)}
// biggest grid whose cells stay at least 27 px on touch screens (20 px with a mouse)
function capN(w,h){const mc=coarse?25:20;let best=5;for(const n of NN_SIZES){const u=n*1.27+.8;if(Math.min((w-28)/u,(h-46-24)/u)>=mc)best=n}return best}
function newBoard(id,i){return{id,slot:i,kind:kindOf(id),k:0,done:0,prog:0,hearts:3,ft:0,fin:false,pz:null,st:null,filled:0,rd:null,cd:null,cx:0,cy:0,mm:false,shake:0,flash:-1,flT:0,rev:false,revT:0,oops:0,mist:0,bi:0,bt:2,skill:.8+Math.random()*.4,hx:-1,hy:-1,_v:null,_pill:null}}
function loadPic(b){
  let N;
  if(mode==='solo')N=Math.min(nnSize(b.k),capN(W,H));
  else N=Math.min(NN_RSEQ[Math.min(b.k,NN_RSEQ.length-1)],mode==='local'?raceCap:15);
  b.pz=genPz(M.seed,b.k,N);b.cx=Math.min(b.cx,N-1);b.cy=Math.min(b.cy,N-1);clearPic(b);
}
function clearPic(b){
  const N=b.pz.N,pz=b.pz;b.st=new Uint8Array(N*N);b.filled=0;b.hearts=3;b.rd=new Uint8Array(N);b.cd=new Uint8Array(N);
  b.rev=false;b.revT=0;b.oops=0;b.mist=0;b.bi=0;b.prog=0;b.flash=-1;b.bt=1.5+Math.random()*1.5;
  // empty lines (clue 0) are done from the start
  for(let y=0;y<N;y++)if(!pz.rs[y]){b.rd[y]=1;for(let x=0;x<N;x++)b.st[y*N+x]=2}
  for(let x=0;x<N;x++)if(!pz.cs[x]){b.cd[x]=1;for(let y=0;y<N;y++)b.st[y*N+x]=2}
}
function lineCheck(b,i){
  const pz=b.pz,N=pz.N,x=i%N,y=i/N|0;let rc=0,cc=0,any=false;
  for(let k=0;k<N;k++){if(b.st[y*N+k]===1)rc++;if(b.st[k*N+x]===1)cc++}
  if(!b.rd[y]&&rc===pz.rs[y]){b.rd[y]=1;any=true;for(let k=0;k<N;k++)if(!b.st[y*N+k])b.st[y*N+k]=2}
  if(!b.cd[x]&&cc===pz.cs[x]){b.cd[x]=1;any=true;for(let k=0;k<N;k++)if(!b.st[k*N+x])b.st[k*N+x]=2}
  if(any&&b.kind==='me'&&b.filled<pz.total)sfx('line');
}
function solved(b){
  b.rev=true;b.revT=0;b.done++;
  if(mode==='solo'){SV.lv=b.k+1;SV.best=Math.max(SV.best,SV.lv+1);SV.tot++;if(!b.mist)SV.clean++;nnSave()}
  else if(b.done>=M.goal){b.fin=true;b.ft=Math.max(1,performance.now()-runAt);publish(true)}
  if(b.kind==='me'){sfx('solve');const v=b._v;if(v)burst(v.gx+v.N*v.s/2,v.gy+v.N*v.s/2,PAL[b.slot%4].b,26,320)}
}
function act(b,i,a){
  const s=b.st[i],pz=b.pz;
  if(a==='fill'){if(s!==0)return null;
    if(pz.sol[i]){b.st[i]=1;b.filled++;b.prog=b.filled/pz.total;if(b.kind==='me')sfx('pop');lineCheck(b,i);if(b.filled>=pz.total)solved(b);return'ok'}
    b.st[i]=2;b.hearts--;b.mist++;b.shake=.45;b.flash=i;b.flT=.7;
    if(b.kind==='me'){sfx('miss');const v=b._v;if(v)burst(v.gx+(i%pz.N+.5)*v.s,v.gy+((i/pz.N|0)+.5)*v.s,'#ff6f91',8,140)}
    if(b.hearts<=0){b.oops=NN_OOPS;if(b.kind==='me')sfx('reset')}
    return'miss'}
  if(a==='mark'){if(s!==0)return null;b.st[i]=2;if(b.kind==='me')sfx('mark');return'ok'}
  if(a==='clear'){if(s!==2)return null;b.st[i]=0;if(b.kind==='me')sfx('clear');return'ok'}
  return null;
}
function pickAct(b,i,mk){const s=b.st[i];return s===0?(mk?'mark':'fill'):s===2?'clear':null}
function canPlay(b){return!!b&&b.kind==='me'&&!!b.pz&&live()&&!b.rev&&b.oops<=0&&!b.fin}
function botStep(b,dt){
  b.bt-=dt;if(b.bt>0)return;const pz=b.pz,N=pz.N;
  b.bt=NN_BOT[N]/pz.total/b.skill*(.6+Math.random()*.8);
  if(Math.random()<.025){const em=[];for(let i=0;i<N*N;i++)if(!pz.sol[i]&&b.st[i]===0)em.push(i);if(em.length){act(b,em[rnd(em.length)],'fill');return}}
  while(b.bi<pz.ord.length&&b.st[pz.ord[b.bi]]===1)b.bi++;
  if(b.bi<pz.ord.length){const i=pz.ord[b.bi];b.cx=i%N;b.cy=i/N|0;act(b,i,'fill')}
}
function nnPadSync(){const b=Bd.get(localIds[0]);document.querySelectorAll('.pad button').forEach(el=>el.classList.toggle('sel',(el.dataset.a==='X')===!!(b&&b.mm)))}
function timeLeft(){return clamp(M.lim-(performance.now()-runAt)/1000,0,M.lim)}
const mmss=s=>{s=Math.ceil(s);return Math.floor(s/60)+':'+String(s%60).padStart(2,'0')};
function hitCell(x,y){for(const id of localIds){const b=Bd.get(id),v=b&&b._v;if(!v)continue;const cx_=Math.floor((x-v.gx)/v.s),cy_=Math.floor((y-v.gy)/v.s);if(cx_>=0&&cy_>=0&&cx_<v.N&&cy_<v.N)return{b,x:cx_,y:cy_}}return null}
function keyMove(b,a){const N=b.pz.N;if(a==='L')b.cx=(b.cx+N-1)%N;else if(a==='R')b.cx=(b.cx+1)%N;else if(a==='U')b.cy=(b.cy+N-1)%N;else b.cy=(b.cy+1)%N}
document.addEventListener('click',e=>{const t=e.target;if(t&&t.id==='nnreset'){SV.seed=0;SV.lv=0;nnSave();showOv('title')}});
cv.addEventListener('contextmenu',e=>e.preventDefault());

/* ---------- the game ---------- */
const GAME={
  dbg:{get B(){return Bd},genPz,makePz,solveGrid,lineSolve,get SV(){return SV},
    // every generated picture must be solved to the end by the line solver, from its clues only
    check(N,count,seed0){const t0=performance.now(),out={N,count,ok:0,fail:[],tweaked:0,maxTw:0,att:0,maxAtt:0,fill:0,gens:{}};
      for(let s=0;s<count;s++){const seed=(seed0||1000)+s*7919,k=s%20,pz=makePz(seed,k,N),res=solveGrid(N,pz.rows,pz.cols,null);
        let same=res.st===1;for(let i=0;same&&i<N*N;i++)if((res.g[i]===1)!==!!pz.sol[i])same=false;
        if(same)out.ok++;else out.fail.push(seed);
        if(pz.info.tw)out.tweaked++;out.maxTw=Math.max(out.maxTw,pz.info.tw);out.att+=pz.info.att;out.maxAtt=Math.max(out.maxAtt,pz.info.att);out.fill+=pz.total/(N*N);
        out.gens[pz.name]=(out.gens[pz.name]||0)+1}
      out.att=+(out.att/count).toFixed(2);out.fill=+(out.fill/count).toFixed(2);out.ms=Math.round(performance.now()-t0);return out},
    // DP line solver against brute force on random lines (including contradictions)
    lineTest(trials){let bad=0;const out=new Uint8Array(16);
      for(let t=0;t<trials;t++){const n=1+rnd(12),sol=[];for(let i=0;i<n;i++)sol.push(Math.random()<.55?1:0);
        const cl=t%5===4?runsOf(Array.from({length:n},()=>Math.random()<.5?1:0)):runsOf(sol),ln=new Uint8Array(n);
        for(let i=0;i<n;i++)ln[i]=Math.random()<.4?(sol[i]?1:2):0;
        const can=[];for(let m=0;m<1<<n;m++){const a=[];let ok=true;for(let i=0;i<n;i++){const v=m>>i&1;a.push(v);if(ln[i]&&(ln[i]===1)!==!!v)ok=false}
          if(ok&&String(runsOf(a))===String(cl))can.push(a)}
        const r=lineSolve(cl,ln,n,out);
        if(!can.length){if(r)bad++;continue}
        if(!r){bad++;continue}
        for(let i=0;i<n;i++){const all1=can.every(a=>a[i]),all0=can.every(a=>!a[i]),exp=all1?1:all0?2:0;if(out[i]!==exp){bad++;break}}}
      return{trials,bad}},
    solve(id){const b=Bd.get(id);if(!b||!b.pz||b.rev||b.fin)return false;const k0=b.kind;b.kind='x';for(let i=0;i<b.pz.N*b.pz.N;i++)if(b.pz.sol[i])act(b,i,'fill');b.kind=k0;return true},
    wrong(id){const b=Bd.get(id);if(!b||!b.pz)return-1;for(let i=0;i<b.pz.N*b.pz.N;i++)if(!b.pz.sol[i]&&b.st[i]===0){act(b,i,'fill');return i}return-1},
    setLim(s){M.lim=s}},
  max:4,goal:1,bots:true,local:true,minNet:2,endMs:2800,noRoundScore:true,
  get countMs(){return mode==='solo'?0:3000},
  fill(){return mode==='solo'?1:mode==='local'?2:4},
  blurb:'I numeri ai lati di ogni riga e colonna dicono quante caselle piene ci sono di fila. Riempi quelle giuste e scopri il disegno.',
  get soloLabel(){return SV.lv>0?'Continua dal livello '+(SV.lv+1):'Gioca da solo'},
  localLabel:'Due sullo stesso PC',netLabel:'Sfida in rete',
  get hint(){return'Invio per giocare · clic per riempire, tasto destro per la ✕'+(SV.lv>0?'<br><button class="lnk" id="nnreset">Ricomincia dal livello 1</button>':'')},
  pauseText:'Il disegno ti aspetta, le caselle non scappano.',
  mInit(){return{seed:1,goal:NN_GOAL,lim:NN_LIM}},
  reset(){Bd.clear();nnDrag=null;nnHold[0]=nnHold[1]=null},
  roundInit(){
    if(mode==='solo'){if(!SV.seed){SV.seed=1+rnd(2147483645);nnSave()}M.seed=SV.seed}
    else M.seed=1+rnd(2147483645);
    M.goal=NN_GOAL;M.lim=NN_LIM;
  },
  onRound(){
    Bd.clear();nnDrag=null;
    if(mode==='local')raceCap=capN(W/2,H-34);
    M.sl.forEach((id,i)=>{const b=newBoard(id,i);Bd.set(id,b);if(b.kind!=='remote'){if(mode==='solo')b.k=SV.lv;loadPic(b)}});
    nnPadSync();
  },
  director(now){
    if(mode==='solo')return null;
    if(mode==='net'&&!M.sl.some(id=>present(id)&&!id.startsWith('bot')))return{win:null,final:true,champ:'none'};
    const bs=M.sl.map(id=>Bd.get(id)).filter(b=>b&&present(b.id));
    const fin=bs.filter(b=>b.done>=M.goal&&b.ft>0).sort((a,b)=>a.ft-b.ft);
    if(fin.length)return{win:fin[0].id,final:true,champ:fin[0].id};
    if(now-runAt>=M.lim*1000){const sc=b=>b.done+Math.min(.999,b.prog);bs.sort((a,b)=>sc(b)-sc(a));
      const w=bs[0]&&(!bs[1]||sc(bs[0])>sc(bs[1]))?bs[0].id:null;return{win:w,final:true,champ:w||'none'}}
    return null;
  },
  update(dt,run){
    for(const b of Bd.values()){
      if(b.kind==='remote'||!b.pz)continue;
      if(b.shake>0)b.shake=Math.max(0,b.shake-dt);if(b.flT>0)b.flT-=dt;
      if(b.oops>0){b.oops-=dt;if(b.oops<=0)clearPic(b)}
      if(b.rev){b.revT+=dt;if(b.revT>=NN_REV&&!b.fin){b.k++;loadPic(b)}}
      if(b.kind==='bot'&&run&&!b.rev&&b.oops<=0&&!b.fin)botStep(b,dt);
    }
  },
  draw(g,t){
    g.fillStyle='rgba(255,255,255,.035)';for(let y=20;y<H;y+=40)for(let x=20+((y/40|0)%2)*20;x<W;x+=40){g.beginPath();g.arc(x,y,3,0,7);g.fill()}
    if(mode==='idle'||!Bd.size){drawDemo(g,t);return}
    if(mode==='solo'){const b=Bd.get(localIds[0]);if(b)drawView(g,b,0,0,W,H,t,true);return}
    if(mode==='local'){
      raceBar(g,0,0,W,34,[]);
      localIds.forEach((id,k)=>{const b=Bd.get(id);if(b)drawView(g,b,k*W/2,34,W/2,H-34,t,false)});
      g.fillStyle='#2b1846';g.fillRect(W/2-2,34,4,H-34);return;
    }
    const me=Bd.get(myId),others=M.sl.filter(id=>id!==myId).map(id=>Bd.get(id)).filter(Boolean);
    raceBar(g,0,0,W,40,others);
    if(me&&me.pz)drawView(g,me,0,40,W,H-40,t,false);
    else bigText(g,'Guardi la sfida: alla prossima giochi anche tu',W/2,H/2,Math.min(26,W/22),'#fff');
  },
  mine(){return[...Bd.values()].filter(b=>b.kind!=='remote').map(b=>({i:b.id,r:M.rd,d:b.done,p:Math.round(b.prog*1000),h:b.hearts,ft:Math.round(b.ft)}))},
  apply(e){
    const b=Bd.get(str(e.i,12));if(!b||b.kind!=='remote'||e.r!==M.rd)return;
    b.done=num(e.d,0,99,0)|0;b.prog=num(e.p,0,1000,0)/1000;b.hearts=num(e.h,0,3,3)|0;b.ft=num(e.ft,0,1e8,0);
  },
  // host hand-over: the new host takes the bots over from what the old host last published
  // (pictures done, progress, hearts, finish time); the old host lets them go back to remote
  hostChange(h){
    if(mode!=='net'||!['count','run','end'].includes(M.ph))return;
    M.sl.forEach((id,i)=>{if(!id.startsWith('bot'))return;let b=Bd.get(id);
      if(!h){if(b&&b.kind==='bot')b.kind='remote';return}
      if(!b){b=newBoard(id,i);Bd.set(id,b)}
      if(b.kind!=='remote')return;
      const done=b.done,prog=b.prog,hearts=b.hearts,ft=b.ft;b.kind='bot';
      if(done>=M.goal){b.k=Math.max(0,M.goal-1);loadPic(b);b.done=done;b.ft=ft||Math.max(1,performance.now()-runAt);b.fin=true;b.rev=true;b.revT=9;for(let j=0;j<b.pz.N*b.pz.N;j++)if(b.pz.sol[j])b.st[j]=1;b.filled=b.pz.total;b.prog=1;return}
      b.k=done;loadPic(b);b.done=done;
      // replay the solver order up to the progress it had reached (a picture still being revealed starts over clean)
      if(prog<.999){const n=Math.round(prog*b.pz.total);for(let j=0;j<b.pz.ord.length&&b.filled<n;j++){b.st[b.pz.ord[j]]=1;b.filled++;lineCheck(b,b.pz.ord[j])}b.prog=b.filled/b.pz.total}
      b.hearts=clamp(hearts,1,3);b.bt=.5+Math.random();
    });
  },
  adopt(m){M.seed=num(m.seed,1,2147483647,1)|0;M.goal=num(m.goal,1,10,NN_GOAL)|0;M.lim=num(m.lim,20,3600,NN_LIM)|0},
  scoreText(id){const b=Bd.get(id);if(mode==='solo')return b?'Liv. '+(b.k+1):'';return(b?Math.min(b.done,M.goal):0)+'/'+M.goal},
  roundLine(){
    if(mode==='solo'){const b=Bd.get(localIds[0]),lv=b?b.k+1:SV.lv+1;return'Record: livello '+Math.max(SV.best,lv)+' · quadri finiti '+SV.tot+' · senza errori '+SV.clean}
    if(mode==='idle'||!M.sl.length)return'';
    return'Primo a '+M.goal+' quadri · tempo '+mmss(M.ph==='run'||M.ph==='count'?timeLeft():0);
  },
  endText(){if(!M.win)return'Tempo scaduto: pareggio!';const b=Bd.get(M.win),me=localIds.includes(M.win)&&mode==='net';
    if(b&&b.done<M.goal)return me?'Tempo! Sei più avanti tu':'Tempo! '+nameOf(M.win)+' è più avanti';return me?'Hai vinto!':nameOf(M.win)+' vince!'},
  overText(){
    if(mode==='solo')return null;const w=M.champ;
    const t=w&&w!=='none'?(mode==='net'&&localIds.includes(w)?'Hai vinto!':'Vince '+nameOf(w)):'Pareggio';
    return[t,M.sl.map(id=>{const b=Bd.get(id);const d=b?Math.min(b.done,M.goal):0,pc=b&&d<M.goal&&b.prog>0?' e '+Math.round(b.prog*100)+'% del '+(d+1)+'°':'';return nameOf(id)+': '+d+(d===1?' quadro':' quadri')+pc}).join(' · ')];
  },
  key(e,down){
    const L=mode==='local',c=e.code;let a=null,p=0;
    if(L){const m1={KeyW:'U',KeyS:'D',KeyA:'L',KeyD:'R',Space:'F',KeyQ:'X',KeyE:'X',ShiftLeft:'X'},m2={ArrowUp:'U',ArrowDown:'D',ArrowLeft:'L',ArrowRight:'R',Enter:'F',NumpadEnter:'F',ShiftRight:'X',Slash:'X',Period:'X',Numpad0:'X'};
      if(m1[c]){a=m1[c];p=0}else if(m2[c]){a=m2[c];p=1}}
    else a={ArrowUp:'U',KeyW:'U',ArrowDown:'D',KeyS:'D',ArrowLeft:'L',KeyA:'L',ArrowRight:'R',KeyD:'R',Space:'F',Enter:'F',NumpadEnter:'F',KeyZ:'F',KeyX:'X',ShiftLeft:'X',ShiftRight:'X',KeyQ:'X'}[c]||null;
    if(!a)return false;
    const b=Bd.get(localIds[p]);if(!b||!b.pz)return true;
    if(!down){if(a==='F'||a==='X')nnHold[p]=null;return true}
    nnKbd=true;
    const N=b.pz.N;
    if('UDLR'.includes(a)){keyMove(b,a);const h=nnHold[p];if(h&&canPlay(b)&&act(b,b.cy*N+b.cx,h)==='miss')nnHold[p]=null;return true}
    if(e.repeat||!canPlay(b))return true;
    const i=b.cy*N+b.cx,ac_=pickAct(b,i,a==='X');nnHold[p]=ac_;
    if(ac_&&act(b,i,ac_)==='miss')nnHold[p]=null;
    return true;
  },
  blur(){nnHold[0]=nnHold[1]=null;nnDrag=null},
  pad(a,down){if(!down)return;const b=Bd.get(localIds[0]);if(!b)return;b.mm=a==='X';nnPadSync()},
  pointer(t,x,y,e){
    if(t==='pointerdown'){
      for(const id of localIds){const b=Bd.get(id),q=b&&b._pill;if(q&&x>=q.x&&x<=q.x+q.w&&y>=q.y&&y<=q.y+q.h){b.mm=x>=q.x+q.w/2;nnPadSync();sfx('mark');return}}
      const h=hitCell(x,y);if(!h||!canPlay(h.b))return;
      const b=h.b,i=h.y*b.pz.N+h.x,a=pickAct(b,i,e.button===2||b.mm);b.cx=h.x;b.cy=h.y;if(!a)return;
      nnDrag={b,a,x0:h.x,y0:h.y,lx:h.x,ly:h.y,ax:null};if(act(b,i,a)==='miss')nnDrag=null;
    }else if(t==='pointermove'){
      if(!nnDrag){if(e.pointerType==='mouse'){const h=hitCell(x,y);for(const id of localIds){const b=Bd.get(id);if(b){b.hx=h&&h.b===b?h.x:-1;b.hy=h&&h.b===b?h.y:-1}}}return}
      const d=nnDrag,b=d.b,v=b._v;if(!v||!canPlay(b)||v.N!==b.pz.N){nnDrag=null;return}
      let cx_=clamp(Math.floor((x-v.gx)/v.s),0,v.N-1),cy_=clamp(Math.floor((y-v.gy)/v.s),0,v.N-1);
      if(d.ax===null){if(cx_===d.x0&&cy_===d.y0)return;d.ax=Math.abs(cx_-d.x0)>=Math.abs(cy_-d.y0)?'h':'v'}
      if(d.ax==='h')cy_=d.y0;else cx_=d.x0;
      while(d.lx!==cx_||d.ly!==cy_){d.lx+=Math.sign(cx_-d.lx);d.ly+=Math.sign(cy_-d.ly);b.cx=d.lx;b.cy=d.ly;if(act(b,d.ly*v.N+d.lx,d.a)==='miss'){nnDrag=null;return}}
    }else nnDrag=null;
  },
  sfx(k){
    if(k==='pop')tone(620+Math.random()*120,.07,'triangle',.045,0,1.35);
    else if(k==='mark')tone(430,.05,'sine',.035,0,.8);
    else if(k==='clear')tone(320,.05,'sine',.03,0,1.2);
    else if(k==='miss'){tone(240,.24,'sine',.08,0,.5);tone(190,.2,'triangle',.04,.05,.7)}
    else if(k==='line'){tone(880,.08,'triangle',.035);tone(1175,.11,'triangle',.035,.06)}
    else if(k==='solve')[523,659,784,1047,1319].forEach((f,i)=>tone(f,.14,'triangle',.05,i*.07));
    else if(k==='reset')[392,330,262,196].forEach((f,i)=>tone(f,.18,'triangle',.05,i*.11));
  }
};

/* ---------- drawing ---------- */
function drawView(g,b,x,y,w,h,t,solo){
  const P=PAL[b.slot%4],pz=b.pz;if(!pz)return;
  // HUD: title on the left, fill/mark switch and hearts on the right
  const hy=y+24,hx=x+w-14;
  for(let i=0;i<3;i++){g.fillStyle=i<b.hearts?'#ff6f91':'rgba(255,246,251,.16)';heart(g,hx-8-(2-i)*22,hy+1,8)}
  const pw=152,ph=32,px=hx-66-12-pw,py=hy-ph/2;b._pill={x:px,y:py,w:pw,h:ph};
  rr(g,px,py,pw,ph,ph/2);g.fillStyle='#3d2563';g.fill();g.lineWidth=2;g.strokeStyle='#4a2e75';g.stroke();
  rr(g,px+(b.mm?pw/2:0)+2,py+2,pw/2-4,ph-4,ph/2-2);g.fillStyle='#ffd84a';g.fill();
  g.font='600 14px Fredoka,sans-serif';g.textAlign='center';g.textBaseline='middle';
  g.fillStyle=b.mm?'#e8d8ff':'#2b1846';g.fillText('■ Riempi',px+pw/4,py+ph/2+1);
  g.fillStyle=b.mm?'#2b1846':'#e8d8ff';g.fillText('✕ Segna',px+pw*3/4,py+ph/2+1);
  const tw=Math.max(40,px-x-22);g.textAlign='left';
  g.font='700 19px Fredoka,sans-serif';g.fillStyle=solo?'#fff6fb':P.b;
  g.fillText(fitTxt(g,solo?'Livello '+(b.k+1):nameOf(b.id)+(mode==='net'?' (tu)':''),tw),x+14,hy-8);
  g.font='600 13px Fredoka,sans-serif';g.fillStyle='#d9c8ff';
  g.fillText(pz.N+'×'+pz.N+(solo?'':' · quadri '+Math.min(b.done,M.goal)+' di '+M.goal),x+14,hy+11,tw);
  drawGrid(g,b,x,y+46,w,h-46,t);
}
function drawGrid(g,b,x,y,w,h,t){
  const pz=b.pz,N=pz.N,P=PAL[b.slot%4];
  const s=Math.min((w-24)/(N+pz.rowU+.7),(h-20)/(N+pz.colU+.7),54);
  const rw=pz.rowU*s,ch=pz.colU*s,tw=rw+N*s,th=ch+N*s;
  let ox=x+(w-tw)/2;const oy=y+(h-th)/2;
  if(b.shake>0&&!RM)ox+=Math.sin(t*70)*6*(b.shake/.45);
  const gx=ox+rw,gy=oy+ch,G=N*s,pd=Math.max(6,s*.3);b._v={gx,gy,s,N};
  g.save();
  g.fillStyle='rgba(20,8,40,.3)';rr(g,ox-pd,oy-pd+5,tw+pd*2,th+pd*2,18);g.fill();
  g.fillStyle='#e8d8ff';rr(g,ox-pd,oy-pd,tw+pd*2,th+pd*2,18);g.fill();
  const kb=nnKbd||mode==='local',cur=kb&&!b.rev&&!b.fin&&b.kind==='me',hx=cur?b.cx:b.hx,hy=cur?b.cy:b.hy;
  for(let i=0;i<N;i++){
    g.fillStyle=i===hy?'#fff0b0':i%2?'#f1e7ff':'#fbf7ff';g.fillRect(ox+3,gy+i*s,rw-6,s);
    g.fillStyle=i===hx?'#fff0b0':i%2?'#f1e7ff':'#fbf7ff';g.fillRect(gx+i*s,oy+3,s,ch-6);
  }
  g.fillStyle='#fff6fb';g.fillRect(gx,gy,G,G);
  if(hy>=0&&hx>=0&&!b.rev&&!b.fin){g.fillStyle='rgba(255,216,74,.17)';g.fillRect(gx,gy+hy*s,G,s);g.fillRect(gx+hx*s,gy,s,G)}
  // cells
  const ins=Math.max(1,s*.07);
  for(let i=0;i<N*N;i++){const v=b.st[i];if(!v&&!(b.flash===i&&b.flT>0))continue;
    const cx_=gx+(i%N)*s,cy_=gy+(i/N|0)*s;
    if(b.flash===i&&b.flT>0){g.fillStyle='rgba(255,92,122,'+Math.min(1,b.flT*1.4).toFixed(2)+')';g.fillRect(cx_,cy_,s,s)}
    if(v===1){rr(g,cx_+ins,cy_+ins,s-2*ins,s-2*ins,s*.24);g.fillStyle=P.d;g.fill();rr(g,cx_+ins,cy_+ins,s-2*ins,s-2*ins-s*.1,s*.24);g.fillStyle=P.b;g.fill();
      g.fillStyle='rgba(255,255,255,.45)';g.beginPath();g.ellipse(cx_+s*.33,cy_+s*.3,s*.12,s*.07,-.5,0,7);g.fill()}
    else if(v===2){g.strokeStyle='#b39ddb';g.lineWidth=Math.max(1.5,s*.08);g.lineCap='round';const a=s*.32;g.beginPath();g.moveTo(cx_+a,cy_+a);g.lineTo(cx_+s-a,cy_+s-a);g.moveTo(cx_+s-a,cy_+a);g.lineTo(cx_+a,cy_+s-a);g.stroke()}
  }
  // grid lines, every fifth one darker
  for(let i=0;i<=N;i++){const thick=i%5===0||i===N;g.strokeStyle=thick?'#a58fd6':'#e2d6f5';g.lineWidth=thick?2:1;
    g.beginPath();g.moveTo(gx+i*s,gy);g.lineTo(gx+i*s,gy+G);g.moveTo(gx,gy+i*s);g.lineTo(gx+G,gy+i*s);g.stroke()}
  // clues: a finished line goes dim
  const f=Math.max(9,s*.56);g.font=`600 ${f.toFixed(1)}px Fredoka,sans-serif`;g.textBaseline='middle';
  g.textAlign='right';
  for(let r_=0;r_<N;r_++){g.fillStyle=b.rd[r_]?'rgba(43,24,70,.26)':'#2b1846';let xr=gx-.3*s;const cl=pz.rows[r_],yy=gy+(r_+.53)*s;
    if(!cl.length)g.fillText('0',xr,yy);else for(let j=cl.length-1;j>=0;j--){const q=String(cl[j]);g.fillText(q,xr,yy);xr-=(q.length*.33+.3)*s}}
  g.textAlign='center';
  for(let c=0;c<N;c++){g.fillStyle=b.cd[c]?'rgba(43,24,70,.26)':'#2b1846';let yb=gy-.45*s;const cl=pz.cols[c],xx=gx+(c+.5)*s;
    if(!cl.length)g.fillText('0',xx,yb);else for(let j=cl.length-1;j>=0;j--){g.fillText(String(cl[j]),xx,yb);yb-=.62*s}}
  if(cur){g.strokeStyle='#ffb000';g.lineWidth=Math.max(2.5,s*.1);rr(g,gx+b.cx*s+1,gy+b.cy*s+1,s-2,s-2,s*.22);g.stroke()}
  // the picture appears in colour, in a diagonal wave
  if(b.rev||b.fin){const T=b.fin?9:b.revT;
    for(let i=0;i<N*N;i++){const X=i%N,Y=i/N|0,a=clamp((T-(X+Y)/(2*N)*.7)/.3,0,1);if(a<=0)continue;g.globalAlpha=a;
      const cx_=gx+X*s,cy_=gy+Y*s;
      if(!pz.sol[i]){g.fillStyle='#3d2563';g.fillRect(cx_,cy_,s+.6,s+.6);continue}
      const col=pz.pal[pz.col[i]]||'#ff8cc0';g.fillStyle=col;g.fillRect(cx_,cy_,s+.6,s+.6);
      if(Y===0||!pz.sol[i-N]){g.fillStyle=nnShade(col,.4);g.fillRect(cx_,cy_,s+.6,s*.18)}
      if(Y===N-1||!pz.sol[i+N]){g.fillStyle=nnShade(col,-.22);g.fillRect(cx_,cy_+s*.8,s+.6,s*.2)}}
    g.globalAlpha=clamp(T/.6,0,1)*.92;g.fillStyle='#e8d8ff';g.fillRect(ox,gy,rw-2,G);g.fillRect(gx,oy,G,ch-2);
    g.globalAlpha=1;
    if(T>.8){const al=clamp((T-.8)*3,0,1);g.globalAlpha=al;bigText(g,pz.name+'!',gx+G/2,Math.max(oy+ch/2,gy-ch/2),Math.max(18,Math.min(40,G/7)),'#ffd84a');
      if(b.fin)bigText(g,'Finito!',gx+G/2,gy+G+Math.min(pd+4,18),Math.max(16,Math.min(30,G/9)),'#6fe0b0');g.globalAlpha=1}
  }
  if(b.oops>0){g.fillStyle='rgba(43,24,70,.55)';g.fillRect(gx,gy,G,G);bigText(g,'Cuori finiti:',gx+G/2,gy+G/2-Math.min(22,G/12),Math.max(16,Math.min(30,G/10)),'#ff8cc0');bigText(g,'ricominci il quadro',gx+G/2,gy+G/2+Math.min(22,G/12),Math.max(15,Math.min(26,G/12)),'#fff')}
  g.restore();
}
function fitTxt(g,s,w){if(g.measureText(s).width<=w)return s;while(s.length>1&&g.measureText(s+'…').width>w)s=s.slice(0,-1);return s+'…'}
function raceBar(g,x,y,w,h,others){
  const run=M.ph==='run'||M.ph==='count',tl=run?timeLeft():0,txt='Primo a '+M.goal+' quadri · '+mmss(tl);
  g.textBaseline='middle';
  if(!others.length){g.font='600 16px Fredoka,sans-serif';g.textAlign='center';g.fillStyle=tl<30&&run?'#ff8cc0':'#e8d8ff';g.fillText(txt,x+w/2,y+h/2+2);return}
  const tmW=Math.min(110,Math.max(60,w*.16)),cw=(w-tmW-16)/Math.max(1,others.length);
  g.font='700 18px Fredoka,sans-serif';g.textAlign='right';g.fillStyle=tl<30&&run?'#ff8cc0':'#ffd84a';g.fillText(mmss(tl),x+w-12,y+h/2+2);
  others.forEach((o,k)=>{const P=PAL[o.slot%4],cx_=x+8+k*cw,cy_=y+6,bw=cw-8;
    rr(g,cx_,cy_,bw,h-10,10);g.fillStyle='rgba(43,24,70,.55)';g.fill();
    g.fillStyle=P.b;g.beginPath();g.arc(cx_+12,cy_+(h-10)/2,5,0,7);g.fill();
    g.font='600 13px Fredoka,sans-serif';g.textAlign='left';g.fillStyle='#fff6fb';g.fillText(fitTxt(g,nameOf(o.id),bw-64),cx_+22,cy_+10);
    g.textAlign='right';g.fillStyle='#ffd84a';g.fillText(Math.min(o.done,M.goal)+'/'+M.goal,cx_+bw-8,cy_+10);
    const bx=cx_+22,bwid=bw-30;rr(g,bx,cy_+h-21,bwid,5,2.5);g.fillStyle='rgba(255,255,255,.15)';g.fill();
    if(o.prog>0){rr(g,bx,cy_+h-21,Math.max(5,bwid*(o.fin||o.done>=M.goal?1:o.prog)),5,2.5);g.fillStyle=P.b;g.fill()}});
}
let nnDemo=null;
function drawDemo(g,t){
  const cyc=Math.floor(t/9),ph=t%9;
  if(!nnDemo||nnDemo.cyc!==cyc){const pz=genPz(4242+cyc*13,cyc%6,10);nnDemo={cyc,id:'demo',slot:cyc%4,kind:'demo',pz,st:new Uint8Array(100),rd:new Uint8Array(10),cd:new Uint8Array(10),k:0,done:0,hearts:3,mm:false,shake:0,flash:-1,flT:0,rev:false,revT:0,oops:0,fin:false,hx:-1,hy:-1}}
  const d=nnDemo,pz=d.pz,n=Math.min(pz.ord.length,Math.floor(ph/6*pz.ord.length));
  d.st.fill(0);for(let i=0;i<n;i++)d.st[pz.ord[i]]=1;
  for(let y=0;y<10;y++){let c=0;for(let x=0;x<10;x++)c+=d.st[y*10+x]===1;d.rd[y]=c===pz.rs[y]?1:0}
  for(let x=0;x<10;x++){let c=0;for(let y=0;y<10;y++)c+=d.st[y*10+x]===1;d.cd[x]=c===pz.cs[x]?1:0}
  d.rev=ph>6.1;d.revT=ph-6.1;
  drawGrid(g,d,20,20,W-40,H-40,t);
}
