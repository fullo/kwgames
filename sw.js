/* kwGames — Copyright (C) 2026 Francesco Fullone. AGPL-3.0-only, vedi LICENSE.
   Script di servizio (service worker): al primo accesso conserva sul dispositivo la home, il manuale e tutti i giochi,
   così si gioca anche senza rete. Quando esce una versione nuova (cambia VERSION) la scarica in disparte e aspetta:
   è la pagina (pwa.js) a chiedere a chi gioca se aggiornare. L'elenco qui sotto lo scrive tools/pwa.py. */
// <kwpwa> generato da tools/pwa.py: non modificare a mano
const VERSION='9fbbf416bf75';
const FILES=[
  './',
  'manuale.html',
  'manifest.webmanifest',
  'pwa.js',
  'trystero.js',
  'assets/icon-180.png',
  'assets/icon-192.png',
  'assets/icon-512.png',
  'assets/icon-maskable-512.png',
  'assets/kwbeat.webp',
  'assets/kwblaster.webp',
  'assets/kwblocks.webp',
  'assets/kwbomb.webp',
  'assets/kwbrick.webp',
  'assets/kwcook.webp',
  'assets/kwfish.webp',
  'assets/kwflag.webp',
  'assets/kwflow.webp',
  'assets/kwgem.webp',
  'assets/kwgolf.webp',
  'assets/kwhockey.webp',
  'assets/kwhop.webp',
  'assets/kwjump.webp',
  'assets/kwlob.webp',
  'assets/kwmaze.webp',
  'assets/kwmerge.webp',
  'assets/kwnono.webp',
  'assets/kwnova.webp',
  'assets/kwpairs.webp',
  'assets/kwpang.webp',
  'assets/kwpool.webp',
  'assets/kwpop.webp',
  'assets/kwrace.webp',
  'assets/kwrun.webp',
  'assets/kwsky.webp',
  'assets/kwslide.webp',
  'assets/kwsoko.webp',
  'assets/kwstack.webp',
  'assets/kwtrail.webp',
  'assets/kwtubes.webp',
  'assets/kwtwo.webp',
  'kwbeat/',
  'kwblaster/',
  'kwblocks/',
  'kwbomb/',
  'kwbrick/',
  'kwcook/',
  'kwfish/',
  'kwflag/',
  'kwflow/',
  'kwgem/',
  'kwgolf/',
  'kwhockey/',
  'kwhop/',
  'kwjump/',
  'kwlob/',
  'kwmaze/',
  'kwmerge/',
  'kwnono/',
  'kwnova/',
  'kwpairs/',
  'kwpang/',
  'kwpool/',
  'kwpop/',
  'kwrace/',
  'kwrun/',
  'kwsky/',
  'kwslide/',
  'kwsoko/',
  'kwstack/',
  'kwtrail/',
  'kwtubes/',
  'kwtwo/'
];
// </kwpwa>
const CACHE='kwgames-'+VERSION,FONTS='kwgames-fonts';
const FONT_CSS='https://fonts.googleapis.com/css2?family=Fredoka:wght@400;600;700&display=swap';
const FONT_HOSTS=['fonts.googleapis.com','fonts.gstatic.com'];

/* the font comes from Google: best effort, the games fall back to a system font if it is missing */
async function keepFont(){
  try{
    const c=await caches.open(FONTS);
    if(await c.match(FONT_CSS))return;
    const r=await fetch(FONT_CSS,{mode:'cors'});if(!r.ok)return;
    const css=await r.clone().text();await c.put(FONT_CSS,r);
    const urls=[...css.matchAll(/url\((https:\/\/fonts\.gstatic\.com\/[^)]+)\)/g)].map(m=>m[1]);
    await Promise.all(urls.map(u=>fetch(u,{mode:'cors'}).then(x=>x.ok&&c.put(u,x)).catch(()=>{})));
  }catch(e){}
}

self.addEventListener('install',e=>{
  e.waitUntil((async()=>{
    const c=await caches.open(CACHE);
    await c.addAll(FILES.map(u=>new Request(u,{cache:'reload'})));
    await keepFont();
  })());
  /* the very first install has nobody to ask: it starts at once. Later versions wait for «Aggiorna». */
});
self.addEventListener('message',e=>{if(e.data==='kwpwa-skip')self.skipWaiting()});
self.addEventListener('activate',e=>{
  e.waitUntil((async()=>{
    for(const k of await caches.keys())if(k.startsWith('kwgames-')&&k!==CACHE&&k!==FONTS)await caches.delete(k);
    await self.clients.claim();
  })());
});

async function fromCache(req){
  const c=await caches.open(CACHE),u=new URL(req.url);
  let r=await c.match(req,{ignoreSearch:true});if(r)return r;
  if(req.mode!=='navigate')return null;
  /* «kwhop/index.html» and «kwhop» are the same page as «kwhop/» */
  const p=u.pathname,alt=p.endsWith('/index.html')?p.slice(0,-10):p.endsWith('/')?null:p+'/';
  if(alt)r=await c.match(new URL(alt,u.origin).href);
  return r||null;
}
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const u=new URL(req.url);
  if(FONT_HOSTS.includes(u.hostname)){
    e.respondWith(caches.open(FONTS).then(async c=>{
      const hit=await c.match(req);
      const net=fetch(req).then(r=>{if(r.ok)c.put(req,r.clone());return r}).catch(()=>null);
      return hit||(await net)||new Response('',{status:504});
    }));
    return;
  }
  if(u.origin!==location.origin||!u.href.startsWith(self.registration.scope))return;
  e.respondWith((async()=>{
    const hit=await fromCache(req);if(hit)return hit;
    try{return await fetch(req)}catch(err){
      if(req.mode==='navigate'){const home=await caches.open(CACHE).then(c=>c.match(self.registration.scope));if(home)return home}
      return new Response('Senza rete',{status:503,headers:{'content-type':'text/plain; charset=utf-8'}});
    }
  })());
});
