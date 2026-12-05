/* kwGames — Copyright (C) 2026 Francesco Fullone. AGPL-3.0-only, vedi LICENSE.
   Fa di kwGames un'app installabile che funziona senza rete:
   - registra sw.js, che conserva sul dispositivo la home e tutti i giochi;
   - quando il dispositivo è in rete controlla se c'è una versione nuova e, se c'è, chiede se aggiornare;
   - nella home, dove il browser lo permette, propone di installare l'app.
   Si carica da ogni pagina con <script src="pwa.js" defer> (dai giochi «../pwa.js»). Se il gioco è un file scaricato
   da solo, o un artefatto di Claude, questo file non c'è e non succede niente. */
(function(){
  'use strict';
  if(!('serviceWorker' in navigator)||!/^https?:$/.test(location.protocol))return;
  const me=document.currentScript;if(!me||!me.src)return;
  const base=new URL('./',me.src).href,isHome=location.href.split(/[?#]/)[0]===base||location.href.split(/[?#]/)[0]===base+'index.html';
  const store={get:k=>{try{return localStorage.getItem(k)}catch(e){return null}},set:(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}}};

  /* ---------- the little bar at the top of the page ---------- */
  let bar=null,barKind='';
  function css(){
    if(document.getElementById('kwpwa-css'))return;
    const s=document.createElement('style');s.id='kwpwa-css';
    s.textContent='.kwpwa{position:fixed;left:50%;top:max(10px,env(safe-area-inset-top));transform:translateX(-50%);z-index:2147483000;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:8px 12px;width:max-content;max-width:calc(100vw - 20px);padding:10px 14px;border-radius:20px;background:#fff6fb;color:#2b1846;font:600 15px/1.35 Fredoka,ui-rounded,system-ui,sans-serif;box-shadow:0 6px 0 rgba(0,0,0,.25),0 0 0 3px #ff8cc0}'+
      '.kwpwa p{margin:0;max-width:30em;text-align:center}.kwpwa button{font:inherit;font-weight:700;border:0;border-radius:999px;min-height:40px;padding:4px 16px;cursor:pointer}'+
      '.kwpwa .y{background:#ff8cc0;color:#fff;box-shadow:0 3px 0 #d1609a}.kwpwa .n{background:#efe6ff;color:#4d3c66}.kwpwa button:focus-visible{outline:3px solid #ffd84a;outline-offset:2px}';
    document.head.appendChild(s);
  }
  function show(text,yes,no,onYes,onNo,kind){
    hide();css();barKind=kind||'';
    bar=document.createElement('div');bar.className='kwpwa';bar.setAttribute('role','status');
    const p=document.createElement('p');p.textContent=text;bar.appendChild(p);
    const btn=(t,cl,f)=>{const b=document.createElement('button');b.type='button';b.className=cl;b.textContent=t;b.addEventListener('click',e=>{e.stopPropagation();b.blur();hide();if(f)f()});bar.appendChild(b)};
    if(yes)btn(yes,'y',onYes);if(no)btn(no,'n',onNo);
    document.body.appendChild(bar);
    if(!yes&&!no)setTimeout(()=>{if(bar&&bar.firstChild===p)hide()},5000);
  }
  function hide(){if(bar){bar.remove();bar=null;barKind=''}}

  /* ---------- updates: never silent, the player decides ---------- */
  let asked=false,reloading=false,later=null;
  function offer(w){
    if(!w||!navigator.serviceWorker.controller||later===w)return;
    show('C’è una nuova versione di kwGames.','Aggiorna','Più tardi',()=>{asked=true;w.postMessage('kwpwa-skip')},()=>{later=w},'update');
  }
  navigator.serviceWorker.addEventListener('controllerchange',()=>{
    if(asked&&!reloading){reloading=true;location.reload();return}
    if(barKind==='update')hide();   /* another tab said «Aggiorna»: this one is up to date too */
  });
  function watch(reg){
    const seen=new WeakSet();
    const track=w=>{
      if(!w||seen.has(w))return;seen.add(w);
      const first=!navigator.serviceWorker.controller;
      const done=()=>{if(first)show('Fatto: kwGames ora funziona anche senza rete.');else offer(w)};
      if(w.state==='installed')done();else w.addEventListener('statechange',()=>{if(w.state==='installed')done()});
    };
    if(reg.waiting)offer(reg.waiting);
    track(reg.installing);
    reg.addEventListener('updatefound',()=>track(reg.installing));
    /* every time the app opens, comes back on screen or reconnects (at most once a minute), and every half hour */
    let lastCheck=0;
    const check=()=>{if(navigator.onLine===false||Date.now()-lastCheck<60e3)return;lastCheck=Date.now();reg.update().catch(()=>{})};
    if(navigator.serviceWorker.controller)check();
    addEventListener('online',()=>{lastCheck=0;check()});
    document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')check()});
    setInterval(check,30*60e3);
  }
  addEventListener('load',()=>{
    navigator.serviceWorker.register(new URL('sw.js',base).href,{scope:base}).then(watch).catch(()=>{});
  });

  /* ---------- install (Android and desktop Chrome/Edge; on iPhone it is Share → Add to Home Screen) ---------- */
  addEventListener('beforeinstallprompt',e=>{
    e.preventDefault();
    if(!isHome||store.get('kwpwa-noinstall')==='1')return;
    setTimeout(()=>{if(bar)return;show('Installa kwGames: i giochi restano sul telefono e funzionano anche senza rete.','Installa','No, grazie',
      ()=>{e.prompt();e.userChoice.catch(()=>{})},()=>store.set('kwpwa-noinstall','1'))},1500);
  });
  addEventListener('appinstalled',()=>{hide();store.set('kwpwa-noinstall','1')});
})();
