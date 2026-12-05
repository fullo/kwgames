"""kwGames come app installabile (PWA) che funziona senza rete.

    python3 tools/pwa.py           # aggiorna pagine e sw.js
    python3 tools/pwa.py --check   # non scrive niente: esce con 1 se qualcosa non è aggiornato

Fa tre cose, sempre uguali, così i giochi nuovi entrano da soli:
1. mette nell'<head> di ogni pagina (home, manuale, ogni <gioco>/index.html e il modello di tools/kwgen) il blocco
   tra <!-- kwpwa --> e <!-- /kwpwa -->: collegamento al manifest, icona, controllo «sono in rete?» e pwa.js;
2. scrive in sw.js l'elenco dei file da conservare sul dispositivo: home, manuale, manifest, pwa.js, trystero.js,
   tutto assets/ e ogni cartella che contiene un index.html (cioè ogni gioco);
3. scrive in sw.js la versione, un'impronta del contenuto di quei file: se cambia anche un solo byte cambia la
   versione, e chi ha l'app installata riceve l'invito ad aggiornare.

Lo lancia anche tools/kwgen/gen.py alla fine, e una GitHub Action dopo ogni push su main.
"""
import hashlib,os,re,sys
REPO=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TEMPLATE=os.path.join(REPO,'tools','kwgen','template.html')
SKIP_DIRS={'tools','assets','node_modules'}

def block(pre):
    """The <head> block. Offline check is inline so it works in a single downloaded file too:
    html.kw-off hides every [data-net] element (network play) and shows every .kw-offnote."""
    return ('<!-- kwpwa: generato da tools/pwa.py, non modificare a mano -->\n'
        '<link rel="manifest" href="'+pre+'manifest.webmanifest">\n'
        '<link rel="apple-touch-icon" href="'+pre+'assets/icon-180.png">\n'
        '<meta name="theme-color" content="#2b1846">\n'
        '<meta name="mobile-web-app-capable" content="yes">\n'
        '<meta name="apple-mobile-web-app-title" content="kwGames">\n'
        '<style>html.kw-off [data-net]{display:none!important}.kw-offnote{display:none}html.kw-off .kw-offnote{display:block}</style>\n'
        '<script data-kwpwa>(function(){var h=document.documentElement,f=function(){h.classList.toggle(\'kw-off\',navigator.onLine===false)};f();addEventListener(\'online\',f);addEventListener(\'offline\',f)})()</script>\n'
        '<script src="'+pre+'pwa.js" defer></script>\n'
        '<!-- /kwpwa -->')

RX=re.compile(r'<!-- kwpwa[\s\S]*?<!-- /kwpwa -->')
def with_block(html,pre):
    b=block(pre)
    if RX.search(html):return RX.sub(lambda m:b,html,count=1)
    m=re.search(r'<meta name="viewport"[^>]*>\n',html)
    if m:return html[:m.end()]+b+'\n'+html[m.end():]
    i=html.index('</head>');return html[:i]+b+'\n'+html[i:]

def games():
    return sorted(d for d in os.listdir(REPO) if d not in SKIP_DIRS and not d.startswith('.')
                  and os.path.isfile(os.path.join(REPO,d,'index.html')))

def pages():
    out=[('index.html',''),('manuale.html','')]+[(g+'/index.html','../') for g in games()]
    return [(os.path.join(REPO,p),pre) for p,pre in out if os.path.isfile(os.path.join(REPO,p))]+[(TEMPLATE,'../')]

def files():
    """(url in the cache, file on disk)"""
    out=[('./','index.html')]
    for f in ('manuale.html','manifest.webmanifest','pwa.js','trystero.js'):
        if os.path.isfile(os.path.join(REPO,f)):out.append((f,f))
    for f in sorted(os.listdir(os.path.join(REPO,'assets'))):
        if not f.startswith('.'):out.append(('assets/'+f,'assets/'+f))
    out+=[(g+'/',g+'/index.html') for g in games()]
    return out

def run(check):
    stale=[];mem={}
    for path,pre in pages():
        old=open(path,encoding='utf-8').read();new=with_block(old,pre);mem[path]=new.encode('utf-8')
        if new!=old:
            stale.append(os.path.relpath(path,REPO))
            if not check:open(path,'w',encoding='utf-8').write(new)
    fl=files();h=hashlib.sha256()
    for url,f in fl:
        path=os.path.join(REPO,f)
        h.update(url.encode()+b'\0'+(mem.get(path) or open(path,'rb').read())+b'\0')
    ver=h.hexdigest()[:12]
    sw=os.path.join(REPO,'sw.js');old=open(sw,encoding='utf-8').read()
    gen=('// <kwpwa> generato da tools/pwa.py: non modificare a mano\n'
         "const VERSION='"+ver+"';\n"
         'const FILES=[\n'+',\n'.join("  '"+u+"'" for u,_ in fl)+'\n];\n'
         '// </kwpwa>')
    new=re.sub(r'// <kwpwa>[\s\S]*?// </kwpwa>',lambda m:gen,old,count=1)
    if new!=old:
        stale.append('sw.js')
        if not check:open(sw,'w',encoding='utf-8').write(new)
    print(('da aggiornare: ' if check else 'aggiornati: ')+(', '.join(stale) or 'niente'),'· versione',ver,'·',len(fl),'file')
    return not stale

if __name__=='__main__':
    ok=run('--check' in sys.argv[1:])
    sys.exit(0 if ok or '--check' not in sys.argv[1:] else 1)
