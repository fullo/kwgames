/* ======================================================================================================
   KWRun: a side-scrolling run-and-shoot through a candy world. Mochi heroes in tiny bandanas run, jump over
   pits and pop gummy soldiers, cake-wall turrets and meringue drones with bubble shots in 8 directions.
   At the end of every level waits the big candy machine with three glowing cores. Endless: every level is
   stitched from hand-made chunks picked with a seed, and gets a bit harder.
   World: tile 32, 15 rows, y grows downwards, the ground top is row 12. The director (offline this browser,
   online the host) runs enemies, enemy bullets, pickups and level progress; every browser moves its own
   heroes, decides when they are hit, and sends position, aim and shots. The director resolves hits on enemies.
   ====================================================================================================== */
const TS=32,ROWS=15,GRW=12,WH=ROWS*TS,STEP=1/120,GRAV=1600,JV=600,RUN=160,FALL=720,HW=9,HH=26,DEATHY=WH+48,MINV=500,AWC=22,MACH=15;
// tiles: 0 air, 1 ground, 2 cake wall, 3 turret socket, 4 wafer (one-way), 5 bridge (one-way), 6 machine
const SOL=[0,1,1,1,0,0,1],ONE=[0,0,0,0,1,1,0],TCH={'#':1,W:2,T:3,'=':4,'-':5};
/* chunks, bottom-aligned (the last row is row 14). g gummy, s shooting gummy, d drone wave, c sugar crystal */
const CH=[
 {n:'prato',d:1,r:['........c...','...g.....g..','############','############','############']},
 {n:'fosso',d:1,r:['..........','.......g..','####...###','####...###','####...###']},
 {n:'gradini',d:1,r:['........g.....','......######..','...#########..','##############','##############','##############']},
 {n:'cialde',d:2,r:['.......c......','..............','...===..===...','......d.......','##..........##','##..........##','##..........##']},
 {n:'muro',d:2,r:['........g...','......TWWW..','....##WWWW..','############','############','############']},
 {n:'ponte',d:2,r:['..g.......g...','###--------###','###........###','###........###']},
 {n:'terrazza',d:2,r:['.....s....s.....','....========....','................','..g..........g..','################','################','################']},
 {n:'droni',d:2,r:['..d.....c.....','..........g...','##############','##############','##############']},
 {n:'pilastri',d:3,r:['.....g........','##...##...####','##...##...####','##...##...####']},
 {n:'torre',d:3,r:['......WWWW....','......TWWW....','...==.WWWW....','......WWWW....','......WWWW..s.','##############','##############','##############']},
 {n:'scalini',d:3,r:['..........c.....','......==........','............==..','..d==....==.....','##............##','##............##','##............##']},
 {n:'corsa',d:3,r:['................','..g..g...s...g..','################','################','################']},
 {n:'bunker',d:3,r:['.........TWW..','.........WWW..','....TW...WWW..','....WW...WWW..','##############','##############','##############']},
 {n:'ponte lungo',d:3,r:['....d...........','...g....s....g..','##------------##','##............##','##............##']},
];
const THEME=[{t:'#6fe0b0',h:'#d2f9e9'},{t:'#ff8cc0',h:'#ffd6ea'},{t:'#ffd84a',h:'#fff3bd'},{t:'#7cc8ff',h:'#d8efff'}];
const WP=[{n:'Bolle',cd:.2,sp:340,r:5,dm:1,life:.95,max:4,ang:[0]},{n:'Ventaglio',cd:.36,sp:320,r:4.5,dm:1,life:.8,max:15,ang:[-.32,-.16,0,.16,.32]},
  {n:'Raggio',cd:.34,sp:640,r:4,dm:3,life:.7,max:3,ang:[0],pierce:1},{n:'Raffica',cd:.085,sp:440,r:3.6,dm:1,life:.75,max:9,ang:[0]}];
const PTS=[100,200,300,150,50,1000],ECOL=['#ff6b8a','#ffa64a','#7cc8ff','#fff6fb','#d8efff','#ffd84a'];
const DIR=[[1,0],[.7071,.7071],[0,1],[-.7071,.7071],[-1,0],[-.7071,-.7071],[0,-1],[.7071,-.7071]];
const dirIdx=(dx,dy)=>((Math.round(Math.atan2(dy,dx)/(Math.PI/4))%8)+8)%8;
function rng(seed){let a=seed>>>0;return()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}}
function mix(a,b){let h=Math.imul(a^0x9e3779b9,0x85ebca6b)^Math.imul(b+0x632be5ab,0xc2b2ae35);h^=h>>>15;h=Math.imul(h,0x2c1b3c6d);h^=h>>>13;return(h>>>0)||1}
function hsh(a,b){return mix(a*7919+3,b)/4294967296}
/* ---- level: start strip, random chunks, a short run-up, the arena with the candy machine ---- */
function genLevel(seed,lv){
  const R=rng(seed),cols=[],sp=[],names=[];
  const put=(rows,w,start)=>{for(let c=0;c<w;c++){const col=new Uint8Array(ROWS);for(let r=0;r<rows.length;r++){const ch=rows[r][c],rr_=ROWS-rows.length+r;
      if(TCH[ch])col[rr_]=TCH[ch];
      else if(ch==='g'||ch==='s')sp.push({x:(start+c+.5)*TS,y:(rr_+1)*TS,t:ch==='g'?0:1});
      else if(ch==='d')sp.push({x:(start+c)*TS,y:0,t:3});
      else if(ch==='c')sp.push({x:(start+c+.5)*TS,y:(rr_+.5)*TS,t:4});
      if(ch==='T')sp.push({x:(start+c+.5)*TS,y:(rr_+.5)*TS,t:2})}
    cols.push(col)}};
  const flat=w=>{const r=['#'.repeat(w),'#'.repeat(w),'#'.repeat(w)];put(r,w,cols.length)};
  flat(14);
  const maxD=Math.min(3,1+Math.ceil(lv/2)),pool=CH.filter(c=>c.d<=maxD),n=Math.min(12,4+lv);let prev=-1;
  for(let i=0;i<n;i++){let k;do{k=Math.floor(R()*pool.length)}while(pool.length>1&&k===prev);
    // harder chunks show up more often in later levels
    if(lv>2&&pool[k].d<2&&R()<.4)continue;
    prev=k;const c=pool[k];names.push(c.n);
    const rows=c.r.map(s=>(lv>=3&&R()<.12*lv)?s.replace(/g/g,(m)=>R()<.35?'s':'g'):s);put(rows,rows[0].length,cols.length)}
  flat(6);
  const ax=cols.length;
  for(let c=0;c<AWC;c++){const col=new Uint8Array(ROWS);for(let r=GRW;r<ROWS;r++)col[r]=1;if(c>=MACH)for(let r=0;r<GRW;r++)col[r]=6;if((c>=3&&c<=6)||(c>=9&&c<=11))col[9]=4;cols.push(col)}
  const C=cols.length,g=new Uint8Array(C*ROWS);cols.forEach((col,c)=>g.set(col,c*ROWS));
  sp.sort((a,b)=>a.x-b.x);
  return{C,g,sp,ax:ax*TS,bf:(ax+MACH)*TS,lv,th:THEME[(lv-1)%THEME.length],names};
}
const LC={k:'',L:null};
function level(){const k=M.seed+':'+M.lv;if(LC.k!==k){LC.k=k;LC.L=genLevel(mix(M.seed,M.lv),M.lv)}return LC.L}
let LV=null;
function tl(c,r){if(c<0||c>=LV.C)return 1;if(r<0||r>=ROWS)return 0;return LV.g[c*ROWS+r]}
const solidPx=(x,y)=>SOL[tl(Math.floor(x/TS),Math.floor(y/TS))];
const standT=(c,r)=>SOL[tl(c,r)]||ONE[tl(c,r)];
function topAt(c){for(let r=1;r<ROWS;r++)if(standT(c,r)&&!SOL[tl(c,r-1)])return r*TS;return null}
/* ---- hero physics, fixed step. Used for the heroes, for the bot's look-ahead and for the tests ---- */
function overlapSolid(x,y){const c0=Math.floor((x-HW+.01)/TS),c1=Math.floor((x+HW-.01)/TS),r0=Math.floor((y-HH+.01)/TS),r1=Math.floor((y-.01)/TS);
  for(let c=c0;c<=c1;c++)for(let r=r0;r<=r1;r++)if(SOL[tl(c,r)])return true;return false}
function onOneWay(h){const r=Math.floor((h.y+1)/TS),c0=Math.floor((h.x-HW+.01)/TS),c1=Math.floor((h.x+HW-.01)/TS);let one=false;
  for(let c=c0;c<=c1;c++){if(SOL[tl(c,r)])return false;if(ONE[tl(c,r)])one=true}return one}
function phys(h,c,lw){
  const want=(c.R?1:0)-(c.L?1:0);
  h.vx=want*RUN;if(want)h.f=want;
  if(c.JP){if(c.D&&h.g&&onOneWay(h)){h.dr=.3;h.jb=0}else h.jb=.1}
  if(h.jb>0&&(h.g||h.co>0)){h.vy=-JV;h.g=false;h.co=0;h.jb=0;h.jmp=1}else h.jb=Math.max(0,h.jb-STEP);
  if(!c.J&&h.vy<-200)h.vy+=GRAV*1.2*STEP;
  h.vy=Math.min(FALL,h.vy+GRAV*STEP);if(h.dr>0)h.dr-=STEP;
  // horizontal
  let nx=clamp(h.x+h.vx*STEP,lw+HW,LV.C*TS-HW);
  if(nx>h.x){const cc=Math.floor((nx+HW)/TS);if(colHit(cc,h.y))nx=cc*TS-HW-.001}
  else if(nx<h.x){const cc=Math.floor((nx-HW)/TS);if(colHit(cc,h.y))nx=(cc+1)*TS+HW+.001}
  h.x=nx;
  if(overlapSolid(h.x,h.y)){let y=Math.floor(h.y/TS)*TS;for(let i=0;i<ROWS&&overlapSolid(h.x,y);i++)y-=TS;h.y=y;h.vy=0}
  // vertical
  const py=h.y,wasG=h.g;let ny=py+h.vy*STEP;h.g=false;
  const c0=Math.floor((h.x-HW+.01)/TS),c1=Math.floor((h.x+HW-.01)/TS);
  if(h.vy>=0){const r=Math.floor(ny/TS);
    if(py<=r*TS+.01){for(let cc=c0;cc<=c1;cc++){const t=tl(cc,r);if(SOL[t]||(ONE[t]&&h.dr<=0)){ny=r*TS;h.vy=0;h.g=true;break}}}}
  else{const r=Math.floor((ny-HH)/TS);for(let cc=c0;cc<=c1;cc++)if(SOL[tl(cc,r)]){ny=(r+1)*TS+HH;h.vy=0;break}}
  h.y=ny;
  if(wasG&&!h.g&&h.vy>=0)h.co=.08;else h.co=Math.max(0,h.co-STEP);
}
function colHit(cc,y){const r0=Math.floor((y-HH+.01)/TS),r1=Math.floor((y-.01)/TS);for(let r=r0;r<=r1;r++)if(SOL[tl(cc,r)])return true;return false}
const pclone=h=>({x:h.x,y:h.y,vx:h.vx,vy:h.vy,g:h.g,co:h.co,jb:h.jb,dr:h.dr,f:h.f});
/* the bot looks ahead with the real physics: run, or the jump (length and steering) that lands farthest on safe ground */
function tryPlan(h,p,lw){const c=pclone(h);
  for(let k=0;k<260;k++){phys(c,{R:p.d>0&&k<p.rk,L:p.d<0&&k<p.rk,J:k<p.jk,JP:k===0&&p.jk>0},lw);if(c.y>DEATHY)return null;if(k>3&&c.g)return{x:c.x,y:c.y}}
  return null}
const JKS=[0,12,22,36,80],RKS=[260,70,46,28,12,0];
function choosePlan(h,d,lw){let best=null,bp=4;
  for(const jk of JKS)for(const rk of RKS){if(jk===0&&rk<260)continue;
    const r=tryPlan(h,{d,jk,rk},lw);if(!r)continue;const prog=(r.x-h.x)*d;if(prog>bp+.5){bp=prog;best={d,jk,rk}}}
  if(best)return best;
  // no way forward from here: climb to the highest ledge in reach, either side, and look again from there
  let by=h.y-8;
  for(const dd of[d,-d])for(const jk of JKS)for(const rk of RKS){if(!jk)continue;const r=tryPlan(h,{d:dd,jk,rk},lw);if(r&&r.y<by-.5){by=r.y;best={d:dd,jk,rk}}}
  return best}
function botCtl(h,lw){
  const B=h.bt||(h.bt={plan:null,wait:0}),c={L:0,R:0,J:0,JP:0,D:0};
  if(B.plan){const p=B.plan;if((p.k>4&&h.g)||p.k>300)B.plan=null;else{c.R=p.d>0&&p.k<p.rk;c.L=p.d<0&&p.k<p.rk;c.J=p.k<p.jk;c.JP=p.k===0&&p.jk>0;p.k++;return c}}
  if(!h.g)return c;
  if(h.dodge){h.dodge=0;const p={d:h.f,jk:30,rk:0};if(tryPlan(h,p,lw)){B.plan=Object.assign(p,{k:0});return botCtl(h,lw)}}
  const gx=h.goal;if(gx==null||Math.abs(gx-h.x)<6)return c;
  const d=gx>h.x?1:-1;B.wait-=STEP;
  const one=pclone(h);phys(one,{R:d>0,L:d<0},lw);
  if(one.g&&Math.abs(one.x-h.x)>.3){c.R=d>0;c.L=d<0;return c}
  if(B.wait>0)return c;
  const best=choosePlan(h,d,lw);if(best){B.plan=Object.assign(best,{k:0});return botCtl(h,lw)}
  B.wait=.25;return c;
}
/* ---- state of this browser ---- */
const HE=new Map();     // heroes moved here: local players, and bots on the director
const RV=new Map();     // heroes moved elsewhere (online)
let WS=null;            // director: enemies, bullets, pickups, hero shots
let VIS=[];             // other browsers: hero shots to draw (own and remote)
const MI={en:[],eb:[],pk:[],em:new Map(),bm:new Map(),km:new Map()}; // other browsers: mirror of the director's world
const CF=[],PT=[];       // confetti and floating texts, world coordinates
const IN=[{L:0,R:0,U:0,D:0,J:0,F:0},{L:0,R:0,U:0,D:0,J:0,F:0}];
const cam={x:0,s:1,oy:0,vw:640};
let lastSeq={},lastN=-1,pubN=0,buddy=!!store.get('kwrun-buddy',false),best=store.get('kwrun-best',{sc:0,lv:0})||{sc:0,lv:0},doneSeen=0,sndT=0,tipT=0;
function freshWS(){return{rd:M.rd,mt:M.mt,t:0,en:[],eb:[],pk:[],shots:[],nid:1,amb:4,bt:{lob:2.5,spr:1.5,hat:3.5}}}
function ensureWS(){if(!WS||WS.rd!==M.rd||WS.mt!==M.mt){WS=freshWS();
  // a new host takes over from the last published state
  for(const a of M.E||[]){const t=a[1],e=Object.assign(newEnemy(t,a[2],a[3]),{i:a[0],hp:a[4],a:a[5],f:a[6],dead:a[7]?.2:0});
    e.mx=t===5?10+4*lvMul():t===2?4+Math.floor(lvMul()/3):e.hp;if(t===3)e.vx=-(85+5*lvMul());if(t===5)e.k=a[3]<220?0:a[3]<320?1:2;
    // a mirrored drone keeps its swing around where it is now
    if(t===3){e.hy=a[3];e.ph=-WS.t*2.4}WS.en.push(e)}
  for(const a of M.B||[])WS.eb.push({i:a[0],x:a[1],y:a[2],vx:a[3],vy:a[4],k:a[5],life:6});
  for(const a of M.K||[])WS.pk.push({i:a[0],k:a[1],x:a[2],y:a[3],vy:0,life:12});
  WS.nid=Math.max(1,num(M.nid,1,1e9,1)|0)}}
function newHero(id,slot,kind){return{id,slot,kind,x:72+slot*30,y:GRW*TS,vx:0,vy:0,g:true,co:0,jb:0,dr:0,jh:0,f:1,a:0,cr:0,w:0,l:3,o:0,dead:0,iv:0,cd:0,acc:0,seq:0,ev:[],got:[],bt:null,goal:null,bc:{},inv:0,jmp:0,hits:0,falls:0}}
const lvMul=()=>Math.min(10,M.lv||1);
const bspd=()=>Math.min(190,105+7*lvMul());
/* ---- heroes ---- */
function heroOf(id){return HE.get(id)||RV.get(id)||null}
function heroOut(id){const h=heroOf(id);return!!(h&&h.o)}
function aliveHeroes(){const out=[];for(const h of HE.values())if(!h.o&&h.dead<=0)out.push(h);
  if(mode==='net')for(const[id,v]of RV)if(!v.o&&!v.d&&present(id)&&M.sl.includes(id))out.push(v);return out}
function frontX(humans){let fx=-1;for(const h of aliveHeroes()){if(humans&&String(h.id).startsWith('bot'))continue;fx=Math.max(fx,h.x)}return fx}
const arenaL=()=>LV.ax+Math.max(0,704-cam.vw);
function leftWall(h){if(M.ba)return h&&h.kind==='me'||mode!=='net'?arenaL():LV.ax;if(mode==='net')return h&&h.kind==='me'?Math.max(M.lw,cam.x):M.lw;return cam.x}
function aimOf(h,c){
  const ax=(c.R?1:0)-(c.L?1:0),ay=(c.D?1:0)-(c.U?1:0);
  h.cr=h.g&&c.D&&!ax?1:0;
  if(h.g&&!ax){if(ay>0)return h.f>0?0:4;if(ay<0)return 6}
  if(!ax&&!ay)return h.f>0?0:4;
  return dirIdx(ax,ay);
}
function muzzle(h,a){const d=DIR[a],by=h.cr?h.y-9:h.y-17;return[h.x+d[0]*13,by+d[1]*11]}
function shotList(){return director()?(WS?WS.shots:[]):VIS}
function fire(h){
  const w=WP[h.w]||WP[0],L=shotList();let n=0;for(const s of L)if(s.o===h.id)n++;
  if(n>=w.max)return;
  const[ox,oy]=muzzle(h,h.a);h.cd=w.cd;h.seq++;
  spawnShots(L,h.id,ox,oy,h.a,h.w,0);
  if(mode==='net'){h.ev.push([h.seq,Math.round(ox),Math.round(oy),h.a,h.w,performance.now()]);if(h.ev.length>10)h.ev.shift()}
  if(h.kind==='me'){const k=h.w===2?'laser':'shot';if(performance.now()-sndT>70){sndT=performance.now();sfx(k)}}
}
function spawnShots(L,o,ox,oy,a,wi,age){const w=WP[wi]||WP[0],base=a*Math.PI/4;
  for(const da of w.ang){const an=base+da,vx=Math.cos(an)*w.sp,vy=Math.sin(an)*w.sp;
    L.push({o,x:ox+vx*age,y:oy+vy*age,vx,vy,w:wi,r:w.r,dm:w.dm,life:w.life-age,pierce:!!w.pierce,hit:[]})}}
function killHero(h,why){
  if(h.inv){h.hits++;if(why==='fall'){h.falls++;respawn(h)}else h.iv=.6;return}
  h.dead=1.1;h.dbgD=(h.dbgD||0)+1;if(h.kind!=='bot')h.l--;h.w=0;h.bt=null;
  confetti(h.x,h.y-13,[PAL[h.slot%4].b,PAL[h.slot%4].l,'#fff6fb'],22);
  if(h.kind==='me')sfx('hurt');
}
function respawnX(h){
  const lw=leftWall(h);let base;
  if(M.ba)base=lw+60+h.slot*24;else{const fx=frontX(true);base=Math.max(lw+70+h.slot*20,(fx>0?fx-120:lw+70))}
  base=Math.min(base,LV.C*TS-80);
  for(let k=0;k<16;k++){const c=Math.floor(base/TS)+k;const tp=topAt(c);if(tp!=null&&tl(c,Math.floor(tp/TS))!==6&&!SOL[tl(c,0)])return(c+.5)*TS}
  return base;
}
function respawn(h){h.x=respawnX(h);h.y=-20;h.vx=0;h.vy=0;h.g=false;h.dead=0;h.iv=2.4;h.bt=null;h.acc=0}
function heroBox(h){return[h.x-HW+2,h.y-(h.cr?12:HH-2),h.x+HW-2,h.y-1]}
function circRect(x,y,r,b){const nx=clamp(x,b[0],b[2]),ny=clamp(y,b[1],b[3]);return(x-nx)**2+(y-ny)**2<r*r}
function ecent(e){switch(e.t){case 0:case 1:return[e.x,e.y-13,12];case 2:return[e.x,e.y,15];case 3:case 4:return[e.x,e.y,13];default:return[e.x,e.y,17]}}
function wEn(){return director()?(WS?WS.en:[]):MI.en}
function wEb(){return director()?(WS?WS.eb:[]):MI.eb}
function wPk(){return director()?(WS?WS.pk:[]):MI.pk}
function hazards(h){
  if(h.dead>0||h.o||h.iv>0||M.done)return;
  const b=heroBox(h);
  for(const q of wEb())if(circRect(q.x,q.y,q.k?6:4.5,b)){if(director()&&!h.inv)q.life=0;killHero(h,'shot');return}
  for(const e of wEn()){if(e.dead||(e.t!==0&&e.t!==1&&e.t!==3))continue;const[x,y,r]=ecent(e);if(circRect(x,y,r-3,b)){killHero(h,'touch');return}}
}
function pickups(h){
  if(h.dead>0||h.o)return;const b=heroBox(h),L=wPk();
  for(let i=L.length-1;i>=0;i--){const p=L[i];if(!circRect(p.x,p.y-10,13,b))continue;
    if(p.k===4)h.l=Math.min(5,h.l+1);else h.w=p.k;
    PT.push({x:p.x,y:p.y-30,s:p.k===4?'+1 vita':WP[p.k].n+'!',life:1.4,col:'#ffd84a'});
    if(h.kind==='me')sfx('pick');
    if(director())L.splice(i,1);else{h.got.push([p.i,performance.now()]);L.splice(i,1);MI.km.delete(p.i)}}
}
function stepHero(h,dt,c){
  if(h.o)return;
  if(h.dead>0){h.dead-=dt;if(h.dead<=0){if(h.l<=0&&h.kind!=='bot'){h.o=1;h.dead=0}else respawn(h)}return}
  h.iv=Math.max(0,h.iv-dt);h.cd-=dt;h.acc+=dt;let n=0;
  const lw=leftWall(h);
  while(h.acc>=STEP&&n<14){h.acc-=STEP;n++;
    let ci=c;if(h.kind==='bot')ci=botCtl(h,lw);else{ci={L:c.L,R:c.R,D:c.D,J:c.J,JP:c.J&&!h.jh};h.jh=c.J}
    phys(h,ci,lw);
    if(h.jmp){h.jmp=0;if(h.kind==='me')sfx('jump')}
    if(h.y>DEATHY){killHero(h,'fall');return}}
  if(h.acc>STEP*14)h.acc=0;
  const cc=h.kind==='bot'?h.bc:c;
  if(h.kind==='bot'){h.cr=0;h.a=h.ba||0}else h.a=aimOf(h,cc);
  if(cc.F&&h.cd<=0&&!M.done)fire(h);
  hazards(h);pickups(h);
}
/* bot buddy (and the test runner): follow the front human, or run right; shoot what is near; at the machine, stand where the diagonal reaches a core */
function botThink(h){
  if(h.o||h.dead>0)return;
  const lead=h.lead,fh=frontX(true);
  let goal=null;
  if(lead)goal=LV.C*TS;
  else if(fh>0){if(h.x<fh-110)goal=fh-50;else if(h.x>fh+70)goal=fh+10}
  let tgt=null,ta=0;
  if(M.ba&&!M.done){const cores=wEn().filter(e=>e.t===5&&!e.dead).sort((a,b)=>b.y-a.y);
    if(cores.length){const k=cores[0],y=h.g?h.y:GRW*TS;
      if(k.y>330){goal=LV.bf-200-h.slot*30;ta=0}else{goal=k.x+k.y-368.4;ta=7}
      if(Math.abs(h.x-goal)<10&&h.g){tgt=k}}}
  if(!tgt){let bd=1e9;for(const e of wEn()){if(e.dead||e.t===5)continue;const[x,y]=ecent(e),dx=x-h.x,dy=y-(h.y-17);
      if(Math.abs(dx)>380||Math.abs(dy)>220)continue;const dd=Math.abs(dx)+Math.abs(dy)*1.5-(Math.sign(dx)===h.f?60:0);if(dd<bd){bd=dd;tgt=e}}
    if(tgt){const[x,y]=ecent(tgt);ta=dirIdx(x-h.x,y-(h.y-17));if(ta===2&&h.g)ta=h.f>0?1:3;if(ta===6&&!h.g)ta=h.f>0?7:5}}
  h.goal=goal;h.ba=tgt?ta:(h.f>0?0:4);h.bc={F:!!tgt};
  h.dodge=0;if(h.g&&!h.inv)for(const b of wEb()){const dx=b.x-h.x,dy=b.y-(h.y-13);if(Math.abs(dy)<18&&Math.abs(dx)<70&&dx*b.vx<0){h.dodge=1;break}}
}
/* ---- enemies (director) ---- */
function newEnemy(t,x,y){return{i:0,t,x,y,hx:x,hy:y,vx:0,vy:0,hp:[1,2,4,2,2,14][t]||1,a:4,f:-1,cd:1.2+Math.random()*.8,st:0,g:t<2?1:0,dead:0,fl:0,sh:0,ph:Math.random()*6.28,tt:0}}
function addEnemy(t,x,y,o){const e=Object.assign(newEnemy(t,x,y),o||{});e.i=WS.nid++;
  if(t===2)e.hp=4+Math.floor(lvMul()/3);if(t===5)e.hp=10+4*lvMul();e.mx=e.hp;WS.en.push(e);return e}
function spawnFrom(s,reach){
  if(s.t===3){const n=lvMul()>2?3:2;for(let k=0;k<n;k++)addEnemy(3,reach+60+k*80,120+((k%2)?70:10)+(lvMul()>4?k*12:0),{vx:-(85+5*lvMul())});return}
  addEnemy(s.t,s.x,s.y,{g:s.t<2?0:0});
}
function heroTarget(x,y){let b=null,bd=1e9;for(const h of aliveHeroes()){const d=Math.abs(h.x-x)+Math.abs(h.y-14-y)*.5;if(d<bd){bd=d;b=h}}return b}
function fireE(x,y,vx,vy,k){WS.eb.push({i:WS.nid++,x,y,vx,vy,k:k||0,life:7})}
function stepEnemy(e,dt){
  if(e.dead>0){e.dead-=dt;return}
  e.fl=Math.max(0,e.fl-dt);const lv=lvMul(),bs=bspd();
  if(e.t<=1){
    if(!e.g){e.vy=Math.min(FALL,e.vy+GRAV*dt);const ny=e.y+e.vy*dt,r=Math.floor(ny/TS),c=Math.floor(e.x/TS);
      if(e.vy>0&&e.y<=r*TS+.5&&standT(c,r)){e.y=r*TS;e.vy=0;e.g=1}else e.y=ny;if(e.y>DEATHY)e.gone=1;return}
    e.st=Math.max(0,e.st-dt);
    if(e.t===1){e.cd-=dt;const h=heroTarget(e.x,e.y-14);
      if(h&&Math.abs(h.x-e.x)<380&&Math.abs(h.y-e.y)<100&&e.cd<=0){e.f=h.x<e.x?-1:1;fireE(e.x+e.f*14,e.y-18,e.f*bs,0,0);e.cd=Math.max(1.5,3.2-.2*lv);e.st=.7}}
    if(e.st<=0){const sp=(e.t===1?40:52)+5*Math.min(8,lv),nx=e.x+e.f*sp*dt,c=Math.floor((nx+e.f*9)/TS);
      const wall=SOL[tl(c,Math.floor((e.y-4)/TS))]||SOL[tl(c,Math.floor((e.y-24)/TS))],ledge=!standT(c,Math.floor((e.y+2)/TS));
      if(wall||ledge||(M.ba&&nx<LV.ax+8))e.f=-e.f;else e.x=nx}
    return}
  if(e.t===2){e.cd-=dt;e.tt-=dt;const h=heroTarget(e.x,e.y);if(!h)return;
    let want=dirIdx(h.x-e.x,h.y-14-e.y);if(want===0)want=h.y-14>e.y?2:6;else if(want===1)want=2;else if(want===7)want=6;
    if(e.tt<=0&&e.a!==want){e.a+=Math.sign(want-e.a);e.tt=.3}
    if(e.a===want&&e.cd<=0&&Math.abs(h.x-e.x)<460){const d=DIR[e.a];fireE(e.x+d[0]*19,e.y+d[1]*19,d[0]*bs,d[1]*bs,0);e.cd=Math.max(1.3,2.8-.2*lv)}
    return}
  if(e.t===3){e.x+=e.vx*dt;e.y=e.hy+Math.sin(WS.t*2.4+e.ph)*24;
    if(!e.sh){const h=heroTarget(e.x,e.y);if(h&&Math.abs(h.x-e.x)<170&&h.x<e.x+40){const dx=h.x-e.x,dy=h.y-14-e.y,l=Math.hypot(dx,dy)||1;fireE(e.x,e.y+10,dx/l*bs,dy/l*bs,0);e.sh=1}}
    if(e.x<M.lw-80)e.gone=1;return}
  if(e.t===4){e.y=e.hy+Math.sin(WS.t*2+e.ph)*5;return}
}
function hitEnemy(e,dm,o){e.hp-=dm;e.fl=.12;if(e.hp<=0)killEnemy(e,o,true)}
function killEnemy(e,o,score){
  e.dead=.3;e.hp=0;const[x,y]=ecent(e);
  confetti(x,y,[ECOL[e.t],'#ff8cc0','#6fe0b0','#ffd84a','#7cc8ff'],e.t===5?40:18);
  if(score){const p=PTS[e.t]||100;M.ts+=p;if(o&&M.sl.includes(o))M.pt[o]=(M.pt[o]||0)+p;PT.push({x,y:y-18,s:'+'+p,life:1,col:'#fff6fb'})}
  sfx(e.t===5?'core':'pop');
  if(e.t===4&&score){const r=Math.random(),k=r<.12?4:1+Math.floor(Math.random()*3);WS.pk.push({i:WS.nid++,k,x:e.x,y:e.y,vy:-200,life:14})}
  if(e.t===5&&!WS.en.some(q=>q.t===5&&!q.dead)){M.done=1;M.dn=2.6;M.ts+=3000;
    for(const q of WS.en)if(!q.dead){q.dead=.3;const[a,b]=ecent(q);confetti(a,b,[ECOL[q.t],'#fff6fb'],10)}
    for(const b of WS.eb)confetti(b.x,b.y,['#ff5c9a'],3);WS.eb.length=0;bossPop()}
}
function bossPop(){for(let i=0;i<6;i++)confetti(LV.bf+40+Math.random()*160,80+Math.random()*280,['#ff8cc0','#ffd84a','#6fe0b0','#7cc8ff','#fff6fb'],22);sfx('boss')}
function initBoss(){const x=LV.bf-2;[176,272,368].forEach((y,k)=>addEnemy(5,x,y,{k}))}
function stepBoss(dt){
  const B=WS.bt,lv=lvMul(),bs=bspd(),cores=WS.en.filter(e=>e.t===5&&!e.dead),has=k=>cores.some(e=>e.k===k);
  const h=heroTarget(LV.bf-100,300);if(!h)return;
  B.lob-=dt;B.spr-=dt;B.hat-=dt;
  if(has(0)&&B.lob<=0){B.lob=Math.max(1.6,3.4-.2*lv);const n=lv>=3?2:1;
    for(let i=0;i<n;i++){const x0=LV.bf+30,y0=108,T=1.25+i*.3,tx=h.x+(i?-50:0);fireE(x0,y0,(tx-x0)/T,(GRW*TS-8-y0-.5*500*T*T)/T,1)}}
  if(has(1)&&B.spr<=0){B.spr=Math.max(1.4,2.8-.15*lv);const x0=LV.bf-14,y0=272,an=Math.atan2(h.y-14-y0,h.x-x0);
    for(const da of[-.28,0,.28])fireE(x0,y0,Math.cos(an+da)*bs,Math.sin(an+da)*bs,0)}
  if(has(2)&&B.hat<=0){B.hat=Math.max(3,6-.4*lv);if(WS.en.filter(e=>e.t<=1&&!e.dead).length<3)addEnemy(0,LV.bf-22,GRW*TS,{g:1,f:-1})}
}
function stepShots(L,dt,real,en){
  for(let i=L.length-1;i>=0;i--){const s=L[i];s.life-=dt;let gone=s.life<=0;
    const n=Math.max(1,Math.ceil(Math.hypot(s.vx,s.vy)*dt/8));
    for(let k=0;k<n&&!gone;k++){s.x+=s.vx*dt/n;s.y+=s.vy*dt/n;
      for(const e of en){if(e.dead||s.hit.includes(e.i))continue;const[x,y,r]=ecent(e);
        if((x-s.x)**2+(y-s.y)**2<(r+s.r)**2){if(real)hitEnemy(e,s.dm,s.o);else e.fl=.1;if(s.pierce)s.hit.push(e.i);else{gone=true;break}}}
      if(!gone&&solidPx(s.x,s.y)){gone=true;CF.push({x:s.x,y:s.y,vx:0,vy:-20,life:.3,col:'#fff6fb',rot:0,vr:0,sz:3,ring:1})}}
    if(gone||s.y<-60||s.y>WH+40)L.splice(i,1)}
}
function simWorld(dt){
  const W_=WS;W_.t+=dt;const lv=lvMul();
  const fx=frontX(false);
  if(!M.ba){if(mode==='net'){if(fx>0)M.lw=Math.max(M.lw,fx-600)}else M.lw=cam.x;
    if(fx>LV.ax+3*TS){M.ba=1;M.lw=LV.ax;initBoss()}}
  const reach=fx+(mode==='net'?560:Math.max(520,cam.vw*.6+40));
  while(fx>0&&M.nx<LV.sp.length&&LV.sp[M.nx].x<reach){spawnFrom(LV.sp[M.nx],reach);M.nx++}
  if(!M.ba&&fx>0){W_.amb-=dt;if(W_.amb<=0){W_.amb=Math.max(2.2,6.5-.6*lv)+Math.random();
    const live_=W_.en.filter(e=>!e.dead&&e.t<=1).length;const c=Math.floor((reach-20)/TS),tp=topAt(c);
    if(live_<6&&tp!=null&&reach<LV.ax-2*TS&&!SOL[tl(c,0)])addEnemy(lv>=4&&Math.random()<.25?1:0,(c+.5)*TS,tp,{g:1,f:-1})}}
  for(const e of W_.en)stepEnemy(e,dt);
  if(M.ba&&!M.done)stepBoss(dt);
  if(M.done)M.dn-=dt;
  for(let i=W_.eb.length-1;i>=0;i--){const b=W_.eb[i];b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.k)b.vy+=500*dt;b.life-=dt;
    if(b.life<=0||solidPx(b.x,b.y)||b.x<M.lw-120||b.y>WH+20||b.y<-200){if(b.life>0&&b.y<WH)confetti(b.x,b.y,['#ff5c9a','#fff6fb'],4);W_.eb.splice(i,1)}}
  for(let i=W_.pk.length-1;i>=0;i--){const p=W_.pk[i];p.life-=dt;const c=Math.floor(p.x/TS);
    if(p.vy!==0||!standT(c,Math.floor((p.y+1)/TS))){p.vy=Math.min(500,p.vy+GRAV*.6*dt);const ny=p.y+p.vy*dt,r=Math.floor(ny/TS);if(p.vy>0&&p.y<=r*TS+.5&&standT(c,r)){p.y=r*TS;p.vy=0}else p.y=ny}
    if(p.life<=0||p.y>WH+20||p.x<M.lw-60)W_.pk.splice(i,1)}
  stepShots(W_.shots,dt,true,W_.en);
  for(let i=W_.en.length-1;i>=0;i--){const e=W_.en[i];if(e.gone||(e.dead<=0&&e.hp<=0)||(e.t!==5&&e.x<M.lw-110))W_.en.splice(i,1)}
}
/* ---- other browsers: mirror the director's world ---- */
function syncMirror(){
  const seen=new Set();
  for(const a of M.E){const id=a[0];seen.add(id);let e=MI.em.get(id);
    if(!e){e={i:id,t:a[1],x:a[2],y:a[3],tx:a[2],ty:a[3],hp:a[4],a:a[5],f:a[6],dead:a[7],fl:0,popped:0,hy:a[3]};MI.em.set(id,e)}
    else{if(a[4]<e.hp)e.fl=.12;e.tx=a[2];e.ty=a[3];e.hp=a[4];e.a=a[5];e.f=a[6];e.dead=a[7]}
    if(e.dead&&!e.popped){e.popped=1;const[x,y]=ecent(e);confetti(x,y,[ECOL[e.t]||'#fff','#ff8cc0','#6fe0b0','#ffd84a'],e.t===5?40:16);PT.push({x,y:y-18,s:'+'+(PTS[e.t]||100),life:1,col:'#fff6fb'});sfx(e.t===5?'core':'pop')}}
  for(const id of[...MI.em.keys()])if(!seen.has(id))MI.em.delete(id);
  const sb=new Set();
  for(const a of M.B){const id=a[0];sb.add(id);let b=MI.bm.get(id);
    if(!b){b={i:id,x:a[1]+a[3]*.05,y:a[2]+a[4]*.05,vx:a[3],vy:a[4],k:a[5]};MI.bm.set(id,b)}
    else{const dx=a[1]-b.x,dy=a[2]-b.y;if(dx*dx+dy*dy>24*24){b.x=a[1];b.y=a[2]}else{b.x+=dx*.3;b.y+=dy*.3}b.vx=a[3];b.vy=a[4]}}
  for(const id of[...MI.bm.keys()])if(!sb.has(id))MI.bm.delete(id);
  const sk=new Set(),mine=new Set();for(const h of HE.values())for(const g_ of h.got)mine.add(g_[0]);
  for(const a of M.K){const id=a[0];if(mine.has(id))continue;sk.add(id);let p=MI.km.get(id);if(!p){p={i:id,k:a[1],x:a[2],y:a[3]};MI.km.set(id,p)}else{p.x=a[2];p.y=a[3]}}
  for(const id of[...MI.km.keys()])if(!sk.has(id))MI.km.delete(id);
  MI.en=[...MI.em.values()];MI.eb=[...MI.bm.values()];MI.pk=[...MI.km.values()];
  if(M.done&&!doneSeen){doneSeen=1;bossPop()}
}
function stepMirror(dt){
  const k=Math.min(1,dt*12);
  for(const e of MI.en){e.x+=(e.tx-e.x)*k;e.y+=(e.ty-e.y)*k;e.fl=Math.max(0,e.fl-dt)}
  for(const b of MI.eb){b.x+=b.vx*dt;b.y+=b.vy*dt;if(b.k)b.vy+=500*dt}
  stepShots(VIS,dt,false,MI.en);
}
function stepRemote(dt){const now=performance.now(),k=Math.min(1,dt*14);
  for(const v of RV.values()){const age=Math.min(.15,(now-v.at)/1000),px=v.tx+v.vx*age,py=v.ty+(v.g?0:v.vy*age);v.x+=(px-v.x)*k;v.y+=(py-v.y)*k}}
function packM(){
  M.n=(M.n+1)%1e9;M.nid=WS.nid;
  M.E=WS.en.slice(0,60).map(e=>[e.i,e.t,Math.round(e.x),Math.round(e.y),Math.max(0,Math.ceil(e.hp)),e.a,e.f,e.dead>0?1:0]);
  M.B=WS.eb.slice(0,90).map(b=>[b.i,Math.round(b.x),Math.round(b.y),Math.round(b.vx),Math.round(b.vy),b.k]);
  M.K=WS.pk.slice(0,16).map(p=>[p.i,p.k,Math.round(p.x),Math.round(p.y)]);
}
/* ---- camera ---- */
function camera(dt){
  let fx=-1;
  if(mode==='net'){const me=HE.get(myId);if(me&&!me.o&&me.dead<=0)fx=me.x;else if(me&&!me.o)fx=-1;else fx=frontX(false)}
  else fx=frontX(true)>0?frontX(true):frontX(false);
  const vw=cam.vw,maxX=Math.max(0,LV.C*TS-vw+ (vw>704?(vw-704)/2:0));
  // the machine fight is one fixed screen: the machine always in view on the right
  if(M.ba){const aw=704,tx=vw>=aw?LV.ax+aw/2-vw/2:LV.ax+aw-vw;cam.x+=(tx-cam.x)*Math.min(1,dt*5)}
  else if(fx>0){const tx=fx-vw*.4;if(tx>cam.x)cam.x=Math.min(tx,maxX)}
  if(mode==='net'&&!M.ba)cam.x=Math.max(cam.x,M.lw-20);
}
/* ---- continues (solo and local) ---- */
function humansOut(){const hs=M.sl.filter(id=>!id.startsWith('bot')&&(mode!=='net'||present(id)));return hs.length>0&&hs.every(id=>heroOut(id))}
function doContinue(){if(!(M.cw>0)||M.cn<=0)return;M.cn--;M.cw=0;for(const h of HE.values())if(h.kind!=='bot'){h.o=0;h.l=3;h.w=0;respawn(h)}sfx('pick')}
function setBuddy(on){
  if(mode!=='solo')return;buddy=on;store.set('kwrun-buddy',on);
  if(on&&!M.sl.includes('bot0')){M.sl.push('bot0');M.nm.bot0='Bot Menta';M.sc.bot0=0;if(LV&&(M.ph==='run'||M.ph==='count')){const h=newHero('bot0',1,'bot');HE.set('bot0',h);if(M.rd>0)respawn(h)}}
  else if(!on){M.sl=M.sl.filter(id=>id!=='bot0');HE.delete('bot0')}
}
/* ---- confetti and texts ---- */
function confetti(x,y,cols,n){if(RM)n=Math.ceil(n/3);for(let i=0;i<n;i++){const a=Math.random()*6.283,v=60+Math.random()*190;CF.push({x,y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-90,life:.7+Math.random()*.6,col:cols[i%cols.length],rot:Math.random()*6,vr:(Math.random()-.5)*16,sz:3+Math.random()*3,hrt:i%5===0})}if(CF.length>500)CF.splice(0,CF.length-500)}
function stepConf(dt){for(let i=CF.length-1;i>=0;i--){const q=CF[i];q.x+=q.vx*dt;q.y+=q.vy*dt;q.vy+=380*dt;q.vx*=.97;q.rot+=q.vr*dt;q.life-=dt;if(q.life<=0)CF.splice(i,1)}
  for(let i=PT.length-1;i>=0;i--){PT[i].y-=30*dt;PT[i].life-=dt;if(PT[i].life<=0)PT.splice(i,1)}}
/* ---- the game ---- */
function syncHeroes(){
  for(const id of M.sl){const mine=localIds.includes(id)||(director()&&id.startsWith('bot'));if(mine&&!HE.has(id)){const h=newHero(id,M.sl.indexOf(id),localIds.includes(id)?'me':'bot');HE.set(id,h);if(M.ph==='run')respawn(h)}}
  for(const id of[...HE.keys()])if(!M.sl.includes(id))HE.delete(id);
}
function inputOf(h){const i=localIds.indexOf(h.id);return IN[mode==='local'?Math.max(0,i):0]}
function simFrame(dt){
  for(const h of HE.values()){if(h.kind==='bot')botThink(h);stepHero(h,dt,h.kind==='bot'?null:inputOf(h))}
  if(director())simWorld(dt);else stepMirror(dt);
  camera(dt);
  for(const h of HE.values())h.got=h.got.filter(g_=>performance.now()-g_[1]<1500);
}
const GAME={
  max:4,goal:1,bots:false,local:true,localBots:false,countMs:2500,endMs:2600,pubMs:70,noRoundScore:true,minNet:2,
  blurb:'Mochi con la bandana corrono in un mondo di dolci: salta i fossi, fai scoppiare i nemici in coriandoli e batti la macchina dei dolci in fondo a ogni livello.',
  soloLabel:'Gioca da solo',localLabel:'In due sullo stesso PC',netLabel:'Squadra in rete',
  hint:'Invio per giocare · X spara · Z salta · B bot compagno',
  pauseText:'Le caramelle restano dove sono.',
  mInit(){return{seed:1,lv:1,lw:0,ba:0,done:0,dn:0,ts:0,pt:{},cn:0,cw:0,n:0,nid:1,nx:0,E:[],B:[],K:[]}},
  reset(){HE.clear();RV.clear();WS=null;VIS=[];MI.em.clear();MI.bm.clear();MI.km.clear();MI.en=[];MI.eb=[];MI.pk=[];CF.length=0;PT.length=0;lastSeq={};lastN=-1;cam.x=0;doneSeen=0},
  roundInit(){
    if(M.rd===1){M.seed=1+rnd(2147483646);M.lv=1;M.ts=0;M.pt={};M.cn=mode==='net'?0:2;if(mode==='solo'&&buddy&&!M.sl.includes('bot0')){M.sl.push('bot0');M.nm.bot0='Bot Menta';M.sc.bot0=0}}
    else M.lv++;
    M.lw=0;M.ba=0;M.done=0;M.dn=0;M.cw=0;M.nx=0;M.E=[];M.B=[];M.K=[];
    LV=level();WS=freshWS();
  },
  onRound(){
    LV=level();
    if(M.rd===1)HE.clear();
    syncHeroes();
    for(const h of HE.values()){const s=M.sl.indexOf(h.id);Object.assign(h,{slot:s,x:72+s*30,y:GRW*TS,vx:0,vy:0,g:true,dead:0,iv:0,acc:0,bt:null,ev:[],got:[],cd:0});if(h.o){h.o=0;h.l=2}}
    RV.clear();VIS=[];MI.em.clear();MI.bm.clear();MI.km.clear();MI.en=[];MI.eb=[];MI.pk=[];lastSeq={};cam.x=0;CF.length=0;PT.length=0;doneSeen=0;
    if(M.rd===1)tipT=7;
  },
  director(){
    if(!WS)return null;
    if(M.done&&M.dn<=0)return{win:null};
    const out=humansOut(),net=mode==='net';
    if(net&&!M.sl.some(id=>!id.startsWith('bot')&&present(id)))return this.fin();
    if(out&&(net||M.cn<=0||M.cw<0))return this.fin();
    return null;
  },
  fin(){if(mode==='solo'&&M.ts>best.sc){best={sc:M.ts,lv:M.lv};store.set('kwrun-best',best)}return{win:null,final:true,champ:'team'}},
  update(dt,run){
    if(mode==='idle'){LV=null;stepConf(dt);return}
    LV=level();
    if(director()&&mode==='net')ensureWS();
    if(!WS&&director())WS=freshWS();
    stepConf(dt);tipT=Math.max(0,tipT-dt);
    if(mode==='net')stepRemote(dt);
    if(!run)return;
    syncHeroes();
    simFrame(dt);
    if(mode!=='net'&&humansOut()&&M.cn>0&&!M.done){if(!M.cw)M.cw=10;else if(M.cw>0){M.cw-=dt;if(M.cw<=0)M.cw=-1}}
    if(director()&&mode==='net')packM();
  },
  draw(g,t){drawGame(g,t)},
  mine(){
    if(mode!=='net'||!LV)return[];const out=[],now=performance.now();
    for(const h of HE.values()){
      out.push({k:'h',i:h.id,r:M.rd,n:(pubN=(pubN+1)%1e9),x:Math.round(h.x*10)/10,y:Math.round(h.y*10)/10,vx:Math.round(h.vx),vy:Math.round(h.vy),f:h.f,a:h.a,c:h.cr,g:h.g?1:0,w:h.w,l:h.l,o:h.o,d:h.dead>0?1:0,v:h.iv>0?1:0,
        s:h.ev.filter(e=>now-e[5]<600).map(e=>[e[0],e[1],e[2],e[3],e[4],Math.round(now-e[5])]),p:h.got.map(g_=>g_[0])});
      if(out.length>=8)break}
    return out;
  },
  apply(e,pid,fromHost){
    if(mode!=='net'||!e||e.k!=='h'||e.r!==M.rd||!LV)return;
    const id=str(e.i,12);if(!M.sl.includes(id)||HE.has(id))return;
    if(id!==pid&&!(fromHost&&id.startsWith('bot')))return;
    let v=RV.get(id);const now=performance.now();
    if(!v){v={id,slot:M.sl.indexOf(id),x:num(e.x,0,LV.C*TS,72),y:num(e.y,-100,WH+100,GRW*TS),tx:0,ty:0,vx:0,vy:0,f:1,a:0,cr:0,g:1,w:0,l:3,o:0,d:0,dead:0,iv:0,n:-1,at:now};RV.set(id,v)}
    const n=num(e.n,0,1e15,0);if(n===v.n)return;v.n=n;v.at=now;
    v.tx=num(e.x,0,LV.C*TS,v.x);v.ty=num(e.y,-100,WH+100,v.y);v.vx=num(e.vx,-400,400,0);v.vy=num(e.vy,-900,900,0);
    v.f=e.f<0?-1:1;v.a=num(e.a,0,7,0)|0;v.cr=e.c?1:0;v.g=e.g?1:0;v.w=num(e.w,0,3,0)|0;v.l=num(e.l,0,9,0)|0;v.o=e.o?1:0;v.iv=e.v?1:0;v.slot=Math.max(0,M.sl.indexOf(id));
    const d=e.d?1:0;if(d&&!v.d)confetti(v.x,v.y-13,[PAL[v.slot%4].b,PAL[v.slot%4].l,'#fff6fb'],22);v.d=d;v.dead=d;
    if(Math.abs(v.tx-v.x)>90||Math.abs(v.ty-v.y)>90){v.x=v.tx;v.y=v.ty}
    const L=director()?(WS?WS.shots:null):VIS;
    if(L&&Array.isArray(e.s)){let ls=lastSeq[id]||0;
      for(const s of e.s.slice(0,12)){if(!Array.isArray(s))continue;const q=num(s[0],0,1e9,0)|0;if(q<=ls)continue;ls=q;
        const age=num(s[5],0,1000,0)/1000+.04;if(age>.7)continue;
        spawnShots(L,id,num(s[1],-50,LV.C*TS+50,0),num(s[2],-200,WH+50,0),num(s[3],0,7,0)|0,num(s[4],0,3,0)|0,age)}
      lastSeq[id]=ls}
    if(director()&&WS&&Array.isArray(e.p))for(const q of e.p.slice(0,6)){const k=WS.pk.findIndex(p=>p.i===q);if(k>=0)WS.pk.splice(k,1)}
  },
  // the host role moved: the new host rebuilds the world from the last state it adopted, the old one goes back to mirroring
  hostChange(isHost){
    if(isHost){WS=null;ensureWS();VIS=[];for(const h of HE.values())h.ev=h.ev.filter(e=>performance.now()-e[5]<600)}
    else{WS=null;lastN=-1;MI.em.clear();MI.bm.clear();MI.km.clear();MI.en=[];MI.eb=[];MI.pk=[];VIS=[]}
  },
  adopt(m){
    M.seed=num(m.seed,1,2147483647,1)|0;M.lv=num(m.lv,1,9999,1)|0;M.lw=num(m.lw,0,1e6,0);M.ba=m.ba?1:0;M.done=m.done?1:0;M.dn=num(m.dn,-10,10,0);
    M.ts=num(m.ts,0,1e9,0)|0;M.cn=0;M.cw=0;M.n=num(m.n,0,1e9,0)|0;M.nid=num(m.nid,1,1e9,1)|0;M.nx=num(m.nx,0,1e5,0)|0;M.pt={};
    if(m.pt&&typeof m.pt==='object')for(const k of M.sl)M.pt[k]=num(m.pt[k],0,1e9,0)|0;
    const arr=(a,n,f)=>Array.isArray(a)?a.slice(0,n).filter(x=>Array.isArray(x)).map(f):[];
    M.E=arr(m.E,60,a=>[num(a[0],0,1e9,0)|0,num(a[1],0,5,0)|0,num(a[2],-200,1e6,0),num(a[3],-400,WH+100,0),num(a[4],0,999,0),num(a[5],0,7,4)|0,a[6]<0?-1:1,a[7]?1:0]);
    M.B=arr(m.B,90,a=>[num(a[0],0,1e9,0)|0,num(a[1],-200,1e6,0),num(a[2],-400,WH+100,0),num(a[3],-500,500,0),num(a[4],-900,900,0),a[5]?1:0]);
    M.K=arr(m.K,16,a=>[num(a[0],0,1e9,0)|0,num(a[1],1,4,1)|0,num(a[2],-200,1e6,0),num(a[3],-400,WH+100,0)]);
    LV=level();
    if(M.n!==lastN){lastN=M.n;syncMirror()}
  },
  scoreText(id){const h=heroOf(id),p=(M.pt&&M.pt[id])||0;return p+(h?' · '+(id.startsWith('bot')?'∞':'♥'+Math.max(0,h.l)):'')},
  out(id){return heroOut(id)},
  roundLine(){if(!M.sl.length)return'Corri, salta e fai scoppiare tutto in coriandoli.';return'Livello '+M.lv+' · '+M.ts+' punti'+(mode==='solo'?' · record '+best.sc:'')+(mode!=='net'?' · crediti '+M.cn:'')},
  endText(){return M.champ?'Fine della corsa':'Livello '+M.lv+' superato!'},
  overText(){
    const a='Livello '+M.lv+' · '+M.ts+' punti';
    if(mode==='solo')return[a,best.sc>0?'Record: '+best.sc+' punti (livello '+best.lv+')':'Nessun record ancora: fai scoppiare qualcosa!'];
    return[a,M.sl.filter(id=>!id.startsWith('bot')).map(id=>nameOf(id)+' '+((M.pt&&M.pt[id])||0)).join(' · ')];
  },
  key(e,down){
    const L=mode==='local';
    if(e.code==='KeyB'&&mode==='solo'){if(down&&!e.repeat)setBuddy(!buddy);return true}
    const P1={KeyA:'L',KeyD:'R',KeyW:'U',KeyS:'D',KeyX:'F',KeyJ:'F',KeyZ:'J',KeyK:'J',Space:'J'};
    const P2={ArrowLeft:'L',ArrowRight:'R',ArrowUp:'U',ArrowDown:'D',Comma:'F',Period:'J',Numpad0:'F',NumpadDecimal:'J',Numpad1:'F',Numpad2:'J',NumpadEnter:'J',Enter:'J',ShiftRight:'F',Numpad8:'U',Numpad4:'L',Numpad6:'R',Numpad5:'D'};
    let k,p=0;
    if(L){if(P1[e.code])k=P1[e.code];else if(P2[e.code]){k=P2[e.code];p=1}}
    else k=P1[e.code]||({ArrowLeft:'L',ArrowRight:'R',ArrowUp:'U',ArrowDown:'D'})[e.code];
    if(!k)return false;
    if(down&&!e.repeat&&(k==='J'||k==='F')&&M.cw>0)doContinue();
    IN[p][k]=down?1:0;return true;
  },
  blur(){for(const c of IN)for(const k in c)c[k]=0},
  pad(a,down){if(down&&(a==='J'||a==='F')&&M.cw>0)doContinue();if(a in IN[0])IN[0][a]=down?1:0},
  sfx(k){
    if(k==='shot')tone(760,.05,'sine',.025,0,1.4);
    else if(k==='laser')tone(1200,.08,'triangle',.025,0,.5);
    else if(k==='jump')tone(420,.09,'square',.02,0,1.7);
    else if(k==='pop'){tone(880,.06,'triangle',.04,0,1.5);tone(1320,.05,'sine',.03,.04)}
    else if(k==='core')[660,880,1100].forEach((f,i)=>tone(f,.08,'triangle',.05,i*.05));
    else if(k==='hurt'){tone(330,.2,'triangle',.06,0,.4);tone(220,.18,'sine',.04,.08,.6)}
    else if(k==='pick')[784,988,1175,1568].forEach((f,i)=>tone(f,.08,'triangle',.045,i*.05));
    else if(k==='boss')[523,659,784,1047,784,1047,1319].forEach((f,i)=>tone(f,.12,'triangle',.05,i*.09));
  },
  dbg:{kill(id){const h=HE.get(id);if(h)killHero(h,'test')},clearBoss(){for(const e of WS.en)if(e.t===5&&!e.dead)killEnemy(e,localIds[0],true)},
    spawn(t,x,y){return addEnemy(t,x,y,{g:t<2?1:0}).i},warp(id,x){const h=HE.get(id);h.x=x;h.y=0;h.vy=0},genLevel,phys,tryPlan,choosePlan,get HE(){return HE},get WS(){return WS},get MI(){return MI},get RV(){return RV},get LV(){return LV},cam,
    // runs a whole level without drawing: an invulnerable bot runs right, jumps, shoots and fights the machine
    run(seed,lv,opt){
      opt=opt||{};const saveLV=LV;
      M.seed=seed;M.lv=lv;M.rd=M.rd||1;M.ph='run';M.lw=0;M.ba=0;M.done=0;M.dn=0;M.nx=opt.noEnemies?1e9:0;M.cw=0;M.ts=0;M.pt={};
      LV=level();WS=freshWS();if(opt.noEnemies)WS.amb=1e9;HE.clear();cam.x=0;cam.vw=opt.vw||640;
      const h=newHero('p1',0,'bot');h.lead=1;h.inv=1;HE.set('p1',h);let bud=null,gap=0,gn=0;
      if(opt.buddy){bud=newHero('bot0',1,'bot');HE.set('bot0',bud);if(!M.sl.includes('bot0'))M.sl.push('bot0')}
      const dt=1/60;let t=0,maxX=0,stall=0,lastX=0,trace=[];
      while(t<(opt.maxT||240)&&!(M.done&&M.dn<=0)){if(opt.noEnemies&&h.x>LV.ax+4*TS)break;
        simFrame(dt);t+=dt;maxX=Math.max(maxX,h.x);if(bud&&bud.dead<=0&&!M.ba){gap+=h.x-bud.x;gn++}
        if(Math.floor(t)!==Math.floor(t-dt)){if(Math.abs(h.x-lastX)<2&&!M.ba)stall++;lastX=h.x;if(opt.trace)trace.push(Math.round(h.x)+','+Math.round(h.y))}}
      const r={seed,lv,ok:opt.noEnemies?h.x>LV.ax+4*TS:!!M.done,t:Math.round(t),cols:LV.C,maxX:Math.round(maxX),hits:h.hits,falls:h.falls,stall,score:M.ts,names:LV.names.join(',')};
      if(opt.trace)r.trace=trace.slice(-12).join(' ');
      if(bud){r.bud={deaths:bud.dbgD||0,gap:Math.round(gap/Math.max(1,gn)),pts:M.pt.bot0||0};M.sl=M.sl.filter(x=>x!=='bot0');HE.delete('bot0')}
      LV=saveLV;return r;
    }}
};
/* ---------------------------------------------------- drawing ---------------------------------------------------- */
const GB='#7d5bb5',GD='#6b4aa3';
function drawGame(g,t){
  let L=LV;
  if(!L){if(!drawGame.demo)drawGame.demo=genLevel(12345,2);L=drawGame.demo}
  const s=Math.min(H/(WH-64),W/(H>W*1.2?460:MINV)),vw=W/s;cam.s=s;cam.vw=vw;cam.oy=H-WH*s;
  let cx_=cam.x;if(!LV)cx_=(t*70)%Math.max(1,L.ax-vw);
  drawSky(g,t,cx_,s,L);
  g.save();g.translate(-cx_*s,cam.oy);g.scale(s,s);
  const saveLV=LV;LV=L;
  drawTiles(g,L,cx_,vw,t);
  drawMachine(g,L,t,!!saveLV,cx_);
  if(saveLV){
    for(const p of wPk())drawPickup(g,p,t);
    for(const e of wEn())drawEnemy(g,e,t);
    for(const id of M.sl){const h=heroOf(id);if(!h)continue;if(RV.has(id)&&!present(id))continue;drawHero(g,h,t,id)}
    for(const q of shotList())drawShot(g,q);
    for(const b of wEb())drawBullet(g,b,t);
  }else drawDemoHero(g,cx_,vw,t);
  drawConf(g);
  LV=saveLV;
  g.restore();
  if(saveLV)drawHud(g,t);
}
function drawSky(g,t,cx_,s,L){
  const gr=g.createLinearGradient(0,0,0,H);gr.addColorStop(0,'#1d1238');gr.addColorStop(.6,'#2b1846');gr.addColorStop(1,'#4a2e75');g.fillStyle=gr;g.fillRect(0,0,W,H);
  g.fillStyle='rgba(255,246,251,.75)';for(let i=0;i<60;i++){const x=((hsh(i,1)*W*1.5-cx_*s*.05)%(W*1.5)+W*1.5)%(W*1.5)-W*.25,y=hsh(i,2)*H*.6;const r=hsh(i,3)<.2?2:1.2;g.fillRect(x,y,r,r)}
  // candy moon
  const mx=W*.82-((cx_*s*.03)%(W*.4)),my=cam.oy+70*s;g.fillStyle='#ffd6ea';g.beginPath();g.arc(mx,my,34*s,0,7);g.fill();g.fillStyle='rgba(255,140,192,.35)';g.beginPath();g.arc(mx-10*s,my+6*s,8*s,0,7);g.arc(mx+12*s,my-8*s,5*s,0,7);g.fill();
  // hills: far and near, with lollipop trees
  for(const[par,col,hh,amp]of[[.2,'#3d2563',230,40],[.45,'#4a2e75',300,30]]){g.fillStyle=col;g.beginPath();g.moveTo(0,H);
    for(let x=0;x<=W+20;x+=20){const wx=(x/s+cx_*par);const y=cam.oy+(hh+Math.sin(wx*.006)*amp+Math.sin(wx*.017)*amp*.4)*s;g.lineTo(x,y)}g.lineTo(W,H);g.closePath();g.fill()}
  const par=.45,step=170;const first=Math.floor((cx_*par)/step)-1;
  for(let k=first;k<first+W/(step*s*1)+3;k++){if(hsh(k,9)<.45)continue;const wx=k*step+hsh(k,4)*80;const x=(wx-cx_*par)*s;const base=cam.oy+(300+Math.sin(wx*.006)*30+Math.sin(wx*.017)*12)*s;
    const hgt=(40+hsh(k,5)*30)*s;g.strokeStyle='#cfc3e6';g.lineWidth=3*s;g.beginPath();g.moveTo(x,base+4*s);g.lineTo(x,base-hgt);g.stroke();
    const c=['#ff8cc0','#6fe0b0','#ffd84a','#7cc8ff'][k&3];g.fillStyle=c;g.beginPath();g.arc(x,base-hgt,14*s,0,7);g.fill();g.strokeStyle='rgba(255,246,251,.7)';g.lineWidth=2.5*s;g.beginPath();g.arc(x,base-hgt,8*s,0,4.5);g.stroke()}
}
function drawTiles(g,L,cx_,vw,t){
  const c0=Math.max(0,Math.floor(cx_/TS)-1),c1=Math.min(L.C-1,Math.ceil((cx_+vw)/TS)+1),th=L.th;
  for(let c=c0;c<=c1;c++)for(let r=0;r<ROWS;r++){const k=tl(c,r);if(!k||k===6)continue;const x=c*TS,y=r*TS,up=tl(c,r-1);
    if(k===1){g.fillStyle=GB;g.fillRect(x,y,TS+.5,TS+.5);
      const lft=!SOL[tl(c-1,r)],rgt=!SOL[tl(c+1,r)];
      if(lft){g.fillStyle=GD;g.fillRect(x,y,3,TS)}if(rgt){g.fillStyle=GD;g.fillRect(x+TS-3,y,3,TS)}
      g.fillStyle='rgba(255,246,251,.22)';for(let i=0;i<2;i++){const sx=x+4+hsh(c*31+i,r)*22,sy=y+12+hsh(c,r*17+i)*16;rr(g,sx,sy,6,2.6,1.3);g.fill()}
      if(!SOL[up]){g.fillStyle=th.t;rr(g,x-(lft?1:0),y-1,TS+(lft?1:0)+(rgt?1:0),9,lft||rgt?4:0);g.fill();
        for(let i=0;i<2;i++){if(hsh(c,i+5)<.5)continue;g.beginPath();g.arc(x+8+i*14,y+8,3.6,0,Math.PI);g.fill()}
        g.fillStyle=th.h;g.fillRect(x+(lft?4:0),y+1,TS-(lft?4:0)-(rgt?4:0),2.5)}}
    else if(k===2||k===3){g.fillStyle='#fff3bd';g.fillRect(x,y,TS+.5,TS+.5);g.fillStyle='#ff8cc0';g.fillRect(x,y+12,TS+.5,5);g.fillStyle='#e8c39a';g.fillRect(x,y+26,TS+.5,6);
      if(!SOL[up]){g.fillStyle='#fff6fb';rr(g,x-1,y-3,TS+2,9,4);g.fill();if(hsh(c,r)<.5){g.fillStyle='#ff5c9a';g.beginPath();g.arc(x+16,y-6,4.5,0,7);g.fill()}}
      if(k===3){g.fillStyle='#d1609a';g.beginPath();g.arc(x+16,y+16,15,0,7);g.fill();g.fillStyle='#2b1846';g.beginPath();g.arc(x+16,y+16,10,0,7);g.fill()}}
    else if(k===4){g.fillStyle='#d9a800';rr(g,x,y+1,TS+.5,13,4);g.fill();g.fillStyle='#ffd84a';rr(g,x,y,TS+.5,11,4);g.fill();g.strokeStyle='#d9a800';g.lineWidth=1.2;g.beginPath();for(let i=6;i<TS;i+=8){g.moveTo(x+i,y+1);g.lineTo(x+i,y+10)}g.stroke()}
    else if(k===5){const wob=Math.sin(t*3+c)*1;g.strokeStyle='#e8d8ff';g.lineWidth=1.5;g.beginPath();g.moveTo(x,y-10);g.quadraticCurveTo(x+16,y-4,x+TS,y-10);g.stroke();
      g.fillStyle='#b9824a';rr(g,x+1,y+wob,TS-2,10,3);g.fill();g.fillStyle='#e8c39a';rr(g,x+1,y+wob,TS-2,7,3);g.fill()}
  }
}
function drawMachine(g,L,t,real,cx_){
  const x0=L.bf,y0=84,w=(L.C*TS-L.bf)+400;
  if(!(cx_+cam.vw>x0-60))return;
  const dn=real&&M.done,shake=dn&&M.dn>0?Math.sin(t*60)*3:0;
  if(dn&&M.dn<1.2){g.globalAlpha=Math.max(0,M.dn/1.2)}
  g.save();g.translate(shake,0);
  g.fillStyle='#3d2563';rr(g,x0-6,y0+20,w,GRW*TS-y0-14,30);g.fill();
  g.fillStyle='#cfc3e6';rr(g,x0,y0+26,w,GRW*TS-y0-26,26);g.fill();
  g.fillStyle='#e8d8ff';rr(g,x0+40,y0+60,150,220,18);g.fill();
  // glass dome with gumballs
  g.fillStyle='rgba(216,239,255,.45)';g.beginPath();g.arc(x0+130,y0+24,48,Math.PI,0);g.fill();
  for(let i=0;i<7;i++){g.fillStyle=['#ff8cc0','#6fe0b0','#ffd84a','#7cc8ff'][i%4];g.beginPath();g.arc(x0+100+(i%4)*20+(i>3?10:0),y0+12-(i>3?17:0)+Math.sin(t*4+i)*1.5,8.5,0,7);g.fill()}
  g.strokeStyle='#fff6fb';g.lineWidth=3;g.beginPath();g.arc(x0+130,y0+24,48,Math.PI,0);g.stroke();
  // chimney for the candy bombs
  g.fillStyle='#ff8cc0';rr(g,x0+16,y0+26,30,40,8);g.fill();
  // face
  face(g,x0+110,y0+120,30,dn?2:(real&&M.ba?0:1),-1);
  // stripes and rivets
  g.fillStyle='#ff8cc0';for(let y=y0+70;y<GRW*TS-20;y+=48)g.fillRect(x0+190,y,w,8);
  for(const y of[176,272,368]){g.fillStyle='#2b1846';g.beginPath();g.arc(x0-2,y,21,0,7);g.fill();if(!(real&&M.ba)||dn){g.fillStyle='#6b4aa3';g.beginPath();g.arc(x0-2,y,15,0,7);g.fill()}}
  g.restore();g.globalAlpha=1;
}
function drawEnemy(g,e,t){
  if(e.dead)return;const x=e.x,y=e.y;g.save();
  if(e.t<=1){const bob=Math.abs(Math.sin(t*10+e.i))*2,c=e.t?'#ffa64a':'#ff6b8a',top=y-27-bob;
    g.fillStyle='rgba(43,24,70,.3)';g.beginPath();g.ellipse(x,y,11,3,0,0,7);g.fill();
    g.fillStyle=c;g.beginPath();g.arc(x-7,top+3,4.5,0,7);g.arc(x+7,top+3,4.5,0,7);g.fill();
    rr(g,x-11,top+2,22,25,10);g.fill();g.fillStyle='rgba(255,246,251,.35)';g.beginPath();g.ellipse(x,top+19,6,5,0,0,7);g.fill();
    g.fillStyle=e.t?'#ffd84a':'#6fe0b0';g.beginPath();g.arc(x,top+6,10,Math.PI,0);g.fill();g.fillRect(x-11,top+5,22,3);
    face(g,x+e.f*2,top+13,7.5,0,e.f);
    if(e.t===1){g.strokeStyle='#fff6fb';g.lineWidth=4;g.lineCap='round';g.beginPath();g.moveTo(x+e.f*6,top+18);g.lineTo(x+e.f*15,top+15);g.stroke();g.strokeStyle='#ff5c9a';g.lineWidth=2;g.beginPath();g.moveTo(x+e.f*9,top+17);g.lineTo(x+e.f*12,top+16);g.stroke()}}
  else if(e.t===2){const d=DIR[e.a];g.strokeStyle='#3f8fcf';g.lineWidth=10;g.lineCap='round';g.beginPath();g.moveTo(x,y);g.lineTo(x+d[0]*18,y+d[1]*18);g.stroke();
    g.strokeStyle='#7cc8ff';g.lineWidth=6;g.beginPath();g.moveTo(x,y);g.lineTo(x+d[0]*17,y+d[1]*17);g.stroke();
    g.fillStyle='#7cc8ff';g.beginPath();g.arc(x,y,11,0,7);g.fill();g.strokeStyle='#2b1846';g.lineWidth=1.5;g.stroke();face(g,x+d[0]*2,y+1,8,0,Math.sign(d[0]))}
  else if(e.t===3){const pr=Math.sin(t*40)*9;g.strokeStyle='#cfc3e6';g.lineWidth=2;g.beginPath();g.moveTo(x-pr,y-17);g.lineTo(x+pr,y-17);g.moveTo(x,y-17);g.lineTo(x,y-11);g.stroke();
    g.fillStyle='#fff6fb';g.beginPath();g.ellipse(x,y+2,14,10,0,0,7);g.fill();g.beginPath();g.ellipse(x,y-6,9,7,0,0,7);g.fill();g.fillStyle='#ffd6ea';g.beginPath();g.arc(x,y-12,4,0,7);g.fill();
    g.strokeStyle='#ff8cc0';g.lineWidth=1.5;g.beginPath();g.ellipse(x,y+2,10,6,0,.3,2.8);g.stroke();face(g,x-2,y+1,7,0,-1)}
  else if(e.t===4){const s=13;g.fillStyle='rgba(124,200,255,.25)';g.beginPath();g.arc(x,y,s+5+Math.sin(t*5)*2,0,7);g.fill();
    const gr=g.createLinearGradient(x,y-s,x,y+s);gr.addColorStop(0,'#fff6fb');gr.addColorStop(.5,'#d8efff');gr.addColorStop(1,'#7cc8ff');g.fillStyle=gr;
    g.beginPath();g.moveTo(x,y-s-3);g.lineTo(x+s*.8,y-s*.3);g.lineTo(x+s*.55,y+s);g.lineTo(x-s*.55,y+s);g.lineTo(x-s*.8,y-s*.3);g.closePath();g.fill();g.strokeStyle='#fff6fb';g.lineWidth=1.5;g.stroke();
    g.strokeStyle='rgba(63,143,207,.6)';g.beginPath();g.moveTo(x,y-s-3);g.lineTo(x,y+s);g.moveTo(x-s*.8,y-s*.3);g.lineTo(x+s*.8,y-s*.3);g.stroke();
    const sp=(t*2+e.i)%2;if(sp<.6){g.fillStyle='#fff';const k=Math.sin(sp/.6*Math.PI)*5;g.fillRect(x+6-k/2,y-9,k,1.5);g.fillRect(x+6-.75,y-9-k/2+.75,1.5,k)}}
  else if(e.t===5){const p=.5+.5*Math.sin(t*6+e.i);g.fillStyle='rgba(255,216,74,'+(.25+.2*p)+')';g.beginPath();g.arc(x,y,22+p*3,0,7);g.fill();
    g.fillStyle='#ffd84a';g.beginPath();g.arc(x,y,15,0,7);g.fill();g.fillStyle='#ff8cc0';heart(g,x,y+1,7);
    const q=e.mx?e.hp/e.mx:e.hp/(10+4*lvMul());g.strokeStyle='#fff6fb';g.lineWidth=3;g.beginPath();g.arc(x,y,19,-Math.PI/2,-Math.PI/2+Math.max(0,Math.min(1,q))*6.283);g.stroke()}
  if(e.fl>0){g.globalAlpha=.6;g.fillStyle='#fff';const[a,b,r]=ecent(e);g.beginPath();g.arc(a,b,r,0,7);g.fill()}
  g.restore();
}
function drawHero(g,h,t,id){
  if(h.o||h.dead>0)return;const slot=Math.max(0,M.sl.indexOf(id)),C=PAL[slot%4],x=h.x,y=h.y;
  g.save();if(h.iv>0&&Math.floor(t*12)%2)g.globalAlpha=.35;
  const cr=h.cr,bw=cr?12.5:11,bh=cr?17:25,run=h.g&&Math.abs(h.vx)>1,st=run?Math.sin(t*20+slot)*3:0,f=h.f||1;
  g.fillStyle='rgba(43,24,70,.3)';g.beginPath();g.ellipse(x,y,11,3,0,0,7);g.fill();
  g.fillStyle=C.d;g.beginPath();g.ellipse(x-5+st,y-2,4.5,3,0,0,7);g.fill();g.beginPath();g.ellipse(x+5-st,y-2,4.5,3,0,0,7);g.fill();
  const top=y-bh-3-(run?Math.abs(Math.sin(t*20))*1.5:0);
  // bandana tails, fluttering behind
  const bc=PAL[(slot+2)%4],by=top+bh*.3,fl=Math.sin(t*14+slot)*3;
  g.fillStyle=bc.d;g.beginPath();g.moveTo(x-f*bw*.8,by-2);g.quadraticCurveTo(x-f*(bw+8),by-6+fl,x-f*(bw+13),by-1+fl);g.lineTo(x-f*(bw+9),by+3+fl*.5);g.closePath();g.fill();
  g.beginPath();g.moveTo(x-f*bw*.8,by+1);g.quadraticCurveTo(x-f*(bw+6),by+4-fl,x-f*(bw+10),by+8-fl);g.lineTo(x-f*(bw+5),by+9-fl*.5);g.closePath();g.fill();
  const gr=g.createLinearGradient(0,top,0,top+bh);gr.addColorStop(0,C.l);gr.addColorStop(.6,C.b);gr.addColorStop(1,C.d);
  g.fillStyle=gr;rr(g,x-bw,top,bw*2,bh,bw*.9);g.fill();
  g.save();rr(g,x-bw,top,bw*2,bh,bw*.9);g.clip();g.fillStyle=bc.b;g.fillRect(x-bw,by-3.5,bw*2,6);g.fillStyle='rgba(255,246,251,.7)';for(let i=-1;i<=1;i++){g.beginPath();g.arc(x+i*6,by-.5,1.1,0,7);g.fill()}g.restore();
  g.strokeStyle='#2b1846';g.lineWidth=1.5;rr(g,x-bw,top,bw*2,bh,bw*.9);g.stroke();
  face(g,x+f*2,top+bh*.62,bw*.7,h.g?0:1,f);
  // bubble wand in the aim direction
  const d=DIR[h.a|0],wx=x+d[0]*4,wy=(cr?y-9:y-15);g.strokeStyle='#fff6fb';g.lineWidth=3;g.lineCap='round';g.beginPath();g.moveTo(wx,wy);g.lineTo(wx+d[0]*10,wy+d[1]*10);g.stroke();
  g.strokeStyle=C.b;g.lineWidth=2;g.beginPath();g.arc(wx+d[0]*13,wy+d[1]*13,3.5,0,7);g.stroke();
  g.restore();
  if(id!=='demo'&&(mode!=='solo'||id.startsWith('bot'))){const nm=mode==='net'&&localIds.includes(id)?'tu':mode==='local'?(id==='p1'?'G1':'G2'):id.startsWith('bot')?'bot':nameOf(id);
    g.font='700 10px Fredoka,sans-serif';g.textAlign='center';g.textBaseline='bottom';g.lineWidth=3;g.strokeStyle='#2b1846';g.strokeText(nm,x,top-4);g.fillStyle=C.l;g.fillText(nm,x,top-4)}
}
function drawDemoHero(g,cx_,vw,t){const x=cx_+vw*.4,h={x,y:GRW*TS,vx:1,g:true,f:1,a:Math.floor(t)%3===2?7:0,cr:0,iv:0,o:0,dead:0};drawHero(g,h,t,'demo')}
function drawShot(g,q){
  const C=PAL[Math.max(0,M.sl.indexOf(q.o))%4];
  if(q.w===2){const l=Math.hypot(q.vx,q.vy)||1,ux=q.vx/l,uy=q.vy/l;g.lineCap='round';g.strokeStyle='rgba(255,140,192,.55)';g.lineWidth=9;g.beginPath();g.moveTo(q.x-ux*30,q.y-uy*30);g.lineTo(q.x,q.y);g.stroke();
    g.strokeStyle='#fff6fb';g.lineWidth=3.5;g.beginPath();g.moveTo(q.x-ux*28,q.y-uy*28);g.lineTo(q.x,q.y);g.stroke();return}
  const r=q.r;g.fillStyle=q.w===1?'#ffe680':q.w===3?'rgba(124,200,255,.6)':C.l;g.globalAlpha=q.w?1:.75;g.beginPath();g.arc(q.x,q.y,r,0,7);g.fill();g.globalAlpha=1;
  g.strokeStyle='#fff6fb';g.lineWidth=1.4;g.stroke();g.fillStyle='#fff';g.beginPath();g.arc(q.x-r*.35,q.y-r*.35,r*.3,0,7);g.fill();
}
function drawBullet(g,b,t){
  const r=b.k?7:5.5,p=Math.sin(t*12+b.i)*1.2;
  g.fillStyle='rgba(255,92,154,.28)';g.beginPath();g.arc(b.x,b.y,r+4+p,0,7);g.fill();
  g.fillStyle=b.k?'#ff8cc0':'#ff5c9a';g.beginPath();g.arc(b.x,b.y,r,0,7);g.fill();g.strokeStyle='#fff6fb';g.lineWidth=2;g.stroke();
  if(b.k){g.strokeStyle='#fff6fb';g.lineWidth=1.5;g.beginPath();g.arc(b.x,b.y,3.5,t*6,t*6+3.5);g.stroke()}else{g.fillStyle='#2b1846';g.beginPath();g.arc(b.x,b.y,1.8,0,7);g.fill()}
}
function wIcon(g,k,x,y,s){
  g.save();g.translate(x,y);g.strokeStyle='#2b1846';g.fillStyle='#2b1846';g.lineWidth=2*s;g.lineCap='round';
  if(k===0){g.beginPath();g.arc(0,0,4*s,0,7);g.stroke()}
  else if(k===1){for(const a of[-.6,0,.6]){g.beginPath();g.moveTo(-5*s,0);g.lineTo(-5*s+Math.cos(a)*11*s,Math.sin(a)*11*s);g.stroke()}}
  else if(k===2){g.lineWidth=3*s;g.beginPath();g.moveTo(-6*s,0);g.lineTo(6*s,0);g.stroke()}
  else if(k===3){for(let i=-1;i<=1;i++){g.beginPath();g.arc(i*5*s,0,2.2*s,0,7);g.fill()}}
  else if(k===4){g.fillStyle='#ff5c9a';heart(g,0,0,6*s)}
  g.restore();
}
function drawPickup(g,p,t){
  if(p.life!=null&&p.life<3&&Math.floor(t*8)%2)return;
  const y=p.y-12+Math.sin(t*4+p.i)*2,col=['#fff','#ffd84a','#ff8cc0','#7cc8ff','#fff6fb'][p.k]||'#fff';
  g.fillStyle='rgba(255,246,251,.3)';g.beginPath();g.arc(p.x,y,15,0,7);g.fill();
  g.fillStyle=col;g.beginPath();g.arc(p.x,y,11,0,7);g.fill();g.strokeStyle='#fff6fb';g.lineWidth=2;g.stroke();
  wIcon(g,p.k,p.x,y,.8);
}
function drawConf(g){
  for(const q of CF){g.globalAlpha=Math.max(0,Math.min(1,q.life*2));
    if(q.ring){g.strokeStyle=q.col;g.lineWidth=1.5;g.beginPath();g.arc(q.x,q.y,(.3-q.life)*30+2,0,7);g.stroke();continue}
    g.fillStyle=q.col;if(q.hrt)heart(g,q.x,q.y,q.sz*.8);else{g.save();g.translate(q.x,q.y);g.rotate(q.rot);g.fillRect(-q.sz/2,-q.sz/4,q.sz,q.sz/2);g.restore()}}
  g.globalAlpha=1;
  for(const p of PT){g.globalAlpha=Math.min(1,p.life*2);bigText(g,p.s,p.x,p.y,13,p.col)}g.globalAlpha=1;
}
function drawHud(g,t){
  const sm=W<560,rowH=sm?22:26;
  M.sl.forEach((id,i)=>{const h=heroOf(id);if(!h)return;const C=PAL[i%4],y=8+i*rowH,x=8,nm=sm?'':(mode==='solo'&&!id.startsWith('bot')?'Tu':(mode==='local'?(id==='p1'?'G1':'G2'):nameOf(id))).slice(0,12);
    g.font='600 13px Fredoka,sans-serif';const nw=nm?g.measureText(nm).width+8:0,lives=id.startsWith('bot')?0:Math.max(0,h.l),w=22+nw+Math.max(1,lives)*14+28;
    g.fillStyle='rgba(43,24,70,.72)';rr(g,x,y,w,rowH-4,10);g.fill();
    g.fillStyle=C.b;g.beginPath();g.arc(x+11,y+(rowH-4)/2,6,0,7);g.fill();
    g.textAlign='left';g.textBaseline='middle';g.fillStyle=h.o?'rgba(255,246,251,.45)':'#fff6fb';if(nm)g.fillText(nm,x+21,y+(rowH-4)/2+1);
    let hx=x+21+nw+6;if(id.startsWith('bot')){g.fillStyle='#d2f9e9';g.fillText('∞',hx-2,y+(rowH-4)/2+1);hx+=14}else for(let k=0;k<lives;k++){g.fillStyle='#ff5c9a';heart(g,hx+k*14,y+(rowH-4)/2,5.5)}
    if(!lives&&!id.startsWith('bot'))hx+=14;else if(lives)hx+=lives*14;
    g.fillStyle=['#fff6fb','#ffd84a','#ff8cc0','#7cc8ff'][h.w|0];g.beginPath();g.arc(hx+4,y+(rowH-4)/2,8,0,7);g.fill();wIcon(g,h.w|0,hx+4,y+(rowH-4)/2,.6)});
  g.textAlign='right';g.textBaseline='top';g.font=`700 ${sm?15:18}px Fredoka,sans-serif`;g.lineJoin='round';g.lineWidth=4;g.strokeStyle='#2b1846';
  const s1='Livello '+M.lv,s2=M.ts+' punti';g.strokeText(s1,W-10,8);g.fillStyle='#fff6fb';g.fillText(s1,W-10,8);g.strokeText(s2,W-10,sm?27:31);g.fillStyle='#ffd84a';g.fillText(s2,W-10,sm?27:31);
  if(M.ba&&!M.done){const cores=wEn().filter(e=>e.t===5),mx=3*(10+4*lvMul()),hp=cores.reduce((a,e)=>a+Math.max(0,e.hp),0),bw=Math.min(260,W*.36),bx=W/2-bw/2,by=sm?M.sl.length*rowH+12:12;
    g.fillStyle='rgba(43,24,70,.72)';rr(g,bx-6,by-4,bw+12,22,11);g.fill();g.fillStyle='rgba(255,246,251,.2)';rr(g,bx,by+5,bw,8,4);g.fill();g.fillStyle='#ff8cc0';rr(g,bx,by+5,bw*Math.min(1,hp/mx),8,4);g.fill();
    g.textAlign='center';g.textBaseline='bottom';g.font='600 11px Fredoka,sans-serif';g.fillStyle='#fff6fb';g.fillText('Macchina dei dolci',W/2,by+5)}
  if(M.cw>0){bigText(g,'Continui?',W/2,H*.38,Math.min(46,W/9),'#ffd84a');bigText(g,'Salta o spara per ripartire · '+Math.ceil(M.cw),W/2,H*.38+Math.min(46,W/9),Math.min(22,W/22),'#fff6fb');bigText(g,'Crediti rimasti: '+M.cn,W/2,H*.38+Math.min(46,W/9)*1.7,Math.min(18,W/26),'#cfc3e6')}
  else if(humansOut()&&mode==='net'&&M.ph==='run')bigText(g,'Sei fuori: torni al prossimo livello',W/2,H*.4,Math.min(24,W/20),'#fff6fb');
  else{const me=HE.get(localIds[0]);if(mode==='net'&&me&&me.o&&M.ph==='run')bigText(g,'Sei fuori: torni al prossimo livello',W/2,H*.4,Math.min(24,W/20),'#fff6fb')}
  if(tipT>0&&M.ph==='run'&&M.lv===1){g.globalAlpha=Math.min(1,tipT);const tip=coarse||W<560?'◀ ▶ corri · ▲ ▼ mira · salta e spara a destra':mode==='local'?'G1: WASD, X spara, Z salta · G2: frecce, virgola spara, punto salta':'Frecce corri e mira · X spara (tieni premuto) · Z salta';
    bigText(g,tip,W/2,8+M.sl.length*rowH+(sm?34:30),Math.min(16,W/28),'#fff6fb');g.globalAlpha=1}
}
